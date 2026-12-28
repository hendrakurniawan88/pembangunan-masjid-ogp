<script lang="ts">
	import type { ActionResult, BudgetGroup, Versioned } from '#lib/types.ts';
	import { rupiah } from '#lib/format.ts';
	import KartuAnggaran from '#lib/components/admin/KartuAnggaran.svelte';

	type Kelompok = Versioned<BudgetGroup>;
	let { data, form }: { data: { groups: Kelompok[]; total: number }; form: (ActionResult & { id?: number | string }) | null } = $props();
	const baru: Kelompok = { id: 0, code: '', title: '', note: '', items: [], total: 0, spent: 0, version: 0 };
	/** Jumlah yang sedang diketik, per kelompok; kosong berarti sama dengan yang tersimpan. */
	let ketikan = $state<Record<string, number>>({});
	const sementara = $derived(data.groups.reduce((n, g) => n + (ketikan[g.id] ?? g.total), ketikan['0'] ?? 0));
	/** id '' dari server berarti kelompok baru. Sesudah kelompok baru tersimpan, pesannya tampil di atas. */
	const untuk = (id: number) => (form && String(form.id || 0) === String(id) ? form : null);
	const jumlahKelompok = $derived(data.groups.length);
</script>

<svelte:head><title>Anggaran (RAB) | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Anggaran (RAB)</h1>
	<p>Total anggaran adalah target dana di halaman warga. Begitu disimpan, target, persentase, dan kekurangan di sana ikut berubah.</p>
</div>

<div class="total" aria-live="polite">
	<p>Total anggaran <strong>{rupiah(data.total)}</strong></p>
	{#if sementara !== data.total}<p class="ubah">Menjadi <strong>{rupiah(sementara)}</strong> setelah semua perubahan disimpan</p>{/if}
</div>

<div class="susun rapat">
	{#each data.groups as g (`${g.id}-${g.version}`)}
		<KartuAnggaran kelompok={g} form={untuk(g.id)} onjumlah={(n) => (ketikan[g.id] = n)} />
	{/each}
	{#key jumlahKelompok}<KartuAnggaran kelompok={baru} form={untuk(0)} onjumlah={(n) => (ketikan['0'] = n)} />{/key}
</div>

<style>
	.total { position: sticky; top: 3.6rem; z-index: 4; display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin: 0 calc(-1 * var(--sisi)) 1rem; padding: 0.6rem var(--sisi); border-bottom: 1px solid var(--garis); background: var(--beton); }
	.total strong { font-size: 1.15rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.ubah { color: var(--tunda); }
</style>
