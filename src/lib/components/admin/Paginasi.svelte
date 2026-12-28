<script lang="ts">
	import { page } from '$app/state';
	let { hal, dari }: { hal: number; dari: number } = $props();
	function ke(n: number) {
		const q = new URLSearchParams(page.url.search);
		q.delete('tersimpan');
		q.set('hal', String(n));
		return `${page.url.pathname}?${q}`;
	}
</script>

{#if dari > 1}
	<nav aria-label="Halaman daftar">
		{#if hal > 1}<a class="tombol garis kecil" href={ke(hal - 1)} rel="prev">Sebelumnya</a>{/if}
		<span>Halaman {hal} dari {dari}</span>
		{#if hal < dari}<a class="tombol garis kecil" href={ke(hal + 1)} rel="next">Berikutnya</a>{/if}
	</nav>
{/if}

<style>
	nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; margin-top: 1rem; }
	span { font-variant-numeric: tabular-nums; color: var(--tinta-2); }
</style>
