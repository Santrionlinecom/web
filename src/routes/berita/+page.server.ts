// src/routes/berita/+page.server.ts — indeks SantriOnline News (hanya naskah terbit + disetujui).
import type { PageServerLoad } from './$types';
import { semuaBerita } from '$lib/server/berita';
import { KATEGORI } from '$lib/berita/aturan.js';

export const load: PageServerLoad = async ({ setHeaders }) => {
	const berita = semuaBerita();
	setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=600' });
	return {
		berita: berita.map(({ html: _h, ...b }) => b),
		kategori: KATEGORI.map((k) => ({ ...k, jumlah: berita.filter((b) => b.kategori.slug === k.slug).length }))
	};
};
