#!/usr/bin/env node
// scripts/sync-bahtsul.mjs
// Menyegarkan src/lib/data/bahtsul.json: data blok "Hasil Bahtsul Masail" di beranda + footer.
//
// Sumber: halaman pilar PUBLIK https://app.santrionline.com/bahtsul-masail (yang sudah hanya
// menampilkan keputusan berstatus tayang). Yang diambil hanya judul, nama forum, jumlah, dan slug
// apa adanya; tidak ada teks fikih baru. Setiap URL tujuan dicek 200 untuk tamu (tanpa ikut
// redirect) sebelum ditulis; URL yang tidak 200 dibuang.
//
// Cara menyegarkan (mis. setelah arsip bahtsul bertambah):
//   node scripts/sync-bahtsul.mjs          # tulis ulang src/lib/data/bahtsul.json
//   node scripts/sync-bahtsul.mjs --cek    # hanya cetak, tidak menulis
// lalu jalankan npm test, commit JSON-nya lewat PR. Web tidak membaca app saat runtime.
import { writeFileSync } from 'node:fs';

const APP = 'https://app.santrionline.com';
const PILAR = `${APP}/bahtsul-masail`;
const UA = 'Mozilla/5.0 (sync-bahtsul santrionline.com)';
const KELUAR = new URL('../src/lib/data/bahtsul.json', import.meta.url);
const MAKS_TOPIK = 12;
const MAKS_TERBARU = 6;
const MAKS_PER_FORUM = 2;

const entitas = (s) =>
	s
		.replace(/&amp;/g, '&')
		.replace(/&#39;|&#x27;|&apos;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&nbsp;/g, ' ');
const teks = (html) => entitas(html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const angka = (s) => Number(String(s).replace(/\./g, ''));

async function ambil(url) {
	const r = await fetch(url, { headers: { 'user-agent': UA } });
	if (!r.ok) throw new Error(`${url} -> ${r.status}`);
	return r.text();
}

async function status200(path) {
	const r = await fetch(APP + path, { headers: { 'user-agent': UA }, redirect: 'manual' });
	await r.arrayBuffer().catch(() => null);
	return r.status === 200;
}

function urai(html) {
	const bersih = html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, '');
	const semua = teks(bersih);
	const total = semua.match(/([\d.]+)\s*keputusan\b/);
	const totalForum = semua.match(/([\d.]+)\s*forum\b/);

	const topik = [...bersih.matchAll(/<a[^>]*href="\/bahtsul-masail\/topik\/([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g)]
		.map((m) => {
			const t = teks(m[2]).match(/^(.*?)\s*\((\d+)\)$/);
			return t ? { slug: m[1], nama: t[1], jumlah: Number(t[2]) } : null;
		})
		.filter(Boolean);

	const lembaga = [...bersih.matchAll(/<a[^>]*href="\/bahtsul-masail\/lembaga\/([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g)]
		.map((m) => {
			const t = teks(m[2]).match(/^Hasil Bahtsul Masail (.+?) ([\d.]+) keputusan · ([\d.]+) forum(?: · (\S+))?/);
			return t ? { slug: m[1], nama: t[1], keputusan: angka(t[2]), forum: angka(t[3]), tahun: t[4] ?? '' } : null;
		})
		.filter(Boolean);

	// Kartu "Keputusan terbaru": <article data-testid="kartu-bahtsul"> berisi tautan detail + h3 judul + tautan forum.
	const terbaru = [...bersih.matchAll(/<article[^>]*data-testid="kartu-bahtsul"[^>]*>([\s\S]*?)<\/article>/g)]
		.map((m) => {
			const isi = m[1];
			const d = isi.match(/href="\/bahtsul-masail\/((?!forum\/|lembaga\/|topik\/)[a-z0-9-]+)"/);
			const j = isi.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
			const f = isi.match(/<a[^>]*href="\/bahtsul-masail\/forum\/([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/);
			const th = isi.match(/<span[^>]*>(\d{4})<\/span>/);
			return d && j ? { slug: d[1], judul: teks(j[1]), forum: f ? teks(f[2]) : '', forumSlug: f ? f[1] : '', tahun: th ? Number(th[1]) : null } : null;
		})
		.filter(Boolean);

	return { total: total ? angka(total[1]) : null, totalForum: totalForum ? angka(totalForum[1]) : null, topik, lembaga, terbaru };
}

const hapusGanda = (arr, kunci) => [...new Map(arr.map((x) => [kunci(x), x])).values()];

async function main() {
	const cekSaja = process.argv.includes('--cek');
	const p = urai(await ambil(PILAR));
	if (!p.total || p.lembaga.length < 3 || p.topik.length < 6 || p.terbaru.length < MAKS_TERBARU)
		throw new Error(`struktur pilar berubah? total=${p.total} lembaga=${p.lembaga.length} topik=${p.topik.length} terbaru=${p.terbaru.length}`);

	const lembaga = hapusGanda(p.lembaga, (l) => l.slug).sort((a, b) => b.keputusan - a.keputusan);
	const topik = hapusGanda(p.topik, (t) => t.slug).sort((a, b) => b.jumlah - a.jumlah);

	// Terbaru: urutan pilar, maksimal MAKS_PER_FORUM per forum supaya ragam forumnya terlihat.
	const perForum = new Map();
	const terbaru = [];
	for (const k of hapusGanda(p.terbaru, (k) => k.slug)) {
		const n = perForum.get(k.forumSlug) ?? 0;
		if (n >= MAKS_PER_FORUM) continue;
		perForum.set(k.forumSlug, n + 1);
		terbaru.push(k);
	}

	const lolos = async (path) => {
		const ok = await status200(path);
		if (!ok) console.warn(`  dibuang (bukan 200): ${path}`);
		return ok;
	};
	const saring = async (arr, path) => (await Promise.all(arr.map(async (x) => ((await lolos(path(x))) ? x : null)))).filter(Boolean);

	if (!(await lolos('/bahtsul-masail'))) throw new Error('pilar tidak 200');
	const data = {
		_catatan: 'Dibuat oleh scripts/sync-bahtsul.mjs dari halaman publik app.santrionline.com/bahtsul-masail. Jangan diedit manual.',
		diperbarui: new Date().toISOString().slice(0, 10),
		total: p.total,
		totalForum: p.totalForum,
		lembaga: await saring(lembaga, (l) => `/bahtsul-masail/lembaga/${l.slug}`),
		topik: (await saring(topik.slice(0, MAKS_TOPIK + 4), (t) => `/bahtsul-masail/topik/${t.slug}`)).slice(0, MAKS_TOPIK),
		terbaru: (await saring(terbaru.slice(0, MAKS_TERBARU + 4), (k) => `/bahtsul-masail/${k.slug}`)).slice(0, MAKS_TERBARU)
	};
	const json = JSON.stringify(data, null, '\t') + '\n';
	if (cekSaja) console.log(json);
	else {
		writeFileSync(KELUAR, json);
		console.log(`ditulis ${KELUAR.pathname}: ${data.lembaga.length} lembaga, ${data.topik.length} topik, ${data.terbaru.length} terbaru, total ${data.total}`);
	}
}

main().catch((e) => {
	console.error(e.message);
	process.exit(1);
});
