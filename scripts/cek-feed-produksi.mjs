#!/usr/bin/env node
// scripts/cek-feed-produksi.mjs — cek kesetaraan URL feed produksi (jaringan; BUKAN bagian npm test).
// Membandingkan himpunan URL app.santrionline.com/feed.json (+ per kanal) dengan feed domain utama:
//   - /feed.json & /rss.xml web harus memuat SEMUA URL app (kanonis, tanpa pelacak) + berita terbit,
//   - /<kanal>/rss.xml web harus sama persis dengan app /<kanal>/feed.json.
// Pakai: node scripts/cek-feed-produksi.mjs [--web https://santrionline.com] [--json berkas.json]
// Keluar 1 bila ada selisih/duplikat. Hanya GET publik, tanpa kredensial.
import { writeFileSync } from 'node:fs';
import { kunciUrl } from '../src/lib/feed.js';

const arg = (k, d) => {
	const i = process.argv.indexOf(`--${k}`);
	return i > 0 ? process.argv[i + 1] : d;
};
const WEB = arg('web', 'https://santrionline.com').replace(/\/$/, '');
const APP = 'https://app.santrionline.com';
const KANAL = ['blog', 'video', 'kitab', 'bahtsul-masail'];
const cb = `cb=${Date.now()}`;

async function ambil(url) {
	const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}${cb}`, { redirect: 'manual', headers: { 'cache-control': 'no-cache' } });
	return { status: r.status, status_feed: r.headers.get('x-feed-status'), teks: await r.text() };
}
const urlJson = (t) => JSON.parse(t).items.map((i) => i.url);
const urlRss = (t) => [...t.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
const kanalDari = (u) => new URL(u).pathname.split('/')[1];
const hitung = (urls) => urls.reduce((a, u) => ((a[kanalDari(u)] = (a[kanalDari(u)] ?? 0) + 1), a), {});

const hasil = { waktu: new Date().toISOString(), web: WEB, cek: [] };
let gagal = 0;
function banding(nama, harap, dapat, opsi = {}) {
	const kh = new Set(harap.map(kunciUrl));
	const kd = dapat.map(kunciUrl);
	const dup = kd.filter((k, i) => kd.indexOf(k) !== i);
	const hilang = [...kh].filter((k) => !kd.includes(k));
	const lebih = kd.filter((k) => !kh.has(k) && !(opsi.bolehLebih && opsi.bolehLebih(k)));
	const ok = !dup.length && !hilang.length && !lebih.length;
	if (!ok) gagal++;
	hasil.cek.push({ nama, ok, harap: kh.size, dapat: dapat.length, per_kanal: hitung(dapat), duplikat: dup, hilang, lebih });
	console.log(`${ok ? '✓' : '✗'} ${nama}: app ${kh.size} unik, web ${dapat.length} (${JSON.stringify(hitung(dapat))})${hilang.length ? ` hilang ${hilang.length}` : ''}${dup.length ? ` duplikat ${dup.length}` : ''}${lebih.length ? ` lebih ${lebih.length}` : ''}`);
}

const appSemua = await ambil(`${APP}/feed.json`);
if (appSemua.status !== 200) {
	console.error(`✗ app /feed.json HTTP ${appSemua.status}`);
	process.exit(1);
}
const harapSemua = urlJson(appSemua.teks);
console.log(`app /feed.json: ${harapSemua.length} butir, ${new Set(harapSemua.map(kunciUrl)).size} unik, ${JSON.stringify(hitung(harapSemua))}`);
const berita = (k) => k.startsWith('https://santrionline.com/berita/');
for (const [path, urai] of [
	['/feed.json', urlJson],
	['/rss.xml', urlRss]
]) {
	const w = await ambil(`${WEB}${path}`);
	if (w.status !== 200) {
		gagal++;
		console.log(`✗ web ${path} HTTP ${w.status} ${w.status_feed ?? ''}`);
		hasil.cek.push({ nama: `web ${path}`, ok: false, status: w.status });
		continue;
	}
	banding(`web ${path} [${w.status_feed}]`, harapSemua, urai(w.teks), { bolehLebih: berita });
}
for (const k of KANAL) {
	const a = await ambil(`${APP}/${k}/feed.json`);
	const w = await ambil(`${WEB}/${k}/rss.xml`);
	if (a.status !== 200 || w.status !== 200) {
		gagal++;
		console.log(`✗ ${k}: app ${a.status}, web ${w.status}`);
		continue;
	}
	banding(`web /${k}/rss.xml`, urlJson(a.teks), urlRss(w.teks));
}
const out = arg('json');
if (out) writeFileSync(out, JSON.stringify(hasil, null, 2));
process.exitCode = gagal ? 1 : 0;
console.log(gagal ? `GAGAL: ${gagal} cek` : 'SETARA: semua URL app ada di feed web, tanpa duplikat.');
