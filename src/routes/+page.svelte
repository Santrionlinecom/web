<script lang="ts">
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { SAME_AS_ORGANISASI } from '$lib/seo.js';
	import { URL_BERI_NILAI, cukupPenilaian, formatRata, softwareApplicationLd } from '$lib/penilaian-app.js';
	import { BAHTSUL, angkaBulatBawah, urlBahtsul, urlForum, urlKeputusan, urlLembaga, urlTopik } from '$lib/bahtsul';
	// src/routes/+page.svelte
	// Beranda putih "pemancing" ke app.santrionline.com (rombak Nov 2026): isi mengikuti
	// menu dashboard aplikasi yang sudah live. Tanpa gambar di hero, tanpa JS tambahan;
	// ikon = SVG garis kecil. Rak kitab/buku/aplikasi tetap dari D1 (cache 5 menit).

	let { data } = $props();

	const appBaseUrl = 'https://app.santrionline.com';
	const appRegisterUrl = `${appBaseUrl}/register`;
	const appInstitutionUrl = `${appBaseUrl}/lembaga/tambah`;
	const PELAJARAN_PERTAMA = '/belajar/0/kenapa-belajar-agama-sekarang';

	// Pintu ke produk belajar di aplikasi (Nov 2026): tutor video berbayar per episode + kursus gratis.
	// Semua tautan baru membawa UTM supaya kunjungan dari beranda terbaca di analitik aplikasi.
	const utm = (kampanye: 'tutor-website' | 'kursus') => `utm_source=santrionline&utm_medium=beranda&utm_campaign=${kampanye}`;
	const TUTOR_SERI = `${appBaseUrl}/tutor/website-gratis-tanpa-hosting`;
	const tutorUrl = `${TUTOR_SERI}?${utm('tutor-website')}`;
	const tutorEp1Url = `${TUTOR_SERI}/1?${utm('tutor-website')}`;
	const tutorPoster = 'https://files.santrionline.com/tutor/website-gratis-tanpa-hosting/ep01.jpg';
	const kursusProgrammerUrl = `${appBaseUrl}/kursus/santri-programmer-1-apps-script?${utm('kursus')}`;
	const kursusSemuaUrl = `${appBaseUrl}/kursus?${utm('kursus')}`;

	type Kartu = { slug: string; judul: string; sampul: string | null; harga: string; kategori: string | null; detail: string | null };
	const F = 'https://files.santrionline.com';

	// Daftar pilihan bawaan (dari mockup); dipakai bila katalog D1 tidak termuat.
	const KITAB_PILIHAN: Kartu[] = [
		['safinatun-najah', 'Safinatun Najah', `${F}/kitab-covers/safinatun-najah.png`, 'Fiqih'],
		['aqidatul-awam', "'Aqidatul 'Awam", `${F}/kitab-covers/aqidatul-awam.png`, 'Aqidah'],
		['syamilah-7180', 'Fathul Qarib', `${F}/kitab-sampul/syamilah-7180.jpg`, 'Fiqih'],
		['syamilah-4242', 'Matan Al-Jurumiyah', `${F}/kitab-sampul/syamilah-4242.jpg`, 'Nahwu'],
		['arbain-nawawi', "Arba'in Nawawi", `${F}/kitab-covers/arbain-nawawi.png`, 'Hadits'],
		['syamilah-4718', 'Tafsir Jalalain', `${F}/kitab-sampul/syamilah-4718.jpg`, 'Tafsir'],
		['syamilah-4428', 'Riyadhush Shalihin', `${F}/kitab-sampul/syamilah-4428.jpg`, 'Adab'],
		['syamilah-4619', 'Bidayatul Hidayah', `${F}/kitab-sampul/syamilah-4619.jpg`, 'Tasawuf']
	].map(([slug, judul, sampul, kategori]) => ({ slug, judul, sampul, kategori, harga: 'Gratis', detail: `/katalog/kitab/${slug}` }));

	const BUKU_PILIHAN: Kartu[] = [
		['rumah-di-ujung-pulau', 'Rumah di Ujung Pulau'],
		['sebelum-ada-gerbang', 'Sebelum Ada Gerbang'],
		['kuitansi-di-laci-koperasi', 'Kuitansi di Laci Koperasi'],
		['laut-yang-menagih-janji', 'Laut yang Menagih Janji'],
		['surat-tanpa-nama', 'Surat Tanpa Nama'],
		['wasiat-di-balik-gerbang', 'Wasiat di Balik Gerbang'],
		['raka-dan-laptop-kedua', 'Raka dan Laptop Kedua'],
		['kunci-yang-dijual-nabil', 'Kunci yang Dijual Nabil']
	].map(([slug, judul]) => ({
		slug,
		judul,
		sampul: `${F}/buku/covers/2x5yy1kcyjm194x/${slug}.jpg`,
		kategori: 'Novel',
		harga: '10 bab gratis',
		detail: `/katalog/buku/${slug}`
	}));

	const PRODUK_PILIHAN: Kartu[] = [
		['santriprint', 'SantriPrint', `${F}/digital-products/santriprint/santriprint-pro-cover-1.4.0.jpg`],
		['maly', 'Maly', `${F}/digital-products/maly/maly-cover.png`],
		['rekam', 'Rekam', `${F}/digital-products/rekam/rekam-cover.png`],
		['fokus', 'Fokus', `${F}/digital-products/fokus/fokus-cover.png`]
	].map(([slug, judul, sampul]) => ({ slug, judul, sampul, kategori: 'Aplikasi', harga: 'Gratis, ada versi Pro', detail: `/katalog/produk/${slug}` }));

	/** Pilihan bawaan dulu (diperbarui dengan data D1 bila slug-nya ada), lalu sisa data D1 sampai `maks`. */
	function gabung(pilihan: Kartu[], dinamis: Kartu[], maks: number): Kartu[] {
		dinamis = dinamis.filter((d) => d.detail);
		if (!dinamis.length) return pilihan.slice(0, maks);
		const peta = new Map(dinamis.map((d) => [d.slug, d]));
		const hasil = pilihan.map((p) => ({ ...p, ...(peta.get(p.slug) ?? {}), sampul: peta.get(p.slug)?.sampul ?? p.sampul }));
		const ada = new Set(hasil.map((h) => h.slug));
		for (const d of dinamis) {
			if (hasil.length >= maks) break;
			if (ada.has(d.slug) || !d.detail) continue;
			ada.add(d.slug);
			hasil.push(d);
		}
		return hasil;
	}

	const kitab = $derived(gabung(KITAB_PILIHAN, data.kitab ?? [], 8));
	// Hanya item yang punya halaman detail publik; kosong -> daftar pilihan bawaan.
	const adaDetail = (d: Kartu[] | undefined) => (d ?? []).filter((x) => x.detail);
	const buku = $derived(adaDetail(data.buku).length ? adaDetail(data.buku).slice(0, 8) : BUKU_PILIHAN);
	const produk = $derived(adaDetail(data.produk).length ? adaDetail(data.produk).slice(0, 8) : PRODUK_PILIHAN);
	// Angka hanya ditampilkan bila benar-benar terbaca dari D1; tanpa angka cadangan.
	const jumlahKitab = $derived(data.jumlahKitab > 0 ? data.jumlahKitab : 0);
	const labelBuku = (b: Kartu) => `${b.kategori ?? 'Novel'} · ${b.harga.split(' · ')[0]}`;
	const labelProduk = (p: Kartu) => (p.harga === 'Gratis' ? 'Aplikasi · Gratis' : `Aplikasi · ${p.harga}`);

	// Ikon garis 24x24 (stroke), digambar langsung tanpa berkas tambahan.
	const IK = {
		buku: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 1 4 16.5v-11ZM4 16.5A2.5 2.5 0 0 1 6.5 14H20M8 7h8',
		cari: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4M8 11h6',
		mushaf: 'M12 6.25v13m0-13C10.2 4.8 7.7 4 5 4v13c2.7 0 5.2.8 7 2.25m0-13C13.8 4.8 16.3 4 19 4v13c-2.7 0-5.2.8-7 2.25',
		kelas: 'M3 9l9-5 9 5-9 5-9-5Zm4 2.3V16c0 1.1 2.2 3 5 3s5-1.9 5-3v-4.7',
		video: 'M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm12 4 5-3v10l-5-3',
		mik: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-6 8a6 6 0 0 0 12 0M12 17v4M8 21h8',
		mimbar: 'M4 8h16l-2.5 5h-11L4 8Zm8 5v7m-4 0h8M9 8V5h6v3',
		halaman: 'M9 3h8l3 3v12H9V3Zm8 0v3h3M5 7v14h11M12 10h5M12 13.5h5',
		balok: 'M4 13h7v7H4v-7Zm9 0h7v7h-7v-7ZM8.5 4h7v7h-7V4Z',
		bulan: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z',
		bintang8: 'M5.5 5.5h13v13h-13v-13ZM12 2.8l9.2 9.2-9.2 9.2L2.8 12 12 2.8Z',
		tanya: 'M4 5h16v11H9l-5 4V5Zm5.5 3.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 14h.01',
		jejak: 'M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-14a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16',
		kubus: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9m0-9L4 7.5',
		toko: 'M4 8h16l-1.2 11.1a1 1 0 0 1-1 .9H6.2a1 1 0 0 1-1-.9L4 8Zm4 0V6a4 4 0 0 1 8 0v2',
		hati: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
		cek: 'M5 12l5 5L20 7',
		alat: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8V20h3.2l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.5-.5-.5-2.5 2.5-2.5Z',
		orang: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0 0-6m2 15h3a5 5 0 0 0-4-4.9',
		bintang: 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z',
		kalender: 'M7 3v4M17 3v4M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3 9 2 2 4-4',
		daftar: 'M9 5h10M9 12h10M9 19h10M4.5 5h.01M4.5 12h.01M4.5 19h.01',
		rapor: 'M6 3h9l4 4v14H6V3Zm9 0v4h4M9 12h7M9 16h5',
		dompet: 'M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7Zm0 0 1-3h11l1 3m-2 6h2',
		panah: 'M5 12h14m-6-6 6 6-6 6',
		kode: 'M8 8l-4 4 4 4m8-8 4 4-4 4M14 5l-4 14',
		putar: 'M8 5.5v13l10-6.5-10-6.5Z'
	};

	// Enam pilar pembinaan, masing-masing menunjuk ke bagian yang sudah ada.
	const PILAR = [
		{ judul: 'Aqidah', isi: "Mengenal Allah dan Rasul-Nya dari dasar, berpegang pada aqidah Aswaja.", href: '/belajar', label: 'Fondasi Muslim', ikon: IK.hati },
		{ judul: 'Adab', isi: 'Video pendek tentang adab menuntut ilmu, berteman, dan berkeluarga.', href: `${appBaseUrl}/video`, label: 'Video', ikon: IK.bintang },
		{ judul: 'Kebiasaan', isi: 'Misi harian yang kecil dan rutin, supaya ilmu menjadi amal sehari-hari.', href: `${appBaseUrl}/habit`, label: 'Misi harian', ikon: IK.kalender },
		{ judul: 'Ilmu', isi: "Kitab pesantren berharakat yang bisa dibaca dan dicari isinya, fiqih madzhab Syafi'i.", href: `${appBaseUrl}/kitab`, label: 'Perpustakaan Kitab', ikon: IK.buku },
		{ judul: 'Keterampilan', isi: 'Les ngaji, bahasa Arab, dan pelajaran sekolah, daring atau tatap muka.', href: `${appBaseUrl}/les`, label: 'Les', ikon: IK.alat },
		{ judul: 'Komunitas', isi: 'Belajar bersama lembaga: halaqah, setoran hafalan, dan pengumuman.', href: '/lembaga', label: 'Untuk Lembaga', ikon: IK.orang }
	];

	// Isi aplikasi, dikelompokkan seperti halaman /fitur di aplikasi (app: src/lib/fitur-katalog.ts).
	// Dicek ke app.santrionline.com 11 Des 2026: setiap tautan 200 untuk tamu (kecuali yang ditandai perlu masuk).
	// Al-Qur'an & ibadah di depan; fitur bergerbang "sahkan" yang belum disahkan (mis. Kalkulator Zakat) tidak ditampilkan.
	type Fitur = { judul: string; isi: string; href: string; cta: string; ikon: string; bidang?: string[]; lencana?: string };
	type GrupFitur = { id: string; judul: string; ringkas: string; kartu: Fitur[] };
	const GRUP_FITUR = $derived<GrupFitur[]>([
		{
			id: 'quran',
			judul: "Al-Qur'an dan ibadah",
			ringkas: 'Bacaan harian dengan teks Arab, latin, arti, dan rujukan kitabnya. Bisa dibuka tanpa daftar.',
			kartu: [
				{
					judul: "Al-Qur'an per Surat",
					isi: '114 surat dengan teks Arab, latin, terjemah, dan tafsir ringkas per ayat.',
					href: `${appBaseUrl}/al-quran`,
					cta: "Baca Al-Qur'an",
					ikon: IK.mushaf
				},
				{
					judul: 'Cari Ayat dengan Suara',
					isi: 'Lupa nama suratnya? Ketuk ikon mikrofon lalu bacakan potongan ayat. Ayat yang paling mirip langsung muncul, dan bisa juga diketik.',
					href: `${appBaseUrl}/al-quran`,
					cta: 'Coba cari dengan suara',
					ikon: IK.mik,
					lencana: 'Baru'
				},
				{
					judul: 'Mushaf per Halaman',
					isi: "Baca Al-Qur'an seperti mushaf cetak, halaman demi halaman, per juz.",
					href: `${appBaseUrl}/kitab/quran`,
					cta: 'Buka mushaf',
					ikon: IK.halaman
				},
				{
					judul: 'Susun Ayat',
					isi: 'Permainan hafalan 30 juz: susun ayat kata demi kata di tiap halaman mushaf dan kumpulkan bintang. Masuk dengan akun gratis untuk bermain.',
					href: `${appBaseUrl}/al-quran/susun-ayat`,
					cta: 'Main Susun Ayat',
					ikon: IK.balok,
					lencana: 'Baru'
				},
				{
					judul: 'Doa, Niat, dan Tata Cara Ibadah',
					isi: "Doa harian, niat sholat dan puasa, sholawat, istighotsah, doa khatmil Qur'an, sampai tata cara wudhu dan sholat, dengan rujukan kitab.",
					href: `${appBaseUrl}/ibadah`,
					cta: 'Buka bacaan ibadah',
					ikon: IK.bulan
				},
				{
					judul: 'Asmaul Husna',
					isi: "99 nama Allah dengan makna dan teladannya dari al-Maqshad al-Asna karya Imam al-Ghazali, beserta bacaan wiridnya.",
					href: `${appBaseUrl}/asmaul-husna`,
					cta: 'Baca Asmaul Husna',
					ikon: IK.bintang8
				}
			]
		},
		{
			id: 'kitab',
			judul: 'Kitab dan ilmu',
			ringkas: 'Perpustakaan kitab pesantren dan jawaban yang selalu menunjukkan kutipan kitabnya.',
			kartu: [
				{
					judul: 'Perpustakaan Kitab',
					isi: `${jumlahKitab ? `${jumlahKitab} kitab` : 'Kitab pesantren'} berharakat dari fiqih sampai sirah. Tiap kitab mencantumkan madzhab penulisnya.`,
					href: `${appBaseUrl}/kitab`,
					cta: 'Buka perpustakaan',
					ikon: IK.buku,
					bidang: ["Al-Qur'an & Tafsir", 'Aqidah', 'Fiqih', 'Hadits', 'Adab & Tasawuf', 'Nahwu & Sharaf', 'Ushul', 'Sirah']
				},
				{
					judul: 'Cari Isi Kitab',
					isi: 'Tanyakan perkara agama. Jawabannya menunjuk ke halaman kitab rujukan, jadi bisa kamu baca sendiri.',
					href: `${appBaseUrl}/tanya`,
					cta: 'Masuk lalu bertanya',
					ikon: IK.cari
				},
				{
					judul: 'Tanya Jawab Kitab',
					isi: 'Kumpulan pertanyaan santri yang sudah dijawab dari kitab ulama. Bisa dibaca siapa saja.',
					href: `${appBaseUrl}/tanya-kitab`,
					cta: 'Baca tanya jawab',
					ikon: IK.tanya
				},
				{
					judul: 'Susun Khutbah',
					isi: 'Menyusun naskah khutbah Jumat dari kutipan kitab, lengkap dengan teks Arab rukun khutbah. Bisa diunduh untuk dicetak.',
					href: `${appBaseUrl}/fitur/khutbah`,
					cta: 'Coba susun khutbah',
					ikon: IK.mimbar
				}
			]
		},
		{
			id: 'belajar',
			judul: 'Belajar dan teladan',
			ringkas: 'Kursus, video, kisah para nabi dan ulama, serta latihan ibadah untuk santri dan keluarga.',
			kartu: [
				{
					judul: 'Kursus Gratis',
					isi: "Dasar Fiqih Safinatun Najah dengan matan dan makna per kata, Fondasi Aqidah Aswaja, Tahsin dan Tajwid, serta Adab Santri. Cukup masuk dengan akun.",
					href: `${appBaseUrl}/kursus`,
					cta: 'Lihat kursus',
					ikon: IK.kelas
				},
				{
					judul: 'Video Kajian',
					isi: 'Kajian fiqih praktis seperti seri Safinatun Najah, adab menuntut ilmu, dan kisah santri dalam video pendek.',
					href: `${appBaseUrl}/video`,
					cta: 'Tonton video',
					ikon: IK.video
				},
				{
					judul: 'Kisah Nabi dan Tokoh Islam',
					isi: "25 nabi dan rasul, para sahabat, ulama, dan Walisongo, dengan dalil dan pelajaran adabnya.",
					href: `${appBaseUrl}/nabi`,
					cta: 'Baca kisahnya',
					ikon: IK.jejak
				},
				{
					judul: 'Simulasi Ibadah 3D',
					isi: 'Latihan manasik haji, umroh, dan wudhu langkah demi langkah dalam simulasi.',
					href: `${appBaseUrl}/simulasi`,
					cta: 'Coba simulasi',
					ikon: IK.kubus
				}
			]
		}
	]);
	const FITUR = $derived(GRUP_FITUR.flatMap((g) => g.kartu));
	// Pratinjau di hero: lima pintu keislaman paling sering dicari.
	const PRATINJAU = ["Al-Qur'an per Surat", 'Cari Ayat dengan Suara', 'Perpustakaan Kitab', 'Cari Isi Kitab', 'Doa, Niat, dan Tata Cara Ibadah'];
	const FITUR_PRATINJAU = $derived(PRATINJAU.map((j) => FITUR.find((f) => f.judul === j)).filter((f): f is Fitur => Boolean(f)));

	const LEMBAGA = [
		{ judul: 'Data santri & presensi', isi: 'Catat hadir, izin, sakit, atau alpa setiap hari.', ikon: IK.daftar },
		{ judul: 'Kurikulum kitab', isi: 'Pilih kitab dari perpustakaan untuk tiap kelas. Daftarnya tampil di profil publik lembaga.', ikon: IK.buku },
		{ judul: 'Halaqah & setoran hafalan', isi: 'Kelola halaqah, terima setoran, dan pantau progres hafalan.', ikon: IK.mushaf },
		{ judul: 'Rapor & wali santri', isi: 'Rapor santri yang bisa dipantau langsung oleh walinya.', ikon: IK.rapor },
		{ judul: 'Jadwal & pengumuman', isi: 'Jadwal kegiatan dan kabar lembaga dalam satu tempat.', ikon: IK.kalender },
		{ judul: 'Kas lembaga', isi: 'Catatan keuangan sederhana untuk pondok, TPQ, masjid, dan musholla.', ikon: IK.dompet }
	];

	const TAHAP = $derived([
		{ n: '00', judul: 'Tipe Santri', isi: 'Tes 3 menit tanpa daftar: kenali cara belajarmu dan titik mulainya.' },
		{ n: '01', judul: 'Fondasi Muslim', isi: `24 pelajaran berurutan: aqidah dasar, thaharah, shalat, puasa, adab.${data.pelajaranTerbit ? ` ${data.pelajaranTerbit} pelajaran pertama sudah bisa dibaca.` : ''}` },
		{ n: '02', judul: 'Ngaji Kitab Dasar', isi: "Safinatun Najah, 'Aqidatul 'Awam, dan Jurumiyah per bab." },
		{ n: '03', judul: 'Hafalan Matan', isi: 'Menghafal matan pendek bait demi bait, dengan setoran.' },
		{ n: '04', judul: 'Kajian Lanjut', isi: 'Fathul Qarib, Bidayatul Hidayah, sirah, dan Cari Isi Kitab.' }
	]);

	const faqs = [
		{
			question: 'Saya benar-benar mulai dari nol. Apakah cocok?',
			answer: 'Cocok. Level 01 disusun untuk yang baru mulai: dari rukun Islam, wudhu, sampai shalat. Tidak ada istilah yang dipakai tanpa dijelaskan.'
		},
		{
			question: 'Apakah harus daftar dulu?',
			answer: 'Tidak. Tes Tipe Santri dan pelajaran pertama bisa dibuka tanpa akun. Akun gratis di app.santrionline.com dipakai untuk menyimpan progres dan membuka pelajaran berikutnya.'
		},
		{
			question: 'Apa saja isi aplikasi SantriOnline?',
			answer: "Di app.santrionline.com ada Al-Qur'an per surat dan mushaf per halaman, Cari Ayat dengan Suara (bacakan potongan ayat, suratnya ketemu), permainan hafalan Susun Ayat, doa dan tata cara ibadah, Asmaul Husna, Perpustakaan Kitab yang bisa dibaca dan dicari isinya, Cari Isi Kitab dengan rujukan halaman, arsip Hasil Bahtsul Masail, Susun Khutbah, kursus gratis, video kajian, kisah nabi dan tokoh Islam, serta simulasi ibadah. Lembaga juga bisa mengelola data santri, presensi, kurikulum kitab, halaqah, setoran hafalan, dan rapor."
		},
		{
			question: 'Apakah belajar di SantriOnline berbayar?',
			answer: 'Tidak. Belajar di SantriOnline gratis, tidak dipungut biaya: Tes Tipe Santri, Fondasi Muslim, Ngaji Kitab Dasar, Hafalan Matan, sampai Kajian Lanjut. Yang berbayar hanya beberapa aplikasi pendukung, misalnya versi Pro SantriPrint, dan episode lanjutan tutor video Website Gratis Tanpa Hosting (episode 1 dan 2 tetap gratis).'
		},
		{
			question: 'Siapa yang memeriksa materinya?',
			answer: 'Setiap pelajaran ditulis dengan dalil bernomor, lalu diperiksa ustadz sebelum terbit. Selama belum diperiksa, pelajaran diberi tanda draf dan belum kami sebarkan.'
		},
		{
			question: 'Apakah belajar online bisa menggantikan guru?',
			answer: "Tidak. SantriOnline membantu kamu memulai dan mengulang. Ilmu agama tetap perlu diambil dari guru yang jelas sanadnya, terutama untuk bacaan Al-Qur'an, praktik ibadah, dan masalah yang rumit."
		},
		{
			question: 'Lembaga saya ingin memakai SantriOnline. Bagaimana?',
			answer: 'Pondok pesantren, TPQ, dan rumah tahfidz bisa memakai aplikasi gratis kami: Aplikasi Pondok Pesantren, Raport TPQ, dan Aplikasi Hafalan Quran. Daftarkan lembaga di app.santrionline.com atau baca dulu halaman Untuk Lembaga.'
		}
	];

	// Penilaian Pengguna: angka di halaman dan di JSON-LD dari objek yang sama.
	const penilaian = $derived(data.penilaian ?? null);
	const penilaianCukup = $derived(cukupPenilaian(penilaian));
	const persenBintang = $derived(penilaian ? Math.max(0, Math.min(100, (penilaian.rata / 5) * 100)) : 0);
	const bintangTeks = (n: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));

	const structuredData = $derived({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': 'https://santrionline.com/#organization',
				name: 'SantriOnline',
				alternateName: ['Santri Online', 'Santri Online Indonesia'],
				url: 'https://santrionline.com/',
				logo: 'https://santrionline.com/logo-santrionline.png',
				description: 'Tempat belajar Islam bertahap dari nol, gratis tanpa biaya, dan platform digital gratis untuk pondok pesantren, TPQ, dan rumah tahfidz di Indonesia.',
				areaServed: { '@type': 'Country', name: 'Indonesia' },
				address: {
					'@type': 'PostalAddress',
					streetAddress: 'Jl. Welirang No. 25A, RT 06 RW 02, Pendem, Junrejo',
					addressLocality: 'Batu',
					addressRegion: 'Jawa Timur',
					postalCode: '65324',
					addressCountry: 'ID'
				},
				// Satu sumber profil resmi yang sudah diverifikasi: $lib/seo.js
				sameAs: SAME_AS_ORGANISASI,
				knowsAbout: ['Pendidikan Islam', 'Aqidah Aswaja', 'Fiqih madzhab Syafi\'i', 'Bahtsul Masail', 'Pembinaan adab', 'Manajemen santri', 'TPQ', 'Pondok pesantren', 'Rumah tahfidz'],
				founder: {
					'@type': 'Person',
					'@id': 'https://masyogik.santrionline.com/#person',
					name: 'Yogik Pratama Aprilian',
					url: 'https://masyogik.santrionline.com/',
					sameAs: ['https://www.linkedin.com/in/yogik-pratama/', 'https://about.me/yogikpratama']
				}
			},
			{
				'@type': 'WebSite',
				'@id': 'https://santrionline.com/#website',
				url: 'https://santrionline.com/',
				name: 'SantriOnline',
				alternateName: 'Santri Online',
				inLanguage: 'id-ID',
				publisher: { '@id': 'https://santrionline.com/#organization' }
			},
			// aggregateRating hanya bila penilai nyata >= AMBANG_RATING_SCHEMA ($lib/penilaian-app.js).
			softwareApplicationLd(data.penilaian),
			{
				// Arsip Hasil Bahtsul Masail di aplikasi (data: src/lib/data/bahtsul.json, scripts/sync-bahtsul.mjs).
				'@type': 'ItemList',
				'@id': 'https://santrionline.com/#bahtsul-masail',
				name: 'Hasil Bahtsul Masail di SantriOnline',
				description: `Kumpulan hasil keputusan bahtsul masail Muktamar NU, Munas Alim Ulama, LBM NU/PWNU, dan pesantren (${angkaBulatBawah(BAHTSUL.total)} keputusan), dibaca di aplikasi SantriOnline.`,
				url: urlBahtsul('', 'beranda').split('?')[0],
				numberOfItems: BAHTSUL.lembaga.length + 1,
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Bahtsul Masail: arti, sejarah, metode, dan kumpulan hasil keputusan', url: urlBahtsul('', 'beranda').split('?')[0] },
					...BAHTSUL.lembaga.map((l, i) => ({
						'@type': 'ListItem',
						position: i + 2,
						name: `Hasil Bahtsul Masail ${l.nama}`,
						url: urlLembaga(l.slug, 'beranda').split('?')[0]
					}))
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((faq) => ({
					'@type': 'Question',
					name: faq.question,
					acceptedAnswer: { '@type': 'Answer', text: faq.answer }
				}))
			}
		]
	});
</script>

<svelte:head>
	<title>SantriOnline | Belajar Islam dari Nol & Aplikasi Pesantren, TPQ Gratis</title>
	<meta
		name="description"
		content="Belajar Islam dari nol, gratis: bacaan berdalil, Al-Qur'an dengan cari ayat lewat suara, dan kitab pesantren. Plus aplikasi gratis untuk pondok dan TPQ."
	/>
	<meta name="keywords" content="belajar islam dari nol, belajar agama islam online gratis, tes tipe santri, santri online, aplikasi pondok pesantren gratis, aplikasi keuangan pondok pesantren gratis, aplikasi TPQ, aplikasi tahfidz, aplikasi raport madrasah diniyah, kitab kuning digital, hasil bahtsul masail NU" />
	<meta name="author" content="SantriOnline" />
	<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content="https://santrionline.com/" />
	<meta property="og:title" content="SantriOnline | Belajar Islam dari Nol & Aplikasi Pesantren, TPQ Gratis" />
	<meta property="og:description" content="Belajar Islam bertahap dari nol, gratis: video singkat, bacaan berdalil, kuis. Plus aplikasi gratis untuk pondok, TPQ, dan rumah tahfidz." />
	<MetaGambar src={ogWeb('/')} alt={'SantriOnline, belajar Islam dari nol dan aplikasi pesantren gratis'} />
	<meta name="twitter:title" content="SantriOnline | Belajar Islam dari Nol" />
	<meta name="twitter:description" content="Belajar Islam bertahap dari nol secara gratis, plus aplikasi gratis untuk pondok pesantren dan TPQ." />
	<link rel="canonical" href="https://santrionline.com/" />
	<link rel="alternate" hreflang="id-ID" href="https://santrionline.com/" />
	<link rel="alternate" hreflang="x-default" href="https://santrionline.com/" />
	<meta name="language" content="id-ID" />
	<meta name="geo.region" content="ID" />
	<meta name="geo.placename" content="Indonesia" />
	<JsonLd data={structuredData} />
</svelte:head>

<div class="bh">
	<section class="hero" aria-labelledby="judul-beranda">
		<div class="wrap hero-g">
			<div class="hero-teks">
				<p class="pil"><span class="titik" aria-hidden="true"></span>Pembinaan generasi muslim · gratis</p>
				<h1 id="judul-beranda">Belajar Islam dari nol sampai paham</h1>
				<p class="sub">
					Mulai dari satu pelajaran tentang dasar agama. Tonton atau baca materinya, coba kuis, lalu pilih satu amalan untuk hari ini. Tanpa perlu mendaftar.
				</p>
				<div class="ctas">
					<a class="tb tb-utama" href={PELAJARAN_PERTAMA}>Mulai belajar gratis <svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.panah} /></svg></a>
					<a class="tb tb-garis" href="/lembaga">Untuk pengajar dan pengurus</a>
				</div>
				<nav class="coba" aria-label="Pilihan belajar dan akun">
					<a href="{appBaseUrl}/kursus/nahwu-shorof-dari-nol#pemutar">Coba Nahwu Shorof dari Nol</a>
					<a href={appRegisterUrl}>Daftar gratis</a>
					<a href="{appBaseUrl}/auth">Masuk</a>
				</nav>
				<ul class="trust">
					<li><svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.cek} /></svg>Gratis, tanpa iklan</li>
					<li><svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.cek} /></svg>Aqidah Aswaja, fiqih madzhab Syafi'i</li>
					{#if jumlahKitab}<li><svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.cek} /></svg>{jumlahKitab} kitab di perpustakaan</li>{/if}
				</ul>
			</div>

			<div class="pratinjau" aria-label="Isi aplikasi SantriOnline">
				<div class="pr-atas">
					<span class="pr-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={IK.mushaf} /></svg></span>
					<div><b>Aplikasi SantriOnline</b><span>Yang bisa kamu buka hari ini</span></div>
				</div>
				<ul class="pr-daftar">
					{#each FITUR_PRATINJAU as f (f.judul)}
						<li>
							<a href={f.href}>
								<span class="pr-ik"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={f.ikon} /></svg></span>
								<span class="pr-teks"><b>{f.judul}</b><small>{f.cta}</small></span>
								<svg class="pr-panah" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.panah} /></svg>
							</a>
						</li>
					{/each}
				</ul>
				<a class="pr-semua" href="#isi-aplikasi">Lihat semua isi aplikasi</a>
			</div>
		</div>
	</section>

	<section class="garis-atas" aria-labelledby="judul-pilar">
		<div class="wrap">
			<p class="kicker">Enam pilar pembinaan</p>
			<h2 id="judul-pilar" class="h2">Bukan sekadar tahu, tapi tumbuh</h2>
			<p class="lead">SantriOnline membina muslim muda dari enam sisi. Setiap pilar punya tempatnya sendiri di aplikasi.</p>
			<ul class="kisi kisi-3">
				{#each PILAR as p (p.judul)}
					<li class="kartu pilar">
						<div class="pilar-kepala">
							<span class="ik-kotak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={p.ikon} /></svg></span>
							<h3>{p.judul}</h3>
						</div>
						<p>{p.isi}</p>
						<a class="tautan" href={p.href}>{p.label} <span aria-hidden="true">&rarr;</span></a>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<section id="isi-aplikasi" class="latar-abu" aria-labelledby="judul-fitur">
		<div class="wrap">
			<p class="kicker">Isi aplikasi</p>
			<h2 id="judul-fitur" class="h2">Semua isi aplikasi, siap dibuka</h2>
			<p class="lead">Daftar sekali dengan akun gratis, lalu semua fitur ini ada di satu tempat. Banyak yang bisa langsung dibuka tanpa masuk.</p>
			{#each GRUP_FITUR as g (g.id)}
				<div class="grup-fitur" id="fitur-{g.id}">
					<h3 class="grup-judul">{g.judul}</h3>
					<p class="grup-ringkas">{g.ringkas}</p>
					<ul class="kisi kisi-fitur" class:kisi-fitur-4={g.kartu.length === 4}>
						{#each g.kartu as f (f.judul)}
							<li class="kartu fitur">
								<span class="ik-kotak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={f.ikon} /></svg></span>
								<div class="fitur-isi">
									<h4>{f.judul}{#if f.lencana}<span class="lencana">{f.lencana}</span>{/if}</h4>
									<p>{f.isi}</p>
									{#if f.bidang}<p class="bidang">{#each f.bidang as b (b)}<span>{b}</span>{/each}</p>{/if}
									<a class="tautan" href={f.href}>{f.cta} <span aria-hidden="true">&rarr;</span></a>
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
			<p class="fitur-semua"><a class="tb tb-garis" href="{appBaseUrl}/fitur">Lihat semua fitur di aplikasi <svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.panah} /></svg></a></p>
		</div>
	</section>

	<section aria-labelledby="judul-mulai">
		<div class="wrap mulai-g">
			<div>
				<p class="kicker">Mulai dari nol</p>
				<h2 id="judul-mulai" class="h2">Jalur belajar yang berurutan</h2>
				<p class="lead">Tidak ada lompatan. Kenali dirimu, pelajari dasar, lalu naik ke kitab-kitab yang biasa dikaji di pesantren. Semua tahap gratis. <a class="tautan-sisip" href="/belajar">Lihat daftar pelajaran</a></p>
				<blockquote class="dalil">
					<p class="ar" lang="ar" dir="rtl">مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ</p>
					<p class="tr">"Barang siapa menempuh jalan untuk mencari ilmu, Allah mudahkan baginya jalan menuju surga."</p>
					<cite>HR. Muslim no. 2699</cite>
				</blockquote>
			</div>
			<ol class="tahap">
				{#each TAHAP as t (t.n)}
					<li class="kartu">
						<span class="no">{t.n}</span>
						<div>
							<h3>{t.judul}</h3>
							<p>{t.isi}</p>
						</div>
					</li>
				{/each}
				<li class="tahap-cta">
					<a class="tb tb-utama" href={PELAJARAN_PERTAMA}>Buka pelajaran pertama</a>
					<a class="tb tb-garis" href="/tipe-santri">Cek Tipe Santri</a>
				</li>
			</ol>
		</div>
	</section>

	<!-- Hasil Bahtsul Masail: pintu ke arsip di aplikasi (tautan langsung ber-UTM, tanpa halaman cermin di web).
	     Hanya judul dan nama forum apa adanya dari data; tidak ada teks hukum baru di sini. -->
	<section id="bahtsul-masail" class="garis-atas" aria-labelledby="judul-bahtsul">
		<div class="wrap">
			<p class="kicker">Hasil Bahtsul Masail</p>
			<h2 id="judul-bahtsul" class="h2">Kumpulan hasil bahtsul masail NU dan pesantren</h2>
			<p class="lead">
				Bahtsul masail adalah forum musyawarah para kiai dan santri untuk membahas persoalan yang belum jelas hukumnya, dengan rujukan kitab
				mu'tabar. Di aplikasi SantriOnline tersimpan {angkaBulatBawah(BAHTSUL.total)} hasil keputusan dari {angkaBulatBawah(BAHTSUL.totalForum)} forum:
				Muktamar NU dan Munas Alim Ulama, keputusan LBM NU dan PWNU, sampai bahtsul masail pesantren seperti Lirboyo, Sidogiri, dan FMPP. Setiap
				rumusan ditampilkan apa adanya beserta rujukan kitab yang tercantum di dalamnya.
			</p>
			<div class="bm-g">
				<div class="kartu bm-kol">
					<h3>Telusuri per lembaga</h3>
					<ul class="bm-lembaga">
						{#each BAHTSUL.lembaga as l (l.slug)}
							<li>
								<a href={urlLembaga(l.slug, 'beranda')}>
									<b>Hasil Bahtsul Masail {l.nama}</b>
									<span>{l.keputusan} keputusan · {l.forum} forum{l.tahun ? ` · ${l.tahun}` : ''}</span>
								</a>
							</li>
						{/each}
					</ul>
					<h3>Topik populer</h3>
					<p class="bm-topik">
						{#each BAHTSUL.topik as t (t.slug)}<a href={urlTopik(t.slug, 'beranda')}>{t.nama}</a>{/each}
					</p>
				</div>
				<div class="kartu bm-kol">
					<h3>Keputusan terbaru</h3>
					<ul class="bm-terbaru">
						{#each BAHTSUL.terbaru as k (k.slug)}
							<li>
								<a class="bm-judul" href={urlKeputusan(k.slug, 'beranda')}>{k.judul}</a>
								{#if k.forum}<a class="bm-forum" href={urlForum(k.forumSlug, 'beranda')}>{k.forum}</a>{/if}
							</li>
						{/each}
					</ul>
				</div>
			</div>
			<p class="bm-aksi">
				<a class="tb tb-utama" href={urlBahtsul('', 'beranda')}>Buka arsip hasil bahtsul masail <svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.panah} /></svg></a>
				<span>Bisa dibaca tanpa daftar.</span>
			</p>
		</div>
	</section>

	<section class="latar-abu" aria-labelledby="judul-lembaga">
		<div class="wrap">
			<div class="lembaga-kepala">
				<div>
					<p class="kicker">Untuk lembaga</p>
					<h2 id="judul-lembaga" class="h2">TPQ, pondok, dan rumah tahfidz dalam satu aplikasi</h2>
					<p class="lead">Pengurus dan ustadz mencatat kegiatan harian, santri dan wali melihat perkembangannya. Gratis untuk lembaga.</p>
				</div>
				<a class="tb tb-utama" href={appInstitutionUrl}>Daftar mandiri di aplikasi</a>
			</div>
			<ul class="kisi kisi-3">
				{#each LEMBAGA as l (l.judul)}
					<li class="kartu lembaga">
						<span class="ik-kotak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={l.ikon} /></svg></span>
						<div><h3>{l.judul}</h3><p>{l.isi}</p></div>
					</li>
				{/each}
			</ul>
			<p class="tautan-baris">
				Pelajari lebih dulu:
				<a href="/aplikasi-pondok-pesantren">Aplikasi Pondok Pesantren</a>
				<a href="/aplikasi-raport-tpq">Raport TPQ</a>
				<a href="/aplikasi-hafalan-quran">Aplikasi Hafalan Quran</a>
				<a href="/lembaga">Untuk Lembaga</a>
			</p>
		</div>
	</section>

	<section id="rak" aria-labelledby="judul-rak">
		<div class="wrap">
			<p class="kicker">Rak kitab &amp; buku</p>
			<h2 id="judul-rak" class="h2">Perpustakaan yang bisa langsung dibaca</h2>
			<p class="lead">{jumlahKitab ? `${jumlahKitab} kitab pesantren` : 'Kitab pesantren'} dari fiqih sampai tafsir, novel religi keluarga, dan aplikasi buatan SantriOnline.</p>

			<div class="rakhead"><h3>Kitab pilihan</h3><a href="/katalog/kitab">{jumlahKitab ? `Lihat ${jumlahKitab} kitab` : 'Lihat semua kitab'} <span aria-hidden="true">&rarr;</span></a></div>
			<div class="rak">
				{#each kitab as k (k.slug)}
					<a class="bk" href={k.detail ?? `/katalog/kitab/${k.slug}`}>
						{#if k.sampul}<img src={k.sampul} alt="Sampul {k.judul}" width="128" height="192" loading="lazy" decoding="async" />{:else}<span class="ph" aria-hidden="true">{k.judul}</span>{/if}
						<b>{k.judul}</b><span>{k.kategori ?? 'Kitab'} · Gratis baca</span>
					</a>
				{/each}
			</div>

			<div class="rakhead"><h3>Novel SantriOnline</h3><a href="/katalog/buku">Semua buku <span aria-hidden="true">&rarr;</span></a></div>
			<div class="rak">
				{#each buku as b (b.slug)}
					<a class="bk" href={b.detail ?? `/katalog/buku/${b.slug}`}>
						{#if b.sampul}<img src={b.sampul} alt="Sampul {b.judul}" width="128" height="192" loading="lazy" decoding="async" />{:else}<span class="ph" aria-hidden="true">{b.judul}</span>{/if}
						<b>{b.judul}</b><span>{labelBuku(b)}</span>
					</a>
				{/each}
			</div>

			<div class="rakhead"><h3>Aplikasi</h3><a href="/katalog/produk">Semua aplikasi <span aria-hidden="true">&rarr;</span></a></div>
			<div class="prod">
				{#each produk as p (p.slug)}
					<a class="pd" href={p.detail ?? `/katalog/produk/${p.slug}`}>
						{#if p.sampul}<img src={p.sampul} alt={p.judul} width="52" height="52" loading="lazy" decoding="async" />{/if}
						<div><b>{p.judul}</b><span>{labelProduk(p)}</span></div>
					</a>
				{/each}
			</div>
			<p class="semua"><a href="/katalog/semua">Buka semua katalog</a> · <a href="/katalog/kursus">Kursus</a></p>
		</div>
	</section>

	<section id="bikin-sendiri" class="garis-atas" aria-labelledby="judul-bikin">
		<div class="wrap">
			<p class="kicker">Keterampilan dunia nyata</p>
			<h2 id="judul-bikin" class="h2">Keterampilan digital untuk santri dan pengurus</h2>
			<p class="lead">Pelengkap ilmu agama: untuk santri, guru TPQ, dan pengurus yang ingin bisa membuat sendiri, bukan hanya memakai. Pilih tutor video pendek atau kursus tertulis, keduanya dijelaskan pelan dengan bahasa sehari-hari.</p>
			<ul class="kisi kisi-2">
				<li class="kartu bikin">
					<div class="bikin-kepala ada-poster">
						<a class="poster" href={tutorUrl}>
							<img src={tutorPoster} alt="Poster tutor video Website Gratis Tanpa Hosting" width="1080" height="1920" loading="lazy" decoding="async" />
							<span class="poster-main" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={IK.putar} /></svg></span>
						</a>
						<div class="bikin-teks">
							<p class="label"><svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.video} /></svg>Tutor video</p>
							<h3><a href={tutorUrl}>Website Gratis Tanpa Hosting</a></h3>
							<p class="meta"><span>7 video pendek</span> · <span>2 episode gratis</span></p>
						</div>
						<p class="desk">Pasang website sendiri sampai bisa dibuka orang, tanpa sewa hosting bulanan. Satu langkah di tiap video, kira-kira satu menit.</p>
					</div>
					<p class="catatan">Episode 1 dan 2 bisa ditonton tanpa daftar. Episode 3 sampai 7 Rp1.500 per episode.</p>
					<div class="bikin-aksi">
						<a class="tb tb-utama" href={tutorEp1Url}>Tonton episode 1 gratis</a>
						<a class="tautan" href={tutorUrl}>Lihat daftar 7 episode <span aria-hidden="true">&rarr;</span></a>
					</div>
				</li>
				<li class="kartu bikin">
					<div class="bikin-kepala">
						<span class="ik-kotak ik-besar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={IK.kode} /></svg></span>
						<div class="bikin-teks">
							<p class="label"><svg class="ik-s" viewBox="0 0 24 24" aria-hidden="true"><path d={IK.kelas} /></svg>Kursus</p>
							<h3><a href={kursusProgrammerUrl}>Santri Programmer 1: Bikin Aplikasi Gratis dengan Google Apps Script</a></h3>
							<p class="meta"><span>Gratis</span> · <span>11 materi</span></p>
						</div>
						<p class="desk">Belajar ngoding dari nol sambil membuat aplikasi catatan setoran hafalan untuk TPQ, memakai Google Sheet. Tiap materi berisi penjelasan dan contoh kode yang bisa langsung dicoba.</p>
					</div>
					<p class="catatan">Gratis, cukup buat akun. Ada juga kursus gratis lain: Adab Santri di Dunia Digital, Fondasi Aqidah Aswaja, Kelas Menulis Santri, dan Tahsin Tajwid Dasar Guru TPQ.</p>
					<div class="bikin-aksi">
						<a class="tb tb-utama" href={kursusProgrammerUrl}>Mulai kursus gratis</a>
						<a class="tautan" href={kursusSemuaUrl}>Lihat semua kursus <span aria-hidden="true">&rarr;</span></a>
					</div>
				</li>
			</ul>
		</div>
	</section>

	<section class="latar-abu" aria-labelledby="judul-faq">
		<div class="wrap">
			<div class="faq-g">
			<div>
				<p class="kicker">Pertanyaan</p>
				<h2 id="judul-faq" class="h2">Yang sering ditanyakan</h2>
				<p class="lead">Belum terjawab? Tulis lewat <a class="tautan-sisip" href="/kontak">halaman kontak</a>.</p>
			</div>
			<div class="faq">
				{#each faqs as f, i (f.question)}
					<details class="kartu fq" open={i === 0}>
						<summary><h3>{f.question}</h3><span class="pm" aria-hidden="true"></span></summary>
						<p>{f.answer}</p>
						{#if i === faqs.length - 1}
							<p class="tautan-baris">
								<a href="/aplikasi-pondok-pesantren">Aplikasi Pondok Pesantren</a>
								<a href="/aplikasi-raport-tpq">Raport TPQ</a>
								<a href="/aplikasi-hafalan-quran">Aplikasi Hafalan Quran</a>
								<a href="/literasi/tahfidz-adalah">Apa itu tahfidz</a>
								<a href="/lembaga">Untuk Lembaga</a>
								<a href="/tentang">Tentang kami</a>
								<a href={appInstitutionUrl}>Daftar mandiri di aplikasi</a>
							</p>
						{/if}
					</details>
				{/each}
			</div>
			</div>
		</div>
	</section>

	{#if penilaian}
		<section id="penilaian" class="garis-atas" aria-labelledby="judul-penilaian" data-penilai={penilaian.jumlah}>
			<div class="wrap">
				<p class="kicker">Dari pengguna</p>
				<h2 id="judul-penilaian" class="h2">Penilaian Pengguna</h2>
				{#if penilaianCukup}
					<div class="nilai-ringkas">
						<p class="nilai-angka">{formatRata(penilaian.rata)}</p>
						<div>
							<span class="bintang" role="img" aria-label={`Rata-rata ${formatRata(penilaian.rata)} dari 5 bintang`}>
								<span class="bintang-isi" style={`width: ${persenBintang}%`}></span>
							</span>
							<p class="nilai-jumlah">dari {penilaian.jumlah} penilai</p>
						</div>
					</div>
				{:else}
					<p class="lead">
						Belum ada cukup penilaian. Rata-rata bintang tampil di sini setelah paling sedikit 5 pengguna memberi nilai{#if penilaian.jumlah > 0}&nbsp;(sekarang {penilaian.jumlah} penilai){/if}.
					</p>
				{/if}
				{#if penilaian.komentar.length > 0}
					<ul class="kisi kisi-3 ulasan-daftar">
						{#each penilaian.komentar as k, i (i)}
							<li class="kartu ulasan">
								<p class="ulasan-bintang" role="img" aria-label={`${k.bintang} dari 5 bintang`}>{bintangTeks(k.bintang)}</p>
								<p class="ulasan-isi">{k.komentar}</p>
								<p class="ulasan-nama">{k.nama}</p>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="catatan-nilai">Satu akun satu nilai, diberikan pengguna terdaftar tanpa imbalan apa pun. Komentar ditinjau sebelum tampil.</p>
				<a class="tb tb-garis" href={URL_BERI_NILAI}>Beri nilai di app</a>
			</div>
		</section>
	{/if}

	<section aria-labelledby="judul-penutup">
		<div class="wrap">
			<div class="penutup">
				<h2 id="judul-penutup">Mulai hari ini, satu pelajaran saja</h2>
				<p>Sepuluh menit cukup untuk pelajaran pertama. Buat akun gratis supaya progresmu tersimpan dan bisa dilanjutkan besok.</p>
				<div class="ctas">
					<a class="tb tb-utama" href={appRegisterUrl}>Daftar gratis</a>
					<a class="tb tb-garis" href="{appBaseUrl}/auth">Masuk ke aplikasi</a>
				</div>
			</div>
		</div>
	</section>
</div>

<style>
	.bh {
		--hijau: #123f34;
		--hijau2: #065f46;
		--mint: #ecfdf5;
		--garis: #e5e7eb;
		--abu: #f8fafc;
		background: #fff;
		color: var(--ink);
	}
	.bh :global(a:focus-visible),
	.bh :global(summary:focus-visible) {
		outline: 3px solid var(--hijau2);
		outline-offset: 2px;
	}
	.bh section {
		padding: 56px 0;
	}
	.latar-abu {
		background: var(--abu);
		border-top: 1px solid var(--garis);
		border-bottom: 1px solid var(--garis);
	}
	.garis-atas {
		border-top: 1px solid var(--garis);
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.ik-s {
		width: 18px;
		height: 18px;
		flex: none;
	}

	/* Hero */
	.bh .hero {
		padding: 36px 0 48px;
	}
	.hero-g {
		display: grid;
		gap: 32px;
	}
	.hero-g > * {
		min-width: 0;
	}
	.pil {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 6px 14px;
		border: 1px solid var(--garis);
		border-radius: 999px;
		font-size: 13px;
		font-weight: 700;
		color: var(--hijau2);
		background: #fff;
	}
	.titik {
		width: 8px;
		height: 8px;
		border-radius: 99px;
		background: #10b981;
	}
	h1 {
		margin: 18px 0 14px;
		font-size: 38px;
		line-height: 1.08;
		letter-spacing: -0.035em;
		font-weight: 800;
		color: var(--ink);
		text-wrap: balance;
	}
	.sub {
		margin: 0 0 24px;
		max-width: 560px;
		font-size: 16px;
		line-height: 1.65;
		color: var(--muted);
	}
	.ctas {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.tb {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 50px;
		padding: 12px 22px;
		border-radius: 14px;
		font-size: 15px;
		font-weight: 800;
		text-align: center;
	}
	.tb-utama {
		background: var(--hijau);
		color: #fff;
	}
	.tb-utama:hover {
		background: #0c2c25;
	}
	.tb-garis {
		background: #fff;
		color: var(--ink);
		border: 1px solid #cbd5e1;
	}
	.tb-garis:hover {
		border-color: var(--hijau);
	}
	.coba {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0 18px;
		margin: 14px 0 0;
		font-size: 14px;
		color: var(--muted);
	}
	.coba a,
	.tautan-baris a,
	.semua a {
		color: var(--hijau2);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.coba a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.trust {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 14px;
		margin: 20px 0 0;
		padding: 0;
		list-style: none;
		font-size: 13.5px;
		font-weight: 700;
		color: #334155;
	}
	.trust li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.trust svg {
		color: #059669;
	}
	.pratinjau {
		border: 1px solid var(--garis);
		border-radius: 22px;
		background: #fff;
		padding: 18px;
		box-shadow: 0 1px 2px rgb(15 23 42 / 0.04), 0 16px 40px rgb(15 23 42 / 0.06);
	}
	.pr-atas {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 4px 4px 14px;
		border-bottom: 1px solid var(--garis);
	}
	.pr-logo {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--hijau);
		color: #fff;
	}
	.pr-logo svg {
		width: 22px;
		height: 22px;
	}
	.pr-atas b {
		display: block;
		font-size: 15px;
	}
	.pr-atas div span {
		font-size: 13px;
		color: var(--muted);
	}
	.pr-daftar {
		margin: 10px 0 6px;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 4px;
	}
	.pr-daftar a {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px;
		border-radius: 14px;
	}
	.pr-daftar a:hover {
		background: var(--abu);
	}
	.pr-ik,
	.ik-kotak {
		display: grid;
		place-items: center;
		flex: none;
		width: 42px;
		height: 42px;
		border-radius: 12px;
		background: var(--mint);
		color: var(--hijau2);
		border: 1px solid #d1fae5;
	}
	.pr-ik svg,
	.ik-kotak svg {
		width: 22px;
		height: 22px;
	}
	.pr-teks {
		flex: 1;
		min-width: 0;
	}
	.pr-teks b {
		display: block;
		font-size: 14.5px;
	}
	.pr-teks small {
		font-size: 12.5px;
		color: var(--muted);
	}
	.pr-panah {
		width: 18px;
		height: 18px;
		color: #64748b;
		flex: none;
	}
	.pr-semua {
		display: block;
		padding: 12px;
		border-top: 1px solid var(--garis);
		text-align: center;
		font-size: 14px;
		font-weight: 800;
		color: var(--hijau2);
	}

	/* Judul bagian */
	.nilai-ringkas {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-top: 16px;
	}
	.nilai-angka {
		margin: 0;
		font-size: 44px;
		font-weight: 800;
		line-height: 1;
		color: var(--ink);
	}
	.nilai-jumlah {
		margin: 4px 0 0;
		font-size: 14px;
		color: #4b5563;
	}
	.bintang {
		position: relative;
		display: inline-block;
		font-size: 24px;
		line-height: 1;
		letter-spacing: 2px;
		color: #d1d5db;
	}
	.bintang::before {
		content: '★★★★★';
	}
	.bintang-isi {
		position: absolute;
		inset: 0 auto 0 0;
		overflow: hidden;
		white-space: nowrap;
		color: #b45309;
	}
	.bintang-isi::before {
		content: '★★★★★';
	}
	.ulasan-daftar {
		margin-top: 20px;
	}
	.ulasan-bintang {
		margin: 0;
		color: #b45309;
		letter-spacing: 2px;
	}
	.ulasan .ulasan-isi {
		margin: 8px 0 0;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.ulasan .ulasan-nama {
		margin: 8px 0 0;
		font-size: 13px;
		font-weight: 700;
		color: #374151;
	}
	.catatan-nilai {
		margin: 16px 0 12px;
		font-size: 13px;
		color: #4b5563;
	}
	.kicker {
		margin: 0;
		font-size: 12.5px;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--hijau2);
	}
	.h2 {
		margin: 10px 0 10px;
		font-size: 28px;
		line-height: 1.15;
		letter-spacing: -0.02em;
		font-weight: 800;
		color: var(--ink);
		text-wrap: balance;
	}
	.lead {
		margin: 0 0 28px;
		max-width: 640px;
		font-size: 15.5px;
		line-height: 1.65;
		color: var(--muted);
	}

	/* Kartu */
	.kisi {
		display: grid;
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.kartu {
		background: #fff;
		border: 1px solid var(--garis);
		border-radius: 18px;
		padding: 22px;
	}
	.kartu h3 {
		margin: 14px 0 6px;
		font-size: 17px;
		line-height: 1.3;
		color: var(--ink);
	}
	.kartu p {
		text-wrap: pretty;
		margin: 0;
		font-size: 14.5px;
		line-height: 1.6;
		color: var(--muted);
	}
	.tautan {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-top: 12px;
		padding: 4px 0;
		font-size: 14.5px;
		font-weight: 800;
		color: var(--hijau2);
	}
	.tautan:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.pilar {
		display: flex;
		flex-direction: column;
	}
	.pilar-kepala {
		display: flex;
		align-items: center;
		gap: 14px;
		margin-bottom: 10px;
	}
	.pilar-kepala h3 {
		margin: 0;
		font-size: 18px;
	}
	.pilar .tautan {
		margin-top: auto;
		padding-top: 14px;
	}
	.fitur,
	.lembaga {
		display: flex;
		gap: 16px;
		align-items: flex-start;
	}
	.lembaga h3 {
		margin-top: 0;
	}
	.fitur h4 {
		margin: 0 0 6px;
		font-size: 17px;
		line-height: 1.3;
		color: var(--ink);
	}
	.lencana {
		display: inline-block;
		margin-left: 8px;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--hijau2);
		color: #fff;
		font-size: 11.5px;
		font-weight: 800;
		letter-spacing: 0.02em;
		vertical-align: 2px;
	}
	.grup-fitur {
		margin-top: 32px;
	}
	.grup-judul {
		margin: 0;
		font-size: 21px;
		font-weight: 800;
		line-height: 1.3;
		color: var(--hijau);
	}
	.grup-ringkas {
		margin: 4px 0 14px;
		font-size: 15px;
		line-height: 1.6;
		color: var(--muted);
	}
	.fitur-semua {
		margin: 28px 0 0;
	}
	.fitur {
		height: 100%;
	}
	.fitur-isi {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		height: 100%;
	}
	.fitur-isi .tautan {
		margin-top: auto;
		padding-top: 14px;
	}
	.bidang {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 12px !important;
	}
	.bidang span {
		padding: 4px 10px;
		border: 1px solid var(--garis);
		border-radius: 999px;
		background: var(--abu);
		font-size: 12.5px;
		font-weight: 700;
		color: #334155;
	}
	.tautan-sisip {
		white-space: nowrap;
		color: var(--hijau2);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	/* Halaman ini saja: header ikut putih, tanpa garis krem di tombol Masuk. */
	:global(.sb:has(.bh)) {
		background: #fff;
	}
	:global(.sb:has(.bh) .hdr) {
		background: rgb(255 255 255 / 0.985);
	}
	:global(.sb:has(.bh) .hdr .btn-s) {
		border-color: #cbd5e1;
	}

	/* Belajar bikin sendiri */
	.bikin {
		display: flex;
		flex-direction: column;
		gap: 16px;
		height: 100%;
	}
	.bikin-kepala {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 14px 16px;
		align-items: start;
	}
	/* HP: deskripsi selebar kartu di bawah baris gambar + judul, supaya kolom teks tidak sempit. */
	.bikin-kepala .desk {
		grid-column: 1 / -1;
	}
	.bikin-teks {
		min-width: 0;
	}
	.bikin .label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12.5px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--hijau2);
	}
	.bikin h3 {
		margin: 6px 0 4px;
		font-size: 18px;
		font-weight: 800;
		text-wrap: balance;
	}
	.bikin h3 a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.bikin .meta {
		margin-bottom: 8px;
		font-size: 14px;
		font-weight: 700;
		color: #334155;
	}
	.bikin .meta span {
		white-space: nowrap;
	}
	.bikin .catatan {
		margin-top: auto;
		padding: 12px 14px;
		border: 1px solid var(--garis);
		border-radius: 12px;
		background: var(--abu);
		font-size: 13.5px;
		color: #334155;
	}
	.poster {
		position: relative;
		flex: none;
		width: 92px;
		border-radius: 14px;
		overflow: hidden;
		border: 1px solid var(--garis);
		background: var(--abu);
	}
	.poster img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 9/16;
		object-fit: cover;
	}
	.poster-main {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}
	.poster-main svg {
		width: 40px;
		height: 40px;
		padding: 10px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.92);
		color: var(--hijau);
		fill: currentColor;
	}
	.ik-besar {
		width: 52px;
		height: 52px;
		border-radius: 14px;
	}
	.ik-besar svg {
		width: 26px;
		height: 26px;
	}
	.bikin-aksi {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 4px;
	}
	.bikin-aksi .tautan {
		align-self: center;
		margin-top: 4px;
	}

	/* Jalur belajar */
	.mulai-g {
		display: grid;
		gap: 28px;
	}
	.mulai-g > * {
		min-width: 0;
	}
	.dalil {
		margin: 0;
		padding: 20px 22px;
		border: 1px solid var(--garis);
		border-left: 4px solid #10b981;
		border-radius: 16px;
		background: #fff;
	}
	.dalil .ar {
		margin: 0 0 10px;
		font-family: 'Amiri', serif;
		font-size: 24px;
		line-height: 1.8;
		color: var(--ink);
	}
	.dalil .tr {
		margin: 0;
		font-size: 14.5px;
		line-height: 1.6;
		color: #334155;
	}
	.dalil cite {
		display: block;
		margin-top: 8px;
		font-size: 13px;
		font-style: normal;
		font-weight: 700;
		color: var(--muted);
	}
	.tahap {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tahap .kartu {
		display: flex;
		gap: 16px;
		align-items: flex-start;
		padding: 18px 20px;
	}
	.tahap .no {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 12px;
		border: 1px solid var(--garis);
		background: var(--abu);
		font-weight: 800;
		font-size: 14px;
		color: var(--hijau2);
	}
	.tahap h3 {
		margin: 2px 0 4px;
		font-size: 16px;
	}
	.tahap-cta {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 6px;
	}

	/* Lembaga */
	.lembaga-kepala {
		display: grid;
		gap: 4px;
		margin-bottom: 8px;
	}
	.lembaga-kepala .tb {
		margin-bottom: 24px;
	}
	.tautan-baris {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin: 22px 0 0;
		font-size: 14px;
		color: var(--muted);
	}
	.tautan-baris a {
		display: inline-block;
		padding: 4px 0;
	}

	/* Hasil Bahtsul Masail */
	.bm-g {
		display: grid;
		gap: 14px;
	}
	.bm-kol {
		min-width: 0;
	}
	.bm-kol h3 {
		margin: 0 0 10px;
		font-size: 17px;
	}
	.bm-kol h3:not(:first-child) {
		margin-top: 22px;
	}
	.bm-lembaga,
	.bm-terbaru {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.bm-lembaga a {
		display: grid;
		gap: 2px;
		padding: 9px 12px;
		margin-inline: -12px;
		border-radius: 12px;
	}
	.bm-lembaga a:hover {
		background: var(--mint);
	}
	.bm-lembaga b {
		font-size: 15px;
		color: var(--hijau2);
	}
	.bm-lembaga span {
		font-size: 13px;
		color: var(--muted);
	}
	.bm-topik {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.bm-topik a {
		padding: 9px 14px;
		border: 1px solid var(--garis);
		border-radius: 999px;
		background: var(--abu);
		font-size: 13.5px;
		font-weight: 700;
		color: #334155;
	}
	.bm-topik a:hover {
		border-color: var(--hijau2);
		color: var(--hijau2);
	}
	.bm-terbaru li {
		display: grid;
		gap: 2px;
		padding: 10px 0;
		border-bottom: 1px solid var(--garis);
	}
	.bm-terbaru li:last-child {
		border-bottom: 0;
	}
	.bm-judul {
		font-size: 15px;
		font-weight: 700;
		line-height: 1.4;
		color: var(--ink);
		overflow-wrap: anywhere;
	}
	.bm-judul:hover,
	.bm-forum:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.bm-forum {
		justify-self: start;
		padding: 2px 0;
		font-size: 13px;
		font-weight: 700;
		color: var(--hijau2);
	}
	.bm-aksi {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
		margin: 22px 0 0;
		font-size: 14px;
		color: var(--muted);
	}
	@media (min-width: 900px) {
		.bm-g {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px;
		}
	}

	/* Rak */
	.rakhead {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		margin: 30px 0 12px;
	}
	.rakhead h3 {
		margin: 0;
		font-size: 18px;
		color: var(--ink);
	}
	.rakhead a {
		font-weight: 800;
		font-size: 14px;
		color: var(--hijau2);
		white-space: nowrap;
	}
	.rak {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 128px;
		gap: 14px;
		overflow-x: auto;
		margin-inline: -18px;
		padding: 0 18px 8px;
		scroll-padding-inline: 18px;
		scroll-snap-type: x proximity;
	}
	.bk {
		display: flex;
		flex-direction: column;
		gap: 6px;
		scroll-snap-align: start;
	}
	.bk img,
	.bk .ph {
		width: 100%;
		height: auto;
		aspect-ratio: 2/3;
		object-fit: cover;
		border-radius: 12px;
		border: 1px solid var(--garis);
		background: var(--abu);
	}
	.bk .ph {
		display: grid;
		place-items: center;
		padding: 10px;
		font-size: 13px;
		font-weight: 700;
		color: var(--hijau2);
		text-align: center;
	}
	.bk b {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		min-height: 2.6em;
		font-size: 13px;
		line-height: 1.3;
		color: var(--ink);
	}
	.bk span {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-size: 12px;
		line-height: 1.35;
		color: var(--muted);
	}
	.prod {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
	}
	.pd {
		display: flex;
		gap: 12px;
		align-items: center;
		min-width: 0;
		padding: 12px;
		border: 1px solid var(--garis);
		border-radius: 16px;
		background: #fff;
	}
	.pd img {
		flex: none;
		width: 52px;
		height: 52px;
		border-radius: 12px;
		object-fit: cover;
	}
	.pd div {
		min-width: 0;
	}
	.pd b {
		display: block;
		font-size: 14.5px;
	}
	.pd span {
		font-size: 12.5px;
		color: var(--muted);
	}
	.semua {
		margin: 20px 0 0;
		font-size: 14px;
		color: var(--muted);
	}

	/* FAQ */
	.faq-g {
		display: grid;
		gap: 8px;
	}
	.faq-g > * {
		min-width: 0;
	}
	.faq {
		display: grid;
		gap: 10px;
	}
	.fq {
		padding: 18px 20px;
	}
	.fq summary {
		list-style: none;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		cursor: pointer;
	}
	.fq summary::-webkit-details-marker {
		display: none;
	}
	.fq h3 {
		margin: 0;
		font-size: 15.5px;
	}
	.pm::before {
		content: '+';
		color: var(--hijau2);
		font-size: 22px;
		line-height: 1;
		font-weight: 700;
	}
	.fq[open] .pm::before {
		content: '\2212';
	}
	.fq p {
		margin-top: 10px;
	}

	/* Penutup */
	.penutup {
		padding: 40px 22px;
		border: 1px solid #a7f3d0;
		border-radius: 24px;
		background: var(--mint);
		text-align: center;
	}
	.penutup h2 {
		margin: 0 0 10px;
		font-weight: 800;
		font-size: 28px;
		line-height: 1.15;
		letter-spacing: -0.025em;
		color: var(--ink);
	}
	.penutup p {
		text-wrap: pretty;
		margin: 0 auto 22px;
		max-width: 520px;
		font-size: 15.5px;
		line-height: 1.6;
		color: #334155;
	}
	.penutup .ctas {
		align-items: stretch;
	}

	@media (min-width: 640px) {
		.ctas,
		.tahap-cta {
			flex-direction: row;
			flex-wrap: wrap;
		}
		.penutup .ctas {
			justify-content: center;
		}
		.lembaga-kepala .tb {
			justify-self: start;
		}
		.kisi-3,
		.kisi-fitur,
		.prod {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.bikin-aksi {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px 20px;
		}
		.bikin-aksi .tautan {
			align-self: auto;
			margin-top: 0;
		}
		.poster {
			width: 112px;
		}
	}
	@media (min-width: 900px) {
		.bh section {
			padding: 88px 0;
		}
		.bh .hero {
			padding: 72px 0 88px;
		}
		.hero-g {
			grid-template-columns: 1.05fr 0.95fr;
			gap: 56px;
			align-items: center;
		}
		h1 {
			font-size: 60px;
		}
		.sub {
			font-size: 18px;
		}
		.pratinjau {
			padding: 22px;
		}
		.h2 {
			font-size: 40px;
		}
		.lead {
			font-size: 17px;
		}
		.kisi-3 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.kisi-2 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px;
		}
		.bikin h3 {
			font-size: 20px;
		}
		.poster {
			width: 128px;
		}
		/* Laptop: poster setinggi judul + deskripsi, deskripsi pindah ke kolom kanan. */
		.ada-poster {
			grid-template-rows: auto 1fr;
		}
		.ada-poster .poster {
			grid-row: span 2;
		}
		.ada-poster .desk {
			grid-column: 2;
		}
		/* Grup 6 kartu: 3 kolom; grup 4 kartu: 4 kolom (tanpa lubang). */
		.kisi-fitur {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.kisi-fitur-4 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.fitur {
			flex-direction: column;
		}
		.fitur .ik-kotak {
			margin-bottom: 2px;
		}
		.faq-g {
			grid-template-columns: 0.8fr 1.2fr;
			gap: 56px;
			align-items: start;
		}
		.faq-g > :first-child {
			position: sticky;
			top: 96px;
		}
		.kartu {
			padding: 26px;
		}
		.mulai-g {
			grid-template-columns: 0.9fr 1.1fr;
			gap: 56px;
			align-items: start;
		}
		.lembaga-kepala {
			grid-template-columns: 1fr auto;
			align-items: end;
			gap: 32px;
		}
		.rak {
			grid-auto-flow: row;
			grid-template-columns: repeat(8, minmax(0, 1fr));
			overflow: visible;
			margin-inline: 0;
			padding: 0;
		}
		.prod {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.penutup {
			padding: 64px 48px;
		}
		.penutup h2 {
			font-size: 42px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.tb,
		.pr-daftar a,
		.tb-garis {
			transition: background-color 0.15s ease, border-color 0.15s ease;
		}
	}
</style>
