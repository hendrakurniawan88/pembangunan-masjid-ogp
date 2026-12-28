<!--
	Donatur: ketik nama, pilih dari yang cocok, atau biarkan kosong (Hamba Allah).
	Tanpa JavaScript berubah menjadi daftar pilihan ditambah isian nama baru.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';

	interface Pilihan { id: string; name: string }
	interface Props { donors: Pilihan[]; donorId: string; namaBaru: string; errors: Record<string, string> }
	let { donors, donorId = $bindable(), namaBaru = $bindable(), errors }: Props = $props();

	let siap = $state(false);
	onMount(() => { siap = true; });
	let isian = $state<HTMLInputElement>();
	let ganti = $state<HTMLButtonElement>();
	const terpilih = $derived(donors.find((d) => d.id === donorId));
	const sama = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
	const cari = $derived(sama(namaBaru));
	const cocok = $derived(cari.length < 2 ? [] : donors.filter((d) => sama(d.name).includes(cari)).slice(0, 6));
	const persis = $derived(cocok.some((d) => sama(d.name) === cari));
	const galat = $derived(errors.donorId ?? errors.newDonorName);

	async function pilih(d: Pilihan) {
		donorId = d.id;
		namaBaru = '';
		await tick();
		ganti?.focus();
	}
	async function lepas() {
		donorId = '';
		await tick();
		isian?.focus();
	}
</script>

{#if siap}
	<input type="hidden" name="donorId" value={donorId} />
	<div class="isian">
		{#if terpilih}
			<span class="label" id="label-donatur">Donatur</span>
			<div class="terpilih">
				<strong>{terpilih.name}</strong>
				<button type="button" id="donorId" class="tombol garis kecil" bind:this={ganti} onclick={lepas}>Ganti<span class="hanya-pembaca"> donatur</span></button>
			</div>
		{:else}
			<label for="newDonorName">Donatur <span>(boleh kosong)</span></label>
			<small id="donatur-hint">Ketik nama untuk mencari. Kosongkan bila tanpa nama: dicatat sebagai Hamba Allah.</small>
			<input
				id="newDonorName" name="newDonorName" bind:value={namaBaru} bind:this={isian} maxlength="120" autocomplete="off" autocapitalize="words"
				aria-invalid={galat ? 'true' : undefined} aria-describedby="donatur-hint donatur-status{galat ? ' donatur-galat' : ''}"
			/>
			{#if cocok.length}
				<ul aria-label="Donatur yang sudah terdaftar">
					{#each cocok as d (d.id)}<li><button type="button" onclick={() => pilih(d)}><span>{d.name}</span><b>Pilih</b></button></li>{/each}
				</ul>
			{/if}
			<p class={['status', { baru: cari && !persis, awas: persis }]} id="donatur-status" aria-live="polite">
				{#if persis}Nama ini sudah terdaftar. Pilih dari daftar di atas supaya tidak tercatat dua kali.
				{:else if cari}“{namaBaru.trim()}” akan disimpan sebagai donatur baru{cocok.length ? ', kecuali Anda memilih dari daftar di atas' : ''}.{/if}
			</p>
		{/if}
		{#if galat}<p class="galat" id="donatur-galat">{galat}</p>{/if}
	</div>
{:else}
	<div class="dua">
		<div class="isian">
			<label for="donorId">Donatur</label>
			<select id="donorId" name="donorId" value={donorId}>
				<option value="">Hamba Allah (tanpa nama)</option>
				{#each donors as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
			</select>
			{#if galat}<p class="galat">{galat}</p>{/if}
		</div>
		<div class="isian">
			<label for="newDonorName">atau donatur baru <span>(boleh kosong)</span></label>
			<input id="newDonorName" name="newDonorName" value={namaBaru} maxlength="120" autocomplete="off" />
		</div>
	</div>
{/if}

<style>
	.label { font-weight: 650; }
	.terpilih { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.35rem 0.4rem 0.35rem 0.8rem; border: 1.5px solid var(--roster); border-radius: var(--radius); background: var(--beton); }
	ul { border: 1.5px solid var(--batas); border-top: 0; border-radius: 0 0 var(--radius) var(--radius); }
	li + li { border-top: 1px solid var(--garis); }
	li button { display: flex; justify-content: space-between; align-items: center; gap: 1rem; width: 100%; min-height: 2.9rem; padding: 0.4rem 0.8rem; border: 0; background: none; text-align: left; }
	li button:hover { background: var(--beton-2); }
	li b { color: var(--bata); font-weight: 650; }
	.status { font-size: 0.94em; line-height: 1.4; color: var(--tinta-2); }
	.status.awas { color: var(--tunda); font-weight: 600; }
</style>
