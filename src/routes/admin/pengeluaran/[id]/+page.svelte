<script lang="ts">
	import type { ActionResult, Expense } from '#lib/types.ts';
	import { rupiah, tanggal } from '#lib/format.ts';
	import Batal from '#lib/components/admin/Batal.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Pilih from '#lib/components/admin/Pilih.svelte';
	import Uang from '#lib/components/admin/Uang.svelte';

	interface Data { isNew: boolean; expense: Expense; groups: { id: number; title: string }[]; today: string }
	let { data, form }: { data: Data; form: ActionResult | null } = $props();
	const d = $derived(data.expense);
	const errors = $derived(form?.errors ?? {});
</script>

<svelte:head><title>{data.isNew ? 'Catat pengeluaran' : 'Ubah pengeluaran'} | Admin Masjid MAAR 3</title></svelte:head>

<div class="sempit susun">
	<div>
		<a class="kembali" href="/admin/pengeluaran">Kembali ke Pengeluaran</a>
		<h1>{data.isNew ? 'Catat pengeluaran' : `Pengeluaran ${rupiah(d.amount)}`}</h1>
		{#if !data.isNew}<p class="ket">Terakhir diubah oleh {d.updatedBy}.</p>{/if}
	</div>
	<Pesan {form} />

	{#if !d.voidedAt}
		<Formulir action="?/simpan" tombol="Simpan pengeluaran" class="kartu susun">
			<input type="hidden" name="id" value={d.id} />
			<input type="hidden" name="version" value={d.version} />
			<div class="dua">
				<Isian name="spentOn" type="date" label="Tanggal dibayar" value={d.spentOn} max={data.today} required error={errors.spentOn} />
				<Uang name="amount" label="Jumlah" nilai={d.amount} besar required error={errors.amount} />
			</div>
			<Isian name="description" label="Uraian" hint="Tampil di halaman warga. Tulis barang atau pekerjaannya, tanpa nama orang. Contoh: Semen 50 sak." value={d.description} maxlength={200} required error={errors.description} />
			<Pilih name="budgetGroupId" label="Kelompok anggaran" hint="Tampil di halaman warga, dan dihitung sebagai pemakaian kelompok itu." value={d.budgetGroupId ? String(d.budgetGroupId) : ''} options={[{ value: '', label: 'Di luar kelompok anggaran' }, ...data.groups.map((g) => ({ value: String(g.id), label: g.title }))]} error={errors.budgetGroupId} />
			<fieldset class="susun">
				<legend>Hanya untuk panitia, tidak tampil di halaman warga</legend>
				<Isian name="vendor" label="Dibayar kepada" value={d.vendor} maxlength={120} error={errors.vendor} />
				<Isian name="reference" label="Nomor referensi" hint="Nomor nota, kuitansi, atau bukti transfer." value={d.reference} maxlength={120} error={errors.reference} />
				<Isian name="note" label="Catatan" value={d.note} rows={2} maxlength={1000} error={errors.note} />
			</fieldset>
		</Formulir>
	{:else}
		<div class="pesan salah"><p><strong>Pengeluaran ini dibatalkan dan tidak dihitung.</strong> Alasan: {d.voidReason}</p></div>
		<dl class="kartu">
			<div><dt>Tanggal dibayar</dt><dd>{tanggal(d.spentOn)}</dd></div>
			<div><dt>Jumlah</dt><dd><s>{rupiah(d.amount)}</s></dd></div>
			<div><dt>Uraian</dt><dd>{d.description}</dd></div>
			{#if d.budgetGroupTitle}<div><dt>Kelompok anggaran</dt><dd>{d.budgetGroupTitle}</dd></div>{/if}
			{#if d.vendor}<div><dt>Dibayar kepada</dt><dd>{d.vendor}</dd></div>{/if}
			{#if d.reference}<div><dt>Nomor referensi</dt><dd>{d.reference}</dd></div>{/if}
			{#if d.note}<div><dt>Catatan</dt><dd>{d.note}</dd></div>{/if}
		</dl>
	{/if}

	{#if !data.isNew}<Batal sebutan="pengeluaran" catatan={d} error={errors.voidReason} />{/if}
</div>

<style>
	.ket { color: var(--tinta-2); overflow-wrap: anywhere; }
</style>
