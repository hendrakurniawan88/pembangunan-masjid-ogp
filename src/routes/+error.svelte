<script lang="ts">
	import { page } from '$app/state';
	import Kerangka from '#lib/components/publik/Kerangka.svelte';
	import Meta from '#lib/components/publik/Meta.svelte';

	const hilang = $derived(page.status === 404);
	const judul = $derived(hilang ? 'Halaman ini tidak ditemukan' : 'Halaman ini belum dapat dibuka');
</script>

<Meta path={page.url.pathname} title={judul} description="Kembali ke halaman utama Pembangunan Masjid MAAR 3." noindex />

<Kerangka>
	<div class="bagian">
		<div class="lebar">
			<h1>{judul}</h1>
			<p class="pengantar">
				{#if hilang}
					Mungkin tautannya kurang lengkap atau halamannya sudah dipindahkan.
				{:else}
					Mohon maaf, sedang ada gangguan di situs kami. Silakan coba lagi beberapa saat lagi.
				{/if}
			</p>
			<div class="aksi">
				<a class="tombol" href="/">Ke halaman utama</a>
				<a class="tombol garis" href="/laporan">Lihat laporan dana</a>
			</div>
		</div>
	</div>
</Kerangka>

<style>
	.aksi { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.8rem; }
	.bagian { min-height: 60vh; }
</style>
