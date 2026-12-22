<script lang="ts">
	import { onMount as saatKontakSiap } from 'svelte';
	let kontakSiap = $state(false);
	saatKontakSiap(() => { kontakSiap = true; });
	// src/lib/components/berita/PanelRedaksi.svelte — tautan transparansi redaksi + langganan (indeks & kategori).
	import { REDAKSI } from '$lib/berita/redaksi.js';
</script>

<div class="brt-panel">
	<div class="card">
		<h2>Redaksi &amp; pedoman</h2>
		<ul>
			<li><a href="/berita/redaksi">Susunan redaksi dan alur telaah</a></li>
			<li><a href="/berita/pedoman-pemberitaan">Pedoman pemberitaan</a></li>
			<li><a href="/berita/koreksi">Koreksi dan hak jawab</a></li>
		</ul>
	</div>
	<div class="card">
		<h2>Kirim kabar</h2>
		<p>Kabar dari pesantren, TPQ, masjid, atau forum bahtsul masail Anda? Kirim ke {#if kontakSiap}<a href="mailto:{REDAKSI.email}?subject=Kabar%20untuk%20SantriOnline%20News">{REDAKSI.email}</a>{:else}{REDAKSI.email.replace('@', ' [at] ')}{/if} beserta narasumber yang bisa dihubungi.</p>
	</div>
	<div class="card">
		<h2>Berlangganan</h2>
		<p>Ikuti lewat <a href="/berita/rss.xml">RSS berita</a> atau <a href="/berlangganan">semua feed SantriOnline</a> di pembaca feed favorit Anda.</p>
	</div>
</div>
