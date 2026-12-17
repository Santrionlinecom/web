<script lang="ts">
	// src/routes/berlangganan/+page.svelte — daftar feed resmi santrionline.com (RSS + JSON Feed).
	import JsonLd from '$lib/components/JsonLd.svelte';
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { graf, halamanWeb, remah } from '$lib/seo.js';
	import { DAFTAR_FEED } from '$lib/daftar-feed.js';
	import SalinAlamat from '$lib/components/berita/SalinAlamat.svelte';
	const path = '/berlangganan';
	const judul = 'Berlangganan SantriOnline lewat RSS dan JSON Feed';
	const deskripsi = 'Daftar feed resmi SantriOnline: berita, blog, hasil bahtsul masail, kitab, dan video. Tempel alamatnya di Feedly, Inoreader, atau pembaca feed lain.';
	const ld = graf(halamanWeb({ path, name: judul, description: deskripsi }), remah([{ name: 'Berlangganan', path }]));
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
		<span class="eyebrow"><span class="dot"></span>Feed resmi</span>
		<h1>Berlangganan SantriOnline</h1>
		<div class="brt-teks">
			<p>Ikuti kabar terbaru tanpa mendaftar akun. Salin salah satu alamat di bawah ke pembaca feed (Feedly, Inoreader, NetNewsWire, atau aplikasi podcast/berita yang mendukung RSS).</p>
			<ul class="brt-feed">
				{#each DAFTAR_FEED as f (f.href)}
					<li>
						<b>{f.judul}</b><span>{f.ket}</span>
						<SalinAlamat url="https://santrionline.com{f.href}" label={f.judul} />
						<a class="brt-buka" href={f.href}>Buka feed</a>
					</li>
				{/each}
			</ul>
			<h2>Cara memakai</h2>
			<ol class="brt-langkah">
				<li>Buka pembaca feed Anda dan pilih "Tambah" atau "Follow".</li>
				<li>Tempel alamat feed di atas, misalnya <code>https://santrionline.com/rss.xml</code>.</li>
				<li>Kabar baru akan muncul otomatis. Berhenti berlangganan cukup dengan menghapus feed dari aplikasi Anda.</li>
			</ol>
			<p>Feed tidak memakai pelacak dan tidak meminta data pribadi. Berita ditelaah penyunting sebelum terbit; lihat <a href="/berita/pedoman-pemberitaan">pedoman pemberitaan</a>.</p>
		</div>
	</div>
</section>
