<script lang="ts">
	import { t } from '#lib/terjemah.ts';

	let { page, pages, href, label }: { page: number; pages: number; href: (n: number) => string; label: string } = $props();
</script>

{#if pages > 1}
	<nav class="jangan-cetak" aria-label={label}>
		{#if page > 1}<a class="tombol garis" rel="prev" href={href(page - 1)}>{t('Lebih baru')}</a>{/if}
		<p>{t('Halaman {n} dari {total}', { n: page, total: pages })}</p>
		{#if page < pages}<a class="tombol garis" rel="next" href={href(page + 1)}>{t('Lebih lama')}</a>{/if}
	</nav>
{/if}

<style>
	nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem 1.4rem; margin-top: 1.6rem; }
</style>
