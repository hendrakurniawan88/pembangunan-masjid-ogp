<script lang="ts">
	import type { HistoryRow, Paged } from '#lib/types.ts';
	import DaftarRiwayat from '#lib/components/admin/DaftarRiwayat.svelte';
	import Paginasi from '#lib/components/admin/Paginasi.svelte';

	let { data }: { data: { list: Paged<HistoryRow> } } = $props();
</script>

<svelte:head><title>Riwayat | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Riwayat</h1>
	<p>Siapa mengubah apa dan kapan. Riwayat tidak dapat diubah atau dihapus dari sini. Isi kontak donatur tidak ikut dicatat, hanya nama isian yang berubah.</p>
</div>
<DaftarRiwayat rows={data.list.rows} />
<Paginasi hal={data.list.page} dari={data.list.pages} />
