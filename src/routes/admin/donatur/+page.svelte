<script lang="ts">
	import type { Donor, Paged } from '#lib/types.ts';
	import { angka, rupiah } from '#lib/format.ts';
	import Paginasi from '#lib/components/admin/Paginasi.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Tabel from '#lib/components/admin/Tabel.svelte';

	let { data }: { data: { list: Paged<Donor>; cari: string } } = $props();
</script>

<svelte:head><title>Donatur | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Donatur</h1>
	<a class="tombol" href="/admin/donatur/baru">Tambah donatur</a>
</div>
<Pesan form={null} tersimpan="Tersimpan. Halaman warga menyesuaikan dalam sekitar 1 menit." />

<form class="saring" method="GET" role="search">
	<div class="isian cari">
		<label for="cari">Cari</label>
		<input id="cari" name="cari" type="search" value={data.cari} placeholder="Nama, nomor, atau email" />
	</div>
	<button class="tombol garis">Tampilkan</button>
</form>

{#if data.list.rows.length}
	<div class="ringkas">
		<span>{angka(data.list.total)} donatur</span>
		{#if data.cari}<a href="/admin/donatur">Hapus pencarian</a>{/if}
	</div>
	<Tabel kolom={['Nama', 'Di halaman warga', 'Donasi', 'Jumlah']} kanan={['Donasi', 'Jumlah']} rows={data.list.rows}>
		{#snippet sel(d)}
			<td role="cell" class="utama"><a href="/admin/donatur/{d.id}">{d.name}</a></td>
			<td role="cell" class="meta awal">Tampil sebagai {d.consentPublic ? d.publicName || d.name : 'Hamba Allah'}</td>
			<td role="cell" class="meta kali">{angka(d.donationCount)} kali</td>
			<td role="cell" class="kanan"><span class="nominal">{rupiah(d.donationTotal)}</span></td>
		{/snippet}
	</Tabel>
	<Paginasi hal={data.list.page} dari={data.list.pages} />
{:else if data.cari}
	<div class="kosong"><p>Tidak ada donatur yang cocok dengan “{data.cari}”.</p><a class="tombol garis" href="/admin/donatur">Hapus pencarian</a></div>
{:else}
	<div class="kosong">
		<p>Belum ada donatur. Donatur baru juga dapat ditambahkan langsung saat mencatat donasi.</p>
		<a class="tombol" href="/admin/donasi/baru">Catat donasi</a>
	</div>
{/if}

<style>
	.saring { grid-template-columns: 1fr auto; max-width: 34rem; }
	.saring .cari { grid-column: auto; }
	@media (min-width: 720px) { .kali { text-align: right; } }
</style>
