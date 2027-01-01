<script lang="ts">
	import type { Snippet } from 'svelte';
	import '../app.css';
	import Pemuat from '#lib/components/Pemuat.svelte';
	import Analitik from '#lib/components/publik/Analitik.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Analitik />
<Pemuat />
{@render children()}
