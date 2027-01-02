<script lang="ts">
	import { latin, rupiah, t, tanggalRingkas } from '#lib/terjemah.ts';
	import type { LedgerRow } from '#lib/types.ts';

	let { rows, judul }: { rows: LedgerRow[]; judul: string } = $props();
	/** Nama donatur tidak pernah diterjemahkan: "Dana" bisa saja nama orang. */
	const label = (r: LedgerRow) => (r.kind === 'keluar' || r.label === 'Hamba Allah' ? t(r.label) : latin(r.label));
	const rincian = (r: LedgerRow) => r.detail.split(' · ').map((d) => t(d)).join(' · ');
</script>

<table>
	<caption class="hanya-pembaca">{judul}</caption>
	<thead><tr><th scope="col" class="tgl">{t('Tanggal')}</th><th scope="col">{t('Uraian')}</th><th scope="col" class="jumlah">{t('Jumlah')}</th></tr></thead>
	<tbody>
		{#each rows as r, i (i)}
			<tr>
				<td class="tgl angka">{tanggalRingkas(r.date)}</td>
				<td>
					<span class="label">{label(r)}</span>
					<span class="kecil redup"><span class="tgl-kecil">{tanggalRingkas(r.date)}{r.detail ? ', ' : ''}</span>{rincian(r)}</span>
				</td>
				<td class="jumlah angka {r.kind}">
					<bdi dir="ltr"><span aria-hidden="true">{r.kind === 'masuk' ? '+' : '−'}</span>{rupiah(r.amount)}</bdi>
					<span class="arah">{r.kind === 'masuk' ? t('Masuk') : t('Keluar')}</span>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table { width: 100%; border-collapse: collapse; }
	th { text-align: start; font-size: 0.92rem; font-weight: 600; color: var(--tinta-2); }
	th, td { padding-block: 0.7rem; padding-inline: 0 1.2rem; border-bottom: 1px solid var(--garis); vertical-align: top; line-height: 1.4; }
	thead th { border-bottom: 2px solid var(--roster); padding-block: 0.4rem; }
	.jumlah { padding-inline-end: 0; text-align: end; white-space: nowrap; }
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
