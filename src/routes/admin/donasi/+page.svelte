<script lang="ts">
	import type { Donation, PagedMoney } from '#lib/types.ts';
	import { angka, channelLabel, rupiah, tanggalRingkas } from '#lib/format.ts';
	import Paginasi from '#lib/components/admin/Paginasi.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import PilihBulan from '#lib/components/admin/PilihBulan.svelte';
	import Tabel from '#lib/components/admin/Tabel.svelte';
	import Unduh from '#lib/components/admin/Unduh.svelte';

	type Filter = { cari: string; bulan: string; cara: string; status: string };
	let { data }: { data: { list: PagedMoney<Donation>; filter: Filter } } = $props();
	const f = $derived(data.filter);
	const disaring = $derived(!!(f.cari || f.bulan || f.cara || f.status));
	const kueri = $derived(new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString());
</script>

<svelte:head><title>Donasi | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Donasi</h1>
	<a class="tombol" href="/admin/donasi/baru">Catat donasi</a>
</div>
<Pesan form={null} tersimpan="Tersimpan. Halaman warga menyesuaikan dalam sekitar 1 menit." />

<form class="saring" method="GET" role="search">
	<div class="isian cari">
		<label for="cari">Cari</label>
		<input id="cari" name="cari" type="search" value={f.cari} placeholder="Nama, referensi, atau catatan" />
	</div>
	<PilihBulan value={f.bulan} />
	<div class="isian">
		<label for="cara">Cara donasi</label>
		<select id="cara" name="cara" value={f.cara}>
			<option value="">Semua cara</option>
			{#each Object.entries(channelLabel) as [k, l] (k)}<option value={k}>{l}</option>{/each}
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
		{#if disaring}<a href="/admin/donasi">Hapus saringan</a>{/if}
		<Unduh class="ujung" href="/admin/donasi/ekspor{kueri ? `?${kueri}` : ''}" jenis="text/csv" nama="donasi.csv" label="Unduh CSV" />
	</div>
	<Tabel kolom={['Tanggal', 'Donatur', 'Cara', 'Paket', 'Jumlah']} kanan={['Jumlah']} rows={data.list.rows} batal={(d) => !!d.voidedAt}>
		{#snippet sel(d)}
			<td role="cell" class="meta awal tgl">{tanggalRingkas(d.receivedOn)}</td>
			<td role="cell" class="utama">
				<a href="/admin/donasi/{d.id}">{d.donorName || 'Hamba Allah'}</a>
				{#if d.voidedAt}<span class="lencana salah">Dibatalkan</span>{/if}
				{#if d.hideName && d.donorId}<span class="lencana">Nama disembunyikan</span>{/if}
			</td>
			<td role="cell" class="meta">{channelLabel[d.channel]}</td>
			<td role="cell" class="meta">{d.packageName}</td>
			<td role="cell" class="kanan"><span class={['nominal', { masuk: !d.voidedAt }]}>+{rupiah(d.amount)}</span></td>
		{/snippet}
	</Tabel>
	<Paginasi hal={data.list.page} dari={data.list.pages} />
{:else if disaring}
	<div class="kosong"><p>Tidak ada donasi yang cocok dengan saringan ini.</p><a class="tombol garis" href="/admin/donasi">Hapus saringan</a></div>
{:else}
	<div class="kosong">
		<p>Belum ada donasi yang dicatat. Donasi sebelum tanggal saldo awal sudah terhitung di saldo awal, jadi mulai dari donasi sesudahnya.</p>
		<a class="tombol" href="/admin/donasi/baru">Catat donasi pertama</a>
	</div>
{/if}
