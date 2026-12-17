// src/lib/feed.js
// Distribusi feed santrionline.com: RSS 2.0 + JSON Feed 1.1, gabungan berita (repo ini) dan
// feed aplikasi (JSON Feed 1.1 di app.santrionline.com). Murni JS supaya teruji langsung.
//
// Keamanan sumber: hanya ASAL_APP tetap + daftar path tetap (tidak ada URL dari query/env),
// redirect tidak diikuti, batas waktu dan ukuran, dan setiap butir wajib menunjuk ke
// https://app.santrionline.com/… . Gagal = dilaporkan gagal (bukan feed kosong yang pura-pura sehat).

export const ASAL = 'https://santrionline.com';
export const ASAL_APP = 'https://app.santrionline.com';

/** Bagian aplikasi yang dicerminkan feed-nya di santrionline.com/<bagian>/rss.xml. */
export const BAGIAN_APP = {
	blog: { judul: 'Blog SantriOnline', ket: 'Artikel terbaru blog SantriOnline.' },
	'bahtsul-masail': { judul: 'Hasil Bahtsul Masail — SantriOnline', ket: 'Keputusan bahtsul masail terbaru yang terbit di arsip SantriOnline.' },
	kitab: { judul: 'Kitab — SantriOnline', ket: 'Kitab terbaru di perpustakaan SantriOnline.' },
	video: { judul: 'Video — SantriOnline', ket: 'Video terbaru SantriOnline.' }
};
/** @typedef {keyof typeof BAGIAN_APP} BagianApp */

/** Path JSON Feed di aplikasi (kontrak agen app). @param {BagianApp | 'semua'} bagian */
export const pathFeedApp = (bagian) => (bagian === 'semua' ? '/feed.json' : `/${bagian}/feed.json`);

// Batas dipisah per tahap supaya tidak ada pemotongan sebelum digabung (regresi PR #82: batas 50
// di normalkan + gabungkan membuang kitab/bahtsul tanpa tanggal). App saat ini 120 butir (30/kanal).
/** Maks butir yang diterima dari SATU JSON Feed app. */
export const BATAS_ITEM_APP = 250;
/** Ruang khusus berita di feed gabungan, di luar jatah app. */
export const BATAS_ITEM_BERITA = 100;
/** Maks butir feed gabungan /rss.xml & /feed.json = seluruh jatah app + ruang berita. */
export const BATAS_ITEM_GABUNGAN = BATAS_ITEM_APP + BATAS_ITEM_BERITA;
const BATAS_BYTE = 2_000_000;
const BATAS_MS = 6000;

// Karakter yang tidak sah di XML 1.0 (kontrol C0 selain tab/LF/CR, surrogate tunggal, FFFE/FFFF).
const RE_TIDAK_SAH_XML = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

/** Bersihkan teks: buang karakter tak sah XML, rapikan spasi, potong. @param {unknown} v @param {number} maks */
export function bersih(v, maks = 1000) {
	if (typeof v !== 'string') return '';
	const t = v.replace(RE_TIDAK_SAH_XML, '').replace(/\s+/g, ' ').trim();
	return t.length > maks ? `${t.slice(0, maks - 1).replace(/\s+\S*$/, '')}…` : t;
}

/** Escape teks untuk isi elemen/atribut XML. @param {string} t */
export const escXml = (t) =>
	String(t).replace(RE_TIDAK_SAH_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/**
 * Parameter pelacak yang dibuang. SELAIN ini semua query dipertahankan karena bisa jadi identitas
 * halaman (mis. /video?v=<slug> di app: 30 video berbeda hanya dibedakan ?v=).
 */
export const RE_PARAM_PELACAK = /^(utm_[a-z0-9_]*|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|yclid|twclid|ttclid|igshid|mc_cid|mc_eid|_ga|_gl|_hsenc|_hsmi|mkt_tok|ref_src)$/i;

/**
 * URL kanonis untuk validasi & tampilan: https, host persis `hostDiizinkan`, tanpa kredensial/port,
 * tanpa fragmen, tanpa parameter PELACAK; parameter identitas (mis. ?v=) TETAP. null bila gagal.
 * @param {unknown} v @param {string[]} hostDiizinkan
 */
export function urlKanonis(v, hostDiizinkan) {
	if (typeof v !== 'string' || v.length > 2000) return null;
	let u;
	try {
		u = new URL(v);
	} catch {
		return null;
	}
	if (u.protocol !== 'https:' || u.username || u.password || u.port || !hostDiizinkan.includes(u.hostname)) return null;
	u.hash = '';
	for (const k of [...new Set(u.searchParams.keys())]) if (RE_PARAM_PELACAK.test(k)) u.searchParams.delete(k);
	return u.toString();
}

/**
 * Kunci dedup: URL tanpa fragmen & pelacak, query diurutkan, garis miring akhir path diabaikan.
 * Dua URL hanya sama bila parameter identitasnya sama (?v=a ≠ ?v=b; ?v=a&utm_x=1 = ?v=a).
 * @param {string} url
 */
export function kunciUrl(url) {
	let u;
	try {
		u = new URL(url);
	} catch {
		return url;
	}
	u.hash = '';
	for (const k of [...new Set(u.searchParams.keys())]) if (RE_PARAM_PELACAK.test(k)) u.searchParams.delete(k);
	u.searchParams.sort();
	const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
	return `${u.protocol}//${u.host.toLowerCase()}${path}${u.search}`;
}

/** @param {unknown} v */
const tanggalIso = (v) => {
	if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return null;
	const t = Date.parse(v);
	return Number.isNaN(t) ? null : new Date(t).toISOString();
};

/**
 * @typedef {{ id: string, url: string, title: string, summary: string, date_published: string | null,
 *   date_modified?: string | null, image?: string | null, sumber: 'berita' | 'app', kategori?: string | null }} ItemFeed
 */

/**
 * Normalkan JSON Feed 1.1 dari aplikasi. Butir yang URL-nya bukan app.santrionline.com, tanpa
 * judul, atau duplikat dibuang. Melempar Error bila dokumen bukan JSON Feed.
 * @param {any} json
 * @returns {ItemFeed[]}
 */
export function normalkanJsonFeedApp(json) {
	if (!json || typeof json !== 'object' || typeof json.version !== 'string' || !json.version.startsWith('https://jsonfeed.org/version/1'))
		throw new Error('bukan JSON Feed');
	if (!Array.isArray(json.items)) throw new Error('JSON Feed tanpa items');
	const host = [new URL(ASAL_APP).hostname];
	/** @type {ItemFeed[]} */
	const out = [];
	const lihat = new Set();
	for (const it of json.items) {
		if (!it || typeof it !== 'object') continue;
		const url = urlKanonis(it.url ?? it.id, host);
		const title = bersih(it.title, 200);
		if (!url || !title || lihat.has(kunciUrl(url))) continue;
		lihat.add(kunciUrl(url));
		const gambar = urlKanonis(it.image, ['app.santrionline.com', 'files.santrionline.com', 'santrionline.com']);
		out.push({
			id: url,
			url,
			title,
			summary: bersih(it.summary ?? it.content_text, 400),
			date_published: tanggalIso(it.date_published),
			date_modified: tanggalIso(it.date_modified),
			image: gambar,
			sumber: 'app'
		});
		if (out.length >= BATAS_ITEM_APP) break;
	}
	return out;
}

/**
 * Ambil satu JSON Feed aplikasi. Tidak pernah melempar: kembalikan { ok, item } atau { ok:false, galat }.
 * @param {BagianApp | 'semua'} bagian
 * @param {typeof fetch} [ambil]
 * @returns {Promise<{ ok: true, item: ItemFeed[] } | { ok: false, galat: string }>}
 */
export async function ambilFeedApp(bagian, ambil = fetch) {
	const url = `${ASAL_APP}${pathFeedApp(bagian)}`;
	const ctl = new AbortController();
	const timer = setTimeout(() => ctl.abort(), BATAS_MS);
	try {
		const r = await ambil(url, { redirect: 'manual', signal: ctl.signal, headers: { accept: 'application/feed+json, application/json' } });
		if (r.status !== 200) return { ok: false, galat: `HTTP ${r.status}` };
		const jenis = r.headers.get('content-type') ?? '';
		if (!/json/i.test(jenis)) return { ok: false, galat: `content-type ${jenis || 'kosong'}` };
		const teks = await r.text();
		if (teks.length > BATAS_BYTE) return { ok: false, galat: 'terlalu besar' };
		return { ok: true, item: normalkanJsonFeedApp(JSON.parse(teks)) };
	} catch (e) {
		return { ok: false, galat: e instanceof Error ? (e.name === 'AbortError' ? 'batas waktu' : e.message) : 'gagal' };
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Gabung beberapa daftar: dedup per kunciUrl (query identitas dipertahankan; yang pertama menang),
 * urut terbaru dulu; butir tanpa tanggal di belakang dengan urutan sumber tetap (pembanding stabil,
 * tidak pernah NaN). Dipotong `batas` hanya SESUDAH digabung.
 * @param {ItemFeed[][]} daftar @param {number} [batas]
 */
export function gabungkan(daftar, batas = BATAS_ITEM_GABUNGAN) {
	const lihat = new Set();
	/** @type {ItemFeed[]} */
	const out = [];
	for (const it of daftar.flat()) {
		const k = kunciUrl(it.url);
		if (lihat.has(k)) continue;
		lihat.add(k);
		out.push(it);
	}
	const urut = out.map((it, i) => {
		const t = it.date_published ? Date.parse(it.date_published) : NaN;
		return { it, i, t: Number.isNaN(t) ? null : t };
	});
	urut.sort((a, b) => {
		if (a.t === null || b.t === null) return a.t === b.t ? a.i - b.i : a.t === null ? 1 : -1;
		return b.t - a.t || a.i - b.i;
	});
	return urut.slice(0, batas).map((x) => x.it);
}

/** RFC 822 untuk RSS pubDate. @param {string} iso */
const rfc822 = (iso) => new Date(iso).toUTCString();

/**
 * RSS 2.0 (+ atom:link self). Butir tanpa tanggal terbukti tidak diberi pubDate (tidak dikarang).
 * @param {{ judul: string, link: string, deskripsi: string, self: string, item: ItemFeed[] }} o
 */
export function keRss({ judul, link, deskripsi, self, item }) {
	const terbaru = item.map((i) => i.date_modified ?? i.date_published).filter(Boolean).sort().at(-1);
	const butir = item
		.map((i) =>
			[
				'    <item>',
				`      <title>${escXml(i.title)}</title>`,
				`      <link>${escXml(i.url)}</link>`,
				`      <guid isPermaLink="true">${escXml(i.id)}</guid>`,
				i.summary ? `      <description>${escXml(i.summary)}</description>` : '',
				i.kategori ? `      <category>${escXml(i.kategori)}</category>` : '',
				i.date_published ? `      <pubDate>${rfc822(i.date_published)}</pubDate>` : '',
				i.image ? `      <enclosure url="${escXml(i.image)}" type="${/\.png(\?|$)/i.test(i.image) ? 'image/png' : /\.webp(\?|$)/i.test(i.image) ? 'image/webp' : 'image/jpeg'}" length="0" />` : '',
				'    </item>'
			]
				.filter(Boolean)
				.join('\n')
		)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(judul)}</title>
    <link>${escXml(link)}</link>
    <description>${escXml(deskripsi)}</description>
    <language>id-ID</language>
    <atom:link href="${escXml(self)}" rel="self" type="application/rss+xml" />${terbaru ? `\n    <lastBuildDate>${rfc822(terbaru)}</lastBuildDate>` : ''}
${butir}${butir ? '\n' : ''}  </channel>
</rss>
`;
}

/**
 * JSON Feed 1.1.
 * @param {{ judul: string, link: string, deskripsi: string, self: string, item: ItemFeed[] }} o
 */
export function keJsonFeed({ judul, link, deskripsi, self, item }) {
	return {
		version: 'https://jsonfeed.org/version/1.1',
		title: judul,
		home_page_url: link,
		feed_url: self,
		description: deskripsi,
		language: 'id-ID',
		icon: `${ASAL}/logo-santrionline.png`,
		favicon: `${ASAL}/favicon.ico`,
		items: item.map((i) => ({
			id: i.id,
			url: i.url,
			title: i.title,
			...(i.summary ? { content_text: i.summary, summary: i.summary } : {}),
			...(i.date_published ? { date_published: i.date_published } : {}),
			...(i.date_modified ? { date_modified: i.date_modified } : {}),
			...(i.image ? { image: i.image } : {}),
			...(i.kategori ? { tags: [i.kategori] } : {})
		}))
	};
}

export const TIPE_RSS = 'application/rss+xml; charset=utf-8';
export const TIPE_JSON_FEED = 'application/feed+json; charset=utf-8';
/** Cache feed sehat: 10 menit browser, 30 menit edge, boleh basi 1 jam saat revalidasi. */
export const CACHE_SEHAT = 'public, max-age=600, s-maxage=1800, stale-while-revalidate=3600';
/** Sebagian sumber gagal: cache pendek supaya cepat pulih. */
export const CACHE_SEBAGIAN = 'public, max-age=120, s-maxage=120';

/** Respons 503 jujur saat sumber feed tidak tersedia. @param {string} galat */
export const responsGagal = (galat) =>
	new Response(`Feed sumber (app.santrionline.com) sedang tidak tersedia: ${galat}. Coba lagi nanti.\n`, {
		status: 503,
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '600', 'x-feed-status': 'sumber-gagal' }
	});
