<script lang="ts">
	// src/lib/components/HalamanGlobal.svelte
	// Halaman jualan ebook "Work From Your Village With an AI Assistant" untuk /global (EN) dan /global/id (ID).
	// Isi + saklar terbit: $lib/global-ebook.js. Desain putih sederhana; tanpa header/footer situs keislaman.
	import MetaGambar from '$lib/components/MetaGambar.svelte';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { ogWeb } from '$lib/og-gambar.js';
	import { ASAL, graf, penerbit } from '$lib/seo.js';
	import logo from '$lib/assets/logo.png';
	import { GLOBAL_TERBIT, HARGA, ISI, JASA_URL, PATH, POLA_PLACEHOLDER, tautanBeli } from '$lib/global-ebook.js';

	let { lang }: { lang: 'en' | 'id' } = $props();

	const t = $derived(ISI[lang]);
	const canonicalUrl = $derived(`${ASAL}${PATH[lang]}`);
	const urlEn = `${ASAL}${PATH.en}`;
	const urlId = `${ASAL}${PATH.id}`;
	const beli = $derived(tautanBeli(lang));
	const pending = $derived(beli === '#');
	// Kartu pratinjau tautan khusus halaman ini (dirender dari kode, disimpan di static/).
	const ogGambar = $derived(ogWeb(PATH[lang], `${ASAL}/og-global-${lang}.png`));
	const isPlaceholder = (s: string) => POLA_PLACEHOLDER.test(s);
	const isiPlaceholder = (s: string) => s.replace(/^\[\[MAS ISI:\s*/, '').replace(/\]\]$/, '');

	const ld = $derived(
		graf(
			{
				'@type': 'WebPage',
				'@id': `${canonicalUrl}#halaman`,
				url: canonicalUrl,
				name: t.h1,
				description: t.description,
				inLanguage: t.inLanguage,
				isPartOf: { '@type': 'WebSite', '@id': `${ASAL}/#website`, name: 'SantriOnline', url: `${ASAL}/` },
				publisher: penerbit(),
				mainEntity: { '@id': `${canonicalUrl}#buku` }
			},
			{
				// Tanpa aggregateRating/review: belum ada ulasan pembeli sungguhan.
				'@type': ['Book', 'Product'],
				'@id': `${canonicalUrl}#buku`,
				name: t.h1,
				description: t.description,
				inLanguage: t.inLanguage,
				bookFormat: 'https://schema.org/EBook',
				numberOfPages: lang === 'en' ? 22 : 23,
				author: {
					'@type': 'Person',
					'@id': 'https://masyogik.santrionline.com/#person',
					name: 'Yogik Pratama Aprilian',
					url: JASA_URL
				},
				publisher: penerbit(),
				image: ogGambar,
				...(lang === 'en' ? { workTranslation: { '@id': `${urlId}#buku` } } : { translationOfWork: { '@id': `${urlEn}#buku` } }),
				// Offer hanya dipasang saat terbit dan tautan beli sudah ada.
				...(GLOBAL_TERBIT && !pending
					? {
							offers: {
								'@type': 'Offer',
								price: lang === 'en' ? HARGA.usd : HARGA.idr,
								priceCurrency: lang === 'en' ? 'USD' : 'IDR',
								availability: 'https://schema.org/InStock',
								url: beli
							}
						}
					: {})
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: lang === 'en' ? 'Home' : 'Beranda', item: `${ASAL}/` },
					...(lang === 'id' ? [{ '@type': 'ListItem', position: 2, name: 'Ebook (English)', item: urlEn }] : []),
					{ '@type': 'ListItem', position: lang === 'id' ? 3 : 2, name: t.h1, item: canonicalUrl }
				]
			},
			{
				'@type': 'FAQPage',
				'@id': `${canonicalUrl}#faq`,
				mainEntity: t.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
			}
		)
	);
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
	<link rel="canonical" href={canonicalUrl} />
	<link rel="alternate" hreflang="en" href={urlEn} />
	<link rel="alternate" hreflang="id" href={urlId} />
	<link rel="alternate" hreflang="x-default" href={urlEn} />
	<meta name="robots" content={GLOBAL_TERBIT ? 'index, follow' : 'noindex, follow'} />
	<meta property="og:type" content="book" />
	<meta property="og:locale" content={t.locale} />
	<meta property="og:locale:alternate" content={lang === 'en' ? 'id_ID' : 'en_US'} />
	<meta property="og:site_name" content="SantriOnline" />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:title" content={t.h1} />
	<meta property="og:description" content={t.description} />
	<MetaGambar src={ogGambar} alt={t.ogAlt} />
	<meta name="twitter:title" content={t.h1} />
	<meta name="twitter:description" content={t.description} />
	<JsonLd data={ld} />
</svelte:head>

<div class="gl min-h-screen bg-white text-so-ink" lang={t.lang}>
	{#if !GLOBAL_TERBIT}
		<p class="draf" role="note">{t.draf}</p>
	{/if}
	<header class="border-b border-so-border/80 bg-white px-4 sm:px-6">
		<div class="mx-auto flex max-w-5xl items-center justify-between gap-3 py-3">
			<a href="/" class="inline-flex items-center gap-2.5 text-base font-bold text-so-green">
				<img src={logo} alt="" width="36" height="36" class="size-9 rounded-xl object-cover" />
				SantriOnline
			</a>
			<nav class="flex items-center gap-1 text-sm font-bold" aria-label={lang === 'en' ? 'Language' : 'Bahasa'}>
				<a href={PATH.en} hreflang="en" class="lg" aria-current={lang === 'en' ? 'page' : undefined}>EN</a>
				<a href={PATH.id} hreflang="id" class="lg" aria-current={lang === 'id' ? 'page' : undefined}>ID</a>
			</nav>
		</div>
	</header>

	<main>
		<section class="border-b border-so-border/70 px-4 pt-10 pb-12 sm:px-6 lg:pt-16 lg:pb-16">
			<div class="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
				<div>
					<p class="eyebrow">{t.eyebrow}</p>
					<h1 class="mt-3 text-[2.15rem] leading-[1.12] font-extrabold tracking-[-0.02em] text-so-ink sm:text-5xl">{t.h1}</h1>
					<p class="mt-5 max-w-xl text-lg leading-8 text-so-muted">{t.lead}</p>
					<div class="mt-7 flex flex-wrap items-center gap-4">
						<a class="btn-utama" href={beli} data-pending={pending ? 'true' : undefined} aria-disabled={pending ? 'true' : undefined} rel={pending ? undefined : 'noopener'}>
							{t.beliLabel} · {t.hargaTampil}
						</a>
						<span class="text-sm text-so-muted">{pending ? t.pending : t.beliSub}</span>
					</div>
					<p class="jujur mt-6">{t.jujur}</p>
				</div>
				<figure class="sampul" aria-hidden="true">
					<span class="kk">SantriOnline</span>
					<span class="jj">{t.h1}</span>
					<span class="ss">{lang === 'en' ? 'Web, apps and automation from a village laptop. No office.' : 'Web, aplikasi, dan otomasi dari laptop di desa. Tanpa kantor.'}</span>
					<svg viewBox="0 0 236 110" class="mt-auto w-full" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
						<path d="M-4 70 C 30 54, 64 56, 96 64 S 170 46, 240 60 V 110 H -4 Z" fill="#f3f3f3" />
						<path d="M-4 86 H 240" />
						<path d="M30 86 V 60 H 60 V 86 Z" /><path d="M32 60 C 32 44, 58 44, 58 60 Z" /><path d="M45 45 V 39" fill="none" />
						<path d="M66 86 V 46 H 72 V 86 Z" /><path d="M66 46 C 66 40, 72 40, 72 46 Z" />
						<path d="M116 86 V 62 L 138 46 L 160 62 V 86 Z" /><rect x="120" y="66" width="9" height="8" fill="#f2c94c" /><rect x="148" y="66" width="9" height="8" fill="#f2c94c" />
						<path d="M170 74 H 220 M174 74 V 86 M216 74 V 86" fill="none" /><path d="M180 74 L 183 58 H 207 L 210 74 Z" /><path d="M186 61 H 204 V 70 H 186 Z" fill="#f2c94c" />
					</svg>
					<span class="pp">Yogik Pratama Aprilian</span>
				</figure>
			</div>
		</section>

		<section class="px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="siapa">
			<div class="mx-auto max-w-5xl"><div class="max-w-3xl">
				<h2 id="siapa" class="judul">{t.siapaJudul}</h2>
				<ul class="mt-5 space-y-3">
					{#each t.siapaFakta as f (f)}
						<li class="fakta">{f}</li>
					{/each}
				</ul>
				{#if isPlaceholder(t.siapaPlaceholder)}
					<p class="ph mt-6"><b>MAS ISI:</b> {isiPlaceholder(t.siapaPlaceholder)}</p>
				{:else}
					<p class="mt-6 text-lg leading-8 text-so-muted">{t.siapaPlaceholder}</p>
				{/if}
			</div></div>
		</section>

		<section class="border-y border-so-border/70 bg-so-cream px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="isi">
			<div class="mx-auto max-w-5xl">
				<h2 id="isi" class="judul">{t.isiJudul}</h2>
				<ol class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each t.isiBab as b, i (b.judul)}
						<li class="kartu">
							<span class="no">{i + 1}</span>
							<span class="block font-bold text-so-ink">{b.judul}</span>
							<span class="mt-1 block text-sm leading-6 text-so-muted">{b.isi}</span>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<section class="px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="bukti">
			<div class="mx-auto max-w-5xl">
				<h2 id="bukti" class="judul">{t.buktiJudul}</h2>
				<p class="mt-3 max-w-2xl text-so-muted">{t.buktiLead}</p>
				<ul class="mt-6 grid gap-4 sm:grid-cols-2">
					{#each t.bukti as b (b.judul)}
						<li class="kartu">
							<span class="block font-bold text-so-ink">{b.judul}</span>
							<span class="mt-1 block text-sm leading-6 text-so-muted">{b.isi}</span>
							{#if b.href}
								<a class="mt-2 inline-block py-2 text-sm font-bold text-so-green underline underline-offset-4" href={b.href} rel="noopener">{b.tautan} ↗</a>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="border-y border-so-border/70 bg-so-cream px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="harga">
			<div class="mx-auto max-w-5xl"><div class="max-w-3xl">
				<h2 id="harga" class="judul">{t.hargaJudul}</h2>
				<div class="harga mt-6">
					<p class="text-4xl font-extrabold tracking-[-0.02em] text-so-ink">{t.hargaTampil}</p>
					<p class="mt-1 text-sm font-semibold text-[#7a5c00]">{t.hargaCatatan}</p>
					<ul class="mt-5 space-y-2">
						{#each t.hargaIsi as h (h)}
							<li class="fakta">{h}</li>
						{/each}
					</ul>
					<div class="mt-6 flex flex-wrap items-center gap-4">
						<a class="btn-utama" href={beli} data-pending={pending ? 'true' : undefined} aria-disabled={pending ? 'true' : undefined} rel={pending ? undefined : 'noopener'}>{t.beliLabel}</a>
						<a class="text-sm font-bold text-so-green underline underline-offset-4" href={t.bahasaLain.href} hreflang={lang === 'en' ? 'id' : 'en'}>{t.bahasaLain.label} ({t.bahasaLain.harga})</a>
					</div>
					<p class="jujur mt-6">{t.jujur}</p>
				</div>
			</div></div>
		</section>

		<section class="px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="faq">
			<div class="mx-auto max-w-5xl"><div class="max-w-3xl">
				<h2 id="faq" class="judul">{t.faqJudul}</h2>
				<div class="mt-6 divide-y divide-so-border border-y border-so-border">
					{#each t.faq as f (f.q)}
						<details class="group py-4">
							<summary class="cursor-pointer list-none font-bold text-so-ink">{f.q}</summary>
							<p class="mt-2 leading-7 text-so-muted">{f.a}</p>
						</details>
					{/each}
				</div>
				<p class="mt-8">
					<a class="btn-garis" href={JASA_URL} rel="noopener">{t.jasaLabel} ↗</a>
				</p>
			</div></div>
		</section>
	</main>

	<footer class="border-t border-so-border/80 px-4 py-8 text-sm text-so-muted sm:px-6">
		<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
			<p>© 2026 Yogik Pratama Aprilian · SantriOnline</p>
			<p>{t.penutup}</p>
		</div>
	</footer>
</div>

<style>
	.gl {
		font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
	}
	.draf {
		margin: 0;
		background: #fff8dc;
		border-bottom: 1px solid #e5c76b;
		color: #5c4400;
		font-size: 0.85rem;
		font-weight: 600;
		text-align: center;
		padding: 0.45rem 1rem;
	}
	.eyebrow {
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--color-so-accent-ink);
	}
	.judul {
		font-size: 1.75rem;
		line-height: 1.2;
		font-weight: 800;
		letter-spacing: -0.01em;
		color: var(--color-so-ink);
	}
	.lg {
		border-radius: 999px;
		padding: 0.35rem 0.75rem;
		color: var(--color-so-muted);
	}
	.lg[aria-current='page'] {
		background: #111;
		color: #fff;
	}
	.btn-utama {
		display: inline-flex;
		align-items: center;
		border-radius: 999px;
		background: #111;
		color: #fff;
		font-weight: 800;
		padding: 0.85rem 1.5rem;
	}
	.btn-utama[data-pending] {
		background: #ececec;
		color: #333;
		border: 1px dashed #777;
		cursor: not-allowed;
	}
	.btn-garis {
		display: inline-flex;
		border-radius: 999px;
		border: 1px solid #111;
		color: #111;
		font-weight: 800;
		padding: 0.7rem 1.3rem;
	}
	.jujur {
		max-width: 36rem;
		border-left: 3px solid #111;
		padding: 0.25rem 0 0.25rem 0.9rem;
		font-size: 0.95rem;
		line-height: 1.6;
		color: #333;
	}
	.fakta {
		position: relative;
		padding-left: 1.4rem;
		line-height: 1.7;
	}
	.fakta::before {
		content: '';
		position: absolute;
		left: 0.2rem;
		top: 0.7rem;
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 999px;
		background: #111;
	}
	.kartu {
		position: relative;
		border: 1px solid var(--color-so-border);
		border-radius: 1rem;
		background: #fff;
		padding: 1.1rem 1.2rem;
	}
	.no {
		display: inline-flex;
		width: 1.6rem;
		height: 1.6rem;
		align-items: center;
		justify-content: center;
		border-radius: 999px;
		background: #111;
		color: #fff;
		font-size: 0.8rem;
		font-weight: 800;
		margin-bottom: 0.5rem;
	}
	.harga {
		border: 1px solid var(--color-so-border);
		border-radius: 1.25rem;
		background: #fff;
		padding: 1.5rem;
	}
	.ph {
		border: 1px solid #c9a227;
		background: #fff8dc;
		border-radius: 0.75rem;
		padding: 0.8rem 1rem;
		color: #3d3200;
		line-height: 1.6;
	}
	.sampul {
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		width: min(100%, 300px);
		aspect-ratio: 148 / 210;
		border: 1px solid #bdbdbd;
		border-radius: 6px;
		background: #fcfcfa;
		box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.35);
		padding: 1.4rem 1.2rem 1rem;
		overflow: hidden;
	}
	.sampul .kk {
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #555;
	}
	.sampul .jj {
		margin-top: 0.6rem;
		font-size: 1.75rem;
		line-height: 1.12;
		font-weight: 800;
		letter-spacing: -0.03em;
		color: #111;
		text-wrap: balance;
	}
	.sampul svg {
		margin-left: -1.2rem;
		margin-right: -1.2rem;
		width: calc(100% + 2.4rem);
		max-width: none;
	}
	.sampul .ss {
		margin-top: 0.7rem;
		font-size: 0.82rem;
		line-height: 1.45;
		color: #444;
	}
	.kartu span {
		text-wrap: pretty;
	}
	.sampul .pp {
		margin-top: 0.5rem;
		font-size: 0.85rem;
		font-weight: 700;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::after {
		content: '+';
		float: right;
		font-weight: 800;
	}
	details[open] summary::after {
		content: '–';
	}
</style>
