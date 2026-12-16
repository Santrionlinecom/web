// Pintu Hasil Bahtsul Masail di santrionline.com (Nov 2026): tautan langsung ke arsip di aplikasi,
// ber-UTM, tanpa halaman cermin di web. Data dari scripts/sync-bahtsul.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const data = JSON.parse(read('src/lib/data/bahtsul.json'));
const home = read('src/routes/+page.svelte');
const lib = read('src/lib/bahtsul.ts');
const menu = read('src/lib/belajar/menu.ts');
const llms = read('static/llms.txt');

test('bahtsul.json: data nyata dari arsip publik, bentuk lengkap', () => {
	assert.ok(data.total >= 1000, `total ${data.total}`);
	assert.ok(data.totalForum >= 100, `forum ${data.totalForum}`);
	assert.ok(data.lembaga.length >= 3);
	assert.ok(data.topik.length >= 6 && data.topik.length <= 12);
	assert.equal(data.terbaru.length, 6);
	const slug = /^[a-z0-9-]+$/;
	for (const l of data.lembaga) assert.ok(slug.test(l.slug) && l.nama && l.keputusan > 0, JSON.stringify(l));
	for (const t of data.topik) assert.ok(slug.test(t.slug) && t.nama && t.jumlah > 0, JSON.stringify(t));
	for (const k of data.terbaru) assert.ok(slug.test(k.slug) && k.judul && k.forum && slug.test(k.forumSlug), JSON.stringify(k));
	// Topik urut terbanyak; maksimal 2 keputusan terbaru per forum supaya ragam forum terlihat.
	for (let i = 1; i < data.topik.length; i++) assert.ok(data.topik[i - 1].jumlah >= data.topik[i].jumlah);
	const perForum = {};
	for (const k of data.terbaru) perForum[k.forumSlug] = (perForum[k.forumSlug] ?? 0) + 1;
	assert.ok(Object.values(perForum).every((n) => n <= 2), JSON.stringify(perForum));
	assert.match(read('scripts/sync-bahtsul.mjs'), /node scripts\/sync-bahtsul\.mjs/);
});

test('tautan bahtsul langsung ke aplikasi dengan UTM santrionline.com/bahtsul', () => {
	assert.match(lib, /APP_BAHTSUL = 'https:\/\/app\.santrionline\.com\/bahtsul-masail'/);
	assert.match(lib, /utm_source=santrionline\.com&utm_medium=\$\{permukaan\}&utm_campaign=bahtsul/);
	assert.match(lib, /'beranda' \| 'menu' \| 'footer'/);
	// Tidak ada halaman cermin keputusan di web (cermin tipis tidak dirayapi Google).
	// Satu-satunya isi /bahtsul-masail di web: endpoint feed rss.xml (cermin feed app, bukan halaman).
	const dirBm = new URL('../src/routes/bahtsul-masail/', import.meta.url);
	if (existsSync(dirBm)) assert.deepEqual(readdirSync(dirBm, { recursive: true }).map(String).sort(), ['rss.xml', 'rss.xml/+server.ts'].map((p) => p.replace('/', sep)).sort());
	assert.ok(!existsSync(new URL('../src/routes/bahtsul', import.meta.url)));
});

test('beranda: blok Hasil Bahtsul Masail di area keislaman, sebelum rak dan keterampilan digital', () => {
	const pilar = home.indexOf('aria-labelledby="judul-pilar"');
	const bm = home.indexOf('aria-labelledby="judul-bahtsul"');
	const rak = home.indexOf('aria-labelledby="judul-rak"');
	const bikin = home.indexOf('aria-labelledby="judul-bikin"');
	assert.ok(pilar > 0 && pilar < bm && bm < rak && rak < bikin, 'pilar -> bahtsul -> rak -> keterampilan');
	assert.match(home, /<h2 id="judul-bahtsul" class="h2">Kumpulan hasil bahtsul masail NU dan pesantren<\/h2>/);
	for (const frasa of ['Telusuri per lembaga', 'Topik populer', 'Keputusan terbaru', 'Buka arsip hasil bahtsul masail', 'keputusan LBM NU dan PWNU', 'rujukan kitab'])
		assert.ok(home.includes(frasa), frasa);
	for (const f of ["urlLembaga(l.slug, 'beranda')", "urlTopik(t.slug, 'beranda')", "urlKeputusan(k.slug, 'beranda')", "urlForum(k.forumSlug, 'beranda')", "urlBahtsul('', 'beranda')"])
		assert.ok(home.includes(f), f);
	// Judul halaman lama tetap (tidak mengkanibal kata kunci beranda).
	assert.match(home, /<title>SantriOnline \| Belajar Islam dari Nol & Aplikasi Pesantren, TPQ Gratis<\/title>/);
	assert.match(home, /'@type': 'ItemList',\r?\n\t+'@id': 'https:\/\/santrionline\.com\/#bahtsul-masail'/);
});

test('menu Belajar dan footer Bacaan Populer memuat Bahtsul Masail, tautan lama tetap', () => {
	assert.match(menu, /\{ label: 'Belajar', href: '\/belajar', aktif: '\/belajar', anak: MENU_BELAJAR \}/);
	assert.match(menu, /\{ href: urlBahtsul\('', 'menu'\), label: 'Hasil Bahtsul Masail'/);
	assert.match(menu, /judul: 'Bacaan Populer'/);
	assert.match(menu, /\{ href: urlBahtsul\('', 'footer'\), label: 'Hasil Bahtsul Masail' \}/);
	for (const s of ['muktamar-nu', 'lirboyo', 'pwnu-jawa-timur']) assert.ok(menu.includes(`urlLembaga('${s}', 'footer')`), s);
	for (const h of ['/al-quran/yasin', '/al-quran/ayat-kursi', '/tanya']) assert.ok(menu.includes(h), h);
});

test('llms.txt: bagian Hasil Bahtsul Masail jujur dan menautkan arsip publik', () => {
	assert.match(llms, /^## Hasil Bahtsul Masail$/m);
	assert.match(llms, /\]\(https:\/\/app\.santrionline\.com\/bahtsul-masail\)/);
	for (const l of data.lembaga) assert.ok(llms.includes(`https://app.santrionline.com/bahtsul-masail/lembaga/${l.slug})`), l.slug);
	assert.match(llms, /bisa dibaca publik tanpa akun/);
});
