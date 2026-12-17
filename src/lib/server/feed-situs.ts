// src/lib/server/feed-situs.ts — penangan feed santrionline.com (dipakai rute +server.ts).
// Lihat src/lib/feed.js untuk aturan sumber, sanitasi, dedup, dan cache.
import { semuaBerita, keItemFeed, NAMA_PUBLIKASI } from '$lib/server/berita';
import {
	ASAL,
	BAGIAN_APP,
	CACHE_SEBAGIAN,
	CACHE_SEHAT,
	TIPE_JSON_FEED,
	TIPE_RSS,
	ambilFeedApp,
	gabungkan,
	BATAS_ITEM_BERITA,
	keJsonFeed,
	keRss,
	responsGagal,
	type BagianApp
} from '$lib/feed.js';

const DESKRIPSI_BERITA = 'Berita pesantren, TPQ, bahtsul masail, masjid, dan dunia santri. Setiap naskah disetujui penyunting sebelum terbit.';

/** /berita/rss.xml — hanya berita terbit (sumber lokal, selalu tersedia). */
export function feedBerita(): Response {
	const xml = keRss({
		judul: NAMA_PUBLIKASI,
		link: `${ASAL}/berita`,
		deskripsi: DESKRIPSI_BERITA,
		self: `${ASAL}/berita/rss.xml`,
		item: semuaBerita().map(keItemFeed)
	});
	return new Response(xml, { headers: { 'content-type': TIPE_RSS, 'cache-control': CACHE_SEHAT } });
}

/**
 * /rss.xml dan /feed.json — gabungan berita + feed aplikasi.
 * App gagal & berita kosong → 503 (tidak pura-pura berhasil). App gagal & berita ada → 200
 * berisi berita saja, ditandai header x-feed-status: sebagian, cache pendek.
 */
export async function feedGabungan(format: 'rss' | 'json', ambil: typeof fetch): Promise<Response> {
	const berita = semuaBerita().map(keItemFeed);
	const app = await ambilFeedApp('semua', ambil);
	if (!app.ok && !berita.length) return responsGagal(app.galat);
	// Berita dulu (menang saat dedup) dengan ruang sendiri, lalu SELURUH butir app; potong sesudah gabung.
	const item = gabungkan([berita.slice(0, BATAS_ITEM_BERITA), app.ok ? app.item : []]);
	const meta = {
		judul: 'SantriOnline',
		link: `${ASAL}/`,
		deskripsi: 'Kabar terbaru SantriOnline: berita pesantren dan pembaruan blog, bahtsul masail, kitab, serta video di aplikasi.',
		self: `${ASAL}/${format === 'rss' ? 'rss.xml' : 'feed.json'}`,
		item
	};
	const headers: Record<string, string> = {
		'content-type': format === 'rss' ? TIPE_RSS : TIPE_JSON_FEED,
		'cache-control': app.ok ? CACHE_SEHAT : CACHE_SEBAGIAN,
		'x-feed-status': app.ok ? 'lengkap' : `sebagian; app=${app.galat.replace(/[^\w .-]/g, '')}`
	};
	return new Response(format === 'rss' ? keRss(meta) : JSON.stringify(keJsonFeed(meta)), { headers });
}

/** /<bagian>/rss.xml — cermin RSS dari JSON Feed bagian aplikasi; gagal → 503. */
export async function feedBagianApp(bagian: BagianApp, ambil: typeof fetch): Promise<Response> {
	const app = await ambilFeedApp(bagian, ambil);
	if (!app.ok) return responsGagal(app.galat);
	const info = BAGIAN_APP[bagian];
	const xml = keRss({
		judul: info.judul,
		link: `https://app.santrionline.com/${bagian}`,
		deskripsi: info.ket,
		self: `${ASAL}/${bagian}/rss.xml`,
		item: app.item
	});
	return new Response(xml, { headers: { 'content-type': TIPE_RSS, 'cache-control': CACHE_SEHAT, 'x-feed-status': 'lengkap' } });
}
