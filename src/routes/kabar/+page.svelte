<script lang="ts">
	import Halaman from '#lib/components/publik/Halaman.svelte';
	import KartuKabar from '#lib/components/publik/KartuKabar.svelte';
	import Kerangka from '#lib/components/publik/Kerangka.svelte';
	import Meta from '#lib/components/publik/Meta.svelte';
	import type { Paged, UpdateSummary } from '#lib/types.ts';

	let { data }: { data: { updates: Paged<UpdateSummary> } } = $props();
	const foto = $derived(data.updates.rows.find((u) => u.photo)?.photo ?? null);
</script>

<Meta path="/kabar" title="Kabar pembangunan, Masjid MAAR 3" description="Kabar dari panitia tentang rencana pembangunan Masjid MAAR 3 di Orchid Green Park." photo={foto} />

<Kerangka>
	<div class="bagian lebar">
		<h1>Kabar pembangunan</h1>
		{#if data.updates.rows.length}
			<p class="pengantar">Catatan dan foto dari panitia, terbaru di atas.</p>
			<div class="daftar">
				{#each data.updates.rows as u (u.slug)}<KartuKabar update={u} tingkat="h2" />{/each}
			</div>
			<Halaman page={data.updates.page} pages={data.updates.pages} href={(n) => (n > 1 ? `/kabar?hal=${n}` : '/kabar')} label="Halaman kabar" />
		{:else}
			<p class="pengantar">Belum ada kabar yang diterbitkan. Foto dan catatan kemajuan dari panitia akan tampil di sini.</p>
			<div class="aksi">
				<a class="tombol" href="/#tahapan">Lihat rencana pembangunan</a>
				<a class="tombol garis" href="/laporan">Lihat laporan dana</a>
			</div>
		{/if}
	</div>
</Kerangka>

<style>
	.bagian { min-height: 60vh; }
	.daftar { margin-top: 2rem; border-bottom: 1px solid var(--garis); }
	.aksi { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.8rem; }
</style>
