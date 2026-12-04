<script lang="ts">
	// /katalog/[jenis]/[slug] — halaman detail publik (SEO) satu item katalog:
	// sampul, judul, deskripsi, daftar isi (judul saja), harga, CTA ke app.
	// Isi bab/materi tidak pernah ditampilkan di sini — baca/ikuti di app.
	import KartuKatalog from '$lib/components/ui/KartuKatalog.svelte';
	import Bintang from '$lib/components/etalase/Bintang.svelte';
	import NilaiBintang from '$lib/components/etalase/NilaiBintang.svelte';
	import { urlBacaKitab, urlDaftarKitab } from '$lib/kitab-cta.js';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { graf, penerbit, rapikanDeskripsi, remah } from '$lib/seo.js';
	import { atributAplikasi } from '$lib/produk-platform.js';

	let { data } = $props();
	const item = $derived(data.item);
	const ASAL = 'https://santrionline.com';
	const kanonik = $derived(`${ASAL}/katalog/${item.jenis}/${item.slug}`);
	const labelJenis: Record<string, string> = {
		kitab: 'Kitab Digital', buku: 'Novel & Buku', kursus: 'Kursus', produk: 'Aplikasi & Produk Digital', game: 'Game', belajar: 'Ruang Belajar', alat: 'Alat Bantu'
	};
	// Tab daftar yang memuat item ini. Hanya /katalog/{semua,kitab,buku,kursus,produk} yang ada;
	// alat tampil di rak produk, game & ruang belajar di "semua" (jangan menautkan URL 404).
	const tabJenis = $derived(item.jenis === 'alat' ? 'produk' : ['kitab', 'buku', 'kursus', 'produk'].includes(item.jenis) ? item.jenis : 'semua');
	const kitab = $derived(item.jenis === 'kitab');
	const ctaBaca = $derived(urlBacaKitab(item.slug));
	const ctaDaftar = $derived(urlDaftarKitab(item.slug));
	const paragrafPenuh = $derived((item.deskripsi && item.deskripsi !== item.ringkasan ? item.deskripsi : '').split(/\n{2,}|\r\n\r\n/).map((p: string) => p.trim()).filter(Boolean));
	// Kitab: etalase hanya memberi cuplikan (±2 paragraf / 420 huruf); isi utuh di app.
	const paragraf = $derived.by(() => {
		if (!kitab) return paragrafPenuh;
		const out: string[] = [];
		let sisa = 420;
		for (const p of paragrafPenuh.slice(0, 2)) {
			if (sisa <= 40) break;
			out.push(p.length > sisa ? p.slice(0, sisa).replace(/\s+\S*$/, '') + '…' : p);
			sisa -= p.length;
		}
		return out;
	});
	const terpotong = $derived(kitab && paragraf.join('').length < paragrafPenuh.join('').length);
	const inisial = $derived(item.judul.split(/\s+/).slice(0, 2).map((k: string) => k[0]?.toUpperCase() ?? '').join(''));
	const sampulAbs = $derived(item.sampul ? (item.sampul.startsWith('http') ? item.sampul : ASAL + item.sampul) : `${ASAL}/katalog/kampung-hero.webp`);
	const label = $derived(labelJenis[item.jenis] ?? 'Katalog');
	// Ringkasan dari DB bisa kosong/pendek/panjang: meta dirapikan ke 70–160 karakter.
	const deskripsiMeta = $derived(
		rapikanDeskripsi(
			item.ringkasan || item.deskripsi,
			`${label} “${item.judul}” di katalog SantriOnline${item.gratis ? ', gratis' : ''}. ${item.aksi} langsung di aplikasi.`
		)
	);
	const TIPE: Record<string, string> = { kitab: 'Book', buku: 'Book', kursus: 'Course', produk: 'SoftwareApplication', alat: 'SoftwareApplication', game: 'VideoGame' };
	// Offer hanya bila harganya jelas dalam rupiah (gratis = 0); harga koin/bab tidak punya padanan IDR.
	const hargaIdr = $derived(item.gratis ? '0' : /^Rp\s?[\d.]+$/.test(item.harga) ? item.harga.replace(/\D/g, '') : null);

	const jsonLd = $derived(
		graf(
			{
				'@type': TIPE[item.jenis] ?? 'CreativeWork',
				'@id': `${kanonik}#karya`,
				name: item.judul,
				description: deskripsiMeta,
				image: sampulAbs,
				url: kanonik,
				inLanguage: 'id',
				...(item.jenis === 'kursus' ? { provider: penerbit(), isAccessibleForFree: true } : {}),
				// Sistem operasi mengikuti berkas produk (APK = Android, EXE = Windows); paket ZIP tanpa OS.
				...atributAplikasi(item.jenis, item.platform),
				...(item.jenis === 'kitab' || item.jenis === 'buku' ? { publisher: penerbit() } : {}),
				...(item.penulis ? { author: { '@type': 'Person', name: item.penulis } } : {}),
				...(data.rating.jumlah > 0
					? { aggregateRating: { '@type': 'AggregateRating', ratingValue: data.rating.rata, ratingCount: data.rating.jumlah, bestRating: 5, worstRating: 1 } }
					: {}),
				...(hargaIdr !== null
					? { offers: { '@type': 'Offer', price: hargaIdr, priceCurrency: 'IDR', availability: 'https://schema.org/InStock', url: item.href } }
					: {}),
				contentLocation: { '@type': 'Place', name: 'Indonesia', address: { '@type': 'PostalAddress', addressCountry: 'ID' } }
			},
			remah([
				{ name: 'Katalog', path: '/katalog/semua' },
				...(tabJenis === 'semua' ? [] : [{ name: labelJenis[tabJenis], path: `/katalog/${tabJenis}` }]),
				{ name: item.judul, path: `/katalog/${item.jenis}/${item.slug}` }
			])
		)
	);
</script>

<svelte:head>
	<title>{item.judul} — {label} | SantriOnline</title>
	<meta name="description" content={deskripsiMeta} />
	<link rel="canonical" href={kanonik} />
	<meta name="language" content="id" />
	<meta name="geo.region" content="ID" />
	<meta name="geo.placename" content="Indonesia" />
	<link rel="alternate" hreflang="id" href={kanonik} />
	<link rel="alternate" hreflang="x-default" href={kanonik} />
	<meta property="og:type" content={item.jenis === 'buku' || item.jenis === 'kitab' ? 'book' : 'website'} />
	<meta property="og:title" content={item.judul} />
	<meta property="og:description" content={deskripsiMeta} />
	<meta property="og:image" content={sampulAbs} />
	<meta property="og:url" content={kanonik} />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content="SantriOnline" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={item.judul} />
	<meta name="twitter:description" content={deskripsiMeta} />
	<meta name="twitter:image" content={sampulAbs} />
	<JsonLd data={jsonLd} />
</svelte:head>

<div class="sb-tw mx-auto w-full max-w-5xl px-4 pb-28 pt-6 text-so-ink sm:px-6 sm:pb-16">
	<nav class="flex flex-wrap items-center gap-1 text-xs text-so-muted" aria-label="Remah roti">
		<a href="/katalog/semua" class="font-bold text-so-green hover:underline">Katalog</a>
		<span aria-hidden="true">›</span>
		<a href={`/katalog/${tabJenis}`} class="font-bold text-so-green hover:underline">{labelJenis[item.jenis] ?? item.jenis}</a>
		<span aria-hidden="true">›</span>
		<span class="truncate">{item.judul}</span>
	</nav>

	<article class="mt-4 grid gap-6 sm:grid-cols-[14rem_1fr] lg:grid-cols-[17rem_1fr]">
		<figure class="mx-auto w-48 sm:w-full">
			<div class="relative aspect-[2/3] overflow-hidden rounded-2xl border border-so-border/80 bg-so-cream shadow-md">
				{#if item.sampul}
					<img src={item.sampul} alt={`Sampul ${item.judul}`} width="480" height="720" fetchpriority="high" class="h-full w-full object-cover" />
				{:else}
					<div class="grid h-full w-full place-items-center bg-gradient-to-br from-so-green to-so-green-3 font-display text-5xl font-bold text-white/90">{inisial}</div>
				{/if}
			</div>
		</figure>

		<div class="min-w-0">
			<p class="text-[11px] font-bold uppercase tracking-[0.2em] text-so-accent-ink">{labelJenis[item.jenis] ?? item.jenis}{item.kategori ? ` · ${item.kategori}` : ''}</p>
			<h1 class="font-display mt-1 text-2xl font-bold leading-tight tracking-tight text-so-green sm:text-3xl lg:text-4xl">{item.judul}</h1>
			{#if item.penulis}<p class="mt-1 text-sm font-semibold text-so-ink/80">Karya {item.penulis}</p>{/if}
			{#if data.rating.jumlah}<a href="#rating-judul" class="mt-2 inline-block"><Bintang rata={data.rating.rata} jumlah={data.rating.jumlah} ukuran="besar" /></a>{/if}
			{#if item.ringkasan}<p class="mt-2 text-sm text-so-muted sm:text-base">{item.ringkasan}</p>{/if}

			<div class="mt-4 flex flex-wrap items-center gap-2 text-xs">
				<span class={`rounded-full px-3 py-1 font-bold ${item.gratis ? 'bg-emerald-50 text-emerald-700' : 'bg-so-cream text-so-green'}`}>{item.harga}</span>
				{#each item.meta as m}
					<span class="rounded-full border border-so-border bg-white px-3 py-1 text-so-muted"><b class="text-so-ink">{m.nilai}</b> {m.label}</span>
				{/each}
			</div>

			{#if kitab}
				<div class="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					<a href={ctaBaca} rel="noopener" data-cta="baca-kitab" class="inline-flex items-center justify-center gap-2 rounded-full bg-so-green px-7 py-3 text-base font-bold text-white shadow-md transition hover:bg-so-green-3">
						<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C5 4 8.5 4 12 6c3.5-2 7-2 10-.5V19c-3-1.5-6.5-1.5-10 .5-3.5-2-7-2-10-.5Z"/><path d="M12 6v13.5"/></svg>
						Baca seperti kitab
					</a>
					<a href={ctaDaftar} rel="noopener" data-cta="daftar-kitab" class="inline-flex items-center justify-center rounded-full border-2 border-so-green bg-white px-6 py-2.5 text-sm font-bold text-so-green transition hover:bg-so-cream">Daftar gratis</a>
				</div>
				<p class="mt-2 text-[11px] text-so-muted">Halaman dibalik seperti kitab sungguhan di app.santrionline.com. Daftar gratis dengan akun Google — setelah masuk Anda langsung kembali ke kitab ini.</p>
			{:else}
				<div class="mt-5 flex flex-wrap gap-2">
					<a href={item.href} rel="noopener" class="inline-flex items-center justify-center rounded-full bg-so-green px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-so-green-3">{item.aksi} di Aplikasi →</a>
					<a href={`/katalog/${tabJenis}`} class="inline-flex items-center justify-center rounded-full border border-so-border bg-white px-5 py-2.5 text-sm font-bold text-so-green transition hover:bg-so-cream">Lihat {labelJenis[item.jenis] ?? 'katalog'} lain</a>
				</div>
				<p class="mt-2 text-[11px] text-so-muted">Masuk gratis dengan akun Google di app.santrionline.com.</p>
			{/if}

			{#if paragraf.length}
				<section class="prose-so mt-6 max-w-none text-sm leading-relaxed text-so-ink/90 sm:text-[15px]" aria-label="Deskripsi">
					<h2 class="font-display text-lg font-bold text-so-green">Tentang {labelJenis[item.jenis]?.split(' ')[0].toLowerCase() ?? 'item'} ini</h2>
					{#each paragraf as p}<p class="mt-2">{p}</p>{/each}
					{#if terpotong}<p class="mt-2"><a href={ctaBaca} rel="noopener" class="font-bold text-so-green hover:underline">Lanjutkan di aplikasi →</a></p>{/if}
				</section>
			{/if}
			<NilaiBintang jenis={item.jenis} slug={item.slug} awal={data.rating} />

			{#if kitab}
				<section class="mt-6 rounded-2xl border border-so-gold/30 bg-[#fffdf7] p-4 shadow-sm" aria-label="Ajakan membaca">
					<h2 class="font-display text-base font-bold text-so-green">Teruskan membaca di aplikasi</h2>
					<p class="mt-1 text-sm text-so-muted">Teks lengkap, halaman yang dibalik seperti kitab, dan tanya jawab tentang isinya — gratis di app.santrionline.com.</p>
					<div class="mt-3 flex flex-wrap gap-2">
						<a href={ctaBaca} rel="noopener" class="inline-flex items-center rounded-full bg-so-green px-5 py-2 text-sm font-bold text-white hover:bg-so-green-3">Baca seperti kitab</a>
						<a href={`/katalog/${tabJenis}`} class="inline-flex items-center rounded-full border border-so-border bg-white px-5 py-2 text-sm font-bold text-so-green hover:bg-so-cream">Lihat kitab lain</a>
					</div>
				</section>
			{/if}

			{#if item.daftar.length}
				<section class="mt-6" aria-label="Daftar isi">
					<h2 class="font-display text-lg font-bold text-so-green">Daftar isi <span class="text-sm font-normal text-so-muted">({item.daftar.length})</span></h2>
					<ol class="mt-2 divide-y divide-so-border/60 rounded-2xl border border-so-border/80 bg-white">
						{#each item.daftar.slice(0, 30) as d}
							<li class="flex items-baseline gap-3 px-4 py-2 text-sm"><span class="w-7 shrink-0 text-right text-xs font-bold text-so-muted">{d.nomor}</span><span class="min-w-0 truncate">{d.judul}</span></li>
						{/each}
						{#if item.daftar.length > 30}
							<li class="px-4 py-2 text-xs text-so-muted">… dan {item.daftar.length - 30} lagi di aplikasi.</li>
						{/if}
					</ol>
				</section>
			{/if}
		</div>
	</article>

	{#if data.sejenis.length}
		<section class="mt-10" aria-label="Lainnya">
			<div class="flex items-center justify-between px-1">
				<h2 class="font-display text-lg font-bold text-so-green">{labelJenis[item.jenis] ?? 'Katalog'} lainnya</h2>
				<a href={`/katalog/${tabJenis}`} class="text-xs font-bold text-so-green hover:underline">Lihat Semua</a>
			</div>
			<div class="mt-3 flex snap-x gap-3 overflow-x-auto pb-2 sm:gap-4" style="scrollbar-width:thin">
				{#each data.sejenis as s (s.slug)}<KartuKatalog item={s} />{/each}
			</div>
		</section>
	{/if}
</div>
