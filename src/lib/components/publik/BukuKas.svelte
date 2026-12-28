<script lang="ts">
	import { rupiah, tanggalRingkas } from '#lib/format.ts';
	import type { LedgerRow } from '#lib/types.ts';

	let { rows, judul }: { rows: LedgerRow[]; judul: string } = $props();
</script>

<table>
	<caption class="hanya-pembaca">{judul}</caption>
	<thead><tr><th scope="col" class="tgl">Tanggal</th><th scope="col">Uraian</th><th scope="col" class="jumlah">Jumlah</th></tr></thead>
	<tbody>
		{#each rows as r, i (i)}
			<tr>
				<td class="tgl angka">{tanggalRingkas(r.date)}</td>
				<td>
					<span class="label">{r.label}</span>
					<span class="kecil redup"><span class="tgl-kecil">{tanggalRingkas(r.date)}{r.detail ? ', ' : ''}</span>{r.detail}</span>
				</td>
				<td class="jumlah angka {r.kind}">
					<span aria-hidden="true">{r.kind === 'masuk' ? '+' : '−'}</span>{rupiah(r.amount)}
					<span class="arah">{r.kind === 'masuk' ? 'Masuk' : 'Keluar'}</span>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table { width: 100%; border-collapse: collapse; }
	th { text-align: left; font-size: 0.92rem; font-weight: 600; color: var(--tinta-2); }
	th, td { padding: 0.7rem 1.2rem 0.7rem 0; border-bottom: 1px solid var(--garis); vertical-align: top; line-height: 1.4; }
	thead th { border-bottom: 2px solid var(--roster); padding-block: 0.4rem; }
	.jumlah { padding-right: 0; text-align: right; white-space: nowrap; }
	td.jumlah { font-weight: 650; }
	.masuk { color: var(--rambat); }
	.keluar { color: var(--tinta); }
	.arah { display: block; font-size: 0.85rem; font-weight: 500; }
	.label { display: block; overflow-wrap: anywhere; font-weight: 550; }
	td .kecil { display: block; overflow-wrap: anywhere; }
	.tgl { white-space: nowrap; width: 1%; }
	@media (max-width: 39.99em) { .tgl { display: none; } }
	@media (min-width: 40em) { .tgl-kecil { display: none; } }
	@media print { tr { break-inside: avoid; } .masuk { color: #000; } }
</style>
