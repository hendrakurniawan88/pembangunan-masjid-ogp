<script lang="ts">
	import { t } from '#lib/terjemah.ts';
	import type { Quote } from '#lib/types.ts';

	let { quote, besar = false }: { quote: Quote; besar?: boolean } = $props();
	/** Kutipan yang dimulai huruf kecil adalah potongan kalimat; tandai supaya jujur. */
	const teks = $derived(
		(/^\p{Ll}/u.test(t(quote.text)) ? `…${t(quote.text)}` : t(quote.text))
			// Kata ulang seperti "masjid-masjid" tidak dipenggal di tanda hubung.
			.replace(/(?<=\p{L})-(?=\p{L})/gu, '-\u2060')
	);
</script>

{#if quote.text}
	<figure class={{ besar }}>
		<blockquote><p>“{teks}”</p></blockquote>
		{#if quote.source}<figcaption>{t(quote.source)}</figcaption>{/if}
	</figure>
{/if}

<style>
	p { font-size: 1.15em; line-height: 1.5; font-weight: 520; text-wrap: balance; }
	.besar p { font-size: clamp(1.4rem, 1.1rem + 1.5vw, 2.2rem); line-height: 1.32; font-weight: 560; font-stretch: 106%; letter-spacing: -0.01em; }
	figcaption { margin-top: 0.7rem; font-size: 0.95rem; opacity: 0.86; }
</style>
