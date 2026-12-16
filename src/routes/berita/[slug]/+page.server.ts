// src/routes/berita/[slug]/+page.server.ts — detail berita; 404 bila belum/tidak terbit.
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { beritaBySlug, semuaBerita } from '$lib/server/berita';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	const berita = beritaBySlug(params.slug);
	if (!berita) error(404, 'Berita tidak ditemukan');
	setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=600' });
	const lain = semuaBerita()
		.filter((b) => b.slug !== berita.slug)
		.sort((a, b) => Number(b.kategori.slug === berita.kategori.slug) - Number(a.kategori.slug === berita.kategori.slug))
		.slice(0, 3)
		.map(({ html: _h, ...b }) => b);
	return { berita, lain };
};
