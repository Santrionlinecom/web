// src/lib/berita/aturan.js
// SATU sumber aturan SantriOnline News: kategori, slug terlarang, validasi naskah, teks sidik.
// Murni JS tanpa alias/crypto supaya dipakai bersama oleh:
//  - scripts/redaksi.mjs (CLI editor + gerbang `validasi` yang dijalankan sebelum build),
//  - src/lib/server/berita.ts (pemuat halaman),
//  - tests/berita.test.mjs.
// Sidik (sha256) dihitung pemanggil dengan node:crypto atas teksSidik(): bila isi berubah
// setelah disetujui penyunting, sidik tidak cocok dan gerbang menolak terbit.

export const NAMA_PUBLIKASI = 'SantriOnline News';
export const BAHASA = 'id';

/** Kategori resmi (urutan = urutan tampil). Slug = segmen URL /berita/kategori/<slug>. */
export const KATEGORI = [
	{ slug: 'kabar-pesantren', label: 'Kabar Pesantren', ket: 'Kegiatan, prestasi, dan pengumuman pondok pesantren.' },
	{ slug: 'kabar-tpq', label: 'Kabar TPQ', ket: 'Wisuda, munaqosah, dan kegiatan Taman Pendidikan Al-Qur\u2019an.' },
	{ slug: 'bahtsul-masail', label: 'Bahtsul Masail', ket: 'Laporan forum bahtsul masail apa adanya, dengan rujukan dokumen forum.' },
	{ slug: 'dunia-santri', label: 'Dunia Santri', ket: 'Cerita, lomba, dan keseharian santri.' },
	{ slug: 'masjid-dan-musholla', label: 'Masjid dan Musholla', ket: 'Kabar takmir, kegiatan, dan pembangunan masjid serta musholla.' },
	{ slug: 'teknologi-pesantren', label: 'Teknologi Pesantren', ket: 'Digitalisasi administrasi, pembelajaran, dan keamanan data lembaga.' },
	{ slug: 'kabar-santrionline', label: 'Kabar SantriOnline', ket: 'Pengumuman resmi tentang layanan SantriOnline sendiri.' }
];
export const SLUG_KATEGORI = KATEGORI.map((k) => k.slug);
/** @param {string} slug */
export const kategoriDari = (slug) => KATEGORI.find((k) => k.slug === slug) ?? null;

/** Segmen statis di bawah /berita yang tidak boleh dipakai sebagai slug naskah. */
export const SLUG_TERLARANG = ['kategori', 'redaksi', 'pedoman-pemberitaan', 'koreksi', 'rss.xml', 'feed.json'];

export const STATUS_PRIVAT = ['draf', 'review', 'ditolak', 'disetujui'];
export const STATUS_TERBIT = 'terbit';

/**
 * Jenis gambar utama berita. `foto` = foto kejadian asli (pemilik/izin di kredit).
 * `ilustrasi` = gambar buatan (AI atau desain), ditandai jelas sebagai ilustrasi agar tidak
 * dikira foto kejadian. Gambar buatan AI tidak boleh berjenis `foto`.
 */
export const JENIS_GAMBAR = ['foto', 'ilustrasi'];
const RE_GENERATOR_AI = /\b(ai|a\.i\.|kecerdasan buatan|chatgpt|gpt|gemini|imagen|midjourney|dall-?e|stable diffusion|firefly|leonardo|flux|qwen)\b/i;

export const BATAS = { judulMin: 15, judulMaks: 110, ringkasMin: 70, ringkasMaks: 220, isiMinKata: 80 };

const RE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// ISO 8601 dengan zona waktu eksplisit (Z atau ±hh:mm): tanpa zona, waktu terbit ambigu.
const RE_ISO_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
const RE_SIDIK = /^[a-f0-9]{64}$/;

/** @param {unknown} v */
const teks = (v) => (typeof v === 'string' ? v.trim() : '');
/** @param {unknown} v */
export const isoValid = (v) => typeof v === 'string' && RE_ISO_ZONA.test(v) && !Number.isNaN(Date.parse(v));
/** @param {unknown} v */
const httpsValid = (v) => {
	if (typeof v !== 'string') return false;
	try {
		const u = new URL(v);
		return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password;
	} catch {
		return false;
	}
};

/**
 * Teks kanonik yang disidik saat penyunting menyetujui. Mencakup semua yang tampil ke pembaca
 * (bukan tanggal terbit/koreksi, yang diisi saat terbit). CRLF dinormalkan supaya checkout
 * Windows (core.autocrlf) tidak membuat sidik berbeda.
 * @param {Record<string, any>} data @param {string} isi
 */
export function teksSidik(data, isi) {
	// `jenis` hanya ikut disidik bila diisi, supaya sidik naskah lama tanpa `jenis` tidak berubah.
	const g = data.gambar
		? { url: teks(data.gambar.url), alt: teks(data.gambar.alt), kredit: teks(data.gambar.kredit), ...(data.gambar.jenis != null ? { jenis: teks(data.gambar.jenis) } : {}) }
		: null;
	const sumber = Array.isArray(data.sumber) ? data.sumber.map((s) => ({ nama: teks(s?.nama), url: teks(s?.url) })) : [];
	return JSON.stringify({
		slug: teks(data.slug),
		judul: teks(data.judul),
		ringkas: teks(data.ringkas),
		kategori: teks(data.kategori),
		penulis: teks(data.penulis),
		lokasi: teks(data.lokasi),
		gambar: g,
		sumber,
		isi: String(isi ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim()
	});
}

/** Hitung kata isi markdown (kasar, untuk batas minimal naskah). @param {string} isi */
export const jumlahKata = (isi) => (String(isi ?? '').match(/[\p{L}\p{N}]+/gu) ?? []).length;

/**
 * Validasi isi naskah (berlaku untuk semua status). Kembalikan daftar masalah (kosong = lolos).
 * @param {Record<string, any>} data @param {string} isi
 */
export function masalahIsi(data, isi) {
	/** @type {string[]} */
	const m = [];
	const slug = teks(data.slug);
	if (!RE_SLUG.test(slug) || slug.length > 90) m.push('slug wajib huruf kecil/angka/strip, maks 90 karakter');
	if (SLUG_TERLARANG.includes(slug)) m.push(`slug "${slug}" dipakai halaman statis`);
	const judul = teks(data.judul);
	if (judul.length < BATAS.judulMin || judul.length > BATAS.judulMaks) m.push(`judul ${judul.length} karakter (harus ${BATAS.judulMin}–${BATAS.judulMaks})`);
	const ringkas = teks(data.ringkas);
	if (ringkas.length < BATAS.ringkasMin || ringkas.length > BATAS.ringkasMaks)
		m.push(`ringkas ${ringkas.length} karakter (harus ${BATAS.ringkasMin}–${BATAS.ringkasMaks})`);
	if (!SLUG_KATEGORI.includes(teks(data.kategori))) m.push(`kategori "${teks(data.kategori)}" bukan salah satu: ${SLUG_KATEGORI.join(', ')}`);
	if (teks(data.penulis).length < 3) m.push('penulis wajib diisi nama orang (bukan "AI"/"admin")');
	if (/^(ai|admin|redaksi|bot|gpt|chatgpt)$/i.test(teks(data.penulis))) m.push('penulis harus nama manusia yang bertanggung jawab');
	if (data.gambar != null) {
		if (!httpsValid(data.gambar?.url)) m.push('gambar.url harus https');
		if (teks(data.gambar?.alt).length < 5) m.push('gambar.alt wajib (≥ 5 karakter)');
		if (teks(data.gambar?.kredit).length < 2) m.push('gambar.kredit wajib (pemilik/izin foto)');
		const jenis = teks(data.gambar?.jenis);
		if (!JENIS_GAMBAR.includes(jenis)) m.push(`gambar.jenis wajib salah satu: ${JENIS_GAMBAR.join(', ')} (ilustrasi tidak boleh tampil sebagai foto)`);
		if (jenis === 'foto' && RE_GENERATOR_AI.test(`${teks(data.gambar?.kredit)} ${teks(data.gambar?.alt)}`))
			m.push('gambar buatan AI tidak boleh berjenis foto; pakai jenis: ilustrasi');
		if (jenis === 'ilustrasi' && /^(foto|dokumentasi|suasana)\b/i.test(teks(data.gambar?.alt)))
			m.push('gambar.alt ilustrasi tidak boleh ditulis seperti foto kejadian (foto/dokumentasi/suasana ...)');
	}
	if (!Array.isArray(data.sumber) || data.sumber.length === 0) m.push('sumber wajib minimal satu (narasumber/dokumen yang bisa dicek)');
	else
		data.sumber.forEach((/** @type {any} */ s, /** @type {number} */ i) => {
			if (teks(s?.nama).length < 3) m.push(`sumber[${i}].nama wajib`);
			if (s?.url != null && s.url !== '' && !httpsValid(s.url)) m.push(`sumber[${i}].url harus https`);
		});
	const kata = jumlahKata(isi);
	if (kata < BATAS.isiMinKata) m.push(`isi ${kata} kata (minimal ${BATAS.isiMinKata})`);
	if (/<\s*(script|iframe|style|object|embed)\b/i.test(String(isi ?? ''))) m.push('isi memuat tag HTML terlarang');
	if (/\]\(\s*(javascript|data|vbscript):/i.test(String(isi ?? ''))) m.push('isi memuat tautan skema berbahaya');
	return m;
}

/**
 * Gerbang terbit: naskah di repo harus lolos isi + status terbit + persetujuan eksplisit
 * dengan sidik yang cocok dengan isi saat ini.
 * @param {Record<string, any>} data @param {string} isi @param {string} sidikIsi sha256 hex dari teksSidik(data, isi)
 * @param {string} [namaBerkas] mis. 'judul-berita.md' (slug harus sama)
 */
export function masalahTerbit(data, isi, sidikIsi, namaBerkas) {
	const m = masalahIsi(data, isi);
	if (data.status !== STATUS_TERBIT) m.push(`status "${data.status}" (harus "${STATUS_TERBIT}")`);
	if (namaBerkas && namaBerkas !== `${teks(data.slug)}.md`) m.push(`nama berkas ${namaBerkas} ≠ slug ${teks(data.slug)}.md`);
	if (!isoValid(data.tanggal_terbit)) m.push('tanggal_terbit wajib ISO 8601 dengan zona waktu (mis. 2026-12-17T09:00:00+07:00)');
	if (data.diperbarui != null && !isoValid(data.diperbarui)) m.push('diperbarui harus ISO 8601 dengan zona waktu');
	if (isoValid(data.diperbarui) && isoValid(data.tanggal_terbit) && Date.parse(data.diperbarui) < Date.parse(data.tanggal_terbit))
		m.push('diperbarui lebih awal dari tanggal_terbit');
	const mod = data.moderasi ?? {};
	if (teks(mod.disetujui_oleh).length < 3) m.push('moderasi.disetujui_oleh wajib (persetujuan eksplisit penyunting)');
	if (!isoValid(mod.disetujui_pada)) m.push('moderasi.disetujui_pada wajib ISO 8601 dengan zona waktu');
	if (teks(mod.disetujui_oleh) && teks(mod.disetujui_oleh) === teks(data.penulis) && mod.swasunting !== true)
		m.push('penyunting sama dengan penulis tanpa tanda swasunting');
	if (!RE_SIDIK.test(teks(mod.sidik))) m.push('moderasi.sidik wajib sha256');
	else if (mod.sidik !== sidikIsi) m.push('moderasi.sidik tidak cocok: isi berubah setelah disetujui — ajukan ulang ke penyunting');
	if (data.koreksi != null) {
		if (!Array.isArray(data.koreksi)) m.push('koreksi harus daftar');
		else
			data.koreksi.forEach((/** @type {any} */ k, /** @type {number} */ i) => {
				if (!isoValid(k?.tanggal)) m.push(`koreksi[${i}].tanggal wajib ISO dengan zona`);
				if (teks(k?.catatan).length < 10) m.push(`koreksi[${i}].catatan wajib (≥ 10 karakter)`);
			});
	}
	for (const k of ['jejak', 'alasan_tolak', 'catatan_internal']) if (k in data) m.push(`kolom privat "${k}" tidak boleh ikut ke repo`);
	return m;
}

/** Berita dianggap terbit pada `sekarang` bila tanggal_terbit sudah lewat (embargo dihormati). */
export const sudahTerbit = (/** @type {{ tanggal_terbit: string }} */ b, sekarang = Date.now()) => Date.parse(b.tanggal_terbit) <= sekarang;

/** Jendela Google News sitemap: hanya berita 2 hari terakhir. */
export const JENDELA_NEWS_MS = 2 * 24 * 60 * 60 * 1000;
