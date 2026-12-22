<script lang="ts">
	import { onMount as saatKontakSiap } from 'svelte';
	let kontakSiap = $state(false);
	saatKontakSiap(() => { kontakSiap = true; });
	// src/routes/berita/koreksi/+page.svelte — cara mengajukan koreksi/hak jawab + log koreksi publik.
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { graf, halamanWeb, remah } from '$lib/seo.js';
	import { REDAKSI } from '$lib/berita/redaksi.js';
	import { tanggalPanjang } from '$lib/berita/format.js';
	let { data } = $props();
	const path = '/berita/koreksi';
	const judul = 'Koreksi dan Hak Jawab SantriOnline News';
	const deskripsi = 'Cara mengajukan koreksi atau hak jawab atas berita SantriOnline News, beserta daftar koreksi yang sudah kami muat secara terbuka.';
	const ld = graf(halamanWeb({ path, name: judul, description: deskripsi }), remah([{ name: 'Berita', path: '/berita' }, { name: 'Koreksi', path }]));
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
		<h1>Koreksi dan Hak Jawab</h1>
		<div class="brt-teks">
			<h2>Cara mengajukan</h2>
			<p>Kirim email ke {#if kontakSiap}<a href="mailto:{REDAKSI.email}?subject=Koreksi%20berita%20SantriOnline%20News">{REDAKSI.email}</a>{:else}{REDAKSI.email.replace('@', ' [at] ')}{/if} dengan menyebut alamat (URL) berita, bagian yang keliru, data yang benar beserta buktinya, dan nama serta kontak Anda. Untuk hak jawab, sertakan tanggapan yang ingin dimuat.</p>
			<p>InsyaAllah kami tanggapi dalam 1–2 hari kerja. Koreksi yang diterima dimuat di bagian bawah berita yang bersangkutan dan tercantum di daftar berikut.</p>
			<h2>Daftar koreksi</h2>
			{#if data.koreksi.length}
				<ul>
					{#each data.koreksi as k (k.href + k.tanggal)}
						<li><time datetime={k.tanggal}>{tanggalPanjang(k.tanggal)}</time> — <a href={k.href}>{k.judul}</a>: {k.catatan}</li>
					{/each}
				</ul>
			{:else}
				<p role="status">Belum ada koreksi yang dimuat.</p>
			{/if}
		</div>
	</div>
</section>
