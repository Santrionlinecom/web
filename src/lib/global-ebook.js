// src/lib/global-ebook.js
// Halaman jualan ebook "Work From Your Village With an AI Assistant" (EN: /global, ID: /global/id).
// SATU sumber isi + saklar terbit. Murni JS supaya bisa diuji langsung (tests/global-ebook.test.mjs).
//
// ATURAN ISI (keputusan pemilik 30 Nov 2026):
// - Hanya fakta nyata yang bisa dicek di halaman yang sedang tayang. Tanpa angka penghasilan,
//   tanpa testimoni, tanpa nama klien, tanpa nama penyedia infrastruktur.
// - Bagian cerita pribadi milik Mas Yogik: ditulis sebagai placeholder `[[MAS ISI: ...]]`.
// - Harga $9.99 / Rp50.000 masih USULAN; tombol beli masih `#` + data-pending sampai tautan
//   Gumroad dan toko app tersedia.
//
// CARA TERBIT (setelah Mas menyetujui): isi semua placeholder, isi BELI.gumroad + BELI.toko,
// set GLOBAL_TERBIT = true. Tes menolak terbit selama masih ada placeholder atau tautan '#'.

/** false = draf: halaman noindex, tidak masuk sitemap, tidak ada tautan footer, tanpa Offer di JSON-LD. */
export const GLOBAL_TERBIT = false;

/** Tautan beli. Kosong = tombol placeholder (href="#" + data-pending). */
export const BELI = {
	gumroad: '',
	toko: ''
};

/** Harga usulan (belum diputuskan pemilik). */
export const HARGA = {
	usd: '9.99',
	idr: '50000'
};

export const PATH = { en: '/global', id: '/global/id' };

/** Penanda placeholder yang harus diisi Mas sebelum terbit. */
export const POLA_PLACEHOLDER = /\[\[MAS ISI:/;

/** Bukti nyata: semua tautan ke halaman publik yang bisa dibuka siapa saja. Dicek 30 Nov 2026. */
const BUKTI_URL = {
	bahtsul: 'https://app.santrionline.com/bahtsul-masail',
	blog: 'https://app.santrionline.com/blog',
	video: 'https://app.santrionline.com/video',
	toko: 'https://app.santrionline.com/digital-store',
	santriprint: 'https://app.santrionline.com/digital-store/santriprint',
	tutor: 'https://app.santrionline.com/tutor'
};

export const JASA_URL = 'https://masyogik.santrionline.com/';

/** @typedef {{ judul: string, isi: string, href?: string, tautan?: string }} Butir */

export const ISI = {
	en: {
		lang: 'en',
		locale: 'en_US',
		inLanguage: 'en',
		title: 'Work From Your Village With an AI Assistant | Ebook by Mas Yogik',
		description:
			'A simple ebook by a village TPQ teacher who runs a one-person web, app and automation business with an AI assistant. Real proof, a 7-day plan, honest limits.',
		ogAlt: 'Ebook cover: Work From Your Village With an AI Assistant',
		eyebrow: 'Ebook · English · PDF',
		h1: 'Work From Your Village With an AI Assistant',
		lead: 'Web, apps and automation from one laptop in a village in East Java. No office, no team. Just one person, a set of simple rules, and an AI assistant that prepares the work while I make the decisions.',
		beliLabel: 'Buy the ebook',
		beliSub: 'PDF, about 22 pages · instant download',
		jujur: 'No income promise. My own sales are still close to zero. This book shows what I built and how to do it safely, not how to get rich.',
		hargaTampil: '$9.99',
		hargaCatatan: 'Proposed price, not final yet.',
		siapaJudul: 'Who I am',
		siapaFakta: [
			'I live in Desa Pendem, Batu, East Java, Indonesia.',
			'I teach around fifteen children at our TPQ (a small Qur’an school).',
			'I am the secretary of our mosque committee, a husband and a father of two.',
			'I run SantriOnline, a registered micro business that builds Islamic learning tools, apps and websites.',
			'My assistant is called Santribot. I talk to it in a chat app. It sends me a report every morning at 5:00 a.m.'
		],
		siapaPlaceholder: '[[MAS ISI: Two or three sentences in your own voice: why you chose to build your work from the village. (Suggested question: “What made you decide to work from home instead of moving to a city?”)]]',
		isiJudul: 'What is inside',
		isiBab: [
			{ judul: 'Before you start', isi: 'What this book is, and what it is not.' },
			{ judul: 'My village desk', isi: 'One laptop that runs day and night, and a normal day.' },
			{ judul: 'What an AI assistant can do', isi: 'Six real jobs for a one-person business, each with my own example.' },
			{ judul: 'How I set up my assistant', isi: 'The four parts, scheduled jobs, and the approval rule. No secrets.' },
			{ judul: 'Real proof', isi: 'Dated examples with live pages you can check, plus my honest numbers.' },
			{ judul: 'A simple 7-day start plan', isi: 'One task, one approval, one result. Then repeat.' },
			{ judul: 'What NOT to do', isi: 'Passwords, codes, costs, private data and other honest limits.' },
			{ judul: 'Halal business boundaries', isi: 'No riba, no gambling, no ads income, no lying in marketing.' },
			{ judul: 'Your next step', isi: 'Three things to remember and where to find me.' }
		],
		buktiJudul: 'Real proof you can check',
		buktiLead: 'Every item below is live today. Open the page and see for yourself.',
		/** @type {Butir[]} */
		bukti: [
			{ judul: '1,480+ bahtsul masail rulings', isi: 'Published rulings from 200 forums, imported by the assistant into my app, each with its kitab references, and approved by me before going live.', href: BUKTI_URL.bahtsul, tautan: 'Open the archive' },
			{ judul: '20 WhatsApp Business statuses in one morning', isi: 'On 30 November 2026 the assistant posted 20 statuses about SantriOnline from a spare Android phone, one by one, to “My contacts” only.' },
			{ judul: 'A phone-control tool with 141 passing tests', isi: 'Android Pilot lets the assistant control one chosen phone by USB or Wi-Fi. It refuses banking apps, password fields and settings.' },
			{ judul: 'A daily blog, approved word by word', isi: '137 articles so far. Each draft waits for my one-word approval before it goes live.', href: BUKTI_URL.blog, tautan: 'See the blog' },
			{ judul: 'More than 100 short videos', isi: 'Short videos published on the SantriOnline video page since August 2026.', href: BUKTI_URL.video, tautan: 'Watch the videos' },
			{ judul: 'A digital store with 34 products', isi: 'Free apps, paid Pro versions and website templates.', href: BUKTI_URL.toko, tautan: 'Visit the store' },
			{ judul: 'A Windows app at version 1.27', isi: 'SantriPrint, a photo and print layout app built with the assistant’s help.', href: BUKTI_URL.santriprint, tautan: 'See SantriPrint' },
			{ judul: 'Short video lessons', isi: 'Two tutorial series, including one about how Santribot works each morning.', href: BUKTI_URL.tutor, tautan: 'See the lessons' }
		],
		hargaJudul: 'Price',
		hargaIsi: [
			'The full ebook as a PDF (about 22 pages, A5).',
			'Simple English, short sentences, no code.',
			'Real examples with dates and links.',
			'A 7-day start plan and a safety checklist.'
		],
		bahasaLain: { label: 'Baca dalam Bahasa Indonesia', href: PATH.id, harga: 'Rp50.000' },
		faqJudul: 'Questions',
		faq: [
			{ q: 'Will this book make me money?', a: 'No book can promise that, and this one does not. I am still building my own income. The book shows how to work with an AI assistant safely and save time on routine work.' },
			{ q: 'Do I need to know how to code?', a: 'No. The book has no code. It explains the ideas in plain words and gives you a 7-day plan that starts with one simple task.' },
			{ q: 'Which AI tool do you use?', a: 'I use an open-source AI agent called Hermes, connected to a paid AI model, and I talk to it in a chat app. You can start with any trusted AI chat tool you can afford.' },
			{ q: 'Is it safe to let an AI do my work?', a: 'Only with rules. My main rule is that nothing goes public without my approval. And never give your passwords, PINs or one-time codes to an AI. The book has a full chapter on this.' },
			{ q: 'Is this book only for Muslims?', a: 'No. I write as a Muslim and include a chapter on halal business boundaries, but the plan and the safety rules work for any honest small business.' },
			{ q: 'Can you build something for me instead?', a: 'Yes. I build websites, apps and AI helpers for small businesses and schools. See my services page.' }
		],
		jasaLabel: 'See my services',
		penutup: 'Made in Pendem, Batu, East Java. Facts on this page were checked on 30 November 2026.',
		draf: 'Draft page for owner review. Not for sale yet.',
		pending: 'Buying is not open yet'
	},
	id: {
		lang: 'id',
		locale: 'id_ID',
		inLanguage: 'id-ID',
		title: 'Kerja dari Desa bersama Asisten AI | Ebook Mas Yogik',
		description:
			'Ebook sederhana dari guru TPQ di desa yang menjalankan usaha web, aplikasi, dan otomasi sendirian bersama asisten AI. Bukti nyata, rencana 7 hari, batas jujur.',
		ogAlt: 'Sampul ebook: Kerja dari Desa bersama Asisten AI',
		eyebrow: 'Ebook · Bahasa Indonesia · PDF',
		h1: 'Kerja dari Desa bersama Asisten AI',
		lead: 'Web, aplikasi, dan otomasi dari satu laptop di sebuah desa di Jawa Timur. Tanpa kantor, tanpa tim. Hanya satu orang, beberapa aturan sederhana, dan asisten AI yang menyiapkan pekerjaan sementara saya yang memutuskan.',
		beliLabel: 'Beli ebook',
		beliSub: 'PDF, sekitar 23 halaman · langsung unduh',
		jujur: 'Tidak ada janji penghasilan. Penjualan saya sendiri masih hampir nol. Buku ini menunjukkan apa yang saya bangun dan cara melakukannya dengan aman, bukan cara cepat kaya.',
		hargaTampil: 'Rp50.000',
		hargaCatatan: 'Harga usulan, belum final.',
		siapaJudul: 'Siapa saya',
		siapaFakta: [
			'Saya tinggal di Desa Pendem, Kota Batu, Jawa Timur.',
			'Saya mengajar sekitar lima belas santri di TPQ.',
			'Saya sekretaris takmir masjid, seorang suami, dan ayah dua anak.',
			'Saya menjalankan SantriOnline, usaha mikro terdaftar yang membuat alat belajar Islam, aplikasi, dan website.',
			'Asisten saya bernama Santribot. Saya mengobrol dengannya lewat aplikasi chat. Setiap pagi pukul 05.00 ia mengirim laporan.'
		],
		siapaPlaceholder: '[[MAS ISI: Dua atau tiga kalimat dengan gaya Mas sendiri: kenapa memilih membangun pekerjaan dari desa. (Usulan pertanyaan: “Apa yang membuat Mas memilih bekerja dari rumah, bukan pindah ke kota?”)]]',
		isiJudul: 'Isi buku',
		isiBab: [
			{ judul: 'Sebelum mulai', isi: 'Buku ini apa, dan bukan apa.' },
			{ judul: 'Meja kerja di desa', isi: 'Satu laptop yang menyala siang malam, dan satu hari biasa.' },
			{ judul: 'Apa yang bisa dikerjakan asisten AI', isi: 'Enam pekerjaan nyata untuk usaha satu orang, masing-masing dengan contoh saya.' },
			{ judul: 'Cara saya memasang asisten', isi: 'Empat bagian, tugas terjadwal, dan aturan persetujuan. Tanpa rahasia.' },
			{ judul: 'Bukti nyata', isi: 'Contoh bertanggal dengan halaman tayang yang bisa dicek, plus angka apa adanya.' },
			{ judul: 'Rencana mulai 7 hari', isi: 'Satu tugas, satu persetujuan, satu hasil. Lalu ulangi.' },
			{ judul: 'Yang jangan dilakukan', isi: 'Password, kode, biaya, data pribadi, dan batas jujur lainnya.' },
			{ judul: 'Batas usaha yang halal', isi: 'Tanpa riba, tanpa judi, tanpa pemasukan iklan, tanpa bohong dalam pemasaran.' },
			{ judul: 'Langkah Anda berikutnya', isi: 'Tiga hal untuk diingat dan tempat menemukan saya.' }
		],
		buktiJudul: 'Bukti nyata yang bisa dicek',
		buktiLead: 'Semua butir di bawah ini sedang tayang. Buka halamannya dan lihat sendiri.',
		/** @type {Butir[]} */
		bukti: [
			{ judul: '1.480+ hasil bahtsul masail', isi: 'Keputusan terbitan dari 200 forum, dimasukkan asisten ke aplikasi saya lengkap dengan rujukan kitab, dan saya sahkan sebelum tayang.', href: BUKTI_URL.bahtsul, tautan: 'Buka arsipnya' },
			{ judul: '20 status WhatsApp Business dalam satu pagi', isi: 'Pada 30 November 2026 asisten memasang 20 status tentang SantriOnline dari HP Android cadangan, satu per satu, hanya untuk “Kontak saya”.' },
			{ judul: 'Alat kendali HP dengan 141 tes lolos', isi: 'Android Pilot membuat asisten bisa mengendalikan satu HP pilihan lewat USB atau Wi-Fi. Alat ini menolak aplikasi bank, kolom password, dan pengaturan.' },
			{ judul: 'Blog harian, disetujui kata demi kata', isi: 'Sejauh ini 137 artikel. Setiap draf menunggu persetujuan satu kata dari saya sebelum tayang.', href: BUKTI_URL.blog, tautan: 'Lihat blognya' },
			{ judul: 'Lebih dari 100 video pendek', isi: 'Video pendek yang terbit di halaman video SantriOnline sejak Agustus 2026.', href: BUKTI_URL.video, tautan: 'Tonton videonya' },
			{ judul: 'Toko digital berisi 34 produk', isi: 'Aplikasi gratis, versi Pro berbayar, dan template website.', href: BUKTI_URL.toko, tautan: 'Kunjungi toko' },
			{ judul: 'Aplikasi Windows versi 1.27', isi: 'SantriPrint, aplikasi tata letak foto dan cetak yang dibangun dengan bantuan asisten.', href: BUKTI_URL.santriprint, tautan: 'Lihat SantriPrint' },
			{ judul: 'Video tutorial pendek', isi: 'Dua seri tutorial, salah satunya tentang cara Santribot bekerja tiap pagi.', href: BUKTI_URL.tutor, tautan: 'Lihat tutorialnya' }
		],
		hargaJudul: 'Harga',
		hargaIsi: [
			'Ebook lengkap dalam PDF (sekitar 23 halaman, A5).',
			'Bahasa sederhana, kalimat pendek, tanpa kode.',
			'Contoh nyata lengkap dengan tanggal dan tautan.',
			'Rencana mulai 7 hari dan daftar periksa keamanan.'
		],
		bahasaLain: { label: 'Read it in English', href: PATH.en, harga: '$9.99' },
		faqJudul: 'Pertanyaan',
		faq: [
			{ q: 'Apakah buku ini akan menghasilkan uang untuk saya?', a: 'Tidak ada buku yang bisa menjanjikan itu, dan buku ini tidak menjanjikannya. Saya sendiri masih membangun pemasukan. Buku ini menunjukkan cara bekerja bersama asisten AI dengan aman dan menghemat waktu kerja rutin.' },
			{ q: 'Apakah saya harus bisa coding?', a: 'Tidak. Buku ini tanpa kode. Gagasannya dijelaskan dengan kata-kata sederhana, lalu ada rencana 7 hari yang dimulai dari satu tugas mudah.' },
			{ q: 'Alat AI apa yang Mas pakai?', a: 'Saya memakai agen AI open-source bernama Hermes yang tersambung ke model AI berbayar, dan saya mengobrol dengannya lewat aplikasi chat. Anda bisa mulai dengan alat chat AI tepercaya yang terjangkau.' },
			{ q: 'Amankah menyerahkan pekerjaan ke AI?', a: 'Hanya dengan aturan. Aturan utama saya: tidak ada yang tayang tanpa persetujuan saya. Dan jangan pernah memberi password, PIN, atau kode sekali pakai kepada AI. Ada satu bab penuh tentang ini.' },
			{ q: 'Apakah buku ini hanya untuk muslim?', a: 'Tidak. Saya menulis sebagai muslim dan ada bab tentang batas usaha yang halal, tetapi rencana dan aturan keamanannya cocok untuk usaha kecil apa pun yang jujur.' },
			{ q: 'Bisakah Mas membuatkan langsung untuk saya?', a: 'Bisa. Saya membuat website, aplikasi, dan asisten AI untuk usaha kecil dan sekolah. Lihat halaman jasa saya.' }
		],
		jasaLabel: 'Lihat jasa saya',
		penutup: 'Dibuat di Pendem, Kota Batu, Jawa Timur. Fakta di halaman ini dicek pada 30 November 2026.',
		draf: 'Halaman draf untuk ditinjau pemilik. Belum dijual.',
		pending: 'Pembelian belum dibuka'
	}
};

/** Tautan beli per bahasa; '#' bila belum ada. @param {'en'|'id'} lang */
export const tautanBeli = (lang) => (lang === 'en' ? BELI.gumroad : BELI.toko) || '#';

/** Semua teks isi (untuk tes placeholder). @param {'en'|'id'} lang */
export const semuaTeks = (lang) => JSON.stringify(ISI[lang]);
