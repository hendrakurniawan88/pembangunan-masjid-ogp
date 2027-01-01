<!-- Tautan unduh berkas. Tanpa JavaScript: unduhan biasa. Dengan JavaScript: ada status sibuk dan pesan bila gagal. -->
<script lang="ts">
	interface Props { href: string; jenis: string; nama: string; label: string; class?: string }
	let { href, jenis, nama, label, class: kelas = '' }: Props = $props();

	let sibuk = $state(false);
	let galat = $state('');

	async function unduh(e: MouseEvent) {
		if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // biarkan peramban membuka tab atau menyimpan sendiri
		e.preventDefault();
		if (sibuk) return;
		sibuk = true;
		galat = '';
		try {
			const jawab = await fetch(href);
			// Sesi yang habis dialihkan ke halaman masuk; jangan sampai halaman itu tersimpan sebagai berkas.
			if (jawab.redirected) galat = 'Waktu masuk Anda sudah habis. Muat ulang halaman ini untuk masuk lagi.';
			else if (!jawab.ok || !jawab.headers.get('content-type')?.startsWith(jenis)) galat = 'Server sedang bermasalah. Coba lagi sebentar lagi.';
			else {
				const url = URL.createObjectURL(await jawab.blob());
				const a = document.createElement('a');
				a.href = url;
				a.download = /filename="([^"]+)"/.exec(jawab.headers.get('content-disposition') ?? '')?.[1] ?? nama;
				a.click();
				setTimeout(() => URL.revokeObjectURL(url), 10_000);
			}
		} catch {
			galat = 'Unduhan terputus. Periksa sinyal, lalu coba lagi.';
		}
		sibuk = false;
	}
</script>

<span class={['unduh', kelas]}>
	<a {href} download data-sveltekit-reload data-sibuk={sibuk || undefined} aria-disabled={sibuk || undefined} onclick={unduh}>{sibuk ? 'Menyiapkan berkas…' : label}</a>
	<span class="hanya-pembaca" role="status">{sibuk ? 'Menyiapkan berkas…' : ''}</span>
	{#if galat}<span class="galat" role="alert">{galat}</span>{/if}
</span>

<style>
	.unduh { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 0.8rem; }
</style>
