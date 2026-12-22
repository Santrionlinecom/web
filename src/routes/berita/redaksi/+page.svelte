<script lang="ts">
	import { onMount as saatKontakSiap } from 'svelte';
	let kontakSiap = $state(false);
	saatKontakSiap(() => { kontakSiap = true; });
	// src/routes/berita/redaksi/+page.svelte — susunan redaksi & alur moderasi (fakta dari src/lib/berita/redaksi.js).
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { graf, halamanWeb, remah } from '$lib/seo.js';
	import { REDAKSI } from '$lib/berita/redaksi.js';
	import { KATEGORI } from '$lib/berita/aturan.js';
	const path = '/berita/redaksi';
	const judul = 'Redaksi SantriOnline News: Pengelola, Kontak, dan Alur Telaah';
	const deskripsi = 'Siapa pengelola SantriOnline News, cara menghubungi redaksi, dan alur telaah naskah dari draf sampai disetujui penyunting sebelum terbit.';
	const ld = graf(halamanWeb({ tipe: 'AboutPage', path, name: judul, description: deskripsi }), remah([{ name: 'Berita', path: '/berita' }, { name: 'Redaksi', path }]));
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
	<MetaGambar src={ogWeb(path)} alt="Redaksi SantriOnline News" />
	<JsonLd data={ld} />
</svelte:head>

<section class="brt-top">
	<div class="wrap">
		<span class="eyebrow"><span class="dot"></span>SantriOnline News</span>
		<h1>Redaksi</h1>
		<div class="brt-teks">
			<h2>Pengelola</h2>
			<ul>
				<li>Nama kanal: {REDAKSI.nama}, bagian dari santrionline.com</li>
				<li>Pengelola: {REDAKSI.pengelola} (NIB {REDAKSI.nib})</li>
				<li>Penanggung jawab: {REDAKSI.penanggungJawab}</li>
				<li>Alamat: {REDAKSI.alamat}</li>
				<li>Email redaksi: {#if kontakSiap}<a href="mailto:{REDAKSI.email}">{REDAKSI.email}</a>{:else}{REDAKSI.email.replace('@', ' [at] ')}{/if} · <a href="/kontak">halaman Kontak</a></li>
			</ul>
			<p>SantriOnline News bukan perusahaan pers yang terverifikasi Dewan Pers. Kami memakai Pedoman Pemberitaan Media Siber sebagai acuan kerja; lihat <a href="/berita/pedoman-pemberitaan">pedoman pemberitaan</a> kami.</p>
			<h2>Alur telaah naskah</h2>
			<ol class="brt-langkah">
				<li><b>Draf</b> — penulis menyiapkan naskah dengan narasumber atau dokumen yang bisa dicek. Draf disimpan privat, tidak tampil di situs.</li>
				<li><b>Telaah</b> — naskah diajukan ke penyunting. Penyunting memeriksa fakta, sumber, dan kepatutan bahasa.</li>
				<li><b>Ditolak atau disetujui</b> — naskah yang belum layak dikembalikan dengan alasan. Persetujuan dicatat dengan nama penyunting dan sidik isi; perubahan sesudah disetujui wajib ditelaah ulang.</li>
				<li><b>Terbit</b> — hanya naskah yang disetujui yang bisa tayang. Nama penulis, penyunting, waktu terbit, dan sumber ditampilkan di setiap berita.</li>
			</ol>
			<p>Berita tidak ditulis oleh AI dan tidak diambil otomatis dari situs lain.</p>
			<h2>Rubrik</h2>
			<ul>
				{#each KATEGORI as k (k.slug)}<li><a href="/berita/kategori/{k.slug}">{k.label}</a> — {k.ket}</li>{/each}
			</ul>
		</div>
	</div>
</section>
