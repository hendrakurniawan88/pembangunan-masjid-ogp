<script lang="ts">
	import type { ActionResult, Phase, Versioned } from '#lib/types.ts';
	import KartuTahap from '#lib/components/admin/KartuTahap.svelte';

	let { data, form }: { data: { phases: Versioned<Phase>[] }; form: (ActionResult & { id?: number | string }) | null } = $props();
</script>

<svelte:head><title>Tahapan | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Tahapan</h1>
	<p>Progres di halaman warga hanya berasal dari sini. Ubah statusnya setelah pekerjaan benar-benar dimulai atau selesai.</p>
</div>

<div class="susun sempit">
	{#each data.phases as p, i (`${p.id}-${p.version}`)}
		<KartuTahap tahap={p} nomor={i + 1} form={form && String(form.id) === String(p.id) ? form : null} />
	{:else}
		<p class="kosong">Belum ada tahapan di database. Jalankan pengisian awal database lebih dulu.</p>
	{/each}
</div>
