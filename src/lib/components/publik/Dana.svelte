<script lang="ts">
	import { t, tautan } from '#lib/terjemah.ts';
	import type { FundSummary, LedgerRow, SiteContent } from '#lib/types.ts';
	import AngkaDana from './AngkaDana.svelte';
	import BukuKas from './BukuKas.svelte';
	import Kutipan from './Kutipan.svelte';

	let { funds, latest, content }: { funds: FundSummary | null; latest: LedgerRow[]; content: SiteContent } = $props();
</script>

<section class="bagian putih" id="dana">
	<div class="lebar">
		<h2>{t('Buku kas yang terbuka untuk semua')}</h2>
		<p class="pengantar">{t('Setiap donasi dan pengeluaran yang dicatat panitia tampil di sini, supaya siapa pun dapat ikut memeriksa.')}</p>
		<div class="tata">
			{#if funds}
				<AngkaDana {funds} />
			{:else}
				<p class="kosong">{t('Data dana sedang tidak dapat dimuat. Silakan buka kembali beberapa saat lagi.')}</p>
			{/if}
			<div>
				<h3>{t('Catatan terbaru')}</h3>
				{#if latest.length}
					<BukuKas rows={latest} judul={t('Catatan kas terbaru')} />
				{:else if funds}
					<p class="kosong">{t('Belum ada donasi atau pengeluaran yang dicatat sesudah saldo awal.')}</p>
				{:else}
					<p class="kosong">{t('Catatan kas sedang tidak dapat dimuat.')}</p>
				{/if}
				<a class="tautan-baris" href={tautan('/laporan')}>{t('Buka laporan lengkap')}</a>
			</div>
		</div>
		<div class="amanah">
			<Kutipan quote={content.hadithTrust} />
			{#if content.reporting.length || content.reportUrl}
				<div>
					<h3>{t('Cara laporan disampaikan')}</h3>
					<ul>{#each content.reporting as r, i (i)}<li>{t(r)}</li>{/each}</ul>
					{#if content.reportUrl}<a class="tautan-baris" href={content.reportUrl} data-lacak="laporan" data-konten="laporan-daring" target="_blank" rel="noopener noreferrer">{t('Laporan daring milik panitia (situs lain)')}</a>{/if}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.tata { display: grid; gap: 2.5rem clamp(2rem, 5vw, 5rem); margin-top: 2.2rem; }
	.tata h3 { margin-bottom: 0.6rem; }
	.tata .tautan-baris { margin-top: 0.5rem; }
	.amanah { display: grid; gap: 2.2rem clamp(2rem, 5vw, 5rem); margin-top: clamp(2.5rem, 5vw, 4.5rem); }
	li { padding: 0.6rem 0; border-bottom: 1px solid var(--garis); line-height: 1.5; }
	.amanah h3 { margin-bottom: 0.5rem; }
	@media (min-width: 62em) { .tata, .amanah { grid-template-columns: 1fr 1fr; } }
</style>
