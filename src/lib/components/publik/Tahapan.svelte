<script lang="ts">
	import { paragraf, statusLabel, tanggal } from '#lib/format.ts';
	import type { Phase } from '#lib/types.ts';

	let { phases, plan, actual, gagal = false }: { phases: Phase[]; plan: string; actual: string; gagal?: boolean } = $props();
	const total = $derived(Math.max(1, ...phases.map((p) => p.monthEnd)));
	const lama = (p: Phase) => Math.max(1, p.monthEnd - p.monthStart + 1);
	/** Kolom yang terlalu sempit untuk tulisan: pakai susunan ke bawah juga di layar lebar. */
	const sejajar = $derived(phases.length > 0 && phases.every((p) => lama(p) / total >= 1 / 7));
	const belumMulai = $derived(phases.every((p) => p.status === 'rencana'));
	const isi = (p: Phase) => (gagal ? 0 : p.status === 'selesai' ? 100 : p.status === 'berjalan' ? Math.min(100, Math.max(0, p.progress)) : 0);
	const rentang = (p: Phase) => (lama(p) === 1 ? `Bulan ke-${p.monthStart}` : `Bulan ke-${p.monthStart} s.d. ${p.monthEnd}`);
	/** Admin bisa mengisi tanggal ISO atau kalimat bebas. */
	const terjadi = $derived(/^\d{4}-\d{2}-\d{2}$/.test(actual) ? tanggal(actual) : actual);
</script>

<section class="bagian" id="tahapan">
	<div class="lebar">
		<h2>{phases.length ? `${phases.length} fase dalam ±${total} bulan` : 'Tahapan pembangunan'}</h2>
		{#if terjadi}
			<p class="pengantar">Peletakan batu pertama: <strong>{terjadi}</strong>.</p>
		{:else if plan}
			<p class="pengantar">Rencana peletakan batu pertama dalam proposal: <strong>{plan}</strong>.</p>
		{/if}
		{#if phases.length === 0}
			<p class="kosong">Rincian tahapan sedang tidak dapat dimuat.</p>
		{:else}
			{#if gagal}
				<p class="catatan">Status terbaru setiap fase sedang tidak dapat dimuat.</p>
			{:else if belumMulai}
				<p class="catatan">Semua fase masih tercatat sebagai rencana. Kemajuan akan tampil di sini setelah dicatat oleh panitia.</p>
			{/if}
			<ol class={{ sejajar }} style:--total={total}>
				{#each phases as p, i (p.id)}
					<li class={gagal ? 'rencana' : p.status} style:--mulai={p.monthStart} style:--lama={lama(p)}>
						<div class="jalur" aria-hidden="true"><div class="pelat-fase"><span style:width="{isi(p)}%"></span></div></div>
						<p class="waktu">{rentang(p)}</p>
						<h3><span>Fase {i + 1}</span> {p.title}</h3>
						{#if !gagal}
							<p class="status">
								{statusLabel[p.status]}{#if p.status === 'berjalan' && p.progress > 0}, {isi(p)}%{/if}
							</p>
						{/if}
						{#if p.startedOn || p.finishedOn}
							<p class="kecil redup">
								{#if p.startedOn}Mulai {tanggal(p.startedOn)}.{/if}
								{#if p.finishedOn}Selesai {tanggal(p.finishedOn)}.{/if}
							</p>
						{/if}
						<ul>{#each p.items as item, n (n)}<li>{item}</li>{/each}</ul>
						{#if p.goal}<p class="tujuan"><span>Hasil yang dituju:</span> {p.goal}</p>{/if}
						{#each paragraf(p.note) as c, n (n)}<p class="kecil ket">{c}</p>{/each}
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</section>

<style>
	.catatan { margin-top: 1.4rem; }
	ol { margin-top: 2.4rem; display: grid; gap: 2.4rem; }
	/* Ponsel: setiap fase membawa garis waktunya sendiri, dengan pelat di posisi bulannya. */
	.jalur { background: var(--beton-2); border-bottom: 1px solid var(--garis); }
	.pelat-fase { height: 1.1rem; margin-left: calc((var(--mulai) - 1) / var(--total) * 100%); width: calc(var(--lama) / var(--total) * 100%); background: var(--putih); border: 2px solid var(--roster); }
	.pelat-fase span { display: block; height: 100%; background: var(--bata); }
	.selesai .pelat-fase { border-color: var(--rambat); }
	.selesai .pelat-fase span { background: var(--rambat); }
	.waktu { margin-top: 0.6rem; color: var(--tinta-2); font-size: 0.92rem; }
	h3 { margin-top: 0.3rem; font-size: 1.4rem; }
	h3 span { display: block; font-size: 1rem; font-weight: 600; font-stretch: 100%; color: var(--tinta-2); letter-spacing: 0; margin-bottom: 0.15rem; }
	.status { margin-top: 0.35rem; font-weight: 650; }
	.berjalan .status { color: var(--bata); }
	.selesai .status { color: var(--rambat); }
	li ul { margin-top: 0.8rem; }
	li li { padding: 0.35rem 0; border-top: 1px solid var(--garis); line-height: 1.4; }
	.tujuan { margin-top: 0.3rem; padding-top: 0.6rem; border-top: 1px solid var(--garis); }
	.tujuan span { display: block; color: var(--tinta-2); font-size: 0.92rem; }
	.ket { margin-top: 0.6rem; }

	@media (min-width: 40em) { ol:not(.sejajar) { grid-template-columns: 1fr 1fr; column-gap: 2.5rem; } }
	@media (min-width: 40em) and (max-width: 61.99em) { ol { grid-template-columns: 1fr 1fr; column-gap: 2.5rem; } }
	@media (min-width: 62em) {
		.sejajar { grid-template-columns: repeat(var(--total), minmax(0, 1fr)); gap: 2.5rem 0; }
		.sejajar > li { grid-column: var(--mulai) / span var(--lama); }
		.sejajar > li > :not(.jalur) { margin-right: 1.4rem; }
		.sejajar h3 { font-size: 1.3rem; }
		.sejajar .jalur { background: none; border: 0; }
		.sejajar .pelat-fase { margin-left: 0; width: 100%; height: 1.6rem; }
		.sejajar > li + li .pelat-fase { border-left: 0; }
	}
</style>
