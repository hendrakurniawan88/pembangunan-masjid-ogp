<script lang="ts">
	import { angka, persen, rupiah, tanggal } from '#lib/format.ts';
	import type { FundSummary } from '#lib/types.ts';

	let { funds }: { funds: FundSummary } = $props();
	const skala = $derived(Math.max(1, funds.collected, funds.spent));
</script>

<div class="angka-dana">
	<p class="per">Catatan terakhir: <strong>{tanggal(funds.asOf)}</strong></p>
	<dl>
		<div>
			<dt>Dana masuk per {tanggal(funds.collectedAsOf)}</dt>
			<dd class="angka">{rupiah(funds.collected)}</dd>
			<dd class="batang" aria-hidden="true"><span class="masuk" style:width="{(funds.collected / skala) * 100}%"></span></dd>
			<dd class="kecil redup">
				Saldo awal {rupiah(funds.opening.amount)} per {tanggal(funds.opening.asOf)}{#if funds.donationCount > 0}, ditambah {angka(funds.donationCount)} donasi sesudahnya sebesar {rupiah(funds.donated)}.{:else}. Donasi sesudah tanggal itu belum tercatat di halaman ini.{/if}
			</dd>
		</div>
		<div>
			<dt>Dana keluar</dt>
			<dd class="angka">{rupiah(funds.spent)}</dd>
			<dd class="batang" aria-hidden="true"><span class="keluar" style:width="{(funds.spent / skala) * 100}%"></span></dd>
			{#if funds.spent === 0}<dd class="kecil redup">Belum ada pengeluaran yang dicatat di halaman ini.</dd>{/if}
		</div>
		<div class="saldo">
			<dt>Saldo</dt>
			<dd class="angka">{rupiah(funds.balance)}</dd>
		</div>
		<div class="saldo">
			<dt>Masih dibutuhkan</dt>
			<dd class="angka">{rupiah(funds.shortfall)}</dd>
			<dd class="kecil redup">Terkumpul {persen(funds.percent)} dari RAB {rupiah(funds.target)}, per {tanggal(funds.collectedAsOf)}.</dd>
		</div>
	</dl>
</div>

<style>
	.per { padding-bottom: 0.7rem; border-bottom: 2px solid var(--roster); }
	dl > div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.3rem 1rem; align-items: baseline; padding-block: 0.9rem; border-bottom: 1px solid var(--garis); }
	dt { font-weight: 600; }
	dd.angka { font-size: 1.2rem; font-weight: 680; }
	dd.batang, dd.kecil { grid-column: 1 / -1; }
	.batang { height: 0.8rem; background: var(--beton-2); }
	.batang span { display: block; height: 100%; }
	.masuk { background: var(--bata); }
	.keluar { background: var(--roster-2); }
	@media print { .batang { display: none; } }
</style>
