<script lang="ts">
	import { angka, arah, persen, rupiah, t, tanggal, tautan } from '#lib/terjemah.ts';
	import type { FundSummary } from '#lib/types.ts';
	import DindingBata from './DindingBata.svelte';

	let { funds }: { funds: FundSummary | null } = $props();
</script>

<section class="ringkasan" aria-labelledby="status-dana">
	<div class={["lebar panel", { berdinding: !funds || funds.target > 0, tersedia: funds }]}>
		<div class="rincian">
			<h2 id="status-dana">{t('Dana pembangunan')}</h2>
			{#if funds}
				<dl>
					<div class="utama">
						<dt>{t('Terkumpul per')} <time datetime={funds.collectedAsOf}>{tanggal(funds.collectedAsOf)}</time></dt>
						<dd class="angka">{rupiah(funds.collected)}</dd>
					</div>
					<div>
						<dt>{t('Kebutuhan sesuai RAB')}</dt>
						<dd class="angka">{rupiah(funds.target)}</dd>
					</div>
					<div>
						<dt>{t('Masih dibutuhkan')}</dt>
						<dd class="angka">{rupiah(funds.shortfall)}</dd>
					</div>
				</dl>
				{#if funds.target > 0}
					<p class="capaian"><strong>{persen(funds.percent)}</strong> {t('dari kebutuhan dana')}</p>
					<div class="batang" aria-hidden="true"><span style:width="{funds.percent}%"></span></div>
				{/if}
				<p class="catatan-kas">
					{#if funds.donationCount === 0}
						{t('Donasi sesudah {tanggal} belum tercatat di sini.', { tanggal: tanggal(funds.opening.asOf) })}
					{:else}
						{t('Termasuk {jumlah} donasi yang dicatat sesudah {tanggal}.', { jumlah: angka(funds.donationCount), tanggal: tanggal(funds.opening.asOf) })}
					{/if}
				</p>
			{:else}
				<p class="gagal">{t('Data dana sedang tidak dapat dimuat. Silakan buka kembali beberapa saat lagi.')}</p>
			{/if}
		</div>
		<div class="aksi jangan-cetak">
			<a class="tombol" href="#donasi" data-lacak="ajakan" data-konten="status-dana">{t('Cara berdonasi')}</a>
			<a class="laporan" href={tautan('/laporan')}>{t('Laporan dana')} <span aria-hidden="true">{arah() === 'rtl' ? '←' : '→'}</span></a>
			{#if !funds}<a class="laporan" href="#anggaran">{t('Rincian RAB')} <span aria-hidden="true">↓</span></a>{/if}
		</div>
		{#if !funds || funds.target > 0}
			<div class="model"><DindingBata {funds} /></div>
		{/if}
	</div>
</section>

<style>
	.ringkasan { background: var(--putih); border-bottom: 1px solid var(--garis); }
	.panel { display: grid; align-items: center; gap: 1.2rem 3rem; padding-block: clamp(1.6rem, 4vw, 3.6rem); }
	.rincian { min-width: 0; }
	h2 { font-size: clamp(1.45rem, 1.2rem + 1vw, 2.1rem); }
	dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(10rem, 100%), 1fr)); gap: 0.7rem 1rem; margin-top: 1.1rem; }
	dt, .gagal { color: var(--tinta-2); }
	dt, .capaian { font-size: 0.88rem; }
	dd { font-weight: 650; line-height: 1.35; }
	.utama { grid-column: 1 / -1; }
	.utama dd { margin-top: 0.1rem; color: var(--bata); font-size: clamp(1.75rem, 5vw, 2.85rem); font-weight: 710; line-height: 1.08; letter-spacing: -0.04em; overflow-wrap: anywhere; }
	.capaian { margin-top: 1rem; }
	.capaian strong { color: var(--bata); }
	.batang { height: 0.35rem; margin-block: 0.35rem; overflow: hidden; border-radius: 2rem; background: var(--beton-2); }
	.batang span { display: block; height: 100%; background: var(--bata); }
	.catatan-kas { margin-top: 0.6rem; color: var(--tinta-2); font-size: 0.83rem; }
	.gagal { margin-top: 0.45rem; max-width: 40rem; }
	.aksi { display: flex; align-items: center; flex-wrap: wrap; gap: 0.35rem 1.15rem; }
	.aksi a { min-height: 2.75rem; }
	.laporan { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 620; }
	.laporan span { text-decoration: none; }
	.model { min-width: 0; }
	@media (min-width: 52em) {
		.panel { grid-template-columns: minmax(0, 1fr) auto; }
		.tersedia { grid-template-columns: minmax(0, 1fr); }
		.berdinding { grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr); align-content: center; }
		.berdinding .rincian { align-self: end; }
		.berdinding .aksi { align-self: start; }
		.model { grid-column: 2; grid-row: 1 / 3; }
	}
</style>
