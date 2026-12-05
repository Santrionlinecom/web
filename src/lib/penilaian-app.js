// src/lib/penilaian-app.js — Penilaian Pengguna untuk "SantriOnline App" di beranda.
//
// Sumber angka: tabel `app_ulasan` di D1 db-app (diisi pengguna terdaftar dari dasbor
// app.santrionline.com, satu akun satu nilai, akun minimal 3 hari, tanpa hadiah).
// Angka yang tampil di beranda dan aggregateRating JSON-LD berasal dari objek yang SAMA.
// Tidak ada nilai contoh/bawaan: bila D1 gagal -> null (bagian disembunyikan, beranda tetap
// tayang); bila penilai < AMBANG_RATING_SCHEMA -> tanpa aggregateRating.

/** Google: bintang di hasil pencarian hanya dari penilaian nyata. Di bawah ambang ini tidak dipasang. */
export const AMBANG_RATING_SCHEMA = 5;
export const KOMENTAR_BERANDA_MAKS = 3;
export const URL_BERI_NILAI = 'https://app.santrionline.com/akun#nilai-santrionline';

/**
 * @typedef {{ nama: string, bintang: number, komentar: string }} KomentarPenilaian
 * @typedef {{ rata: number, jumlah: number, sebaran: number[], komentar: KomentarPenilaian[] }} Penilaian
 */

/** "Ahmad Fauzi" -> "Ahmad F."; email/kosong -> "Pengguna SantriOnline". Sama dengan app. */
/** @param {string | null | undefined} username */
export function namaPublik(username) {
	const mentah = String(username ?? '').trim();
	if (!mentah || mentah.includes('@')) return 'Pengguna SantriOnline';
	const bagian = mentah
		.split(/[\s._\-]+/)
		.map((b) => b.replace(/[^\p{L}']/gu, ''))
		.filter((b) => b.length > 0);
	if (bagian.length === 0) return 'Pengguna SantriOnline';
	const depan = bagian[0].slice(0, 20);
	const nama = depan.charAt(0).toLocaleUpperCase('id-ID') + depan.slice(1).toLocaleLowerCase('id-ID');
	const inisial = bagian[1] ? ` ${bagian[1].charAt(0).toLocaleUpperCase('id-ID')}.` : '';
	return `${nama}${inisial}`;
}

/** Rata-rata untuk dibaca orang: 4.3 -> "4,3". Nilainya sama dengan ratingValue. */
export const formatRata = (/** @type {number} */ rata) => Number(rata).toFixed(1).replace('.', ',');

export const cukupPenilaian = (/** @type {Penilaian | null | undefined} */ p) => Boolean(p && Number(p.jumlah) >= AMBANG_RATING_SCHEMA);

/**
 * Baca ringkasan dari D1. null = gagal/tabel belum ada (beranda menyembunyikan bagian ini).
 * @param {D1Database | undefined | null} db
 * @returns {Promise<Penilaian | null>}
 */
export async function muatPenilaianApp(db) {
	if (!db) return null;
	try {
		const [sebaranHasil, komentarHasil] = await Promise.all([
			db
				.prepare(
					`SELECT a.bintang AS bintang, COUNT(*) AS n
					 FROM app_ulasan a JOIN users u ON u.id = a.user_id
					 WHERE a.status = 'tayang' AND u.dihapus_at IS NULL
					 GROUP BY a.bintang`
				)
				.all(),
			db
				.prepare(
					`SELECT a.bintang AS bintang, a.komentar AS komentar, u.username AS username
					 FROM app_ulasan a JOIN users u ON u.id = a.user_id
					 WHERE a.status = 'tayang' AND a.komentar_disetujui = 1
					   AND a.komentar IS NOT NULL AND u.dihapus_at IS NULL
					 ORDER BY a.diubah_pada DESC
					 LIMIT ?`
				)
				.bind(KOMENTAR_BERANDA_MAKS)
				.all()
		]);
		const sebaran = [0, 0, 0, 0, 0];
		let jumlah = 0;
		let total = 0;
		for (const b of sebaranHasil?.results ?? []) {
			const bintang = Number(b.bintang);
			const n = Number(b.n) || 0;
			if (!Number.isInteger(bintang) || bintang < 1 || bintang > 5) continue;
			sebaran[bintang - 1] = n;
			jumlah += n;
			total += bintang * n;
		}
		return {
			rata: jumlah ? Math.round((total / jumlah) * 10) / 10 : 0,
			jumlah,
			sebaran,
			komentar: (komentarHasil?.results ?? []).map((/** @type {any} */ k) => ({
				nama: namaPublik(k.username),
				bintang: Number(k.bintang),
				komentar: String(k.komentar ?? '')
			}))
		};
	} catch (e) {
		console.error('[penilaian-app] gagal memuat:', e);
		return null;
	}
}

/** aggregateRating hanya bila penilai >= AMBANG_RATING_SCHEMA; selain itu null. */
/** @param {Penilaian | null | undefined} p */
export function aggregateRatingUntuk(p) {
	if (!p || !cukupPenilaian(p)) return null;
	return {
		'@type': 'AggregateRating',
		ratingValue: p.rata,
		ratingCount: p.jumlah,
		bestRating: 5,
		worstRating: 1
	};
}

/** Simpul JSON-LD "SantriOnline App" di beranda, dengan aggregateRating bila memenuhi syarat. */
/** @param {Penilaian | null | undefined} p */
export function softwareApplicationLd(p) {
	const rating = aggregateRatingUntuk(p);
	return {
		'@type': 'SoftwareApplication',
		name: 'SantriOnline App',
		url: 'https://app.santrionline.com/',
		applicationCategory: 'EducationalApplication',
		operatingSystem: 'Web',
		inLanguage: 'id-ID',
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
		description: 'Aplikasi pembinaan dan pengelolaan santri untuk TPQ, pondok pesantren, rumah tahfidz, masjid, musholla, dan lembaga Islam.',
		...(rating ? { aggregateRating: rating } : {})
	};
}
