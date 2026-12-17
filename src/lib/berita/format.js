// src/lib/berita/format.js — format tanggal berita dalam WIB (dipakai SSR & klien, hasil sama).
const FMT = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const FMT_TGL = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' });
/** '2026-12-17T09:00:00+07:00' → '17 Desember 2026 09.00 WIB' @param {string} iso */
export const tanggalPanjang = (iso) => `${FMT.format(new Date(iso)).replace(/\s*pukul\s*/, ' ')} WIB`;
/** '2026-12-17T09:00:00+07:00' → '17 Desember 2026' @param {string} iso */
export const tanggalPendek = (iso) => FMT_TGL.format(new Date(iso));
/**
 * Keterangan gambar utama berita. Ilustrasi (termasuk buatan AI) selalu diberi label
 * "Ilustrasi, bukan foto kejadian" supaya tidak dikira dokumentasi peristiwa.
 * @param {{ alt: string; kredit: string; jenis?: string } | null | undefined} g
 */
export const keteranganGambar = (g) =>
	!g ? '' : g.jenis === 'ilustrasi' ? `${g.alt} · Ilustrasi, bukan foto kejadian: ${g.kredit}` : `${g.alt} · Foto: ${g.kredit}`;
