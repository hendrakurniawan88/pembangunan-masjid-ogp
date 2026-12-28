<!-- Baris berulang (butir RAB, tanya jawab, kontak). Tanpa JavaScript tersedia dua baris kosong. -->
<script lang="ts" generics="T">
	import { tick, type Snippet } from 'svelte';

	interface Props {
		rows: T[];
		kosong: () => T;
		/** Sebutan satu baris, misalnya "butir". */
		sebutan: string;
		isi: Snippet<[T, number]>;
		class?: string;
	}
	let { rows = $bindable(), kosong, sebutan, isi, class: kelas = '' }: Props = $props();
	let daftar = $state<HTMLElement>();
	let tambahBtn = $state<HTMLButtonElement>();

	async function tambah() {
		rows.push(kosong());
		await tick();
		daftar?.querySelector<HTMLElement>(':scope > li:last-of-type :is(input, textarea)')?.focus();
	}
	async function buang(i: number) {
		rows.splice(i, 1);
		await tick();
		tambahBtn?.focus();
	}
</script>

<ul bind:this={daftar} class={kelas}>
	{#each rows as r, i (r)}
		<li>
			<div class="isi">{@render isi(r, i)}</div>
			<button type="button" class="buang js-saja" onclick={() => buang(i)}>Hapus<span class="hanya-pembaca"> {sebutan} {i + 1}</span></button>
		</li>
	{/each}
	<noscript>
		{#each [0, 1] as n (n)}<li><div class="isi">{@render isi(kosong(), rows.length + n)}</div></li>{/each}
	</noscript>
</ul>
<button type="button" class="tombol garis kecil js-saja" bind:this={tambahBtn} onclick={tambah}>Tambah {sebutan}</button>
<noscript><small>Untuk menghapus satu baris, kosongkan isiannya lalu simpan.</small></noscript>

<style>
	ul { display: grid; }
	li { display: grid; gap: 0.3rem; padding-block: 0.8rem; border-top: 1px solid var(--garis); }
	li:first-child { border-top: 0; padding-top: 0; }
	.isi { display: grid; gap: 0.7rem; min-width: 0; }
	.buang { justify-self: end; min-height: 2.75rem; padding: 0 0.6rem; border: 0; background: none; color: var(--galat); font-weight: 600; text-decoration: underline; text-underline-offset: 0.2em; }
	.buang:hover { background: var(--galat-bg); }
	.tombol { justify-self: start; }
	@media (min-width: 720px) { li { grid-template-columns: 1fr auto; align-items: end; } }
</style>
