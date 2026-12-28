<script lang="ts">
	import { untrack } from 'svelte';
	import type { ActionResult, BudgetGroup, Versioned } from '#lib/types.ts';
	import { rupiah } from '#lib/format.ts';
	import Baris from './Baris.svelte';
	import Formulir from './Formulir.svelte';
	import Hapus from './Hapus.svelte';
	import Isian from './Isian.svelte';
	import Pesan from './Pesan.svelte';
	import Uang from './Uang.svelte';
	import { galatBaris } from './isian.ts';

	interface Props { kelompok: Versioned<BudgetGroup>; form: ActionResult | null; onjumlah: (n: number) => void }
	let { kelompok: g, form, onjumlah }: Props = $props();
	const baru = $derived(!g.id);
	const awalan = $derived(`k${g.id}-`);
	const errors = $derived(form?.errors ?? {});

	const kosong = () => ({ code: '', label: '', amount: 0 });
	let rows = $state(untrack(() => (g.items.length ? g.items.map((x) => ({ ...x })) : [kosong()])));
	const jumlah = $derived(rows.reduce((n, r) => n + r.amount, 0));
	$effect(() => { const n = jumlah; untrack(() => onjumlah(n)); });
</script>

<details class="kartu lipat" open={!!form}>
	<summary>
		<span class="nama">{baru ? 'Tambah kelompok anggaran' : `${g.code}. ${g.title}`}</span>
		{#if !baru}<span class="nominal">{rupiah(jumlah)}</span>{/if}
	</summary>
	<div class="susun isi">
		<Pesan {form} {awalan} />
		{#if g.spent > 0}<p class="ket">Sudah terpakai <span class="keluar">{rupiah(g.spent)}</span> dari kelompok ini.</p>{/if}
		<Formulir action="?/simpan" tombol={baru ? 'Simpan kelompok baru' : 'Simpan kelompok ini'} class="susun">
			<input type="hidden" name="id" value={baru ? '' : g.id} />
			<input type="hidden" name="version" value={g.version} />
			<div class="judul">
				<Isian name="code" id="{awalan}code" label="Nomor" value={g.code} maxlength={10} required error={errors.code} />
				<Isian name="title" id="{awalan}title" label="Nama kelompok" value={g.title} maxlength={120} required error={errors.title} />
			</div>
			<Isian name="note" id="{awalan}note" label="Keterangan" value={g.note} maxlength={300} error={errors.note} />

			<fieldset class="susun">
				<legend>Pekerjaan</legend>
				<Baris bind:rows {kosong} sebutan="pekerjaan">
					{#snippet isi(r, i)}
						<div class="butir">
							<Isian name="itemCode" id="{awalan}itemCode-{i + 1}" label="Nomor" bind:value={r.code} maxlength={10} polos error={galatBaris(errors, 'itemCode', i)} />
							<Isian name="itemLabel" id="{awalan}itemLabel-{i + 1}" label="Nama pekerjaan" bind:value={r.label} maxlength={200} polos error={galatBaris(errors, 'itemLabel', i)} />
							<Uang name="itemAmount" id="{awalan}itemAmount-{i + 1}" label="Jumlah" bind:nilai={r.amount} polos error={galatBaris(errors, 'itemAmount', i)} />
						</div>
					{/snippet}
				</Baris>
				<p class="jumlah js-saja" aria-live="polite">Jumlah kelompok ini <strong class="nominal">{rupiah(jumlah)}</strong></p>
			</fieldset>
		</Formulir>
		{#if !baru}
			<Hapus action="?/hapus" judul="Hapus kelompok ini" tombol="Ya, hapus kelompok {g.code}" isian={{ id: g.id, version: g.version }}>
				<p>Target dana di halaman warga berkurang {rupiah(g.total)}. Kelompok yang sudah memiliki pengeluaran tidak dapat dihapus.</p>
			</Hapus>
		{/if}
	</div>
</details>

<style>
	.ket { color: var(--tinta-2); }
	.judul { display: grid; grid-template-columns: 6rem 1fr; gap: 0.8rem; align-items: start; }
	.butir { display: grid; grid-template-columns: 5rem 1fr; gap: 0.6rem; align-items: start; }
	.butir > :global(:last-child) { grid-column: 1 / -1; }
	.jumlah { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 1rem; padding-top: 0.7rem; border-top: 2px solid var(--roster); }
	.jumlah strong { font-size: 1.15rem; }
	@media (min-width: 720px) {
		.butir { grid-template-columns: 5rem minmax(0, 1fr) 12.5rem; }
		.butir > :global(:last-child) { grid-column: auto; }
		/* Label cukup sekali di baris pertama, seperti kepala tabel. */
		.isi :global(li + li .butir label) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
		.isi :global(fieldset li) { padding-block: 0.35rem; border: 0; }
	}
</style>
