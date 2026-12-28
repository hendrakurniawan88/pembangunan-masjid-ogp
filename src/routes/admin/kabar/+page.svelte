<script lang="ts">
	import type { Paged, ProjectUpdate } from '#lib/types.ts';
	import { tanggalRingkas } from '#lib/format.ts';
	import Paginasi from '#lib/components/admin/Paginasi.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Tabel from '#lib/components/admin/Tabel.svelte';

	let { data }: { data: { list: Paged<ProjectUpdate> } } = $props();
</script>

<svelte:head><title>Kabar | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Kabar</h1>
	<a class="tombol" href="/admin/kabar/baru">Tulis kabar</a>
</div>
<Pesan form={null} tersimpan="Tersimpan. Halaman warga menyesuaikan dalam sekitar 1 menit." />

{#if data.list.rows.length}
	<Tabel kolom={['Tanggal', 'Judul', 'Foto', 'Status']} kanan={[]} rows={data.list.rows}>
		{#snippet sel(u)}
			<td role="cell" class="meta awal tgl">{tanggalRingkas(u.date)}</td>
			<td role="cell" class="utama"><a href="/admin/kabar/{u.id}">{u.title}</a></td>
			<td role="cell" class="meta">{u.photos.length ? `${u.photos.length} foto` : 'Tanpa foto'}</td>
			<td role="cell" class="status"><span class={['lencana', u.published ? 'baik' : 'tunda']}>{u.published ? 'Terbit' : 'Draf'}</span></td>
		{/snippet}
	</Tabel>
	<Paginasi hal={data.list.page} dari={data.list.pages} />
{:else}
	<div class="kosong">
		<p>Belum ada kabar. Tulis perkembangan singkat dengan satu atau dua foto, misalnya setelah rapat panitia atau saat pekerjaan dimulai.</p>
		<a class="tombol" href="/admin/kabar/baru">Tulis kabar pertama</a>
	</div>
{/if}

<style>
	@media (max-width: 719px) { .status { order: 1; } }
</style>
