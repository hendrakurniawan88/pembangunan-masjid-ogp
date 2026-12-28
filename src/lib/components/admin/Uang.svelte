<!-- Isian rupiah: papan angka, titik ribuan otomatis, dan jumlah dalam kata supaya nol yang kurang cepat terlihat. -->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { angka, rupiah } from '#lib/format.ts';
	import { dariTempelan, keAngka, rapikan, terbilang } from './isian.ts';

	interface Props {
		name: string;
		label: string;
		nilai?: number;
		id?: string;
		hint?: string;
		error?: string;
		required?: boolean;
		besar?: boolean;
		/** Untuk baris berulang: tanpa jumlah dalam kata. */
		polos?: boolean;
		/** Nol adalah jawaban yang sah, jadi tampilkan "0". */
		nol?: boolean;
	}
	let { name, label, nilai = $bindable(0), id = name, hint, error, required = false, besar = false, polos = false, nol = false }: Props = $props();
	let teks = $state(untrack(() => (nilai || nol ? angka(nilai) : '')));

	async function pasang(el: HTMLInputElement, baru: string, kursor: number) {
		teks = baru;
		nilai = keAngka(baru);
		await tick();
		el.value = baru;
		el.setSelectionRange(kursor, kursor);
	}
	function ketik(e: Event & { currentTarget: HTMLInputElement }) {
		const el = e.currentTarget;
		const r = rapikan(el.value, el.selectionStart ?? el.value.length);
		void pasang(el, r.teks, r.kursor);
	}
	/** Menghapus tepat di kanan titik: lewati titiknya, hapus angkanya. */
	function sebelum(e: InputEvent & { currentTarget: HTMLInputElement }) {
		const el = e.currentTarget;
		const p = el.selectionStart ?? 0;
		if (p !== el.selectionEnd) return;
		if (e.inputType === 'deleteContentBackward' && el.value[p - 1] === '.') el.setSelectionRange(p - 1, p - 1);
		if (e.inputType === 'deleteContentForward' && el.value[p] === '.') el.setSelectionRange(p + 1, p + 1);
	}
	function tempel(e: ClipboardEvent & { currentTarget: HTMLInputElement }) {
		const n = dariTempelan(e.clipboardData?.getData('text') ?? '');
		if (!n) return;
		e.preventDefault();
		const rapi = angka(n);
		void pasang(e.currentTarget, rapi, rapi.length);
		e.currentTarget.dispatchEvent(new Event('change', { bubbles: true }));
	}
</script>

<div class="isian">
	<label for={id}>{label}{#if !required && !polos}{' '}<span>(boleh kosong)</span>{/if}</label>
	{#if hint}<small id="{id}-hint">{hint}</small>{/if}
	<div class={['uang', { besar }]}>
		<span aria-hidden="true">Rp</span>
		<input
			{id} {name} {required} inputmode="numeric" autocomplete="off" maxlength="20" value={teks}
			oninput={ketik} onbeforeinput={sebelum} onpaste={tempel}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={[hint && `${id}-hint`, !polos && `${id}-kata`, error && `${id}-galat`].filter(Boolean).join(' ') || undefined}
		/>
	</div>
	{#if !polos}<p class="kata js-saja" id="{id}-kata">{teks ? `${rupiah(nilai)} · ${terbilang(nilai)}` : 'Jumlah dalam kata muncul di sini.'}</p>{/if}
	{#if error}<p class="galat" id="{id}-galat">{error}</p>{/if}
</div>

<style>
	.uang { position: relative; }
	.uang span { position: absolute; left: 0.8rem; top: 50%; translate: 0 -50%; color: var(--tinta-2); font-weight: 600; pointer-events: none; }
	.uang input { padding-left: 2.6rem; text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
	.besar span { font-size: 1.25rem; }
	.besar input { min-height: 3.6rem; padding-left: 3.4rem; font-size: 1.6rem; font-weight: 680; }
	.kata { min-height: 2.8em; font-size: 0.94em; line-height: 1.4; color: var(--tinta-2); text-align: right; font-variant-numeric: tabular-nums; }
</style>
