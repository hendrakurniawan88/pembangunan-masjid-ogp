<script lang="ts">
	interface Props {
		name: string;
		label: string;
		options: { value: string; label: string }[];
		value?: string;
		id?: string;
		hint?: string;
		error?: string;
	}
	let { name, label, options, value = $bindable(''), id = name, hint, error }: Props = $props();
</script>

<div class="isian">
	<label for={id}>{label}</label>
	{#if hint}<small id="{id}-hint">{hint}</small>{/if}
	<select
		{id} {name} bind:value
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={[hint && `${id}-hint`, error && `${id}-galat`].filter(Boolean).join(' ') || undefined}
	>
		{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
	</select>
	{#if error}<p class="galat" id="{id}-galat">{error}</p>{/if}
</div>
