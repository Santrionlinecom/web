// tests/global-ebook.test.mjs
// Halaman ebook /global (EN) + /global/id (ID): gerbang draf, hreflang, JSON-LD jujur, tombol beli placeholder,
// dan isi tanpa nama klien/penyedia. Isi + saklar: src/lib/global-ebook.js.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cocokkanRute, renderHalaman, tutup } from './helpers/render-halaman.mjs';
import { d1Tiruan } from './helpers/d1-tiruan.mjs';
import { ambilJsonLd, auditHtml, nodeSchema } from '../src/lib/seo-audit.js';
import { ASAL } from '../src/lib/seo.js';
import { BELI, GLOBAL_TERBIT, HARGA, ISI, PATH, POLA_PLACEHOLDER, semuaTeks } from '../src/lib/global-ebook.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

/** @type {Record<string, string>} */
const html = {};

before(async () => {
	for (const p of [PATH.en, PATH.id]) {
		const r = cocokkanRute(p);
		assert.ok(r, `tidak ada rute untuk ${p}`);
		const hasil = await renderHalaman(r.rute, p, { params: r.params, env: { DB: d1Tiruan() } });
		assert.equal(hasil.status, 200, `${p} harus 200`);
		html[p] = hasil.html;
	}
});

after(() => tutup());

test('global: lolos audit SEO teknis (title, description, canonical, og, satu h1, JSON-LD)', () => {
	for (const p of [PATH.en, PATH.id]) assert.deepEqual(auditHtml(html[p], p).masalah, [], p);
});

test('global: hreflang en/id/x-default saling menunjuk, canonical per bahasa', () => {
	for (const p of [PATH.en, PATH.id]) {
		const h = html[p];
		assert.match(h, new RegExp(`<link rel="canonical" href="${ASAL}${p}"`));
		assert.match(h, new RegExp(`hreflang="en" href="${ASAL}/global"`));
		assert.match(h, new RegExp(`hreflang="id" href="${ASAL}/global/id"`));
		assert.match(h, new RegExp(`hreflang="x-default" href="${ASAL}/global"`));
	}
	assert.match(html[PATH.en], /og:locale" content="en_US"/);
	assert.match(html[PATH.id], /og:locale" content="id_ID"/);
});

test('global: JSON-LD Book tanpa rating/ulasan karangan; Offer hanya saat terbit', () => {
	for (const p of [PATH.en, PATH.id]) {
		const node = nodeSchema(ambilJsonLd(html[p]).map((b) => b.data));
		const buku = node.find((n) => [n['@type']].flat().includes('Book'));
		assert.ok(buku, `${p}: Book wajib`);
		assert.equal(buku.author.name, 'Yogik Pratama Aprilian');
		assert.equal(buku.aggregateRating, undefined);
		assert.equal(buku.review, undefined);
		if (!GLOBAL_TERBIT) assert.equal(buku.offers, undefined, `${p}: draf tanpa Offer`);
		assert.doesNotMatch(html[p], /aggregateRating|ratingValue|reviewCount/);
	}
});

test('global: harga usulan tampil, tombol beli placeholder (# + data-pending) selama tautan kosong', () => {
	assert.equal(HARGA.usd, '9.99');
	assert.equal(HARGA.idr, '50000');
	assert.match(html[PATH.en], /\$9\.99/);
	assert.match(html[PATH.id], /Rp50\.000/);
	if (!BELI.gumroad) assert.match(html[PATH.en], /href="#"[^>]*data-pending="true"/);
	if (!BELI.toko) assert.match(html[PATH.id], /href="#"[^>]*data-pending="true"/);
	// Kalimat jujur "tanpa janji penghasilan" wajib ada di kedua bahasa.
	assert.match(html[PATH.en], /No income promise/);
	assert.match(html[PATH.id], /Tidak ada janji penghasilan/);
});

test('global: gerbang draf — noindex, tanpa sitemap/footer; terbit hanya bila placeholder & tautan beli beres', () => {
	const sitemap = read('src/routes/sitemap.xml/+server.ts');
	const footer = read('src/lib/components/situs/FooterSitus.svelte');
	assert.match(sitemap, /GLOBAL_TERBIT \? \[PATH_GLOBAL\.en, PATH_GLOBAL\.id\]/);
	assert.match(footer, /\{#if GLOBAL_TERBIT\}/);
	if (GLOBAL_TERBIT) {
		for (const l of ['en', 'id']) assert.doesNotMatch(semuaTeks(l), POLA_PLACEHOLDER, `placeholder ${l} belum diisi`);
		assert.ok(BELI.gumroad.startsWith('https://'), 'tautan Gumroad belum diisi');
		assert.ok(BELI.toko.startsWith('https://app.santrionline.com/'), 'tautan toko app belum diisi');
		for (const p of [PATH.en, PATH.id]) {
			assert.match(html[p], /name="robots" content="index, follow"/);
			assert.doesNotMatch(html[p], /data-pending/);
		}
	} else {
		for (const p of [PATH.en, PATH.id]) assert.match(html[p], /name="robots" content="noindex, follow"/);
	}
});

test('global: tidak ditautkan dari hero beranda (beranda fokus keislaman)', () => {
	assert.doesNotMatch(read('src/routes/+page.svelte'), /\/global/);
});

test('global: isi tanpa nama klien, penyedia infrastruktur, atau janji penghasilan', () => {
	const teks = semuaTeks('en') + semuaTeks('id') + read('src/lib/components/HalamanGlobal.svelte');
	assert.doesNotMatch(teks, /cloudflare|pak dokter|hendry|elmozza|wasuri|anthropic|openai|telegram/i);
	assert.doesNotMatch(teks, /guarantee(d)? (income|earnings)|passive income|\$\d+[,.]?\d*k? (a|per) (month|day)|penghasilan pasti|dijamin untung/i);
	assert.equal(ISI.en.faq.length, ISI.id.faq.length);
	assert.equal(ISI.en.bukti.length, ISI.id.bukti.length);
	assert.equal(ISI.en.isiBab.length, 9);
});
