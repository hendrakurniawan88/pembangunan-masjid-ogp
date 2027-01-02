<script lang="ts">
	import { persen, rupiah, t } from '#lib/terjemah.ts';
	import type { BudgetGroup } from '#lib/types.ts';

	let { budget }: { budget: BudgetGroup[] } = $props();
	const total = $derived(budget.reduce((n, g) => n + g.total, 0));
	const bagian = (n: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);
</script>

<section class="bagian" id="anggaran">
	<div class="lebar tata">
		<div class="pembuka">
			<h2>{t('Rencana anggaran biaya')}</h2>
			{#if budget.length}
				<p class="pengantar">{t('Setiap pekerjaan dan biayanya menurut RAB. Buka kelompok untuk melihat rinciannya.')}</p>
				<p class="total"><span>{t('Total kebutuhan')}</span> <strong class="angka">{rupiah(total)}</strong></p>
			{/if}
		</div>
		{#if budget.length}
			<div class="kelompok">
				{#each budget as g (g.id)}
					<details data-lacak="anggaran" data-konten={g.title}>
						<summary>
							<span class="nama">{t(g.title)}</span>
							<span class="angka nilai">{rupiah(g.total)}</span>
							<span class="batang" aria-hidden="true"><span style:width="{bagian(g.total)}%"></span></span>
							<span class="kecil redup">{t('{persen} dari total', { persen: persen(bagian(g.total)) })}</span>
							<span class="kecil buka"><span class="saat-tutup">{t('Lihat rincian')}</span><span class="saat-buka">{t('Tutup')}</span></span>
						</summary>
						{#if g.note}<p class="kecil redup ket">{t(g.note)}</p>{/if}
						<table>
							<caption class="hanya-pembaca">{t('Rincian {nama}', { nama: t(g.title) })}</caption>
							<thead class="hanya-pembaca"><tr><th scope="col">{t('Pekerjaan')}</th><th scope="col">{t('Biaya')}</th></tr></thead>
							<tbody>
								{#each g.items as item, i (i)}<tr><th scope="row">{t(item.label)}</th><td class="angka">{rupiah(item.amount)}</td></tr>{/each}
							</tbody>
						</table>
					</details>
				{/each}
			</div>
		{:else}
			<p class="kosong">{t('Rincian anggaran sedang tidak dapat dimuat.')}</p>
		{/if}
	</div>
</section>

<style>
	.tata { display: grid; gap: 2rem clamp(2rem, 6vw, 6rem); }
	.total { margin-top: 1.6rem; }
	.total span { display: block; color: var(--tinta-2); }
	.total strong { font-size: clamp(1.7rem, 1.2rem + 2vw, 2.4rem); font-weight: 700; font-stretch: 106%; letter-spacing: -0.02em; line-height: 1.15; white-space: nowrap; }
	details { border-top: 1px solid var(--garis); }
	details:last-child { border-bottom: 1px solid var(--garis); }
	summary { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.35rem 1rem; padding: 1rem 0; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	.nama, .nilai { font-weight: 650; }
	.batang { grid-column: 1 / -1; height: 0.8rem; background: var(--beton-2); }
	.batang span { display: block; height: 100%; background: var(--roster-2); }
	details[open] .batang span { background: var(--bata); }
	.buka { color: var(--bata); font-weight: 650; text-align: end; text-decoration: underline; text-underline-offset: 0.18em; }
	.saat-buka, details[open] .saat-tutup { display: none; }
	details[open] .saat-buka { display: inline; }
	.ket { margin-bottom: 0.4rem; }
	table { width: 100%; border-collapse: collapse; margin-bottom: 1.4rem; font-size: 0.97rem; }
	th { font-weight: 400; text-align: start; line-height: 1.4; }
	tbody th, td { padding: 0.55rem 0; border-top: 1px solid var(--garis); vertical-align: top; }
	td { padding-inline-start: 1rem; text-align: end; white-space: nowrap; }
	@media (min-width: 62em) { .tata { grid-template-columns: 22rem minmax(0, 1fr); } .pembuka { position: sticky; top: 6.5rem; align-self: start; } }
</style>
