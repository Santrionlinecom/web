#!/usr/bin/env node
// scripts/redaksi.mjs — CLI moderasi SantriOnline News (manual: docs/redaksi-berita.md).
//
// Draf PRIVAT hidup di luar repo (SO_REDAKSI_DIR, bawaan ~/.santrionline-redaksi) dan tidak pernah
// di-commit. Alur: baru → ajukan (review) → tolak (ditolak, dengan alasan) | setujui (sidik isi
// dicatat) → terbitkan (menulis naskah publik ke src/content/berita/<slug>.md di repo).
// `validasi` adalah gerbang Git/build: dijalankan `npm run build` (Cloudflare Pages) dan tes,
// sehingga naskah tanpa persetujuan sah / isi yang berubah sesudah disetujui tidak bisa tayang.
// Skrip ini tidak memanggil jaringan, AI, D1, maupun git push.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml, stringify as yamlStr } from 'yaml';
import { SLUG_KATEGORI, STATUS_TERBIT, masalahIsi, masalahTerbit, teksSidik, isoValid } from '../src/lib/berita/aturan.js';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR_TERBIT = (repo) => join(repo, 'src/content/berita');

export const sidik = (data, isi) => createHash('sha256').update(teksSidik(data, isi)).digest('hex');

export function pisah(raw) {
	const t = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
	const m = t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!m) throw new Error('frontmatter tidak ditemukan');
	return { data: parseYaml(m[1]) ?? {}, isi: m[2] };
}
const gabung = (data, isi) => `---\n${yamlStr(data, { lineWidth: 0 })}---\n\n${String(isi).replace(/^\n+/, '').replace(/\s*$/, '\n')}`;

/** ISO 8601 dalam WIB (+07:00), detik penuh. */
export function isoWib(d = new Date()) {
	const w = new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 19);
	return `${w}+07:00`;
}

/** Validasi semua naskah terbit di repo. @returns {{ berkas: number, masalah: string[] }} */
export function validasiRepo(repo = REPO) {
	const dir = DIR_TERBIT(repo);
	const masalah = [];
	if (!existsSync(dir)) return { berkas: 0, masalah };
	const semua = readdirSync(dir).filter((f) => !f.startsWith('.'));
	for (const f of semua) {
		if (!f.endsWith('.md')) {
			masalah.push(`${f}: hanya berkas .md naskah terbit yang boleh ada di src/content/berita`);
			continue;
		}
		try {
			const { data, isi } = pisah(readFileSync(join(dir, f), 'utf8'));
			for (const m of masalahTerbit(data, isi, sidik(data, isi), f)) masalah.push(`${f}: ${m}`);
		} catch (e) {
			masalah.push(`${f}: ${e instanceof Error ? e.message : e}`);
		}
	}
	return { berkas: semua.filter((f) => f.endsWith('.md')).length, masalah };
}

function args(argv) {
	const o = { _: [] };
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a.startsWith('--')) {
			const k = a.slice(2);
			const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
			o[k] = v;
		} else o._.push(a);
	}
	return o;
}

function dirPrivat(o) {
	const d = resolve(String(o.dir ?? process.env.SO_REDAKSI_DIR ?? join(homedir(), '.santrionline-redaksi')));
	const rel = relative(REPO, d);
	if (!rel || (!rel.startsWith('..') && !isAbsolute(rel))) throw new Error(`folder draf ${d} berada di dalam repo — draf harus privat di luar repo`);
	mkdirSync(d, { recursive: true, mode: 0o700 });
	try {
		execFileSync('git', ['-C', d, 'rev-parse', '--show-toplevel'], { stdio: 'pipe' });
		throw new Error(`folder draf ${d} berada di dalam repositori git lain — pilih folder privat di luar git`);
	} catch (e) {
		if (e instanceof Error && e.message.startsWith('folder draf')) throw e;
	}
	return d;
}

const wajib = (o, k, ket) => {
	if (typeof o[k] !== 'string' || o[k].trim().length < 2) throw new Error(`--${k} wajib (${ket})`);
	return o[k].trim();
};

function muatPrivat(d, slug) {
	const f = join(d, `${slug}.md`);
	if (!existsSync(f)) throw new Error(`draf ${slug} tidak ada di ${d}`);
	const { data, isi } = pisah(readFileSync(f, 'utf8'));
	return { f, data, isi };
}
function simpan(f, data, isi) {
	writeFileSync(f, gabung(data, isi), { mode: 0o600 });
}
const catat = (data, aksi, oleh, catatan) => {
	data.jejak = [...(data.jejak ?? []), { waktu: isoWib(), aksi, oleh, ...(catatan ? { catatan } : {}) }];
};

const PERINTAH = {
	baru(o) {
		const d = dirPrivat(o);
		const slug = o._[1];
		if (!slug) throw new Error('pakai: baru <slug> --judul "…" --kategori <slug> --penulis "Nama"');
		const f = join(d, `${slug}.md`);
		if (existsSync(f)) throw new Error(`draf ${slug} sudah ada`);
		const kategori = wajib(o, 'kategori', SLUG_KATEGORI.join('|'));
		if (!SLUG_KATEGORI.includes(kategori)) throw new Error(`kategori harus salah satu: ${SLUG_KATEGORI.join(', ')}`);
		const data = {
			slug,
			judul: wajib(o, 'judul', 'judul berita'),
			ringkas: 'Isi ringkasan 70–220 karakter: siapa, apa, kapan, di mana.',
			kategori,
			penulis: wajib(o, 'penulis', 'nama penulis'),
			lokasi: '',
			sumber: [{ nama: 'Nama narasumber / dokumen', url: '' }],
			status: 'draf'
		};
		catat(data, 'baru', data.penulis);
		simpan(f, data, 'Tulis isi berita di sini (Markdown, minimal 80 kata).\n');
		console.log(`Draf dibuat: ${f}`);
	},
	daftar(o) {
		const d = dirPrivat(o);
		const baris = readdirSync(d)
			.filter((f) => f.endsWith('.md'))
			.map((f) => {
				try {
					const { data } = pisah(readFileSync(join(d, f), 'utf8'));
					return `${String(data.status).padEnd(10)} ${String(data.kategori).padEnd(20)} ${f.replace(/\.md$/, '')} — ${data.judul}`;
				} catch {
					return `RUSAK      ${f}`;
				}
			});
		console.log(baris.length ? baris.join('\n') : `(tidak ada draf di ${d})`);
	},
	cek(o) {
		const { data, isi } = muatPrivat(dirPrivat(o), o._[1]);
		const m = masalahIsi(data, isi);
		console.log(`status: ${data.status}\n${m.length ? m.map((x) => `✗ ${x}`).join('\n') : '✓ isi lolos validasi'}`);
		if (data.status === 'disetujui') console.log(data.moderasi?.sidik === sidik(data, isi) ? '✓ sidik cocok dengan persetujuan' : '✗ isi berubah sesudah disetujui — ajukan ulang');
		for (const j of data.jejak ?? []) console.log(`  ${j.waktu} ${j.aksi} oleh ${j.oleh}${j.catatan ? ` — ${j.catatan}` : ''}`);
		if (m.length) process.exitCode = 1;
	},
	ajukan(o) {
		const { f, data, isi } = muatPrivat(dirPrivat(o), o._[1]);
		const oleh = wajib(o, 'oleh', 'nama pengaju');
		const berubah = data.status === 'disetujui' && data.moderasi?.sidik !== sidik(data, isi);
		if (!['draf', 'ditolak'].includes(data.status) && !berubah) throw new Error(`status ${data.status}: hanya draf/ditolak (atau disetujui yang isinya berubah) yang bisa diajukan`);
		const m = masalahIsi(data, isi);
		if (m.length) throw new Error(`belum layak diajukan:\n- ${m.join('\n- ')}`);
		delete data.moderasi;
		delete data.alasan_tolak;
		data.status = 'review';
		catat(data, 'ajukan', oleh);
		simpan(f, data, isi);
		console.log(`${o._[1]}: review (menunggu penyunting)`);
	},
	tolak(o) {
		const { f, data, isi } = muatPrivat(dirPrivat(o), o._[1]);
		if (data.status !== 'review') throw new Error(`status ${data.status}: hanya naskah review yang bisa ditolak`);
		const oleh = wajib(o, 'oleh', 'nama penyunting');
		const alasan = wajib(o, 'alasan', 'alasan penolakan untuk penulis');
		data.status = 'ditolak';
		data.alasan_tolak = alasan;
		catat(data, 'tolak', oleh, alasan);
		simpan(f, data, isi);
		console.log(`${o._[1]}: ditolak — ${alasan}`);
	},
	setujui(o) {
		const { f, data, isi } = muatPrivat(dirPrivat(o), o._[1]);
		if (data.status !== 'review') throw new Error(`status ${data.status}: hanya naskah review yang bisa disetujui`);
		const oleh = wajib(o, 'oleh', 'nama penyunting');
		if (oleh === String(data.penulis).trim() && o.swasunting !== true)
			throw new Error('penyunting sama dengan penulis; minta penyunting lain atau tandai --swasunting (tercatat di naskah)');
		const m = masalahIsi(data, isi);
		if (m.length) throw new Error(`tidak bisa disetujui:\n- ${m.join('\n- ')}`);
		data.status = 'disetujui';
		data.moderasi = { disetujui_oleh: oleh, disetujui_pada: isoWib(), sidik: sidik(data, isi), ...(o.swasunting === true ? { swasunting: true } : {}) };
		catat(data, 'setujui', oleh, o.swasunting === true ? 'swasunting' : undefined);
		simpan(f, data, isi);
		console.log(`${o._[1]}: disetujui oleh ${oleh} (sidik ${data.moderasi.sidik.slice(0, 12)}…)`);
	},
	terbitkan(o) {
		const d = dirPrivat(o);
		const slug = o._[1];
		const { f, data, isi } = muatPrivat(d, slug);
		if (data.status !== 'disetujui') throw new Error(`status ${data.status}: hanya naskah disetujui yang bisa diterbitkan`);
		if (data.moderasi?.sidik !== sidik(data, isi)) throw new Error('isi berubah sesudah disetujui — ajukan ulang ke penyunting');
		const repo = resolve(String(o.repo ?? REPO));
		const tujuan = join(DIR_TERBIT(repo), `${slug}.md`);
		const ada = existsSync(tujuan);
		let lama = null;
		if (ada && o.perbarui !== true) throw new Error(`${tujuan} sudah ada; untuk revisi pakai --perbarui --catatan "isi koreksi"`);
		if (!ada && o.perbarui === true) throw new Error('--perbarui hanya untuk berita yang sudah terbit');
		if (ada) lama = pisah(readFileSync(tujuan, 'utf8')).data;
		const sekarang = isoWib();
		const tanggal = o.tanggal === undefined ? sekarang : String(o.tanggal);
		if (!ada && !isoValid(tanggal)) throw new Error('--tanggal harus ISO 8601 dengan zona, mis. 2026-12-18T08:00:00+07:00');
		const koreksi = [...(lama?.koreksi ?? [])];
		if (ada) koreksi.push({ tanggal: sekarang, catatan: wajib(o, 'catatan', 'catatan koreksi yang tampil ke pembaca') });
		const pub = {
			slug: data.slug,
			judul: data.judul,
			ringkas: data.ringkas,
			kategori: data.kategori,
			penulis: data.penulis,
			...(data.lokasi ? { lokasi: data.lokasi } : {}),
			...(data.gambar ? { gambar: data.gambar } : {}),
			sumber: data.sumber,
			status: STATUS_TERBIT,
			tanggal_terbit: ada ? lama.tanggal_terbit : tanggal,
			...(ada ? { diperbarui: sekarang } : {}),
			moderasi: data.moderasi,
			...(koreksi.length ? { koreksi } : {})
		};
		const m = masalahTerbit(pub, isi, sidik(pub, isi), `${slug}.md`);
		if (m.length) throw new Error(`gerbang terbit menolak:\n- ${m.join('\n- ')}`);
		mkdirSync(DIR_TERBIT(repo), { recursive: true });
		writeFileSync(tujuan, gabung(pub, isi));
		catat(data, ada ? 'perbarui' : 'terbitkan', data.moderasi.disetujui_oleh, relative(repo, tujuan));
		simpan(f, data, isi);
		console.log(`Ditulis: ${tujuan}\nLangkah berikut (lihat docs/redaksi-berita.md): branch baru dari origin/main → npm test → commit berkas itu saja → PR → merge.`);
	},
	validasi(o) {
		const repo = resolve(String(o.repo ?? REPO));
		const { berkas, masalah } = validasiRepo(repo);
		if (masalah.length) {
			console.error(`Gerbang SantriOnline News GAGAL (${masalah.length} masalah di ${berkas} naskah):\n- ${masalah.join('\n- ')}`);
			process.exitCode = 1;
		} else console.log(`Gerbang SantriOnline News lolos: ${berkas} naskah terbit tervalidasi.`);
	}
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const o = args(process.argv.slice(2));
	const p = PERINTAH[o._[0]];
	if (!p) {
		console.log('pakai: node scripts/redaksi.mjs <baru|daftar|cek|ajukan|tolak|setujui|terbitkan|validasi> …  (lihat docs/redaksi-berita.md)');
		process.exitCode = o._[0] ? 1 : 0;
	} else
		try {
			p(o);
		} catch (e) {
			console.error(`✗ ${e instanceof Error ? e.message : e}`);
			process.exitCode = 1;
		}
}
