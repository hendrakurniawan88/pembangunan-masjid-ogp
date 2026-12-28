<!-- Daftar: tabel di layar lebar, dua baris teks per catatan di ponsel. Peran ditulis ulang karena display-nya berubah. -->
<script lang="ts" generics="T extends { id: string }">
	import type { Snippet } from 'svelte';
	interface Props { kolom: string[]; rows: T[]; sel: Snippet<[T]>; /** Kolom yang rata kanan. */ kanan?: string[]; batal?: (r: T) => boolean }
	let { kolom, rows, sel, kanan = [], batal = () => false }: Props = $props();
</script>

<!-- svelte-ignore a11y_no_redundant_roles -->
<table class="tabel" role="table">
	<thead role="rowgroup"><tr role="row">{#each kolom as k (k)}<th role="columnheader" class={{ kanan: kanan.includes(k) }}>{k}</th>{/each}</tr></thead>
	<tbody role="rowgroup">
		{#each rows as r (r.id)}<tr role="row" class={{ batal: batal(r) }}>{@render sel(r)}</tr>{/each}
	</tbody>
</table>
