<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { ActionResult, Phase, Versioned } from '#lib/types.ts';
	import { statusLabel } from '#lib/format.ts';
	import Formulir from './Formulir.svelte';
	import Isian from './Isian.svelte';
	import Opsi from './Opsi.svelte';
	import Pesan from './Pesan.svelte';

	let { tahap: p, nomor, form }: { tahap: Versioned<Phase>; nomor: number; form: ActionResult | null } = $props();
	const awalan = $derived(`t${p.id}-`);
	const errors = $derived(form?.errors ?? {});
	const galatRencana = $derived(['title', 'monthStart', 'monthEnd', 'items', 'goal'].some((k) => errors[k]));

	let status = $state(untrack(() => p.status as string));
	/** Tanpa JavaScript semua isian ditampilkan, karena tidak bisa menyesuaikan dengan status. */
	let siap = $state(false);
	onMount(() => { siap = true; });
	const mulai = $derived(!siap || status !== 'rencana');
	const berjalan = $derived(!siap || status === 'berjalan');
	const selesai = $derived(!siap || status === 'selesai');
</script>

<section class="kartu susun" aria-labelledby="{awalan}judul">
	<header>
		<h2 id="{awalan}judul">{nomor}. {p.title}</h2>
		<span class={['lencana', { baik: p.status === 'selesai', tunda: p.status === 'berjalan' }]}>{statusLabel[p.status]}{p.status === 'berjalan' ? ` ${p.progress}%` : ''}</span>
	</header>
	<Pesan {form} {awalan} />
	<Formulir action="?/simpan" tombol="Simpan tahap {nomor}" class="susun" tenang>
		<input type="hidden" name="id" value={p.id} />
		<input type="hidden" name="version" value={p.version} />
		<Opsi name="status" id="{awalan}status" label="Status" options={Object.entries(statusLabel).map(([value, label]) => ({ value, label }))} bind:value={status} error={errors.status} />
		{#if mulai}
			<div class="dua">
				<Isian name="startedOn" id="{awalan}startedOn" type="date" label="Tanggal mulai" value={p.startedOn} required={siap} polos error={errors.startedOn} />
				{#if berjalan}<Isian name="progress" id="{awalan}progress" type="number" inputmode="numeric" label="Progres (0 sampai 99%)" value={status === 'berjalan' && p.status !== 'berjalan' ? '' : p.progress} min={0} max={siap ? 99 : 100} required={siap} polos error={errors.progress} />{/if}
				{#if selesai}<Isian name="finishedOn" id="{awalan}finishedOn" type="date" label="Tanggal selesai" value={p.finishedOn} required={siap} polos error={errors.finishedOn} />{/if}
			</div>
		{/if}
		<Isian name="note" id="{awalan}note" label="Keterangan untuk warga" hint="Misalnya pekerjaan yang sedang berlangsung atau sebab tertunda." value={p.note} rows={2} maxlength={500} error={errors.note} />

		<details open={galatRencana}>
			<summary>Ubah rencana: nama, bulan, dan pekerjaan</summary>
			<div class="susun rencana">
				<Isian name="title" id="{awalan}title" label="Nama tahapan" value={p.title} maxlength={80} required error={errors.title} />
				<div class="dua">
					<Isian name="monthStart" id="{awalan}monthStart" type="number" inputmode="numeric" label="Mulai bulan ke" value={p.monthStart} min={1} max={120} required error={errors.monthStart} />
					<Isian name="monthEnd" id="{awalan}monthEnd" type="number" inputmode="numeric" label="Sampai bulan ke" value={p.monthEnd} min={1} max={120} required error={errors.monthEnd} />
				</div>
				<Isian name="items" id="{awalan}items" label="Pekerjaan" hint="Satu baris satu butir." value={p.items.join('\n')} rows={4} error={errors.items} />
				<Isian name="goal" id="{awalan}goal" label="Hasil" value={p.goal} maxlength={200} error={errors.goal} />
			</div>
		</details>
	</Formulir>
</section>

<style>
	header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem 1rem; }
	.rencana { padding: 0.6rem 0 0.4rem; }
</style>
