// src/lib/daftar-feed.js — feed resmi santrionline.com (dipakai /berlangganan dan tes).
export const DAFTAR_FEED = [
	{ href: '/rss.xml', judul: 'Semua kabar (RSS)', ket: 'Gabungan SantriOnline News dan pembaruan aplikasi.' },
	{ href: '/feed.json', judul: 'Semua kabar (JSON Feed)', ket: 'Isi yang sama dalam format JSON Feed 1.1.' },
	{ href: '/berita/rss.xml', judul: 'SantriOnline News (RSS)', ket: 'Hanya berita yang lolos telaah penyunting.' },
	{ href: '/blog/rss.xml', judul: 'Blog (RSS)', ket: 'Artikel terbaru blog SantriOnline di aplikasi.' },
	{ href: '/bahtsul-masail/rss.xml', judul: 'Hasil Bahtsul Masail (RSS)', ket: 'Keputusan terbaru di arsip bahtsul masail aplikasi.' },
	{ href: '/kitab/rss.xml', judul: 'Kitab (RSS)', ket: 'Kitab terbaru di perpustakaan aplikasi.' },
	{ href: '/video/rss.xml', judul: 'Video (RSS)', ket: 'Video terbaru SantriOnline.' }
];
