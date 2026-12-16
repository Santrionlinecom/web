// src/lib/belajar/menu.ts
// Satu sumber menu header/footer situs baru. Semua tautan berupa <a href> asli di HTML
// (dropdown dibuka dengan CSS :hover/:focus-within), supaya crawler melihat semuanya.
import { urlBahtsul, urlLembaga } from '$lib/bahtsul';

export const APP = 'https://app.santrionline.com';

// Tautan menu ke produk di aplikasi membawa UTM agar kunjungan dari situs ini terukur.
export const utmMenu = (kampanye: 'tutor-website' | 'kursus') => `utm_source=santrionline&utm_medium=menu&utm_campaign=${kampanye}`;

export type Tautan = { href: string; label: string; ket?: string };
export type GrupMenu = { label: string; href: string; aktif?: string; anak?: Tautan[] };

export const MENU_KATALOG: Tautan[] = [
	{ href: '/katalog/semua', label: 'Semua Katalog', ket: 'Kitab, buku, kursus, dan aplikasi' },
	{ href: '/katalog/kitab', label: 'Kitab', ket: 'Kitab pesantren per bidang ilmu' },
	{ href: '/katalog/buku', label: 'Buku', ket: 'Novel religi dan bacaan keluarga' },
	{ href: '/katalog/produk', label: 'Aplikasi & Template', ket: 'Aplikasi, template website, dan kit siap pakai' },
	{ href: '/katalog/kursus', label: 'Kursus', ket: 'Belajar bertahap bersama pengajar' },
	{ href: `${APP}/tutor?${utmMenu('tutor-website')}`, label: 'Tutor Video', ket: 'Video pendek: bikin website sendiri' }
];

export const MENU_BELAJAR: Tautan[] = [
	{ href: '/belajar', label: 'Fondasi Muslim', ket: 'Pelajaran bertahap dari nol' },
	{ href: urlBahtsul('', 'menu'), label: 'Hasil Bahtsul Masail', ket: 'Keputusan Muktamar NU, LBM NU, dan pesantren' },
	// Cari Ayat dengan Suara: tombol mikrofon di kotak cari /al-quran (app #722, tayang 10 Des 2026).
	{ href: `${APP}/al-quran?utm_source=santrionline.com&utm_medium=menu&utm_campaign=cari-ayat-suara`, label: 'Cari Ayat dengan Suara', ket: 'Bacakan potongan ayat, suratnya ketemu' },
	{ href: `${APP}/al-quran/susun-ayat?utm_source=santrionline.com&utm_medium=menu&utm_campaign=susun-ayat`, label: 'Susun Ayat', ket: 'Permainan hafalan Al-Qur\'an 30 juz' },
	// Halaman pilar di aplikasi (fakta disalin dari judul/meta halaman app, dicek 200 untuk tamu, 4 Des 2026).
	// Isra Mi'raj bersifat musiman: ganti atau hapus setelah 5 Januari 2027.
	{ href: `${APP}/isra-miraj?utm_source=santrionline.com&utm_medium=menu&utm_campaign=isra-miraj`, label: "Isra Mi'raj 2027", ket: 'Selasa, 5 Januari 2027 (27 Rajab 1448 H)' },
	{ href: `${APP}/iq?utm_source=santrionline.com&utm_medium=menu&utm_campaign=tes-nalar`, label: 'Tes Nalar Santri', ket: 'Ala tes IQ, gratis, hasil langsung' }
];

export const MENU_LEMBAGA: Tautan[] = [
	{ href: '/aplikasi-pondok-pesantren', label: 'Aplikasi Pondok Pesantren', ket: 'Santri, keuangan, administrasi' },
	{ href: '/aplikasi-raport-tpq', label: 'Raport TPQ', ket: 'Rapor dan setoran santri TPQ' },
	{ href: '/aplikasi-hafalan-quran', label: 'Aplikasi Hafalan Quran', ket: 'Setoran, murajaah, ujian' },
	{ href: '/fitur/administrasi-pesantren', label: 'Fitur', ket: 'Semua fitur untuk lembaga' },
	{ href: '/literasi/apa-itu-santri-online', label: 'Literasi', ket: 'Panduan dan artikel' },
	{ href: '/lembaga', label: 'Daftarkan Lembaga', ket: 'Gratis untuk lembaga' },
	{ href: '/tentang', label: 'Tentang', ket: 'Siapa di balik SantriOnline' }
];

export const MENU_UTAMA: GrupMenu[] = [
	// Dropdown Belajar: /belajar tetap tautan utamanya; Bahtsul Masail menuju arsip di aplikasi (UTM menu).
	{ label: 'Belajar', href: '/belajar', aktif: '/belajar', anak: MENU_BELAJAR },
	{ label: 'Tipe Santri', href: '/tipe-santri', aktif: '/tipe-santri' },
	{ label: 'Video', href: '/video', aktif: '/video' },
	{ label: 'Berita', href: '/berita', aktif: '/berita' },
	{ label: 'Katalog', href: '/katalog/semua', aktif: '/katalog', anak: MENU_KATALOG },
	{ label: 'Cari Isi Kitab', href: `${APP}/tanya` },
	{ label: 'Untuk Lembaga', href: '/lembaga', anak: MENU_LEMBAGA }
];

export const FOOTER: { judul: string; lembaga?: boolean; tautan: Tautan[] }[] = [
	{
		judul: 'Belajar',
		tautan: [
			{ href: '/belajar', label: 'Fondasi Muslim' },
			{ href: '/tipe-santri', label: 'Tipe Santri' },
			{ href: '/video', label: 'Video' },
			{ href: `${APP}/tutor?${utmMenu('tutor-website')}`, label: 'Tutor Video' },
			{ href: `${APP}/kursus?${utmMenu('kursus')}`, label: 'Kursus Gratis' },
			{ href: `${APP}/tanya`, label: 'Cari Isi Kitab' }
		]
	},
	{
		// Bacaan populer di aplikasi: Al-Qur'an + arsip Hasil Bahtsul Masail (UTM footer).
		judul: 'Bacaan Populer',
		tautan: [
			{ href: `${APP}/al-quran`, label: "Al-Qur'an" },
			{ href: `${APP}/al-quran?utm_source=santrionline.com&utm_medium=footer&utm_campaign=cari-ayat-suara`, label: 'Cari Ayat dengan Suara' },
			{ href: `${APP}/al-quran/yasin`, label: 'Surah Yasin' },
			{ href: `${APP}/al-quran/al-kahfi`, label: 'Surah Al-Kahfi' },
			{ href: `${APP}/al-quran/al-mulk`, label: 'Surah Al-Mulk' },
			{ href: `${APP}/al-quran/ayat-kursi`, label: 'Ayat Kursi' },
			{ href: urlBahtsul('', 'footer'), label: 'Hasil Bahtsul Masail' },
			{ href: urlLembaga('muktamar-nu', 'footer'), label: 'Hasil Muktamar NU' },
			{ href: urlLembaga('lirboyo', 'footer'), label: 'Bahtsul Masail Lirboyo' },
			{ href: urlLembaga('pwnu-jawa-timur', 'footer'), label: 'Bahtsul Masail PWNU Jatim' }
		]
	},
	{
		judul: 'Katalog',
		tautan: [
			{ href: '/katalog/semua', label: 'Semua Katalog' },
			{ href: '/katalog/kitab', label: 'Kitab' },
			{ href: '/katalog/buku', label: 'Buku' },
			{ href: '/katalog/produk', label: 'Aplikasi & Template' },
			{ href: '/katalog/kursus', label: 'Kursus' },
			{ href: `${APP}/katalog-template`, label: 'Demo Template Website' },
			{ href: `${APP}/digital-store`, label: 'Toko Digital' }
		]
	},
	{
		judul: 'Untuk Lembaga',
		lembaga: true,
		tautan: [
			{ href: '/aplikasi-pondok-pesantren', label: 'Aplikasi Pondok Pesantren' },
			{ href: '/aplikasi-raport-tpq', label: 'Raport TPQ' },
			{ href: '/aplikasi-hafalan-quran', label: 'Aplikasi Hafalan Quran' },
			{ href: '/fitur/keuangan-pesantren', label: 'Keuangan Pesantren' },
			{ href: '/fitur/administrasi-pesantren', label: 'Administrasi Pesantren' },
			{ href: '/fitur/raport-madrasah', label: 'Raport Madrasah' },
			{ href: '/fitur/ujian-tahfidz', label: 'Ujian Tahfidz' },
			{ href: '/lembaga', label: 'Daftarkan Lembaga' }
		]
	},
	{
		judul: 'Tentang',
		tautan: [
			{ href: '/literasi/apa-itu-santri-online', label: 'Apa Itu SantriOnline' },
			{ href: '/literasi/tahfidz-adalah', label: 'Tahfidz Adalah' },
			{ href: '/literasi/munaqosah-tahfidz', label: 'Munaqosah Tahfidz' },
			{ href: '/tentang', label: 'Profil Kami' },
			{ href: '/berita', label: 'SantriOnline News' },
			{ href: '/berita/redaksi', label: 'Redaksi' },
			{ href: '/berlangganan', label: 'Berlangganan RSS' },
			{ href: '/kontak', label: 'Kontak' },
			{ href: '/kebijakan-privasi', label: 'Kebijakan Privasi' },
			{ href: APP, label: 'Masuk Aplikasi' }
		]
	}
];
