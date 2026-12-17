<script lang="ts">
	// src/routes/berita/[slug]/+page.svelte — detail berita: NewsArticle, penulis, penyunting, sumber, koreksi.
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import KartuBerita from '$lib/components/berita/KartuBerita.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { ASAL, graf, penerbit, rapikanDeskripsi, remah } from '$lib/seo.js';
	import { keteranganGambar, tanggalPanjang } from '$lib/berita/format.js';

	let { data } = $props();
	const b = $derived(data.berita);
	const deskripsi = $derived(rapikanDeskripsi(b.ringkas, 'Berita SantriOnline News.'));
	const gambar = $derived(ogWeb(b.href, b.gambar?.url));
	const ld = $derived(
		graf(
			{
				'@type': 'NewsArticle',
				'@id': `${b.url}#berita`,
				headline: b.judul.slice(0, 110),
				description: deskripsi,
				url: b.url,
				mainEntityOfPage: { '@type': 'WebPage', '@id': b.url },
				datePublished: b.tanggal_terbit,
				dateModified: b.diperbarui ?? b.tanggal_terbit,
				image: [gambar],
				articleSection: b.kategori.label,
				inLanguage: 'id-ID',
				isAccessibleForFree: true,
				wordCount: b.kata,
				author: [{ '@type': 'Person', name: b.penulis }],
				editor: { '@type': 'Person', name: b.penyunting },
				publisher: { ...penerbit(), logo: { '@type': 'ImageObject', url: `${ASAL}/logo-santrionline.png` } },
				...(b.lokasi ? { contentLocation: { '@type': 'Place', name: b.lokasi } } : {}),
				...(b.koreksi.length ? { correction: b.koreksi.map((k) => ({ '@type': 'CorrectionComment', text: k.catatan, datePublished: k.tanggal })) } : {})
			},
			remah([
				{ name: 'Berita', path: '/berita' },
				{ name: b.kategori.label, path: `/berita/kategori/${b.kategori.slug}` },
				{ name: b.judul, path: b.href }
			])
		)
	);
</script>

<svelte:head>
	<title>{b.judul} | SantriOnline News</title>
	<meta name="description" content={deskripsi} />
	<link rel="canonical" href={b.url} />
	<meta name="robots" content="index, follow, max-image-preview:large" />
	<meta name="author" content={b.penulis} />
	<meta property="og:type" content="article" />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content={b.url} />
	<meta property="og:title" content={b.judul} />
	<meta property="og:description" content={deskripsi} />
	<meta property="article:published_time" content={b.tanggal_terbit} />
	{#if b.diperbarui}<meta property="article:modified_time" content={b.diperbarui} />{/if}
	<meta property="article:section" content={b.kategori.label} />
	<MetaGambar src={gambar} alt={b.gambar?.alt ?? b.judul} />
	<JsonLd data={ld} />
</svelte:head>

<div class="wrap">
	<article class="brt-artikel">
		<nav class="brt-meta" aria-label="Remah roti"><a href="/berita">Berita</a> › <a href="/berita/kategori/{b.kategori.slug}">{b.kategori.label}</a></nav>
		<div class="brt-top" style="padding-top:12px">
			<h1>{b.judul}</h1>
			<p class="lead">{b.ringkas}</p>
			<p class="brt-meta">
				<span>Oleh <b>{b.penulis}</b></span>
				<span>Disunting {b.penyunting}</span>
				<span>Terbit <time datetime={b.tanggal_terbit}>{tanggalPanjang(b.tanggal_terbit)}</time></span>
				{#if b.diperbarui}<span>Diperbarui <time datetime={b.diperbarui}>{tanggalPanjang(b.diperbarui)}</time></span>{/if}
				{#if b.lokasi}<span>{b.lokasi}</span>{/if}
			</p>
		</div>
		{#if b.gambar}
			<figure data-jenis-gambar={b.gambar.jenis}>
				<img src={b.gambar.url} alt={b.gambar.alt} loading="eager" decoding="async" width="1200" height="675" />
				<figcaption>{keteranganGambar(b.gambar)}</figcaption>
			</figure>
		{/if}
		<div class="brt-isi">{@html b.html}</div>

		<section class="brt-kotak" aria-labelledby="sumber-berita">
			<h2 id="sumber-berita">Sumber</h2>
			<ul>
				{#each b.sumber as s (s.nama)}
					<li>{#if s.url}<a href={s.url} rel="noopener nofollow" target="_blank">{s.nama}</a>{:else}{s.nama}{/if}</li>
				{/each}
			</ul>
		</section>
		{#if b.koreksi.length}
			<section class="brt-kotak" aria-labelledby="koreksi-berita">
				<h2 id="koreksi-berita">Koreksi</h2>
				<ul>
					{#each b.koreksi as k (k.tanggal)}
						<li><time datetime={k.tanggal}>{tanggalPanjang(k.tanggal)}</time>: {k.catatan}</li>
					{/each}
				</ul>
			</section>
		{/if}
		<p class="brt-meta">
			Menemukan kekeliruan? <a href="/berita/koreksi">Ajukan koreksi atau hak jawab</a> · <a href="/berita/pedoman-pemberitaan">Pedoman pemberitaan</a> · <a href="/berlangganan">Berlangganan</a>
		</p>
	</article>
	{#if data.lain.length}
		<section aria-labelledby="berita-lain">
			<h2 id="berita-lain" class="sec">Berita lainnya</h2>
			<ul class="brt-grid">
				{#each data.lain as l (l.slug)}<li><KartuBerita berita={l} tingkat={3} /></li>{/each}
			</ul>
		</section>
	{/if}
</div>
