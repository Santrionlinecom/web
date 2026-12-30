<script lang="ts">
 import { afterNavigate } from '$app/navigation';
 import { onMount } from 'svelte';
 import { page } from '$app/state';
 const key = 'so.ga4.web.v1';
 let choice = $state('');
 let ready = $state(false);
 let settings = $state(false);
 let section = $state('');
 let visit = $state(0);
 function read() {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
 }
 function update() { choice = read(); }
 onMount(() => {
  update(); ready = location.hostname === 'santrionline.com' && window.top === window.self;
  window.addEventListener('storage', update);
  window.addEventListener('pageshow', update);
  return () => { window.removeEventListener('storage', update); window.removeEventListener('pageshow', update); };
 });
 afterNavigate(({to}) => {
  const id = to?.route.id;
  section = id === '/' ? 'beranda' : id?.match(/^\/(berita|belajar|blog|katalog|lembaga|literasi|fitur|kitab|video|tentang|kontak|tipe-santri|aplikasi-pondok-pesantren|aplikasi-raport-tpq|aplikasi-hafalan-quran)(?:\/|$)/)?.[1] || '';
  visit++;
 });
 function choose(value: 'ya' | 'tidak') {
  try { localStorage.setItem(key,value); } catch { /* fail closed */ }
  choice = value === 'ya' && read() === 'ya' ? 'ya' : 'tidak';
  settings = false;
  if (choice === 'tidak') {
   for (const name of document.cookie.split(';').map(x => x.trim().split('=')[0])) {
    if (/^soWeb_ga(?:_[A-Z0-9]+)?$/.test(name)) document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax';
   }
  }
 }
</script>
{#if ready && section && page.status === 200 && choice === 'ya'}
 {#key visit}<iframe hidden title="Statistik kunjungan" referrerpolicy="no-referrer" src={'/statistik-web.html#'+section}></iframe>{/key}
{/if}
{#if ready && page.url.pathname === '/kebijakan-privasi'}
 <button class="atur" onclick={() => settings = true}>Atur izin analitik</button>
{/if}
{#if ready && (settings || (!choice && section && page.status === 200))}
 <aside aria-label="Izin analitik">
  <strong>Bantu kami memahami kunjungan</strong>
  <p>Izinkan Google Analytics memakai cookie untuk menghitung kunjungan per bagian situs? Tanpa iklan. Menolak tidak membatasi akses. <a href="/kebijakan-privasi" onclick={() => settings=false}>Privasi dan pengaturan</a></p>
  <div><button onclick={() => choose('tidak')}>Tolak</button><button onclick={() => choose('ya')}>Izinkan</button></div>
 </aside>
{/if}
<style>
 aside,.atur{position:fixed;z-index:1000;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));color:#13392e;background:white;box-shadow:0 4px 30px #10282229;border:1px solid #afc9bf;border-radius:16px}
 aside{padding:16px;width:min(400px,calc(100vw - 28px));box-sizing:border-box;font:15px/1.45 system-ui;max-height:75vh;overflow:auto}p{margin:6px 0 12px}a{text-decoration:underline}div{display:flex;gap:10px}button{flex:1;border:1px solid #17604a;color:#12523c;background:white;font-weight:600;padding:10px 15px;min-height:44px;border-radius:10px;cursor:pointer}button:hover,button:focus-visible{background:#e4f5ee}
</style>
