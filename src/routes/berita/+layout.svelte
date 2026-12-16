<script lang="ts">
	// src/routes/berita/+layout.svelte — SantriOnline News: gaya bersama + autodiscovery feed berita.
	import '$lib/css/utilitas.css';
	import '$lib/berita/berita.css';
	let { children } = $props();
</script>

<svelte:head>
	<link rel="alternate" type="application/rss+xml" title="SantriOnline News (RSS)" href="https://santrionline.com/berita/rss.xml" />
</svelte:head>
{@render children()}
