// src/lib/bahtsul.ts
// Pintu dari santrionline.com ke arsip Bahtsul Masail di aplikasi (app.santrionline.com/bahtsul-masail).
// Web hanya umpan: TIDAK ada halaman cermin keputusan di web (cermin tipis tidak dirayapi Google);
// semua tautan langsung ke halaman aplikasi, ber-UTM agar kunjungannya terhitung.
// Data: src/lib/data/bahtsul.json, disegarkan dengan `node scripts/sync-bahtsul.mjs`.
import data from '$lib/data/bahtsul.json';

export const APP_BAHTSUL = 'https://app.santrionline.com/bahtsul-masail';

export type PermukaanBahtsul = 'beranda' | 'menu' | 'footer';

const utm = (permukaan: PermukaanBahtsul) => `utm_source=santrionline.com&utm_medium=${permukaan}&utm_campaign=bahtsul`;

/** URL halaman bahtsul di aplikasi; `jalur` relatif terhadap /bahtsul-masail ('' = pilar). */
export const urlBahtsul = (jalur: string, permukaan: PermukaanBahtsul) => `${APP_BAHTSUL}${jalur ? `/${jalur}` : ''}?${utm(permukaan)}`;

export const urlLembaga = (slug: string, p: PermukaanBahtsul) => urlBahtsul(`lembaga/${slug}`, p);
export const urlTopik = (slug: string, p: PermukaanBahtsul) => urlBahtsul(`topik/${slug}`, p);
export const urlKeputusan = (slug: string, p: PermukaanBahtsul) => urlBahtsul(slug, p);
export const urlForum = (slug: string, p: PermukaanBahtsul) => urlBahtsul(`forum/${slug}`, p);

export type LembagaBahtsul = { slug: string; nama: string; keputusan: number; forum: number; tahun: string };
export type TopikBahtsul = { slug: string; nama: string; jumlah: number };
export type KeputusanBahtsul = { slug: string; judul: string; forum: string; forumSlug: string; tahun: number | null };

export const BAHTSUL = data as {
	diperbarui: string;
	total: number;
	totalForum: number;
	lembaga: LembagaBahtsul[];
	topik: TopikBahtsul[];
	terbaru: KeputusanBahtsul[];
};

/** Angka gaya Indonesia, dibulatkan ke bawah ke puluhan ("1.480+"), supaya tidak cepat basi. */
export const angkaBulatBawah = (n: number) => `${String(Math.floor(n / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}+`;
