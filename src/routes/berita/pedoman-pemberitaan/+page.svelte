<script lang="ts">
	// src/routes/berita/pedoman-pemberitaan/+page.svelte — pedoman kerja redaksi SantriOnline News.
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { graf, halamanWeb, remah } from '$lib/seo.js';
	const path = '/berita/pedoman-pemberitaan';
	const judul = 'Pedoman Pemberitaan SantriOnline News';
	const deskripsi = 'Aturan kerja redaksi SantriOnline News: verifikasi, keberimbangan, perlindungan anak dan santri, laporan bahtsul masail, foto, serta konflik kepentingan.';
	const ld = graf(halamanWeb({ path, name: judul, description: deskripsi }), remah([{ name: 'Berita', path: '/berita' }, { name: 'Pedoman Pemberitaan', path }]));
</script>

<svelte:head>
	<title>{judul}</title>
	<meta name="description" content={deskripsi} />
	<link rel="canonical" href="https://santrionline.com{path}" />
	<meta name="robots" content="index, follow" />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content="https://santrionline.com{path}" />
	<meta property="og:title" content={judul} />
	<meta property="og:description" content={deskripsi} />
	<MetaGambar src={ogWeb(path)} alt={judul} />
	<JsonLd data={ld} />
</svelte:head>

<section class="brt-top">
	<div class="wrap">
		<span class="eyebrow"><span class="dot"></span>SantriOnline News</span>
		<h1>Pedoman Pemberitaan</h1>
		<div class="brt-teks">
			<p>Pedoman ini mengacu pada Pedoman Pemberitaan Media Siber (Dewan Pers, 2012) dan disesuaikan dengan kanal kabar pesantren yang kecil.</p>
			<h2>1. Verifikasi dan keberimbangan</h2>
			<p>Setiap berita memuat sumber yang bisa dicek: narasumber bernama, dokumen resmi lembaga, atau pengumuman terbuka. Kabar yang menyangkut pihak lain dikonfirmasi lebih dulu. Klaim yang belum terverifikasi tidak diterbitkan.</p>
			<h2>2. Penulis manusia, penyunting terpisah</h2>
			<p>Berita ditulis orang yang namanya tercantum dan disetujui penyunting sebelum terbit. Kami tidak menerbitkan naskah tulisan AI dan tidak menyalin berita situs lain secara otomatis.</p>
			<h2>3. Perlindungan anak dan santri</h2>
			<p>Identitas anak (nama lengkap, foto wajah jelas, alamat, sekolah) tidak dimuat dalam berita perkara, kecelakaan, atau hal yang dapat merugikan anak. Foto kegiatan santri hanya dimuat atas izin lembaga.</p>
			<h2>4. Laporan bahtsul masail</h2>
			<p>Rubrik Bahtsul Masail melaporkan keputusan forum apa adanya dengan menyebut forum, tanggal, dan dokumen rujukannya. Redaksi tidak membuat atau mengubah jawaban hukum; teks keputusan dikutip dari dokumen forum.</p>
			<h2>5. Foto dan karya pihak lain</h2>
			<p>Foto wajib mencantumkan pemilik atau pemberi izin. Kutipan karya pihak lain disertai sumber.</p>
			<p>Gambar buatan (termasuk buatan AI) hanya dipakai sebagai ilustrasi dan selalu diberi label "Ilustrasi, bukan foto kejadian". Ilustrasi tidak menggambarkan orang nyata, tokoh agama, atau peristiwa seolah-olah terjadi, dan tidak memuat kaligrafi tiruan.</p>
			<h2>6. Konflik kepentingan</h2>
			<p>Rubrik Kabar SantriOnline memuat pengumuman tentang layanan SantriOnline sendiri dan ditandai jelas sebagai kabar dari pengelola. Konten bersponsor, bila kelak ada, diberi label sponsor.</p>
			<h2>7. Koreksi dan hak jawab</h2>
			<p>Kekeliruan diperbaiki secepatnya dan catatan koreksinya ditampilkan di berita yang bersangkutan. Pihak yang dirugikan berhak menyampaikan hak jawab; caranya ada di <a href="/berita/koreksi">halaman Koreksi</a>.</p>
			<h2>8. Bahasa</h2>
			<p>Bahasa santun, tidak memprovokasi, dan tidak merendahkan suku, agama, ras, golongan, maupun lembaga lain.</p>
		</div>
	</div>
</section>
