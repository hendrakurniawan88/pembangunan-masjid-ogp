<!-- Pilihan tunggal berupa tombol besar: sekali ketuk, tanpa membuka menu. -->
<script lang="ts">
	interface Props {
		name: string;
		label: string;
		options: { value: string; label: string }[];
		value?: string;
		id?: string;
		error?: string;
	}
	let { name, label, options, value = $bindable(''), id = name, error }: Props = $props();
</script>

<fieldset class="opsi" aria-describedby={error ? `${id}-galat` : undefined}>
	<legend>{label}</legend>
	<div>
		{#each options as o, i (o.value)}
			<label><input type="radio" id={i ? undefined : id} {name} value={o.value} bind:group={value} required /><span>{o.label}</span></label>
		{/each}
	</div>
	{#if error}<p class="galat" id="{id}-galat">{error}</p>{/if}
</fieldset>

<style>
	fieldset { min-width: 0; padding: 0; border: 0; }
	legend { padding: 0; font-weight: 650; }
	div { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.35rem; }
	label { position: relative; display: grid; }
	input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
	span { display: grid; place-items: center; min-height: 2.9rem; padding: 0.3rem 0.95rem; border: 1.5px solid #7c837e; border-radius: var(--radius); background: #fff; font-weight: 550; }
	input:hover + span { background: var(--beton); }
	input:checked + span { border-color: var(--roster); background: var(--roster); color: #fff; font-weight: 650; }
	input:focus-visible + span { outline: 3px solid var(--bata); outline-offset: 2px; }
	@media (forced-colors: active) { input:checked + span { outline: 3px solid Highlight; } }
</style>
