<script lang="ts">
	import { paragraf, statusLabel } from '#lib/format.ts';
	import { latin, persen, t, tanggal } from '#lib/terjemah.ts';
	import type { Phase } from '#lib/types.ts';

	let { phases, plan, actual, gagal = false }: { phases: Phase[]; plan: string; actual: string; gagal?: boolean } = $props();
	const total = $derived(Math.max(1, ...phases.map((p) => p.monthEnd)));
	const belumMulai = $derived(phases.every((p) => p.status === 'rencana'));
	const durasi = (p: Phase) => Math.max(1, p.monthEnd - p.monthStart + 1);
	const rentang = (p: Phase) => p.monthStart === p.monthEnd ? t('Bulan ke-{n}', { n: p.monthStart }) : t('Bulan {awal}–{akhir}', { awal: p.monthStart, akhir: p.monthEnd });
	const kemajuan = (p: Phase) => p.status === 'berjalan' ? Math.min(100, Math.max(0, p.progress)) : p.status === 'selesai' ? 100 : 0;
	const formatTanggal = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? tanggal(value) : t(value);
</script>

{#snippet ringkasan(p: Phase, index: number)}
	<span class="identitas"><span class="nomor">{t('Fase {n}', { n: String(index + 1).padStart(2, '0') })}</span><strong>{t(p.title)}</strong></span>
	<span class="jadwal">
		<span>{rentang(p)}</span>
		<span class="jalur" aria-hidden="true">
			<span class="rentang" style:inset-inline-start="{100 * (p.monthStart - 1) / total}%" style:width="{100 * durasi(p) / total}%">
				{#if !gagal}<span style:width="{kemajuan(p)}%"></span>{/if}
			</span>
		</span>
	</span>
	{#if !gagal}
		<span class="status">{t(statusLabel[p.status])}{#if p.status === 'berjalan'} · {persen(kemajuan(p))}{/if}</span>
	{/if}
{/snippet}

<section class="bagian" id="tahapan">
	<div class="lebar tata">
		<header>
			<h2>{t('Tahapan pembangunan')}</h2>
			{#if phases.length}
				<p class="durasi">{t('{n} fase dalam', { n: phases.length })} <strong>{latin(`±${total}`)} {t('bulan')}</strong> {t('sesuai rencana.')}</p>
			{/if}
			{#if plan || (actual && !gagal)}
				<dl class="batu">
					{#if plan}<div><dt>{t('Rencana peletakan batu pertama')}</dt><dd>{formatTanggal(plan)}</dd></div>{/if}
					{#if actual && !gagal}<div><dt>{t('Pelaksanaan peletakan batu pertama')}</dt><dd>{formatTanggal(actual)}</dd></div>{/if}
				</dl>
			{/if}
			{#if gagal}
				<p class="keterangan">{t('Status terbaru setiap fase sedang tidak dapat dimuat.')}</p>
			{:else if phases.length && belumMulai}
				<p class="keterangan">{t('Semua fase masih tercatat sebagai rencana.')}</p>
			{/if}
		</header>
		{#if phases.length}
			<ol aria-label={t('Jadwal dan kemajuan setiap fase')}>
				{#each phases as p, i (p.id)}
					{const adaCatatan = $derived(!gagal && (p.startedOn || p.finishedOn || p.note))}
					<li class={gagal ? '' : p.status}>
						{#if p.items.length || p.goal || adaCatatan}
							<details data-lacak="tahapan" data-konten={p.title}>
								<summary class="baris">
									{@render ringkasan(p, i)}
									<span class="buka" aria-hidden="true"></span>
								</summary>
								<div class="rincian">
									{#if p.items.length}<ul aria-label={t('Pekerjaan fase ini')}>{#each p.items as item, n (n)}<li>{t(item)}</li>{/each}</ul>{/if}
									{#if p.goal}<p><strong>{t('Hasil yang dituju')}</strong> {t(p.goal)}</p>{/if}
									{#if adaCatatan}
										{#if p.startedOn || p.finishedOn}
											<p class="tanggal">
												{#if p.startedOn}<span>{t('Mulai')} <time datetime={p.startedOn}>{tanggal(p.startedOn)}</time></span>{/if}
												{#if p.finishedOn}<span>{t('Selesai')} <time datetime={p.finishedOn}>{tanggal(p.finishedOn)}</time></span>{/if}
											</p>
										{/if}
										{#each paragraf(p.note) as c, n (n)}<p>{t(c)}</p>{/each}
									{/if}
								</div>
							</details>
						{:else}
							<div class="baris">{@render ringkasan(p, i)}</div>
						{/if}
					</li>
				{/each}
			</ol>
		{:else}
			<p class="kosong">{gagal ? t('Rincian tahapan sedang tidak dapat dimuat.') : t('Jadwal pembangunan belum tersedia.')}</p>
		{/if}
	</div>
</section>

<style>
	.tata { display: grid; align-items: start; gap: 1.75rem clamp(2rem, 5vw, 5rem); }
	.durasi { margin-top: 0.8rem; color: var(--tinta-2); }
	.durasi strong { color: var(--tinta); font-weight: 650; }
	.batu { border-inline-start: 3px solid var(--bata); padding-inline-start: 0.85rem; margin-top: 1.35rem; }
	.batu div + div { margin-top: 0.6rem; }
	dt, .keterangan { color: var(--tinta-2); font-size: 0.85rem; }
	dd { font-size: 0.95rem; font-weight: 620; }
	.keterangan { margin-top: 1.1rem; }
	ol { background: var(--putih); border: 1px solid var(--garis); border-top: 3px solid var(--roster); min-width: 0; }
	ol > li + li { border-top: 1px solid var(--garis); }
	.baris { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'judul buka' 'jadwal status'; align-items: center; gap: 0.6rem 1rem; padding: 1rem; }
	summary { list-style: none; cursor: pointer; }
	summary::-webkit-details-marker { display: none; }
	summary:hover, details[open] summary { background: #f8f8f5; }
	.identitas { grid-area: judul; display: grid; gap: 0.15rem; }
	.nomor { font-size: 0.72rem; font-weight: 650; color: var(--tinta-2); text-transform: uppercase; letter-spacing: 0.08em; }
	.identitas strong { font-size: 1.08rem; line-height: 1.25; }
	.jadwal { grid-area: jadwal; display: grid; gap: 0.3rem; font-size: 0.8rem; color: var(--tinta-2); }
	.jalur { display: block; height: 0.45rem; position: relative; background: var(--beton-2); }
	.rentang { position: absolute; top: 0; height: 100%; background: #797f84; }
	.rentang > span { display: block; height: 100%; background: var(--bata); }
	.status { grid-area: status; display: inline-flex; align-items: center; gap: 0.4rem; justify-self: start; font-size: 0.78rem; font-weight: 620; }
	.status::before { content: ''; flex: none; width: 0.47rem; height: 0.47rem; border-radius: 50%; border: 1.5px solid currentColor; }
	.berjalan .status { color: var(--bata); }
	.selesai .status { color: var(--rambat); }
	.berjalan .status::before, .selesai .status::before { background: currentColor; }
	.selesai .rentang > span { background: var(--rambat); }
	.buka { grid-area: buka; width: 1.45rem; height: 1.45rem; display: grid; place-items: center; justify-self: end; border: 1px solid var(--garis); border-radius: 50%; }
	.buka::after { content: ''; width: 0.42rem; height: 0.42rem; box-sizing: content-box; border: solid var(--tinta-2); border-width: 0 1.5px 1.5px 0; transform: translateY(-15%) rotate(45deg); }
	details[open] .buka::after { transform: translateY(15%) rotate(225deg); }
	.rincian { padding: 0.9rem 1rem 1.2rem; display: grid; gap: 0.65rem; font-size: 0.9rem; }
	.rincian strong { display: block; }
	.rincian ul { list-style: disc; padding-inline-start: 1.2rem; }
	.rincian li::marker { color: var(--bata); }
	.tanggal { display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; font-weight: 600; }

	@media (min-width: 46em) {
		.baris { grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1.05fr) 1.45rem; grid-template-areas: 'judul jadwal status buka'; padding: 1.05rem 1.25rem; }
		.rincian { padding-inline: 1.25rem; }
	}
	@media (min-width: 65em) { .tata { grid-template-columns: minmax(min-content, 0.85fr) minmax(0, 2fr); } }
</style>
