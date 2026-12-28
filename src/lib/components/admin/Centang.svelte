<script lang="ts">
	import type { Snippet } from 'svelte';
	interface Props { name: string; label: string; checked?: boolean; disabled?: boolean; id?: string; error?: string; children?: Snippet }
	let { name, label, checked = $bindable(false), disabled = false, id = name, error, children }: Props = $props();
</script>

<div class="centang">
	<input
		type="checkbox" {id} {name} {disabled} bind:checked
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={[children && `${id}-hint`, error && `${id}-galat`].filter(Boolean).join(' ') || undefined}
	/>
	<label for={id}>{label}</label>
	{#if children}<div class="jelas" id="{id}-hint">{@render children()}</div>{/if}
	{#if error}<p class="galat" id="{id}-galat">{error}</p>{/if}
</div>

<style>
	.centang { display: grid; grid-template-columns: auto 1fr; column-gap: 0.75rem; align-items: center; }
	input { width: 1.5rem; height: 1.5rem; margin: 0; }
	label { display: flex; align-items: center; min-height: 2.75rem; font-weight: 650; line-height: 1.35; cursor: pointer; }
	.jelas, .galat { grid-column: 2; }
	.jelas { font-size: 0.94em; line-height: 1.45; color: var(--tinta-2); }
	.jelas :global(p + p) { margin-top: 0.4rem; }
</style>
