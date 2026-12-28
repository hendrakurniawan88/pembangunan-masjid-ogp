<script lang="ts">
	import { angka, persen, rupiah, rupiahRingkas, tanggal } from '#lib/format.ts';
	import type { FundSummary } from '#lib/types.ts';
	import DindingRoster, { hitungDinding } from './DindingRoster.svelte';

	let { funds }: { funds: FundSummary | null } = $props();
</script>

<section aria-labelledby="status-dana">
	<h2 id="status-dana" class="hanya-pembaca">Status dana pembangunan</h2>
	{#if funds}
		<div class="pelat-atas">
			<dl class="lebar">
				<div class="utama">
					<dt>Terkumpul per {tanggal(funds.collectedAsOf)}</dt>
					<dd class="angka">{rupiah(funds.collected)}</dd>
				</div>
				<div>
					<dt>Kebutuhan sesuai RAB</dt>
					<dd class="angka">{rupiah(funds.target)}</dd>
				</div>
				<div>
					<dt>Masih dibutuhkan</dt>
					<dd class="angka">{rupiah(funds.shortfall)}</dd>
				</div>
			</dl>
		</div>
		{#if funds.target > 0}
			<DindingRoster {funds} />
			<div class="pelat-bawah">
				<div class="lebar">
					<p>
						<strong>Satu roster mewakili {rupiahRingkas(hitungDinding(funds.target, 0).unit)}.</strong>
						Yang berwarna bata sudah terkumpul: {persen(funds.percent)} dari kebutuhan, per {tanggal(funds.collectedAsOf)}.
						{#if funds.donationCount === 0}
							Donasi sesudah {tanggal(funds.opening.asOf)} belum tercatat di sini.
						{:else}
							Termasuk {angka(funds.donationCount)} donasi yang dicatat sesudah {tanggal(funds.opening.asOf)}.
						{/if}
					</p>
					<a class="tautan-baris" href="#dana">Lihat buku kas</a>
				</div>
			</div>
		{/if}
	{:else}
		<div class="pelat-atas"><p class="lebar gagal">Data dana sedang tidak dapat dimuat. Silakan buka kembali beberapa saat lagi.</p></div>
	{/if}
</section>

<style>
	.pelat-atas, .pelat-bawah { background: var(--putih); }
	dl { display: grid; gap: 0.9rem 2.5rem; padding-block: 1.3rem 1.4rem; }
	dt { color: var(--tinta-2); font-size: 0.95rem; }
	dd { font-weight: 640; font-size: 1.25rem; line-height: 1.25; }
	.utama dt { color: var(--tinta); font-weight: 600; }
	.utama dd { color: var(--bata); font-size: min(9.4vw, clamp(2rem, 1.4rem + 2.6vw, 3.2rem)); font-weight: 720; font-stretch: 108%; letter-spacing: -0.02em; line-height: 1.1; }
	.pelat-bawah { border-bottom: 1px solid var(--garis); }
	.pelat-bawah .lebar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.2rem 2rem; padding-block: 0.9rem; }
	.pelat-bawah p { max-width: 48rem; }
	.gagal { padding-block: 1.6rem; font-weight: 600; }
	@media (min-width: 26em) { dl { grid-template-columns: 1fr 1fr; } .utama { grid-column: 1 / -1; } }
	@media (min-width: 56em) { dl { grid-template-columns: 1fr auto auto; align-items: end; } .utama { grid-column: auto; } }
</style>
