// tests/feed-gabungan.test.mjs
// Regresi feed gabungan (PR #82): app.santrionline.com/feed.json berisi 120 URL unik (30 per kanal)
// tetapi /rss.xml & /feed.json web hanya 27 karena (1) dedup membuang query → 30 video /video?v=<slug>
// runtuh jadi 1, (2) batas 50 dipotong SEBELUM digabung → kitab/bahtsul (tanpa tanggal) hilang.
// Data uji disusun dengan bentuk yang sama dengan produksi (blog & video bertanggal, kitab & bahtsul
// tanpa tanggal, video dibedakan ?v=), dalam berbagai urutan dan kombinasi.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { cocokkanRute, muatModul, renderHalaman, tutup } from './helpers/render-halaman.mjs';
import { BATAS_ITEM_APP, BATAS_ITEM_BERITA, BATAS_ITEM_GABUNGAN, gabungkan, kunciUrl, normalkanJsonFeedApp, urlKanonis } from '../src/lib/feed.js';

after(() => {
	delete globalThis.__SO_BERITA_UJI;
	tutup();
});

const APP = 'https://app.santrionline.com';
const KANAL = ['blog', 'video', 'kitab', 'bahtsul-masail'];
/** URL butir ke-i kanal k, bentuk sama dengan produksi. */
const urlKanal = (k, i) => (k === 'video' ? `${APP}/video?v=video-uji-${i}` : `${APP}/${k}/${k}-uji-${i}`);
const tanggal = (k, i) => (k === 'blog' || k === 'video' ? new Date(Date.UTC(2026, 11, 16, 12) - (i * 3 + (k === 'video' ? 1 : 0)) * 3600_000).toISOString() : undefined);

/** @param {{ perKanal?: number, urutan?: string[], selang?: boolean, pelacak?: boolean, kanal?: string[] }} [o] */
function feedApp(o = {}) {
	const n = o.perKanal ?? 30;
	const kanal = o.kanal ?? KANAL;
	const per = (o.urutan ?? kanal).map((k) =>
		Array.from({ length: n }, (_, i) => ({
			id: urlKanal(k, i),
			url: o.pelacak ? `${urlKanal(k, i)}${k === 'video' ? '&' : '?'}utm_source=feed&fbclid=abc#bagian` : urlKanal(k, i),
			title: `${k} uji ${i}`,
			content_text: `Ringkasan ${k} ${i}`,
			...(tanggal(k, i) ? { date_published: tanggal(k, i) } : {})
		}))
	);
	// selang = butir antar kanal diselang-seling (blog0, video0, kitab0, …), selain itu per kanal berurutan.
	const items = o.selang ? Array.from({ length: n }, (_, i) => per.map((p) => p[i])).flat() : per.flat();
	return { version: 'https://jsonfeed.org/version/1.1', title: 'app', items };
}

const URL_DIHARAPKAN = KANAL.flatMap((k) => Array.from({ length: 30 }, (_, i) => urlKanal(k, i)));
const hitungKanal = (/** @type {string[]} */ urls) =>
	Object.fromEntries(KANAL.map((k) => [k, urls.filter((u) => new URL(u).pathname.split('/')[1] === k).length]));

test('urlKanonis/kunciUrl: parameter identitas tetap, hanya pelacak & fragmen yang dibuang', () => {
	const h = ['app.santrionline.com'];
	assert.equal(urlKanonis(`${APP}/video?v=a`, h), `${APP}/video?v=a`);
	assert.equal(urlKanonis(`${APP}/video?utm_source=x&v=a&fbclid=1&gclid=2#t`, h), `${APP}/video?v=a`);
	assert.equal(urlKanonis(`${APP}/kitab/x?hal=3&utm_medium=y`, h), `${APP}/kitab/x?hal=3`);
	assert.notEqual(kunciUrl(`${APP}/video?v=a`), kunciUrl(`${APP}/video?v=b`));
	assert.equal(kunciUrl(`${APP}/video?v=a&utm_campaign=z`), kunciUrl(`${APP}/video?v=a`));
	assert.equal(kunciUrl(`${APP}/blog/a/`), kunciUrl(`${APP}/blog/a#x`));
	assert.equal(kunciUrl(`${APP}/cari?b=2&a=1`), kunciUrl(`${APP}/cari?a=1&b=2`));
	assert.notEqual(kunciUrl(`${APP}/cari?a=1`), kunciUrl(`${APP}/cari?a=2`));
});

test('normalkan: 120 butir produksi (30/kanal) utuh, video ?v= tidak runtuh', () => {
	const it = normalkanJsonFeedApp(feedApp());
	assert.equal(it.length, 120);
	assert.deepEqual(hitungKanal(it.map((i) => i.url)), { blog: 30, video: 30, kitab: 30, 'bahtsul-masail': 30 });
	assert.ok(BATAS_ITEM_APP >= 200, 'jatah app cukup untuk 4 kanal × 50');
});

for (const [nama, opsi] of [
	['urutan produksi (blog, video, kitab, bahtsul)', {}],
	['kanal tanpa tanggal di depan', { urutan: ['kitab', 'bahtsul-masail', 'blog', 'video'] }],
	['video di depan', { urutan: ['video', 'kitab', 'blog', 'bahtsul-masail'] }],
	['butir diselang-seling', { selang: true }],
	['URL membawa pelacak + fragmen', { pelacak: true }]
]) {
	test(`gabungkan: ${nama} → semua 120 URL unik tetap ada`, () => {
		const app = normalkanJsonFeedApp(feedApp(opsi));
		const g = gabungkan([[], app]);
		const urls = g.map((i) => i.url);
		assert.equal(new Set(urls).size, urls.length, 'tanpa duplikat');
		assert.deepEqual([...urls].sort(), [...URL_DIHARAPKAN].sort());
		assert.deepEqual(hitungKanal(urls), { blog: 30, video: 30, kitab: 30, 'bahtsul-masail': 30 });
		// Bertanggal terbaru dulu; tanpa tanggal di belakang dengan urutan sumber tetap.
		const t = g.map((i) => (i.date_published ? Date.parse(i.date_published) : null));
		const pertamaNull = t.indexOf(null);
		assert.ok(t.slice(pertamaNull).every((x) => x === null));
		assert.ok(t.slice(0, pertamaNull).every((x, i, a) => i === 0 || /** @type {number} */ (a[i - 1]) >= /** @type {number} */ (x)));
		const tanpaTgl = g.filter((i) => !i.date_published).map((i) => i.url);
		assert.deepEqual(tanpaTgl, app.filter((i) => !i.date_published).map((i) => i.url));
	});
}

test('gabungkan: kombinasi kanal sebagian & kosong', () => {
	for (const kanal of [['video'], ['kitab'], ['kitab', 'bahtsul-masail'], ['blog', 'video'], []]) {
		const g = gabungkan([[], normalkanJsonFeedApp(feedApp({ kanal }))]);
		assert.equal(g.length, kanal.length * 30, kanal.join(','));
	}
});

test('gabungkan: ruang berita di luar jatah app; berita menang saat URL sama; pemotongan hanya sesudah gabung', () => {
	const app = normalkanJsonFeedApp(feedApp());
	const berita = Array.from({ length: BATAS_ITEM_BERITA }, (_, i) => ({
		id: `https://santrionline.com/berita/b-${i}`,
		url: `https://santrionline.com/berita/b-${i}`,
		title: `Berita ${i}`,
		summary: '',
		date_published: new Date(Date.UTC(2026, 11, 17) - i * 60_000).toISOString(),
		sumber: /** @type {const} */ ('berita')
	}));
	const g = gabungkan([berita, app]);
	assert.equal(g.length, BATAS_ITEM_BERITA + 120);
	assert.ok(BATAS_ITEM_GABUNGAN >= BATAS_ITEM_BERITA + BATAS_ITEM_APP);
	const sama = gabungkan([[{ ...app[0], sumber: 'berita', title: 'versi berita' }], app]);
	assert.equal(sama.length, 120);
	assert.equal(sama.find((i) => i.url === app[0].url)?.title, 'versi berita');
	// Batas eksplisit memotong SESUDAH urut, bukan per sumber.
	assert.equal(gabungkan([berita, app], 10).every((i) => i.sumber === 'berita'), true);
});

test('/berlangganan & redaksi: tiap feed punya kotak alamat (fallback manual) + langkah bernomor', async () => {
	const { DAFTAR_FEED } = await import('../src/lib/daftar-feed.js');
	globalThis.__SO_BERITA_UJI = {};
	const r = cocokkanRute('/berlangganan');
	const { html, status } = await renderHalaman(r.rute, '/berlangganan', { params: r.params, env: {} });
	assert.equal(status, 200);
	for (const f of DAFTAR_FEED) assert.match(html, new RegExp(`<textarea[^>]*class="brt-salin-url"[^>]*readonly[^>]*>https://santrionline\\.com${f.href.replace(/[.]/g, '\\.')}</textarea>`), f.href);
	assert.equal((html.match(/class="brt-salin-url"/g) ?? []).length, DAFTAR_FEED.length);
	assert.match(html, /<ol class="brt-langkah">/);
	const red = cocokkanRute('/berita/redaksi');
	assert.match((await renderHalaman(red.rute, '/berita/redaksi', { params: red.params, env: {} })).html, /<ol class="brt-langkah">/);
	const komp = readFileSync(new URL('../src/lib/components/berita/SalinAlamat.svelte', import.meta.url), 'utf8');
	assert.match(komp, /navigator\.clipboard/);
	assert.match(komp, /execCommand\('copy'\)/);
	assert.match(komp, /tekan lama/);
	delete globalThis.__SO_BERITA_UJI;
});

test('rute /rss.xml & /feed.json: 120 URL app unik + berita, 30 per kanal', async () => {
	const { feedGabungan } = await muatModul('/src/lib/server/feed-situs.ts');
	const ambil = async () => new Response(JSON.stringify(feedApp({ pelacak: true })), { headers: { 'content-type': 'application/feed+json' } });
	globalThis.__SO_BERITA_UJI = {};
	const jf = await (await feedGabungan('json', ambil)).json();
	const urlJson = jf.items.map((/** @type {{ url: string }} */ i) => i.url);
	assert.deepEqual([...urlJson].sort(), [...URL_DIHARAPKAN].sort());
	assert.ok(jf.items.every((/** @type {{ id: string, url: string }} */ i) => i.id === i.url));
	const rss = await (await feedGabungan('rss', ambil)).text();
	const urlRss = [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1].replace(/&amp;/g, '&')).slice(1);
	assert.deepEqual([...urlRss].sort(), [...URL_DIHARAPKAN].sort());
	assert.match(rss, /<guid isPermaLink="true">https:\/\/app\.santrionline\.com\/video\?v=video-uji-0<\/guid>/);
	assert.deepEqual(hitungKanal(urlRss), { blog: 30, video: 30, kitab: 30, 'bahtsul-masail': 30 });
	delete globalThis.__SO_BERITA_UJI;
});
