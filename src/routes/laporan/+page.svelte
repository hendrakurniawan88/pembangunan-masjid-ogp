<script lang="ts">
	import { page } from '$app/state';
	import AngkaDana from '#lib/components/publik/AngkaDana.svelte';
	import BukuKas from '#lib/components/publik/BukuKas.svelte';
	import Halaman from '#lib/components/publik/Halaman.svelte';
	import Kerangka from '#lib/components/publik/Kerangka.svelte';
	import Meta from '#lib/components/publik/Meta.svelte';
	import { angka, bulan, persen, rupiah, t, tanggal, tautan } from '#lib/terjemah.ts';
	import type { BudgetGroup, FundSummary, LedgerRow, Paged, ShareCard } from '#lib/types.ts';

	let { data }: { data: { funds: FundSummary | null; budget: BudgetGroup[]; ledger: Paged<LedgerRow>; jenis: '' | 'masuk' | 'keluar'; card: ShareCard } } = $props();

	const saring: { jenis: '' | 'masuk' | 'keluar'; label: string }[] = [
		{ jenis: '', label: 'Semua' },
		{ jenis: 'masuk', label: 'Masuk' },
		{ jenis: 'keluar', label: 'Keluar' }
	];
	const alamat = (jenis: string, hal = 1) => {
		const q = [jenis && `jenis=${jenis}`, hal > 1 && `hal=${hal}`].filter(Boolean).join('&');
		return tautan(`/laporan${q ? `?${q}` : ''}#buku-kas`);
	};
	const tanpaKelompok = $derived(data.funds ? data.funds.spent - data.budget.reduce((n, g) => n + g.spent, 0) : 0);
	const bagian = (g: BudgetGroup) => (g.total ? Math.floor((g.spent / g.total) * 1000) / 10 : 0);
</script>

<Meta path="/laporan" title={t('Laporan dana, Pembangunan Masjid MAAR 3')} description={t('Buku kas pembangunan Masjid MAAR 3: donasi masuk, pengeluaran, rekap bulanan, dan pemakaian dana per kelompok pekerjaan.')} card={data.card} />

<Kerangka>
	<div class="bagian lebar">
		<h1>{t('Laporan dana')}</h1>
		<p class="pengantar">{t('Semua donasi dan pengeluaran pembangunan Masjid MAAR 3 yang sudah dicatat panitia.')}</p>
		<p class="hanya-cetak">{t('Sumber:')} {page.url.origin}{tautan('/laporan')}</p>

		<div class="tata">
			<section aria-labelledby="ringkasan">
				<h2 id="ringkasan">{t('Ringkasan')}</h2>
				{#if data.funds}
					<AngkaDana funds={data.funds} />
				{:else}
					<p class="kosong">{t('Data dana sedang tidak dapat dimuat. Silakan buka kembali beberapa saat lagi.')}</p>
				{/if}
			</section>

			<section aria-labelledby="bulanan">
				<h2 id="bulanan">{t('Rekap bulanan')}</h2>
				{#if data.funds?.monthly.length}
					<table>
						<caption class="hanya-pembaca">{t('Dana masuk dan keluar per bulan, di luar saldo awal')}</caption>
						<thead><tr><th scope="col">{t('Bulan')}</th><th scope="col">{t('Masuk')}</th><th scope="col">{t('Keluar')}</th></tr></thead>
						<tbody>
							{#each data.funds.monthly as m (m.month)}
								<tr><th scope="row">{bulan(m.month)}</th><td class="angka">{rupiah(m.in)}</td><td class="angka">{rupiah(m.out)}</td></tr>
							{/each}
						</tbody>
					</table>
					<p class="kecil redup">{t('Tidak termasuk saldo awal {saldo} per {tanggal}.', { saldo: rupiah(data.funds.opening.amount), tanggal: tanggal(data.funds.opening.asOf) })}</p>
				{:else if data.funds}
					<p class="kosong">{t('Belum ada transaksi yang dicatat sesudah saldo awal per {tanggal}.', { tanggal: tanggal(data.funds.opening.asOf) })}</p>
				{:else}
					<p class="kosong">{t('Rekap sedang tidak dapat dimuat.')}</p>
				{/if}
			</section>
		</div>

		<!-- Tanpa data dana, Rp0 akan terbaca sebagai "belum terpakai". -->
		{#if data.funds && data.budget.length}
			<section aria-labelledby="pemakaian" class="pisah">
				<h2 id="pemakaian">{t('Pemakaian dana per kelompok RAB')}</h2>
				<ul class="pakai">
					{#each data.budget as g (g.id)}
						<li>
							<p class="nama">{t(g.title)}</p>
							<div class="batang" aria-hidden="true"><span style:width="{Math.min(100, bagian(g))}%"></span></div>
							<p class="angka">{rupiah(g.spent)} <span class="redup">{t('dari {total} ({persen})', { total: rupiah(g.total), persen: persen(bagian(g)) })}</span></p>
						</li>
					{/each}
				</ul>
				{#if tanpaKelompok > 0}<p class="lain">{t('Pengeluaran di luar kelompok RAB:')} <strong class="angka">{rupiah(tanpaKelompok)}</strong></p>{/if}
			</section>
		{/if}

		<section aria-labelledby="buku-kas" class="pisah">
			<h2 id="buku-kas">{t('Buku kas')}</h2>
			<nav class="saring jangan-cetak" aria-label={t('Saring buku kas')}>
				{#each saring as s (s.jenis)}<a href={alamat(s.jenis)} data-lacak="buku-kas" data-konten={s.label} aria-current={data.jenis === s.jenis ? 'page' : undefined}>{t(s.label)}</a>{/each}
			</nav>
			{#if data.ledger.rows.length}
				<p class="kecil redup jumlah">
					{t({ '': '{n} catatan, terbaru di atas.', masuk: '{n} catatan masuk, terbaru di atas.', keluar: '{n} catatan keluar, terbaru di atas.' }[data.jenis], { n: angka(data.ledger.total) })}
					{#if data.ledger.pages > 1}<span class="hanya-cetak">{t('Halaman {n} dari {total}', { n: data.ledger.page, total: data.ledger.pages })}.</span>{/if}
				</p>
				<BukuKas rows={data.ledger.rows} judul={t({ '': 'Buku kas', masuk: 'Buku kas, dana masuk', keluar: 'Buku kas, dana keluar' }[data.jenis])} />
				<Halaman page={data.ledger.page} pages={data.ledger.pages} href={(n) => alamat(data.jenis, n)} label={t('Halaman buku kas')} />
			{:else if data.funds}
				<p class="kosong">
					{#if data.jenis === 'masuk'}{t('Belum ada donasi yang dicatat sesudah saldo awal.')}
					{:else if data.jenis === 'keluar'}{t('Belum ada pengeluaran yang dicatat.')}
					{:else}{t('Belum ada donasi atau pengeluaran yang dicatat sesudah saldo awal.')}{/if}
				</p>
			{:else}
				<p class="kosong">{t('Buku kas sedang tidak dapat dimuat.')}</p>
			{/if}
		</section>
	</div>
</Kerangka>

<style>
	.tata { display: grid; gap: 3rem clamp(2rem, 5vw, 5rem); margin-top: 2.6rem; }
	.pisah { margin-top: clamp(3rem, 6vw, 5rem); }
	h2 { font-size: clamp(1.45rem, 1.2rem + 1vw, 2rem); margin-bottom: 1rem; }
	table { width: 100%; border-collapse: collapse; margin-bottom: 0.7rem; }
	th, td { padding-block: 0.7rem; padding-inline: 0.6rem 0; border-bottom: 1px solid var(--garis); text-align: end; line-height: 1.35; vertical-align: top; }
	th:first-child { padding-inline-start: 0; text-align: start; }
	thead th { border-bottom: 2px solid var(--roster); font-size: 0.92rem; font-weight: 600; color: var(--tinta-2); padding-top: 0; }
	tbody th { font-weight: 550; }
	td { white-space: nowrap; }
	.pakai { border-top: 2px solid var(--roster); }
	.pakai li { display: grid; gap: 0.4rem 2rem; padding-block: 0.9rem; border-bottom: 1px solid var(--garis); }
	.nama { font-weight: 600; }
	.batang { height: 0.8rem; background: var(--beton-2); }
	.batang span { display: block; height: 100%; background: var(--bata); }
	.lain { margin-top: 1rem; }
	.saring { display: flex; border-bottom: 1px solid var(--garis); }
	.saring a { display: inline-flex; align-items: center; min-height: 2.9rem; padding: 0 1.2rem; color: var(--tinta); font-weight: 600; text-decoration: none; border-bottom: 4px solid transparent; }
	.saring a:hover { background: var(--beton-2); }
	.saring a[aria-current] { border-bottom-color: var(--bata); color: var(--bata); }
	.jumlah { margin: 0.9rem 0; }
	@media (max-width: 29.99em) { table { font-size: 0.86rem; font-stretch: 88%; } }
	@media (min-width: 62em) { .tata { grid-template-columns: 1fr 1fr; } .pakai li { grid-template-columns: 16rem minmax(0, 1fr) 25rem; align-items: center; } .pakai .angka { text-align: end; } }
	@media print {
		:global(html) { font-size: 10.5pt; background: #fff; }
		.bagian { padding: 0; }
		.tata { margin-top: 1rem; gap: 1.5rem; }
		.pisah { margin-top: 1.5rem; }
		.batang { display: none; }
		h2 { break-after: avoid; }
		tr, .pakai li { break-inside: avoid; }
		span.hanya-cetak { display: inline; }
	}
</style>
