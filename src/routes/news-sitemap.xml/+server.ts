// src/routes/news-sitemap.xml/+server.ts — Google News sitemap: HANYA berita terbit 2 hari terakhir.
// Kosong = urlset kosong yang sah (bukan contoh/isi palsu).
import type { RequestHandler } from '@sveltejs/kit';
import { semuaBerita, NAMA_PUBLIKASI } from '$lib/server/berita';
import { BAHASA, JENDELA_NEWS_MS } from '$lib/berita/aturan.js';
import { escXml } from '$lib/feed.js';

export const GET: RequestHandler = () => {
	const sekarang = Date.now();
	const butir = semuaBerita(sekarang)
		.filter((b) => sekarang - Date.parse(b.tanggal_terbit) <= JENDELA_NEWS_MS)
		.map(
			(b) => `  <url>
    <loc>${escXml(b.url)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escXml(NAMA_PUBLIKASI)}</news:name>
        <news:language>${BAHASA}</news:language>
      </news:publication>
      <news:publication_date>${escXml(b.tanggal_terbit)}</news:publication_date>
      <news:title>${escXml(b.judul)}</news:title>
    </news:news>
  </url>`
		)
		.join('\n');
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${butir}${butir ? '\n' : ''}</urlset>
`;
	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300, s-maxage=300' } });
};
