<script lang="ts">
	import { t, tanggal, tautan } from '#lib/terjemah.ts';
	import type { UpdateSummary } from '#lib/types.ts';

	let { update, tingkat = 'h3' }: { update: UpdateSummary; tingkat?: 'h2' | 'h3' } = $props();
</script>

<article class={{ berfoto: update.photo }}>
	{#if update.photo}
		<a class="foto" href={tautan(`/kabar/${update.slug}`)} tabindex="-1" aria-hidden="true">
			<img src={update.photo.src} srcset="{update.photo.srcSmall} 640w, {update.photo.src} 1600w" sizes="(min-width: 48em) 22rem, 100vw" width={update.photo.width} height={update.photo.height} loading="lazy" alt="" />
		</a>
	{/if}
	<div>
		<p class="kecil redup"><time datetime={update.date}>{tanggal(update.date)}</time>{#if update.phase}{t(', fase {nama}', { nama: t(update.phase).toLowerCase() })}{/if}</p>
		<svelte:element this={tingkat} class="judul" lang="id" dir="ltr"><a href={tautan(`/kabar/${update.slug}`)}>{update.title}</a></svelte:element>
		{#if update.excerpt}<p lang="id" dir="ltr">{update.excerpt}</p>{/if}
	</div>
</article>

<style>
	article { display: grid; gap: 1rem 2rem; padding-block: 1.5rem; border-top: 1px solid var(--garis); }
	img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; background: var(--beton-2); }
	.judul { font-size: 1.35rem; margin: 0 0 0.2rem; }
	.judul a { display: inline-block; padding-block: 0.6rem 0.5rem; color: var(--tinta); text-decoration-thickness: 1px; }
	.judul a:hover { color: var(--bata); }
	:global([dir='rtl']) [lang='id'] { text-align: right; }
	@media (min-width: 48em) { .berfoto { grid-template-columns: 22rem minmax(0, 40rem); align-items: start; } }
</style>
