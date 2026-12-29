<script lang="ts">
	import type { Snippet } from 'svelte';
	import '../app.css';
	import Analitik from '#lib/components/publik/Analitik.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Analitik />
{@render children()}
