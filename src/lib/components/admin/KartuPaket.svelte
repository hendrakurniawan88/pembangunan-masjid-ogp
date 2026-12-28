<script lang="ts">
	import type { ActionResult, PackageAdmin } from '#lib/types.ts';
	import { rupiah } from '#lib/format.ts';
	import Centang from './Centang.svelte';
	import Formulir from './Formulir.svelte';
	import Hapus from './Hapus.svelte';
	import Isian from './Isian.svelte';
	import Pesan from './Pesan.svelte';
	import Uang from './Uang.svelte';

	let { paket: p, form }: { paket: PackageAdmin; form: ActionResult | null } = $props();
	const errors = $derived(form?.errors ?? {});
	const awalan = $derived(`p${p.id}-`);
</script>

<details class="kartu lipat" open={!!form}>
	<summary>
		<span class="nama">{p.id ? p.name : 'Tambah paket'}</span>
		{#if p.id}
			{#if !p.active}<span class="lencana tunda">Tidak ditampilkan</span>{/if}
			<span class="nominal">{rupiah(p.price)}{p.unit ? ` / ${p.unit}` : ''}</span>
		{/if}
	</summary>
	<div class="susun isi">
		<Pesan {form} {awalan} />
		<Formulir action="?/simpan" tombol={p.id ? 'Simpan paket ini' : 'Simpan paket baru'} class="susun">
			<input type="hidden" name="id" value={p.id || ''} />
			<input type="hidden" name="version" value={p.version} />
			<Isian name="name" id="{awalan}name" label="Nama paket" value={p.name} maxlength={80} required error={errors.name} />
			<div class="dua">
				<Uang name="price" id="{awalan}price" label="Harga" nilai={p.price} required error={errors.price} />
				<Isian name="unit" id="{awalan}unit" label="Satuan" hint="Contoh: m². Kosongkan bila harganya untuk satu paket utuh." value={p.unit} maxlength={20} error={errors.unit} />
			</div>
			<Isian name="description" id="{awalan}description" label="Penjelasan" value={p.description} rows={2} maxlength={300} error={errors.description} />
			<Centang name="active" id="{awalan}active" label="Tampilkan di halaman warga" checked={p.active} error={errors.active} />
		</Formulir>
		{#if p.id}
			<Hapus action="?/hapus" judul="Hapus paket ini" tombol="Ya, hapus {p.name}" isian={{ id: p.id, version: p.version }}>
				<p>Paket yang sudah dipilih dalam sebuah donasi tidak dapat dihapus. Hapus centang “Tampilkan di halaman warga” sebagai gantinya.</p>
			</Hapus>
		{/if}
	</div>
</details>
