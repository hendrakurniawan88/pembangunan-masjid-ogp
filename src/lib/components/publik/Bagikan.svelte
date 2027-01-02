<script lang="ts">
	import { page } from '$app/state';
	import { t, tautan } from '#lib/terjemah.ts';

	let { path = '/', title, text }: { path?: string; title: string; text: string } = $props();
	const url = $derived(page.url.origin + tautan(path));
	/** Tanpa JavaScript atau tanpa dialog berbagi, tautan ini langsung membuka WhatsApp. */
	const wa = $derived(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`);

	async function bagikan(e: MouseEvent) {
		if (typeof navigator.share !== 'function') return;
		e.preventDefault();
		try {
			await navigator.share({ title, text, url });
		} catch (galat) {
			// AbortError berarti pengunjung menutup dialog; selain itu pakai WhatsApp.
			if ((galat as Error).name !== 'AbortError') location.href = wa;
		}
	}
</script>

<a class="tombol garis" href={wa} target="_blank" rel="noopener noreferrer" data-lacak="bagikan" data-konten={path} onclick={bagikan}>{t('Bagikan kepada keluarga dan teman')}</a>
