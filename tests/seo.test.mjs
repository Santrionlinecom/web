import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(`${root}${path}`, 'utf8');

test('homepage memiliki fondasi SEO nasional dan social preview lengkap', () => {
	const source = read('src/routes/+page.svelte');

	// Rombak 2026-10-20 (Belajar Islam dari nol): judul baru menyebut belajar + aplikasi pesantren.
	assert.match(source, /<title>SantriOnline \| Belajar Islam dari Nol & Aplikasi Pesantren, TPQ Gratis<\/title>/);
	// Riset kata kunci 2026-09-16: judul lama tidak boleh kembali.
	assert.doesNotMatch(source, /<title>SantriOnline \| Platform Pembinaan Santri Indonesia<\/title>/);
	assert.match(source, /aplikasi keuangan pondok pesantren gratis/);
	assert.match(source, /rel="canonical" href="https:\/\/santrionline\.com\/"/);
	// Pratinjau tautan: kartu beranda (bukan logo) lewat MetaGambar + ogWeb('/').
	assert.match(source, /<MetaGambar src=\{ogWeb\('\/'\)\}/);
	assert.doesNotMatch(source, /og-santrionline\.png/);
	assert.match(source, /'@type': 'Organization'/);
	// SoftwareApplication kini dibangun $lib/penilaian-app.js (aggregateRating hanya bila penilai >= 5).
	assert.match(source, /softwareApplicationLd\(data\.penilaian\)/);
	assert.match(read('src/lib/penilaian-app.js'), /'@type': 'SoftwareApplication'/);
	assert.match(source, /'@type': 'FAQPage'/);
	assert.match(source, /const appBaseUrl = 'https:\/\/app\.santrionline\.com'/);
	assert.match(source, /const appRegisterUrl = `\$\{appBaseUrl\}\/register`/);
	assert.match(source, /const appInstitutionUrl = `\$\{appBaseUrl\}\/lembaga\/tambah`/);
	// Label CTA lembaga diseragamkan menjadi "Daftar mandiri di aplikasi" (audit Stardust, #37).
	assert.match(source, /href=\{appInstitutionUrl\}>Daftar mandiri di aplikasi/);
});

test('halaman /lembaga: SEO, WhatsApp resmi, dan harga tersinkron dengan JSON-LD', () => {
	const source = read('src/routes/lembaga/+page.svelte');
	const home = read('src/routes/+page.svelte');

	assert.match(source, /rel="canonical" href=\{canonicalUrl\}/);
	assert.match(source, /const canonicalUrl = 'https:\/\/santrionline\.com\/lembaga'/);
	assert.match(source, /const WA = '6287854545274'/);
	assert.match(source, /'@type': 'Service'/);
	// FAQPage & BreadcrumbList lewat helper bersama $lib/seo.js (audit schema Okt 2026);
	// isi render-nya dikunci tests/seo-halaman.test.mjs.
	assert.match(source, /faqHalaman\(faq\)/);
	assert.match(source, /remah\(\[\{ name: 'Untuk Lembaga', path: '\/lembaga' \}\]\)/);
	// Keputusan 04 Sep 2026: semua gratis (termasuk pendampingan) — tidak boleh ada nominal rupiah.
	assert.match(source, /const GRATIS_PENDAMPINGAN = true/);
	assert.doesNotMatch(source, /Rp ?\d/);
	assert.doesNotMatch(source, /price: '[1-9]/);
	// Tidak ada pembayaran di situs publik: CTA = WhatsApp atau daftar di aplikasi.
	assert.doesNotMatch(source, /midtrans|checkout|bayar sekarang/i);
	assert.match(home, /href="\/lembaga"/);
});

test('robots, sitemap, dan invoice menerapkan kebijakan indeks yang aman', () => {
	const robots = read('static/robots.txt');
	// Sitemap kini endpoint dinamis (src/routes/sitemap.xml/+server.ts),
	// bukan berkas statis — lastmod mengikuti tanggal build.
	const sitemap = read('src/routes/sitemap.xml/+server.ts');
	const invoice = read('src/routes/invoice/[kode]/+page.svelte');
	const invoiceLoader = read('src/routes/invoice/[kode]/+page.server.ts');
	const invoiceDomain = read('src/lib/server/invoice.ts');

	assert.match(robots, /Sitemap: https:\/\/santrionline\.com\/sitemap\.xml/);
	assert.doesNotMatch(robots, /Disallow: \/invoice\//);
	assert.match(sitemap, /https:\/\/santrionline\.com/);
	assert.match(sitemap, /literasi\/apa-itu-santri-online/);
	// Sitemap dinamis dibaca dari D1 saat diminta — TIDAK boleh prerender
	// (prerender akan membekukan katalog saat build). Cache edge tetap wajib.
	assert.doesNotMatch(sitemap, /export const prerender = true/);
	assert.match(sitemap, /muatKatalog\(/);
	assert.match(sitemap, /path: '\/lembaga'/);
	assert.match(sitemap, /'cache-control': 'public, max-age=3600, s-maxage=21600'/);
	assert.match(invoice, /content="noindex, nofollow, noarchive"/);
	assert.doesNotMatch(invoice, /maskEmail\(invoice\.email_klien\)/);
	assert.doesNotMatch(invoice, /maskWhatsapp\(invoice\.whatsapp_klien\)/);
	assert.doesNotMatch(invoice, /meta name="description" content=\{`Tagihan/);
	assert.match(invoiceLoader, /'cache-control': 'private, no-store, max-age=0'/);
	assert.match(invoiceLoader, /'x-robots-tag': 'noindex, nofollow, noarchive'/);
	assert.doesNotMatch(invoiceLoader, /SELECT \*/);
	assert.match(invoiceLoader, /email_klien: maskEmail\(invoiceRow\.email_klien\)/);
	assert.match(invoiceLoader, /whatsapp_klien: maskWhatsapp\(invoiceRow\.whatsapp_klien\)/);
	assert.match(invoiceLoader, /\^INV-\\d\{6\}-\[A-Z0-9\]\{26\}\$/);
	assert.match(invoiceDomain, /crypto\.getRandomValues\(randomBytes\)/);
	assert.match(invoiceDomain, /new Uint8Array\(26\)/);
	assert.doesNotMatch(invoiceDomain, /Math\.random\(\)/);
});

test('halaman /tentang: identitas usaha, LinkedIn resmi, dan masuk sitemap', () => {
	const tentang = read('src/routes/tentang/+page.svelte');
	const home = read('src/routes/+page.svelte');
	const sitemap = read('src/routes/sitemap.xml/+server.ts');
	assert.match(tentang, /const canonicalUrl = 'https:\/\/santrionline\.com\/tentang'/);
	assert.match(tentang, /rel="canonical" href=\{canonicalUrl\}/);
	assert.match(tentang, /NIB 0229010241784/);
	assert.match(tentang, /KBLI 62199/);
	assert.match(tentang, /https:\/\/www\.linkedin\.com\/in\/yogik-pratama\//);
	// Tidak menampilkan NPWP maupun nomor telepon di halaman publik.
	assert.doesNotMatch(tentang, /NPWP|tel:|\+62|08\d{8,}/);
	assert.match(sitemap, /path: '\/tentang'/);
	assert.match(home, /href="\/tentang"/);
	// LinkedIn lama tidak boleh kembali di skema JSON-LD.
	assert.doesNotMatch(home, /yogik-pratama-aprilian/);
});
