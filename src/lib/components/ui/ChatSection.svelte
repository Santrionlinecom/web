<script lang="ts">
	// src/lib/components/ui/ChatSection.svelte
	// Section "Tanya AI" beranda: contoh pertanyaan + kartu chat publik.
	// Satu tanggung jawab: seluruh state & alur chat demo ada di sini.
	// Halaman induk hanya memberi tahu kapan kuota habis (onLimit) supaya
	// modal upgrade tetap milik halaman.
	import logo from '$lib/assets/logo.png';
	import { pecahSitasi } from '$lib/chat-rujukan.js';
	import { sisaSlotMs, slotSaatIni } from '$lib/pertanyaan-siap.js';

	type Rujukan = { no: number; judul: string; lokasi: string | null; url: string | null };
	type ChatMessage = {
		role: 'assistant' | 'user';
		content: string;
		rujukan?: Rujukan[];
	};

	const urlRujukan = (message: ChatMessage, no: number | null) =>
		no == null ? null : (message.rujukan?.find((r) => r.no === no)?.url ?? null);

	type ItemSiap = { q: string; reply: string; rujukan: Rujukan[] };
	type Props = {
		/** Pertanyaan siap-klik slot 30 menit saat ini (jawaban sudah disiapkan). */
		siap: { slot: number; item: ItemSiap[] };
		groupWaUrl: string;
		/**
		 * Dipanggil saat kuota tamu habis: pertanyaan yang belum terjawab + token
		 * serah terima (null bila gagal dibuat) untuk memindahkan percakapan ke app.
		 */
		onLimit: (pertanyaan: string, serah: string | null) => void;
	};

	let { siap, groupWaUrl, onLimit }: Props = $props();

	// Rotasi tiap 30 menit tanpa muat ulang: HTML beranda dicache beberapa menit,
	// jadi slot dicek di peramban dan set baru diambil saat slot berganti.
	// svelte-ignore state_referenced_locally
	let siapKini = $state<{ slot: number; item: ItemSiap[] }>(siap);
	const examples = $derived(siapKini.item);

	async function segarkanSiap() {
		try {
			const r = await fetch(`/api/chat/siap?s=${slotSaatIni()}`);
			if (r.ok) siapKini = await r.json();
		} catch {
			/* tetap pakai set lama */
		}
	}

	$effect(() => {
		let timer: ReturnType<typeof setTimeout>;
		const jadwal = () => {
			timer = setTimeout(async () => {
				await segarkanSiap();
				jadwal();
			}, sisaSlotMs() + 1500);
		};
		if (siapKini.slot !== slotSaatIni()) void segarkanSiap();
		jadwal();
		return () => clearTimeout(timer);
	});

	/** Klik pertanyaan siap: jawaban tampil seketika, tanpa AI dan tanpa kuota. */
	function jawabSiap(item: ItemSiap) {
		if (isChatLoading) return;
		chatMessages = [
			...chatMessages,
			{ role: 'user', content: item.q },
			{ role: 'assistant', content: item.reply, rujukan: item.rujukan }
		];
		// Jawaban tampil seketika dari data lokal; server tetap diberi tahu supaya
		// tanya-jawab ini ikut pindah ke riwayat app bila tamu nanti masuk.
		// Soal siap tidak memakan kuota.
		fetch('/api/chat', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ message: item.q }),
			keepalive: true
		}).catch(() => {});
	}

	let question = $state('');
	let isChatLoading = $state(false);
	let chatMessages = $state<ChatMessage[]>([]);

	async function sendQuestion(nextQuestion = question.trim()) {
		const message = nextQuestion.trim();
		if (!message || isChatLoading) return;

		question = '';
		isChatLoading = true;
		chatMessages = [...chatMessages, { role: 'user', content: message }];

		try {
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message })
			});
			const data = (await response.json().catch(() => ({}))) as { reply?: string; message?: string; rujukan?: Rujukan[]; serah?: string | null };

			if (response.status === 429) {
				onLimit(message, typeof data.serah === 'string' ? data.serah : null);
				chatMessages = [
					...chatMessages,
					{ role: 'assistant', content: data.message ?? 'Daftar untuk melanjutkan percakapan.' }
				];
				return;
			}

			if (!response.ok || !data.reply) throw new Error(data.message ?? 'Chat request failed');
			chatMessages = [...chatMessages, { role: 'assistant', content: data.reply, rujukan: Array.isArray(data.rujukan) ? data.rujukan : [] }];
		} catch {
			chatMessages = [...chatMessages, { role: 'assistant', content: 'Maaf, coba lagi sebentar.' }];
		} finally {
			isChatLoading = false;
		}
	}

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		void sendQuestion();
	}
</script>

<section id="tanya" class="so-reveal scroll-mt-20 bg-so-cream px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
	<div class="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
		<div>
			<p class="text-xs font-bold uppercase tracking-[0.18em] text-so-accent-ink">Coba SantriOnline AI</p>
			<h2 class="font-display mt-4 text-3xl font-bold tracking-[-0.03em] sm:text-5xl text-so-green">Mulai dari satu pertanyaan yang baik.</h2>
			<p class="mt-5 text-lg leading-8 text-so-muted">Gunakan asisten publik untuk orientasi awal. Untuk pengalaman lengkap dan riwayat percakapan, lanjutkan di aplikasi.</p>
			<div class="mt-7 flex flex-wrap gap-2">
				{#each examples as example (example.q)}
					<button type="button" class="rounded-full border border-so-green/15 bg-white px-4 py-2 text-left text-xs font-semibold leading-5 text-so-green transition hover:border-so-green/40 hover:text-so-green" disabled={isChatLoading} onclick={() => jawabSiap(example)}><span aria-hidden="true" class="mr-1 text-so-accent-ink">⚡</span>{example.q}</button>
				{/each}
			</div>
		</div>

		<div class="overflow-hidden rounded-3xl border border-so-border bg-so-surface shadow-soft" role="region" aria-label="Chat demo SantriOnline">
			<div class="flex items-center justify-between border-b border-so-border/80 px-5 py-4">
				<div class="flex items-center gap-3">
					<img src={logo} alt="Logo SantriOnline" class="size-10 rounded-xl object-cover" />
					<div><p class="text-sm font-extrabold">SantriOnline AI</p><p class="text-xs text-so-muted">Asisten orientasi belajar</p></div>
				</div>
				<a class="rounded-full bg-so-gold-2 px-3 py-1.5 text-xs font-bold text-so-green-3" href={groupWaUrl}>Komunitas</a>
			</div>

			<div class="min-h-[290px] p-5 sm:p-7" aria-live="polite">
				{#if chatMessages.length === 0}
					<div class="grid min-h-[235px] place-items-center text-center">
						<div><p class="text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">Apa yang ingin Anda tanyakan?</p><p class="mx-auto mt-3 max-w-md leading-7 text-so-muted">Tanyakan tentang adab, jalur belajar, kebiasaan baik, atau cara memulai sebagai santri digital.</p></div>
					</div>
				{:else}
					<div class="space-y-4">
						{#each chatMessages as message}
							<div class={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
								<div class={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-7 ${message.role === 'user' ? 'rounded-br-md bg-so-green text-white' : 'rounded-bl-md bg-so-cream text-so-green'}`}>{#if message.role === 'assistant'}{#each pecahSitasi(message.content) as part, pi (pi)}{#if urlRujukan(message, part.no)}<a class="font-bold text-so-accent-ink underline decoration-dotted underline-offset-2 hover:text-so-green-3" href={urlRujukan(message, part.no)} target="_blank" rel="noopener" title="Buka kitab rujukan">{part.teks}</a>{:else}{part.teks}{/if}{/each}{#if message.rujukan?.length}<span class="mt-3 block border-t border-so-green/10 pt-3 whitespace-normal"><span class="block text-xs font-bold uppercase tracking-[0.12em] text-so-muted">Rujukan</span>{#each message.rujukan as r (r.no)}<span class="mt-1 block leading-6">{#if r.url}<a class="group inline-flex max-w-full items-baseline gap-1.5 rounded-lg px-1 -mx-1 hover:bg-white" href={r.url} target="_blank" rel="noopener"><span class="shrink-0 font-bold">[{r.no}]</span><span class="min-w-0 underline decoration-so-green/30 underline-offset-2 group-hover:decoration-so-green"><bdi>{r.judul}</bdi>{#if r.lokasi}{` — ${r.lokasi}`}{/if}</span><span class="shrink-0 text-xs text-so-accent-ink" aria-hidden="true">↗</span></a>{:else}<span class="font-bold">[{r.no}]</span> <bdi>{r.judul}</bdi>{#if r.lokasi}{` — ${r.lokasi}`}{/if}{/if}</span>{/each}</span>{/if}{:else}{message.content}{/if}</div>
							</div>
						{/each}
						{#if isChatLoading}
							<div class="space-y-2" role="status" aria-label="SantriOnline sedang menjawab">
								<div class="so-skeleton h-4 w-3/4"></div>
								<div class="so-skeleton h-4 w-5/6"></div>
								<div class="so-skeleton h-4 w-2/5"></div>
								<p class="flex items-center gap-2 pt-1 text-sm text-so-muted">
									<span class="so-typing inline-flex items-center gap-1" aria-hidden="true"><span></span><span></span><span></span></span>
									SantriOnline sedang menjawab…
								</p>
							</div>
						{/if}
					</div>
				{/if}
			</div>

			<div class="border-t border-so-border/80 p-4 sm:p-5">
				<form class="flex items-center gap-2 rounded-full border border-so-border bg-so-cream p-2 focus-within:border-so-green/50 focus-within:ring-4 focus-within:ring-so-green/10" onsubmit={handleSubmit}>
					<label class="sr-only" for="question">Ketik pertanyaan</label>
					<input id="question" class="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-so-muted" bind:value={question} placeholder="Ketik pertanyaan…" autocomplete="off" />
					<button type="submit" disabled={isChatLoading || !question.trim()} class="grid size-11 shrink-0 place-items-center rounded-full bg-so-green text-white transition hover:bg-so-green-3 disabled:cursor-not-allowed disabled:bg-so-border" aria-label="Kirim pertanyaan">↑</button>
				</form>
				<p class="mt-3 text-center text-[11px] leading-5 text-so-muted">Bukan pengganti ustadz atau mufti. Jawaban agama tetap perlu rujukan kitab dan guru terpercaya.</p>
			</div>
		</div>
	</div>
</section>
