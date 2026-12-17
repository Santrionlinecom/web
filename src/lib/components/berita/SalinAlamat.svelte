<script lang="ts">
	// src/lib/components/berita/SalinAlamat.svelte — alamat feed + tombol "Salin alamat".
	// Urutan: Clipboard API → execCommand('copy') → fallback manual (alamat ditandai di kotak,
	// pesan "tekan lama lalu Salin" untuk HP). Tanpa JS kotak alamat tetap bisa dipilih manual,
	// dan tombol baru muncul setelah hidrasi supaya tidak ada tombol mati.
	import { onMount } from 'svelte';

	let { url, label }: { url: string; label: string } = $props();
	let kotak: HTMLTextAreaElement | undefined = $state();
	let siap = $state(false);
	let pesan = $state('');
	let jenis: 'ok' | 'manual' | '' = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	onMount(() => {
		siap = true;
		return () => clearTimeout(timer);
	});

	function tandai() {
		if (!kotak) return;
		kotak.focus();
		kotak.select();
		kotak.setSelectionRange(0, url.length); // iOS Safari mengabaikan select() pada input readonly
	}

	function lapor(t: string, j: 'ok' | 'manual') {
		pesan = t;
		jenis = j;
		clearTimeout(timer);
		if (j === 'ok') timer = setTimeout(() => ((pesan = ''), (jenis = '')), 4000);
	}

	async function salin() {
		try {
			if (navigator.clipboard && window.isSecureContext) {
				await navigator.clipboard.writeText(url);
				return lapor('Alamat tersalin.', 'ok');
			}
		} catch {
			/* lanjut ke cara lama */
		}
		tandai();
		let berhasil = false;
		try {
			berhasil = document.execCommand('copy');
		} catch {
			berhasil = false;
		}
		if (berhasil) lapor('Alamat tersalin.', 'ok');
		else {
			lapor('Salin manual: alamat sudah ditandai, tekan lama lalu pilih Salin.', 'manual');
			// Sebagian browser HP mengembalikan fokus ke tombol sesudah klik; tandai ulang di frame berikutnya.
			requestAnimationFrame(tandai);
		}
	}
</script>

<div class="brt-salin">
	<!-- textarea (bukan input) supaya alamat panjang terbungkus utuh di HP 360 px, tidak terpotong. -->
	<textarea bind:this={kotak} class="brt-salin-url" readonly rows="2" spellcheck="false" aria-label="Alamat {label}" onfocus={(e) => e.currentTarget.select()}>{url}</textarea>
	{#if siap}
		<button type="button" class="btn btn-s sm" onclick={salin}>Salin alamat</button>
	{/if}
	<span class="brt-salin-pesan" class:ok={jenis === 'ok'} role="status" aria-live="polite">{pesan}</span>
</div>
