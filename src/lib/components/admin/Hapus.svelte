<!-- Konfirmasi hapus di dalam halaman. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Formulir from './Formulir.svelte';
	interface Props { action: string; judul: string; tombol: string; isian: Record<string, string | number>; children: Snippet }
	let { action, judul, tombol, isian, children }: Props = $props();
</script>

<details class="bahaya">
	<summary>{judul}</summary>
	<div class="isi">
		{@render children()}
		<Formulir {action} {tombol} sibuk="Menghapus…" gaya="bahaya">
			{#each Object.entries(isian) as [name, value] (name)}<input type="hidden" {name} {value} />{/each}
		</Formulir>
	</div>
</details>

<style>
	.isi { display: grid; gap: 0.7rem; padding: 0.2rem 0 0.6rem; }
</style>
