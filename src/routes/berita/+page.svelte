<script lang="ts">
	// src/routes/berita/+page.svelte — indeks SantriOnline News. Keadaan kosong ditampilkan jujur.
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import KartuBerita from '$lib/components/berita/KartuBerita.svelte';
	import PanelRedaksi from '$lib/components/berita/PanelRedaksi.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { daftarItem, graf, halamanWeb, remah } from '$lib/seo.js';

	let { data } = $props();
	const judul = 'SantriOnline News: Berita Pesantren, TPQ, dan Dunia Santri';
	const deskripsi = 'Kabar pesantren, TPQ, bahtsul masail, masjid, dan dunia santri dari SantriOnline News. Setiap berita ditelaah penyunting sebelum terbit.';
	const canonical = 'https://santrionline.com/berita';
	const ld = $derived(
		graf(
			halamanWeb({ tipe: 'CollectionPage', path: '/berita', name: judul, description: deskripsi }),
			remah([{ name: 'Berita', path: '/berita' }]),
			data.berita.length ? daftarItem({ name: 'Berita terbaru', path: '/berita', item: data.berita.map((b) => ({ name: b.judul, url: b.href })) }) : null
		)
	);
</script>

<svelte:head>
	<title>{judul}</title>
	<meta name="description" content={deskripsi} />
	<link rel="canonical" href={canonical} />
	<meta name="robots" content="index, follow, max-image-preview:large" />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={judul} />
	<meta property="og:description" content={deskripsi} />
	<MetaGambar src={ogWeb('/berita')} alt="SantriOnline News" />
	<JsonLd data={ld} />
</svelte:head>

<section class="brt-top">
	<div class="wrap">
		<span class="eyebrow"><span class="dot"></span>SantriOnline News</span>
		<h1>Berita Pesantren, TPQ, dan Dunia Santri</h1>
		<p class="lead">Kabar dari pondok, TPQ, masjid, forum bahtsul masail, dan teknologi pesantren. Setiap naskah ditulis orang yang bertanggung jawab dan disetujui penyunting sebelum terbit.</p>
		<nav aria-label="Kategori berita">
			<ul class="brt-kat">
				<li><a href="/berita" aria-current="page">Semua</a></li>
				{#each data.kategori as k (k.slug)}
					<li><a href="/berita/kategori/{k.slug}">{k.jumlah ? `${k.label} (${k.jumlah})` : k.label}</a></li>
				{/each}
			</ul>
		</nav>
	</div>
</section>

<section>
	<div class="wrap">
		{#if data.berita.length}
			<h2 class="brt-sr">Berita terbaru</h2>
			<ul class="brt-grid">
				{#each data.berita as b (b.slug)}
					<li><KartuBerita berita={b} /></li>
				{/each}
			</ul>
		{:else}
			<div class="brt-kosong" role="status">
				<h2>Belum ada berita yang terbit</h2>
				<p>SantriOnline News baru dibuka. Berita pertama akan tampil di sini setelah lolos telaah penyunting. Punya kabar dari pesantren, TPQ, atau masjid Anda? Kirim lewat kontak redaksi di bawah.</p>
			</div>
		{/if}
		<PanelRedaksi />
	</div>
</section>
