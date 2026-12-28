<!-- Isian teks, tanggal, atau teks panjang dengan label, petunjuk, dan galat yang terhubung. -->
<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props {
		name: string;
		label: string;
		value?: string | number;
		/** Wajib bila `name` muncul lebih dari sekali di halaman. */
		id?: string;
		hint?: string;
		error?: string;
		type?: HTMLInputAttributes['type'];
		rows?: number;
		maxlength?: number;
		min?: string | number;
		max?: string | number;
		required?: boolean;
		inputmode?: HTMLInputAttributes['inputmode'];
		autocomplete?: HTMLInputAttributes['autocomplete'];
		oninput?: () => void;
		/** Jangan tulis "(boleh kosong)", misalnya di baris berulang. */
		polos?: boolean;
	}
	let {
		name, label, value = $bindable(''), id = name, hint, error, type = 'text', rows, maxlength, min, max,
		required = false, inputmode, autocomplete = 'off', oninput, polos = false
	}: Props = $props();
	const common = $derived({
		id, name, maxlength, required, oninput,
		'aria-invalid': error ? ('true' as const) : undefined,
		'aria-describedby': [hint && `${id}-hint`, error && `${id}-galat`].filter(Boolean).join(' ') || undefined
	});
</script>

<div class="isian">
	<label for={id}>{label}{#if !required && !polos}{' '}<span>(boleh kosong)</span>{/if}</label>
	{#if hint}<small id="{id}-hint">{hint}</small>{/if}
	{#if rows}<textarea {...common} {rows} bind:value></textarea>
	{:else}<input {...common} {type} {inputmode} {autocomplete} {min} {max} bind:value />{/if}
	{#if error}<p class="galat" id="{id}-galat">{error}</p>{/if}
</div>
