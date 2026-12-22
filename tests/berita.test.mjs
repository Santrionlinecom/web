// tests/berita.test.mjs
// SantriOnline News + distribusi feed: aturan naskah, alur moderasi CLI (draf privat di luar repo →
// review → tolak/setujui → terbit), gerbang Git (sidik), render halaman (NewsArticle, kosong jujur,
// embargo), news sitemap 2 hari, dan feed aplikasi (asal tetap, sanitasi, dedup, outage = 503).
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cocokkanRute, muatModul, renderHalaman, tutup } from './helpers/render-halaman.mjs';
import { auditHtml, ambilJsonLd, nodeSchema } from '../src/lib/seo-audit.js';
import { KATEGORI, masalahIsi, teksSidik, SLUG_TERLARANG, JENIS_GAMBAR } from '../src/lib/berita/aturan.js';
import { keteranganGambar } from '../src/lib/berita/format.js';
import { ambilFeedApp, gabungkan, keRss, normalkanJsonFeedApp, urlKanonis } from '../src/lib/feed.js';
import { DAFTAR_FEED } from '../src/lib/daftar-feed.js';
import { validasiRepo, isoWib } from '../scripts/redaksi.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const CLI = join(root, 'scripts/redaksi.mjs');
// Folder draf uji harus di luar repositori git mana pun (CLI menolaknya); TMPDIR lokal bisa
// berada di dalam repo cadangan, jadi jatuh ke /tmp bila perlu.
const diLuarGit = (d) => spawnSync('git', ['-C', d, 'rev-parse', '--show-toplevel'], { stdio: 'pipe' }).status !== 0;
const tmp = mkdtempSync(join(diLuarGit(tmpdir()) ? tmpdir() : '/tmp', 'so-redaksi-uji-'));
const PRIVAT = join(tmp, 'privat');
const REPO_UJI = join(tmp, 'repo');
mkdirSync(join(REPO_UJI, 'src/content/berita'), { recursive: true });
after(() => {
	rmSync(tmp, { recursive: true, force: true });
	delete globalThis.__SO_BERITA_UJI;
	tutup();
});

const cli = (...a) => spawnSync(process.execPath, [CLI, ...a, '--dir', PRIVAT, '--repo', REPO_UJI], { encoding: 'utf8' });
const ok = (r) => assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
const gagal = (r, pola) => {
	assert.notEqual(r.status, 0, r.stdout);
	assert.match(r.stderr, pola);
};

const ISI = `Pondok Pesantren Contoh di Kota Batu menggelar khataman Al-Qur'an bersama wali santri pada Ahad pagi. Kegiatan dibuka pengasuh pondok dan diikuti santri putra serta putri dari kelas tahfidz.\n\n## Rangkaian acara\n\nAcara diawali pembacaan tahlil, lalu santri yang menyelesaikan hafalan maju satu per satu. Panitia menyiapkan tempat duduk untuk wali santri di serambi masjid pondok. Seluruh rangkaian selesai menjelang dzuhur dan ditutup doa bersama.\n\nIni naskah CONTOH untuk uji lokal & tidak pernah diterbitkan. <img src=x onerror=alert(1)> [tautan](https://contoh.example/a?b=1&c=2)`;

test('aturan: tujuh kategori resmi dengan slug unik', () => {
	assert.deepEqual(
		KATEGORI.map((k) => k.label),
		['Kabar Pesantren', 'Kabar TPQ', 'Bahtsul Masail', 'Dunia Santri', 'Masjid dan Musholla', 'Teknologi Pesantren', 'Kabar SantriOnline']
	);
	assert.equal(new Set(KATEGORI.map((k) => k.slug)).size, 7);
	assert.ok(SLUG_TERLARANG.includes('kategori') && SLUG_TERLARANG.includes('rss.xml'));
});

test('aturan: isi diperiksa (penulis manusia, sumber, tag berbahaya) dan sidik kebal CRLF', () => {
	const data = { slug: 'uji', judul: 'Judul cukup panjang untuk uji', ringkas: 'r'.repeat(80), kategori: 'kabar-tpq', penulis: 'AI', sumber: [] };
	const m = masalahIsi(data, '<iframe src=x></iframe> pendek');
	assert.ok(m.some((x) => /manusia/.test(x)));
	assert.ok(m.some((x) => /sumber wajib/.test(x)));
	assert.ok(m.some((x) => /HTML terlarang/.test(x)));
	assert.ok(m.some((x) => /isi \d+ kata/.test(x)));
	assert.equal(teksSidik(data, 'a\r\nb  \r\n'), teksSidik(data, 'a\nb\n'));
	assert.notEqual(teksSidik(data, 'a'), teksSidik({ ...data, judul: data.judul + '!' }, 'a'));
});

test('aturan: gambar wajib berjenis foto/ilustrasi; AI tidak boleh tampil sebagai foto kejadian', () => {
	const dasar = { slug: 'uji', judul: 'Judul cukup panjang untuk uji', ringkas: 'r'.repeat(80), kategori: 'kabar-tpq', penulis: 'Nama Penulis', sumber: [{ nama: 'Panitia' }] };
	const isi = 'kata '.repeat(90);
	const g = (x) => masalahIsi({ ...dasar, gambar: { url: 'https://files.santrionline.com/berita/a.jpg', alt: 'Kitab di atas rehal kayu', kredit: 'Pondok Contoh', ...x } }, isi);
	assert.deepEqual(JENIS_GAMBAR, ['foto', 'ilustrasi']);
	assert.ok(g({}).some((x) => /gambar\.jenis wajib/.test(x)), 'jenis kosong ditolak');
	assert.deepEqual(g({ jenis: 'foto', kredit: 'Dokumentasi Pondok Contoh (dengan izin)' }), []);
	assert.ok(g({ jenis: 'foto', kredit: 'Ilustrasi AI (ChatGPT)' }).some((x) => /buatan AI tidak boleh berjenis foto/.test(x)));
	assert.ok(g({ jenis: 'foto', kredit: 'SantriOnline', alt: 'Gambar Gemini kitab' }).some((x) => /buatan AI/.test(x)));
	assert.deepEqual(g({ jenis: 'ilustrasi', kredit: 'Ilustrasi AI (ChatGPT), SantriOnline' }), []);
	assert.ok(g({ jenis: 'ilustrasi', kredit: 'SantriOnline', alt: 'Foto suasana wisuda' }).some((x) => /seperti foto kejadian/.test(x)));
	// sidik naskah lama tanpa `jenis` tidak berubah; menambah `jenis` mengubah sidik (perlu setuju ulang)
	const lama = { ...dasar, gambar: { url: 'https://x.example/a.jpg', alt: 'abcde', kredit: 'K' } };
	assert.equal(teksSidik(lama, 'a'), teksSidik({ ...lama, gambar: { ...lama.gambar } }, 'a'));
	assert.doesNotMatch(teksSidik(lama, 'a'), /jenis/);
	assert.notEqual(teksSidik(lama, 'a'), teksSidik({ ...lama, gambar: { ...lama.gambar, jenis: 'ilustrasi' } }, 'a'));
	assert.equal(keteranganGambar({ alt: 'Kitab di rehal', kredit: 'Ilustrasi AI (ChatGPT), SantriOnline', jenis: 'ilustrasi' }), 'Kitab di rehal · Ilustrasi, bukan foto kejadian: Ilustrasi AI (ChatGPT), SantriOnline');
	assert.equal(keteranganGambar({ alt: 'Santri khataman', kredit: 'Pondok Contoh', jenis: 'foto' }), 'Santri khataman · Foto: Pondok Contoh');
	assert.equal(keteranganGambar(null), '');
});

test('repo: gerbang validasi lolos untuk naskah terbit yang ada (atau kosong)', () => {
	const { masalah } = validasiRepo(root);
	assert.deepEqual(masalah, []);
	const out = execFileSync(process.execPath, [CLI, 'validasi'], { encoding: 'utf8' });
	assert.match(out, /lolos/);
	// Draf privat tidak pernah ada di repo: hanya naskah status terbit.
	const dir = join(root, 'src/content/berita');
	if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) assert.match(readFileSync(join(dir, f), 'utf8'), /\nstatus: terbit\n/);
});

test('CLI: folder draf di dalam repo ditolak', () => {
	const r = spawnSync(process.execPath, [CLI, 'daftar', '--dir', join(root, 'tmp-draf')], { encoding: 'utf8' });
	gagal(r, /di dalam repo/);
	assert.ok(!existsSync(join(root, 'tmp-draf')));
});

let naskahTerbit = '';
test('CLI: alur draf → review → tolak → review → setujui → terbit, sidik menjaga isi', () => {
	ok(cli('baru', 'khataman-contoh-kota-batu', '--judul', 'Khataman Al-Quran Pondok Contoh di Kota Batu', '--kategori', 'kabar-pesantren', '--penulis', 'Penulis Uji'));
	const f = join(PRIVAT, 'khataman-contoh-kota-batu.md');
	// Draf mentah belum layak diajukan (isi terlalu pendek).
	gagal(cli('ajukan', 'khataman-contoh-kota-batu', '--oleh', 'Penulis Uji'), /belum layak/);
	const isiBaru = readFileSync(f, 'utf8')
		.replace(/ringkas: .*\n/, 'ringkas: Santri kelas tahfidz Pondok Contoh mengikuti khataman bersama wali santri di serambi masjid pondok pada Ahad pagi.\n')
		.replace(/sumber:\n(?:  .*\n)+/, 'sumber:\n  - nama: Panitia khataman Pondok Contoh\n    url: ""\n')
		.replace(/lokasi: .*\n/, 'lokasi: Kota Batu\n')
		.replace(/---\n\n[\s\S]*$/, `---\n\n${ISI}\n`);
	writeFileSync(f, isiBaru);
	// Belum review → tidak bisa disetujui atau diterbitkan.
	gagal(cli('setujui', 'khataman-contoh-kota-batu', '--oleh', 'Penyunting Uji'), /hanya naskah review/);
	gagal(cli('terbitkan', 'khataman-contoh-kota-batu'), /hanya naskah disetujui/);
	ok(cli('ajukan', 'khataman-contoh-kota-batu', '--oleh', 'Penulis Uji'));
	gagal(cli('tolak', 'khataman-contoh-kota-batu', '--oleh', 'Penyunting Uji'), /--alasan wajib/);
	ok(cli('tolak', 'khataman-contoh-kota-batu', '--oleh', 'Penyunting Uji', '--alasan', 'Lengkapi nama narasumber panitia'));
	assert.match(readFileSync(f, 'utf8'), /status: ditolak/);
	ok(cli('ajukan', 'khataman-contoh-kota-batu', '--oleh', 'Penulis Uji'));
	gagal(cli('setujui', 'khataman-contoh-kota-batu', '--oleh', 'Penulis Uji'), /penyunting sama dengan penulis/);
	ok(cli('setujui', 'khataman-contoh-kota-batu', '--oleh', 'Penyunting Uji'));
	// Isi diubah sesudah disetujui → tidak bisa terbit sampai ditelaah ulang.
	writeFileSync(f, readFileSync(f, 'utf8').replace('Ahad pagi.', 'Ahad pagi sekali.'));
	gagal(cli('terbitkan', 'khataman-contoh-kota-batu'), /isi berubah/);
	ok(cli('ajukan', 'khataman-contoh-kota-batu', '--oleh', 'Penulis Uji'));
	ok(cli('setujui', 'khataman-contoh-kota-batu', '--oleh', 'Penyunting Uji'));
	ok(cli('terbitkan', 'khataman-contoh-kota-batu'));
	const pub = join(REPO_UJI, 'src/content/berita/khataman-contoh-kota-batu.md');
	naskahTerbit = readFileSync(pub, 'utf8');
	assert.match(naskahTerbit, /status: terbit/);
	assert.match(naskahTerbit, /disetujui_oleh: Penyunting Uji/);
	assert.doesNotMatch(naskahTerbit, /jejak|alasan_tolak|Lengkapi nama narasumber/, 'catatan privat tidak ikut ke repo');
	assert.deepEqual(validasiRepo(REPO_UJI).masalah, []);
	// Terbit dua kali ditolak; revisi wajib --perbarui + catatan koreksi.
	gagal(cli('terbitkan', 'khataman-contoh-kota-batu'), /sudah ada/);
	// Gerbang Git: suntingan langsung di repo (tanpa persetujuan ulang) ditolak.
	writeFileSync(pub, naskahTerbit.replace('serambi masjid pondok', 'aula'));
	assert.ok(validasiRepo(REPO_UJI).masalah.some((m) => /sidik tidak cocok/.test(m)));
	writeFileSync(join(REPO_UJI, 'src/content/berita/draf-liar.md'), naskahTerbit.replace('status: terbit', 'status: draf').replace(/slug: .*/, 'slug: draf-liar'));
	const r = spawnSync(process.execPath, [CLI, 'validasi', '--repo', REPO_UJI], { encoding: 'utf8' });
	gagal(r, /status "draf"/);
	rmSync(join(REPO_UJI, 'src/content/berita/draf-liar.md'));
	writeFileSync(pub, naskahTerbit);
	ok(cli('terbitkan', 'khataman-contoh-kota-batu', '--perbarui', '--catatan', 'Nama tempat acara diperjelas.'));
	const revisi = readFileSync(pub, 'utf8');
	assert.match(revisi, /diperbarui: /);
	assert.match(revisi, /catatan: Nama tempat acara diperjelas\./);
	assert.deepEqual(validasiRepo(REPO_UJI).masalah, []);
	naskahTerbit = revisi;
});

const fiksur = (slug, tanggal, kategori = 'kabar-pesantren') =>
	naskahTerbit.replaceAll('khataman-contoh-kota-batu', slug).replace(/tanggal_terbit: .*/, `tanggal_terbit: "${tanggal}"`).replace(/diperbarui: .*/, `diperbarui: "${tanggal}"`).replace(/kategori: .*/, `kategori: ${kategori}`);

async function render(path) {
	const r = cocokkanRute(path);
	assert.ok(r, `tidak ada rute ${path}`);
	return renderHalaman(r.rute, path, { params: r.params, env: {} });
}
const GET = async (mod) => (await muatModul(mod)).GET;

test('halaman: kosong jujur (tanpa berita palsu), kategori kosong noindex', async () => {
	globalThis.__SO_BERITA_UJI = {};
	const idx = await render('/berita');
	assert.equal(idx.status, 200);
	assert.match(idx.html, /Belum ada berita yang terbit/);
	assert.deepEqual(auditHtml(idx.html, '/berita').masalah, []);
	const kat = await render('/berita/kategori/kabar-tpq');
	assert.equal(kat.status, 200);
	assert.match(kat.html, /<meta name="robots" content="noindex, follow"/);
	assert.equal((await render('/berita/kategori/tidak-ada')).status, 404);
	assert.equal((await render('/berita/khataman-contoh-kota-batu')).status, 404);
	for (const p of ['/berita/redaksi', '/berita/pedoman-pemberitaan', '/berita/koreksi', '/berlangganan']) {
		const h = await render(p);
		assert.equal(h.status, 200, p);
		assert.deepEqual(auditHtml(h.html, p).masalah, [], p);
	}
	const redaksi = (await render('/berita/redaksi')).html;
	assert.match(redaksi, /masyogik \[at\] santrionline\.com/);
	assert.doesNotMatch(redaksi, /href="mailto:/);
	const ns = await (await GET('/src/routes/news-sitemap.xml/+server.ts'))({});
	const xml = await ns.text();
	assert.match(xml, /<urlset[^>]*sitemap-news/);
	assert.doesNotMatch(xml, /<url>/);
	const rss = await (await (await GET('/src/routes/berita/rss.xml/+server.ts'))({})).text();
	assert.match(rss, /<channel>/);
	assert.doesNotMatch(rss, /<item>/);
});

test('halaman: berita terbit → NewsArticle, canonical unik, embargo dihormati, news sitemap 2 hari', async () => {
	const kini = Date.now();
	globalThis.__SO_BERITA_UJI = {
		'/src/content/berita/berita-baru.md': fiksur('berita-baru', isoWib(new Date(kini - 3600_000))),
		'/src/content/berita/berita-lama.md': fiksur('berita-lama', isoWib(new Date(kini - 5 * 86400_000)), 'kabar-tpq'),
		'/src/content/berita/berita-embargo.md': fiksur('berita-embargo', isoWib(new Date(kini + 86400_000)))
	};
	const d = await render('/berita/berita-baru');
	assert.equal(d.status, 200);
	const a = auditHtml(d.html, '/berita/berita-baru');
	assert.deepEqual(a.masalah, []);
	assert.equal(a.jenis, 'berita-detail');
	const news = nodeSchema(ambilJsonLd(d.html).map((b) => b.data)).find((n) => n['@type'] === 'NewsArticle');
	assert.equal(news.author[0].name, 'Penulis Uji');
	assert.equal(news.editor.name, 'Penyunting Uji');
	assert.equal(news.articleSection, 'Kabar Pesantren');
	assert.ok(news.correction?.length === 1);
	assert.match(d.html, /max-image-preview:large/);
	// Markdown aman: HTML mentah di-escape, tautan luar nofollow.
	assert.doesNotMatch(d.html, /<img src=x onerror/);
	assert.match(d.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
	assert.match(d.html, /href="https:\/\/contoh\.example\/a\?b=1&amp;c=2" rel="noopener nofollow"/);
	assert.equal((await render('/berita/berita-embargo')).status, 404, 'embargo belum tayang');
	const idx = await render('/berita');
	assert.match(idx.html, /berita-baru/);
	assert.doesNotMatch(idx.html, /berita-embargo/);
	assert.deepEqual(auditHtml(idx.html, '/berita').masalah, []);
	const kat = await render('/berita/kategori/kabar-tpq');
	assert.match(kat.html, /content="index, follow, max-image-preview:large"/);
	const xml = await (await (await GET('/src/routes/news-sitemap.xml/+server.ts'))({})).text();
	assert.match(xml, /<loc>https:\/\/santrionline\.com\/berita\/berita-baru<\/loc>/);
	assert.doesNotMatch(xml, /berita-lama|berita-embargo/);
	assert.match(xml, /<news:name>SantriOnline News<\/news:name>/);
	const sm = await (await (await GET('/src/routes/sitemap.xml/+server.ts'))({ platform: { env: {} } })).text();
	for (const p of ['/berita', '/berita/berita-baru', '/berita/berita-lama', '/berita/kategori/kabar-tpq', '/berlangganan']) assert.match(sm, new RegExp(`<loc>https://santrionline\\.com${p}</loc>`));
	assert.doesNotMatch(sm, /berita-embargo|kategori\/kabar-santrionline/);
	const rss = await (await (await GET('/src/routes/berita/rss.xml/+server.ts'))({})).text();
	assert.equal((rss.match(/<item>/g) ?? []).length, 2);
	delete globalThis.__SO_BERITA_UJI;
});

const APP_OK = {
	version: 'https://jsonfeed.org/version/1.1',
	title: 'app',
	items: [
		{ id: 'https://app.santrionline.com/blog/a', url: 'https://app.santrionline.com/blog/a?utm_source=x', title: 'Artikel A & B \u0007', content_text: 'Isi <b>A</b>', date_published: '2026-12-16T10:00:00+07:00', image: 'https://files.santrionline.com/a.jpg' },
		{ id: 'dup', url: 'https://app.santrionline.com/blog/a#x', title: 'Duplikat' },
		{ url: 'https://jahat.example/blog/b', title: 'Asing' },
		{ url: 'http://app.santrionline.com/blog/c', title: 'Tidak https' },
		{ url: 'https://app.santrionline.com/blog/d', title: 'Tanpa tanggal', date_published: 'kemarin', image: 'javascript:alert(1)' }
	]
};
const palsu = (status, body, jenis = 'application/feed+json') => async (url, init) => {
	palsu.terakhir = { url, init };
	return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': jenis } });
};

test('feed: JSON Feed aplikasi disaring (host tetap, https), dedup, sanitasi, tanggal tidak dikarang', () => {
	const it = normalkanJsonFeedApp(APP_OK);
	assert.deepEqual(it.map((i) => i.url), ['https://app.santrionline.com/blog/a', 'https://app.santrionline.com/blog/d']);
	assert.equal(it[0].title, 'Artikel A & B');
	assert.equal(it[1].date_published, null);
	assert.equal(it[1].image, null);
	assert.throws(() => normalkanJsonFeedApp({ items: [] }), /bukan JSON Feed/);
	assert.equal(urlKanonis('https://app.santrionline.com.jahat.example/x', ['app.santrionline.com']), null);
	const xml = keRss({ judul: 'U & I', link: 'https://santrionline.com/', deskripsi: 'd', self: 'https://santrionline.com/rss.xml', item: it });
	assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;|quot;|apos;)/);
	assert.doesNotMatch(xml, /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
	assert.equal((xml.match(/<pubDate>/g) ?? []).length, 1, 'butir tanpa tanggal tidak diberi pubDate');
	const g = gabungkan([[{ ...it[0], sumber: 'berita' }], it]);
	assert.equal(g.length, 2);
});

test('feed: ambil hanya dari asal tetap, redirect tidak diikuti, kegagalan dilaporkan', async () => {
	const r = await ambilFeedApp('blog', palsu(200, APP_OK));
	assert.ok(r.ok);
	assert.equal(palsu.terakhir.url, 'https://app.santrionline.com/blog/feed.json');
	assert.equal(palsu.terakhir.init.redirect, 'manual');
	assert.deepEqual(await ambilFeedApp('kitab', palsu(404, 'x', 'text/html')), { ok: false, galat: 'HTTP 404' });
	assert.deepEqual(await ambilFeedApp('kitab', palsu(301, '')), { ok: false, galat: 'HTTP 301' });
	assert.deepEqual(await ambilFeedApp('kitab', palsu(200, '<html>', 'text/html')), { ok: false, galat: 'content-type text/html' });
	assert.equal((await ambilFeedApp('kitab', palsu(200, '{rusak'))).ok, false);
	assert.equal((await ambilFeedApp('kitab', async () => { throw new TypeError('jaringan putus'); })).ok, false);
});

test('feed: rute gabungan & per bagian — outage = 503 jujur, sebagian ditandai', async () => {
	const { feedGabungan, feedBagianApp } = await muatModul('/src/lib/server/feed-situs.ts');
	globalThis.__SO_BERITA_UJI = {};
	const mati = await feedGabungan('rss', palsu(404, 'x', 'text/html'));
	assert.equal(mati.status, 503);
	assert.equal(mati.headers.get('cache-control'), 'no-store');
	const sehat = await feedGabungan('json', palsu(200, APP_OK));
	assert.equal(sehat.status, 200);
	const jf = await sehat.json();
	assert.equal(jf.version, 'https://jsonfeed.org/version/1.1');
	assert.equal(jf.items.length, 2);
	globalThis.__SO_BERITA_UJI = { '/src/content/berita/berita-baru.md': fiksur('berita-baru', isoWib(new Date(Date.now() - 3600_000))) };
	const sebagian = await feedGabungan('rss', palsu(500, 'x', 'text/plain'));
	assert.equal(sebagian.status, 200);
	assert.match(sebagian.headers.get('x-feed-status'), /^sebagian/);
	assert.match(await sebagian.text(), /berita-baru/);
	for (const b of ['blog', 'bahtsul-masail', 'kitab', 'video']) {
		assert.equal((await feedBagianApp(b, palsu(404, 'x', 'text/html'))).status, 503, b);
		const s = await feedBagianApp(b, palsu(200, APP_OK));
		assert.equal(s.status, 200);
		assert.match(s.headers.get('content-type'), /rss\+xml/);
		assert.match(await s.text(), new RegExp(`<atom:link href="https://santrionline\\.com/${b}/rss\\.xml"`));
	}
	delete globalThis.__SO_BERITA_UJI;
});

test('distribusi: setiap feed di /berlangganan punya endpoint, autodiscovery + navigasi + robots terpasang', () => {
	for (const f of DAFTAR_FEED) assert.ok(existsSync(join(root, 'src/routes', f.href, '+server.ts')), f.href);
	const layout = readFileSync(join(root, 'src/routes/+layout.svelte'), 'utf8');
	assert.match(layout, /type="application\/rss\+xml"[^>]*href="https:\/\/santrionline\.com\/rss\.xml"/);
	assert.match(layout, /type="application\/feed\+json"[^>]*href="https:\/\/santrionline\.com\/feed\.json"/);
	assert.match(readFileSync(join(root, 'src/lib/belajar/menu.ts'), 'utf8'), /label: 'Berita', href: '\/berita'/);
	assert.match(readFileSync(join(root, 'static/robots.txt'), 'utf8'), /Sitemap: https:\/\/santrionline\.com\/news-sitemap\.xml/);
	assert.match(readFileSync(join(root, 'package.json'), 'utf8'), /"build": "node scripts\/redaksi\.mjs validasi && /);
	// Tidak ada pengambil berita otomatis / AI di modul berita.
	for (const f of ['src/lib/server/berita.ts', 'scripts/redaksi.mjs', 'src/lib/feed.js'])
		assert.doesNotMatch(readFileSync(join(root, f), 'utf8'), /openai|platform\.env\.AI|\.run\(\s*['"]@cf|gpt-/i, f);
});
