// src/routes/berita/kategori/[kategori]/+page.server.ts — daftar per kategori.
// Kategori resmi selalu 200; saat kosong halaman noindex dan tidak masuk sitemap.
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { semuaBerita } from '$lib/server/berita';
import { KATEGORI, kategoriDari } from '$lib/berita/aturan.js';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	const kategori = kategoriDari(params.kategori);
	if (!kategori) error(404, 'Kategori tidak ditemukan');
	setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=600' });
	const berita = semuaBerita()
		.filter((b) => b.kategori.slug === kategori.slug)
		.map(({ html: _h, ...b }) => b);
	return { kategori, berita, semuaKategori: KATEGORI };
};
