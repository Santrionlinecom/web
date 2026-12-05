// tests/penilaian-app.test.mjs — Penilaian Pengguna di beranda + aggregateRating JSON-LD.
// Aturan: aggregateRating HANYA bila penilai nyata >= AMBANG_RATING_SCHEMA, angkanya sama
// dengan yang tampil, dan D1 gagal -> bagian disembunyikan (beranda tetap tayang).
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
	AMBANG_RATING_SCHEMA,
	aggregateRatingUntuk,
	cukupPenilaian,
	formatRata,
	muatPenilaianApp,
	namaPublik,
	softwareApplicationLd
} from '../src/lib/penilaian-app.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** D1 tiruan: menjawab dua SELECT app_ulasan dari daftar baris { bintang, komentar, disetujui, status, username, dihapus }. */
function d1Ulasan(baris, { gagal = false } = {}) {
	const hidup = () => baris.filter((b) => b.status !== 'tersembunyi' && !b.dihapus);
	return {
		prepare(sql) {
			const st = {
				args: [],
				bind(...a) {
					st.args = a;
					return st;
				},
				async all() {
					if (gagal) throw new Error('D1_ERROR: no such table: app_ulasan');
					if (/GROUP BY a\.bintang/.test(sql)) {
						const peta = new Map();
						for (const b of hidup()) peta.set(b.bintang, (peta.get(b.bintang) ?? 0) + 1);
						return { results: [...peta].map(([bintang, n]) => ({ bintang, n })) };
					}
					if (/komentar_disetujui = 1/.test(sql)) {
						return {
							results: hidup()
								.filter((b) => b.disetujui === 1 && b.komentar)
								.slice(0, st.args[0])
								.map((b) => ({ bintang: b.bintang, komentar: b.komentar, username: b.username }))
						};
					}
					throw new Error(`SQL tak dikenal: ${sql}`);
				}
			};
			return st;
		}
	};
}

const penilai = (nilai) => nilai.map((bintang, i) => ({ bintang, username: `Pengguna${i} Nama`, komentar: null, disetujui: 0 }));

test('ambang aggregateRating adalah 5 penilai', () => {
	assert.equal(AMBANG_RATING_SCHEMA, 5);
});

test('JSON-LD tanpa aggregateRating saat penilai < 5 (termasuk 0 dan data gagal)', async () => {
	for (const nilai of [[], [5], [5, 5, 4, 4]]) {
		const p = await muatPenilaianApp(d1Ulasan(penilai(nilai)));
		assert.equal(p.jumlah, nilai.length);
		assert.equal(cukupPenilaian(p), false);
		assert.equal(aggregateRatingUntuk(p), null);
		const ld = softwareApplicationLd(p);
		assert.equal(ld['@type'], 'SoftwareApplication');
		assert.equal(ld.name, 'SantriOnline App');
		assert.ok(!('aggregateRating' in ld), `tanpa aggregateRating untuk ${nilai.length} penilai`);
	}
	assert.ok(!('aggregateRating' in softwareApplicationLd(null)));
	assert.ok(!('aggregateRating' in softwareApplicationLd(undefined)));
});

test('JSON-LD dengan aggregateRating saat penilai >= 5, angkanya sama dengan yang tampil', async () => {
	const nilai = [5, 5, 4, 4, 3, 5, 2];
	const p = await muatPenilaianApp(d1Ulasan(penilai(nilai)));
	const rata = Math.round((nilai.reduce((a, b) => a + b, 0) / nilai.length) * 10) / 10;
	assert.equal(p.jumlah, 7);
	assert.equal(p.rata, rata);
	assert.deepEqual(p.sebaran, [0, 1, 1, 2, 3]);
	const ld = softwareApplicationLd(p);
	assert.deepEqual(ld.aggregateRating, { '@type': 'AggregateRating', ratingValue: rata, ratingCount: 7, bestRating: 5, worstRating: 1 });
	// Yang tampil: formatRata(p.rata) dan p.jumlah dari objek yang sama.
	assert.equal(formatRata(ld.aggregateRating.ratingValue), formatRata(p.rata));
	assert.equal(Number(formatRata(p.rata).replace(',', '.')), ld.aggregateRating.ratingValue);
	assert.equal(ld.aggregateRating.ratingCount, p.jumlah);

	const tepat = await muatPenilaianApp(d1Ulasan(penilai([4, 4, 4, 4, 5])));
	assert.equal(softwareApplicationLd(tepat).aggregateRating.ratingCount, 5);
	assert.equal(softwareApplicationLd(tepat).aggregateRating.ratingValue, 4.2);
});

test('baris tersembunyi dan akun terhapus tidak dihitung; komentar hanya yang disetujui', async () => {
	const p = await muatPenilaianApp(
		d1Ulasan([
			{ bintang: 5, username: 'Ahmad Fauzi', komentar: 'Membantu ngaji', disetujui: 1 },
			{ bintang: 4, username: 'Siti', komentar: 'Belum ditinjau', disetujui: 0 },
			{ bintang: 1, username: 'Spam', komentar: 'iklan', disetujui: 1, status: 'tersembunyi' },
			{ bintang: 1, username: 'Lama', komentar: null, disetujui: 0, dihapus: true }
		])
	);
	assert.equal(p.jumlah, 2);
	assert.equal(p.rata, 4.5);
	assert.deepEqual(p.komentar, [{ nama: 'Ahmad F.', bintang: 5, komentar: 'Membantu ngaji' }]);
});

test('D1 gagal / tabel belum ada / tanpa D1 -> null (bagian penilaian tidak ditampilkan)', async () => {
	const asli = console.error;
	console.error = () => {};
	try {
		assert.equal(await muatPenilaianApp(d1Ulasan([], { gagal: true })), null);
	} finally {
		console.error = asli;
	}
	assert.equal(await muatPenilaianApp(undefined), null);
});

test('nama publik: nama depan + inisial, tanpa email', () => {
	assert.equal(namaPublik('Ahmad Fauzi'), 'Ahmad F.');
	assert.equal(namaPublik('siti_aminah99'), 'Siti A.');
	assert.equal(namaPublik('x@gmail.com'), 'Pengguna SantriOnline');
	assert.equal(formatRata(4.3), '4,3');
	assert.equal(formatRata(5), '5,0');
});

test('beranda: JSON-LD memakai softwareApplicationLd(data.penilaian), bagian penilaian di bawah sebelum penutup', () => {
	const home = read('src/routes/+page.svelte');
	const server = read('src/routes/+page.server.ts');
	assert.match(home, /softwareApplicationLd\(data\.penilaian\)/);
	assert.doesNotMatch(home, /aggregateRating\s*:/, 'aggregateRating tidak ditulis tangan di halaman');
	assert.doesNotMatch(home, /ratingValue/, 'tanpa angka rating tertulis');
	assert.match(home, /\{#if penilaian\}/, 'bagian disembunyikan bila data gagal dimuat');
	assert.match(home, /Belum ada cukup penilaian/);
	assert.match(home, /href=\{URL_BERI_NILAI\}>Beri nilai di app</);
	const faq = home.indexOf('aria-labelledby="judul-faq"');
	const nilai = home.indexOf('aria-labelledby="judul-penilaian"');
	const penutup = home.indexOf('aria-labelledby="judul-penutup"');
	const rak = home.indexOf('aria-labelledby="judul-rak"');
	assert.ok(rak < faq && faq < nilai && nilai < penutup, 'penilaian di bawah: setelah FAQ, sebelum penutup');
	assert.match(server, /muatPenilaianApp\(db\)/);
});
