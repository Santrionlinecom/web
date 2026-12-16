<script lang="ts">
	// src/lib/components/berita/KartuBerita.svelte — kartu ringkas satu berita (tanpa gambar: halaman tetap ringan).
	import { tanggalPendek } from '$lib/berita/format.js';
	type B = { href: string; judul: string; ringkas: string; tanggal_terbit: string; penulis: string; kategori: { slug: string; label: string } };
	let { berita, tingkat = 2 }: { berita: B; tingkat?: 2 | 3 } = $props();
</script>

<article class="brt-kartu">
	<span class="tag t-free">{berita.kategori.label}</span>
	{#if tingkat === 3}
		<h3><a href={berita.href}>{berita.judul}</a></h3>
	{:else}
		<h2><a href={berita.href}>{berita.judul}</a></h2>
	{/if}
	<p>{berita.ringkas}</p>
	<p class="brt-meta"><time datetime={berita.tanggal_terbit}>{tanggalPendek(berita.tanggal_terbit)}</time><span>Oleh {berita.penulis}</span></p>
</article>
