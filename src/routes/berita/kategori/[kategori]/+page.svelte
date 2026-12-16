<script lang="ts">
	// src/routes/berita/kategori/[kategori]/+page.svelte
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import KartuBerita from '$lib/components/berita/KartuBerita.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { daftarItem, graf, halamanWeb, rapikanDeskripsi, remah } from '$lib/seo.js';

	let { data } = $props();
	const k = $derived(data.kategori);
	const path = $derived(`/berita/kategori/${k.slug}`);
	const canonical = $derived(`https://santrionline.com${path}`);
	const judul = $derived(`${k.label}: Berita Terbaru | SantriOnline News`);
	const deskripsi = $derived(rapikanDeskripsi(`Berita ${k.label} dari SantriOnline News. ${k.ket}`, 'Setiap berita ditelaah penyunting sebelum terbit.'));
	const ld = $derived(
		graf(
			halamanWeb({ tipe: 'CollectionPage', path, name: judul, description: deskripsi }),
			remah([
				{ name: 'Berita', path: '/berita' },
				{ name: k.label, path }
			]),
			data.berita.length ? daftarItem({ name: k.label, path, item: data.berita.map((b) => ({ name: b.judul, url: b.href })) }) : null
		)
	);
</script>

<svelte:head>
	<title>{judul}</title>
	<meta name="description" content={deskripsi} />
	<link rel="canonical" href={canonical} />
	<meta name="robots" content={data.berita.length ? 'index, follow, max-image-preview:large' : 'noindex, follow'} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={judul} />
	<meta property="og:description" content={deskripsi} />
	<MetaGambar src={ogWeb(path)} alt={`${k.label} — SantriOnline News`} />
	<JsonLd data={ld} />
</svelte:head>

<section class="brt-top">
	<div class="wrap">
		<span class="eyebrow"><span class="dot"></span>SantriOnline News</span>
		<h1>{k.label}</h1>
		<p class="lead">{k.ket}</p>
		<nav aria-label="Kategori berita">
			<ul class="brt-kat">
				<li><a href="/berita">Semua</a></li>
				{#each data.semuaKategori as s (s.slug)}
					<li><a href="/berita/kategori/{s.slug}" aria-current={s.slug === k.slug ? 'page' : undefined}>{s.label}</a></li>
				{/each}
			</ul>
		</nav>
	</div>
</section>
<section>
	<div class="wrap">
		{#if data.berita.length}
			<h2 class="brt-sr">Daftar berita {k.label}</h2>
			<ul class="brt-grid">
				{#each data.berita as b (b.slug)}<li><KartuBerita berita={b} /></li>{/each}
			</ul>
		{:else}
			<div class="brt-kosong" role="status">
				<h2>Belum ada berita {k.label}</h2>
				<p>Belum ada naskah di kategori ini yang lolos telaah penyunting. Kabar dari lembaga Anda bisa dikirim ke redaksi lewat <a href="/berita/redaksi">halaman Redaksi</a>.</p>
			</div>
		{/if}
		<p class="brt-meta" style="margin-bottom:40px"><a href="/berita">← Semua berita</a> · <a href="/berlangganan">Berlangganan lewat RSS</a></p>
	</div>
</section>
