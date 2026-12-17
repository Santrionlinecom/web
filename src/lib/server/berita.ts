// src/lib/server/berita.ts
// SantriOnline News: naskah TERBIT dimuat saat build dari src/content/berita/*.md (import.meta.glob ?raw).
// Naskah draf/review/ditolak TIDAK PERNAH ada di repo: hidup di folder privat editor
// (scripts/redaksi.mjs). Gerbang `node scripts/redaksi.mjs validasi` (bagian dari `npm run build`)
// menolak naskah tanpa persetujuan penyunting yang sidiknya cocok, jadi build Pages gagal
// sebelum naskah tak sah bisa tayang. Di sini hanya disaring ulang (defensif) dan dirender.
import { Marked } from 'marked';
import { pisahFrontmatter } from '$lib/server/belajar';
import { kategoriDari, masalahIsi, sudahTerbit, isoValid, STATUS_TERBIT, NAMA_PUBLIKASI } from '$lib/berita/aturan.js';
import { ASAL, type ItemFeed } from '$lib/feed.js';

const berkasGlob = import.meta.glob('/src/content/berita/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export interface Berita {
	slug: string;
	href: string;
	url: string;
	judul: string;
	ringkas: string;
	kategori: { slug: string; label: string };
	penulis: string;
	penyunting: string;
	lokasi: string | null;
	tanggal_terbit: string;
	diperbarui: string | null;
	gambar: { url: string; alt: string; kredit: string; jenis: 'foto' | 'ilustrasi' } | null;
	sumber: { nama: string; url: string | null }[];
	koreksi: { tanggal: string; catatan: string }[];
	html: string;
	kata: number;
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// HTML mentah di markdown selalu di-escape; tautan hanya http(s)/relatif/mailto; gambar
// sisipan dimatikan (foto lewat frontmatter `gambar` yang wajib alt + kredit).
const md = new Marked({
	gfm: true,
	renderer: {
		html: (t) => esc(t.text),
		image: (t) => esc(t.text ?? ''),
		link(t) {
			const href = String(t.href ?? '').trim();
			const isi = this.parser.parseInline(t.tokens);
			if (!/^(https:\/\/|http:\/\/|\/(?!\/)|mailto:)/i.test(href)) return isi;
			const luar = /^https?:\/\//i.test(href) && !/^https:\/\/(app\.)?santrionline\.com(\/|$)/i.test(href);
			return `<a href="${esc(href)}"${luar ? ' rel="noopener nofollow" target="_blank"' : ''}>${isi}</a>`;
		}
	}
});

/** Ubah berkas mentah → daftar berita terbit (terbaru dulu). Dipisah dari glob supaya teruji. */
export function bacaBerita(berkas: Record<string, string>, sekarang = Date.now()): Berita[] {
	const out: Berita[] = [];
	for (const [path, raw] of Object.entries(berkas)) {
		let data: Record<string, any>;
		let body: string;
		try {
			({ data, body } = pisahFrontmatter(raw));
		} catch {
			continue;
		}
		const nama = path.split('/').pop();
		// Defensif: gerbang build sudah memvalidasi penuh (termasuk sidik); di sini cukup syarat tampil.
		if (data.status !== STATUS_TERBIT || nama !== `${data.slug}.md` || masalahIsi(data, body).length) continue;
		if (!isoValid(data.tanggal_terbit) || !data.moderasi?.disetujui_oleh) continue;
		if (!sudahTerbit({ tanggal_terbit: data.tanggal_terbit }, sekarang)) continue;
		const kat = kategoriDari(data.kategori)!;
		const html = md.parse(body.replace(/\r\n?/g, '\n')) as string;
		out.push({
			slug: data.slug,
			href: `/berita/${data.slug}`,
			url: `${ASAL}/berita/${data.slug}`,
			judul: String(data.judul).trim(),
			ringkas: String(data.ringkas).trim(),
			kategori: { slug: kat.slug, label: kat.label },
			penulis: String(data.penulis).trim(),
			penyunting: String(data.moderasi.disetujui_oleh).trim(),
			lokasi: data.lokasi ? String(data.lokasi).trim() : null,
			tanggal_terbit: data.tanggal_terbit,
			diperbarui: isoValid(data.diperbarui) ? data.diperbarui : null,
			gambar: data.gambar
				? { url: data.gambar.url, alt: String(data.gambar.alt), kredit: String(data.gambar.kredit), jenis: data.gambar.jenis === 'ilustrasi' ? 'ilustrasi' : 'foto' }
				: null,
			sumber: (data.sumber ?? []).map((s: any) => ({ nama: String(s.nama), url: s.url ? String(s.url) : null })),
			koreksi: Array.isArray(data.koreksi) ? data.koreksi.map((k: any) => ({ tanggal: k.tanggal, catatan: String(k.catatan) })) : [],
			html,
			kata: (body.match(/[\p{L}\p{N}]+/gu) ?? []).length
		});
	}
	return out.sort((a, b) => Date.parse(b.tanggal_terbit) - Date.parse(a.tanggal_terbit));
}

// Uji (tests/berita.test.mjs) boleh menyuntik berkas lewat globalThis.__SO_BERITA_UJI;
// di produksi variabel ini tidak pernah ada sehingga sumbernya selalu glob build.
const sumber = (): Record<string, string> => (globalThis as { __SO_BERITA_UJI?: Record<string, string> }).__SO_BERITA_UJI ?? berkasGlob;

/** Semua berita yang sudah terbit saat ini (embargo dihormati per permintaan). */
export const semuaBerita = (sekarang = Date.now()) => bacaBerita(sumber(), sekarang);

export const beritaBySlug = (slug: string, sekarang = Date.now()) => semuaBerita(sekarang).find((b) => b.slug === slug) ?? null;

/** Berita → butir feed. */
export const keItemFeed = (b: Berita): ItemFeed => ({
	id: b.url,
	url: b.url,
	title: b.judul,
	summary: b.ringkas,
	date_published: new Date(b.tanggal_terbit).toISOString(),
	date_modified: b.diperbarui ? new Date(b.diperbarui).toISOString() : null,
	image: b.gambar?.url ?? null,
	sumber: 'berita',
	kategori: b.kategori.label
});

export { NAMA_PUBLIKASI };
