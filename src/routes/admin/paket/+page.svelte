<script lang="ts">
	import type { ActionResult, PackageAdmin } from '#lib/types.ts';
	import KartuPaket from '#lib/components/admin/KartuPaket.svelte';

	let { data, form }: { data: { packages: PackageAdmin[] }; form: (ActionResult & { id?: number | string }) | null } = $props();
	const baru: PackageAdmin = { id: 0, name: '', price: 0, unit: '', description: '', active: true, version: 0 };
	const untuk = (id: number) => (form && String(form.id || 0) === String(id) ? form : null);
</script>

<svelte:head><title>Paket | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Paket</h1>
	<p>Pilihan wakaf di halaman warga. Paket hanya membantu donatur memilih; jumlah donasi tetap bebas.</p>
</div>

<div class="susun rapat sempit">
	{#each data.packages as p (`${p.id}-${p.version}`)}<KartuPaket paket={p} form={untuk(p.id)} />{/each}
	{#key data.packages.length}<KartuPaket paket={baru} form={untuk(0)} />{/key}
</div>
