<script lang="ts">
	import type { FundSummary, HistoryRow } from '#lib/types.ts';
	import { persen, rupiah, tanggal } from '#lib/format.ts';
	import DaftarRiwayat from '#lib/components/admin/DaftarRiwayat.svelte';

	let { data }: { data: { funds: FundSummary; todo: { key: string; text: string; href: string }[]; recent: HistoryRow[] } } = $props();
	const f = $derived(data.funds);
</script>

<svelte:head><title>Ringkasan | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala"><h1>Ringkasan</h1></div>

<div class="aksi">
	<a class="tombol" href="/admin/donasi/baru">Catat donasi</a>
	<a class="tombol garis" href="/admin/pengeluaran/baru">Catat pengeluaran</a>
</div>

<section class="kartu dana" aria-labelledby="judul-dana">
	<header><h2 id="judul-dana">Dana pembangunan</h2><p>Catatan terakhir {tanggal(f.asOf)}</p></header>
	<dl>
		<div class="utama"><dt>Saldo</dt><dd>{rupiah(f.balance)}</dd></div>
		<div><dt>Terkumpul per {tanggal(f.collectedAsOf)}</dt><dd class="masuk">{rupiah(f.collected)}</dd></div>
		<div><dt>Terpakai</dt><dd class="keluar">{rupiah(f.spent)}</dd></div>
		<div><dt>Kekurangan</dt><dd>{rupiah(f.shortfall)}</dd></div>
	</dl>
	<div class="batang" aria-hidden="true"><i style:width="{Math.min(100, f.percent)}%"></i></div>
	<p class="rinci">
		{persen(f.percent)} dari kebutuhan {rupiah(f.target)}. Terkumpul terdiri dari saldo awal {rupiah(f.opening.amount)} (sampai {tanggal(f.opening.asOf)}) dan {f.donationCount} donasi sesudahnya, {rupiah(f.donated)}.
	</p>
</section>

{#if data.todo.length}
	<section aria-labelledby="judul-siap">
		<h2 id="judul-siap">Perlu diselesaikan sebelum halaman disebarkan</h2>
		<p class="ket">Tersisa {data.todo.length}. Butir hilang sendiri setelah diisi.</p>
		<ol class="siap">
			{#each data.todo as t (t.key)}<li><a href={t.href}>{t.text}</a></li>{/each}
		</ol>
	</section>
{/if}

<section aria-labelledby="judul-riwayat">
	<div class="atas"><h2 id="judul-riwayat">Perubahan terakhir</h2><a href="/admin/riwayat">Lihat semua riwayat</a></div>
	<DaftarRiwayat rows={data.recent} />
</section>

<style>
	.aksi { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; max-width: 34rem; }
	.aksi .tombol { min-height: 3.6rem; padding-inline: 0.6rem; font-size: 1.08rem; line-height: 1.2; }
	section { margin-top: 1.4rem; }
	section + section:not(.dana) { margin-top: 2rem; }
	.dana header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.1rem 1rem; }
	.dana header p, .ket { color: var(--tinta-2); }
	dl { display: grid; margin-top: 0.6rem; }
	dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; padding-block: 0.5rem; border-top: 1px solid var(--garis); }
	dd { font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.utama { flex-wrap: wrap; border-top: 0; }
	.utama dd { font-size: clamp(1.5rem, 1.2rem + 1.6vw, 2.1rem); font-weight: 700; font-stretch: 108%; letter-spacing: -0.015em; }
	/* Susunan bata, seperti dinding roster di halaman warga. */
	.batang { height: 1rem; margin-top: 0.7rem; background: repeating-linear-gradient(90deg, transparent 0 calc(2.5% - 2px), var(--putih) calc(2.5% - 2px) 2.5%), var(--beton-2); position: relative; }
	.batang i { position: absolute; inset: 0 auto 0 0; background: var(--bata); }
	.batang::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(2.5% - 2px), var(--putih) calc(2.5% - 2px) 2.5%); }
	.rinci { margin-top: 0.6rem; max-width: 46rem; font-size: 0.94em; color: var(--tinta-2); }
	.siap { margin-top: 0.7rem; border: 1px solid var(--garis); border-radius: var(--radius); background: var(--putih); counter-reset: n; }
	.siap li + li { border-top: 1px solid var(--garis); }
	.siap a { display: flex; align-items: center; gap: 0.8rem; min-height: 3rem; padding: 0.6rem 1rem; color: var(--tinta); text-decoration: none; font-weight: 550; line-height: 1.35; }
	.siap a::before { content: ''; flex: none; width: 1.05rem; height: 1.05rem; border: 2px solid var(--batas); border-radius: 2px; }
	.siap a::after { content: 'Isi'; margin-left: auto; color: var(--bata); font-weight: 650; text-decoration: underline; text-underline-offset: 0.18em; }
	.siap a:hover { background: var(--beton); }
	.atas { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0 1rem; margin-bottom: 0.3rem; }
	.atas a { display: inline-flex; align-items: center; min-height: 2.75rem; }
	@media (min-width: 760px) {
		dl { grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 1.5rem; align-items: end; }
		dl div, .utama { display: block; padding: 0; border: 0; }
		dd { font-size: 1.15rem; }
	}
</style>
