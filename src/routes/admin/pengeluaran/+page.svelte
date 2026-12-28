<script lang="ts">
	import type { Expense, PagedMoney } from '#lib/types.ts';
	import { angka, rupiah, tanggalRingkas } from '#lib/format.ts';
	import Paginasi from '#lib/components/admin/Paginasi.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import PilihBulan from '#lib/components/admin/PilihBulan.svelte';
	import Tabel from '#lib/components/admin/Tabel.svelte';

	type Filter = { cari: string; bulan: string; kelompok: string | number; status: string };
	let { data }: { data: { list: PagedMoney<Expense>; filter: Filter; groups: { id: number; title: string }[] } } = $props();
	const f = $derived(data.filter);
	const disaring = $derived(!!(f.cari || f.bulan || f.kelompok || f.status));
</script>

<svelte:head><title>Pengeluaran | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Pengeluaran</h1>
	<a class="tombol" href="/admin/pengeluaran/baru">Catat pengeluaran</a>
</div>
<Pesan form={null} tersimpan="Tersimpan. Halaman warga menyesuaikan dalam sekitar 1 menit." />

<form class="saring" method="GET" role="search">
	<div class="isian cari">
		<label for="cari">Cari</label>
		<input id="cari" name="cari" type="search" value={f.cari} placeholder="Uraian, penerima, atau referensi" />
	</div>
	<PilihBulan value={f.bulan} />
	<div class="isian">
		<label for="kelompok">Kelompok anggaran</label>
		<select id="kelompok" name="kelompok" value={String(f.kelompok || '')}>
			<option value="">Semua kelompok</option>
			{#each data.groups as g (g.id)}<option value={String(g.id)}>{g.title}</option>{/each}
		</select>
	</div>
	<div class="isian">
		<label for="status">Status</label>
		<select id="status" name="status" value={f.status}><option value="">Semua</option><option value="batal">Hanya yang dibatalkan</option></select>
	</div>
	<button class="tombol garis">Tampilkan</button>
</form>

{#if data.list.rows.length}
	<div class="ringkas">
		<span>{f.status === 'batal' ? 'Dibatalkan, tidak dihitung' : 'Jumlah tanpa yang dibatalkan'}: <span class="nominal">{rupiah(data.list.sum)}</span></span>
		<span>{angka(data.list.total)} catatan</span>
		{#if disaring}<a href="/admin/pengeluaran">Hapus saringan</a>{/if}
	</div>
	<Tabel kolom={['Tanggal', 'Uraian', 'Kelompok anggaran', 'Dibayar kepada', 'Jumlah']} kanan={['Jumlah']} rows={data.list.rows} batal={(d) => !!d.voidedAt}>
		{#snippet sel(d)}
			<td role="cell" class="meta awal tgl">{tanggalRingkas(d.spentOn)}</td>
			<td role="cell" class="utama">
				<a href="/admin/pengeluaran/{d.id}">{d.description}</a>
				{#if d.voidedAt}<span class="lencana salah">Dibatalkan</span>{/if}
			</td>
			<td role="cell" class="meta">{d.budgetGroupTitle}</td>
			<td role="cell" class="meta">{d.vendor}</td>
			<td role="cell" class="kanan"><span class={['nominal', { keluar: !d.voidedAt }]}>−{rupiah(d.amount)}</span></td>
		{/snippet}
	</Tabel>
	<Paginasi hal={data.list.page} dari={data.list.pages} />
{:else if disaring}
	<div class="kosong"><p>Tidak ada pengeluaran yang cocok dengan saringan ini.</p><a class="tombol garis" href="/admin/pengeluaran">Hapus saringan</a></div>
{:else}
	<div class="kosong">
		<p>Belum ada pengeluaran yang dicatat. Setiap pengeluaran tampil di halaman warga dengan uraian dan jumlahnya.</p>
		<a class="tombol" href="/admin/pengeluaran/baru">Catat pengeluaran pertama</a>
	</div>
{/if}
