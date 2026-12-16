// src/routes/berita/koreksi/+page.server.ts — daftar koreksi yang pernah dimuat (dari naskah terbit).
import type { PageServerLoad } from './$types';
import { semuaBerita } from '$lib/server/berita';

export const load: PageServerLoad = async () => ({
	koreksi: semuaBerita()
		.flatMap((b) => b.koreksi.map((k) => ({ ...k, judul: b.judul, href: b.href })))
		.sort((a, b) => Date.parse(b.tanggal) - Date.parse(a.tanggal))
});
