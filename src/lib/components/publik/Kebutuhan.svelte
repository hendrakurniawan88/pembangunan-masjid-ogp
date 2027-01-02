<script lang="ts">
	import { paragraf } from '#lib/format.ts';
	import { angka, latin, t } from '#lib/terjemah.ts';
	import type { SiteContent } from '#lib/types.ts';
	import Kutipan from './Kutipan.svelte';

	let { content }: { content: SiteContent } = $props();
	const uid = $props.id();

	/** Satu tanda = satu jamaah; di atas 1.000 satu tanda = 10 jamaah. */
	const per = $derived(Math.max(content.capacityNow, content.capacityNew) > 1000 ? 10 : 1);
	const kini = $derived(Math.round(content.capacityNow / per));
	const baru = $derived(Math.round(content.capacityNew / per));
	const BARIS = 10;
	const kolom = $derived(Math.max(1, Math.ceil(Math.max(kini, baru) / BARIS)));

	/** Isi kolom demi kolom, dari kiri. */
	function bidang(dari: number, sampai: number) {
		const out: { x: number; y: number; w: number; h: number }[] = [];
		let n = dari;
		while (n < sampai) {
			const k = Math.floor(n / BARIS);
			const b = n % BARIS;
			if (b === 0 && sampai - n >= BARIS) {
				const utuh = Math.floor((sampai - n) / BARIS);
				out.push({ x: k, y: 0, w: utuh, h: BARIS });
				n += utuh * BARIS;
			} else {
				const h = Math.min(BARIS - b, sampai - n);
				out.push({ x: k, y: b, w: 1, h });
				n += h;
			}
		}
		return out;
	}
</script>

{#snippet shaf(id: string, bagian: { dari: number; sampai: number; warna: string }[])}
	<svg viewBox="0 0 {kolom * 10} {BARIS * 14}" aria-hidden="true">
		<defs>
			{#each bagian as b, i (i)}
				<pattern id="{id}-{i}" width="10" height="14" patternUnits="userSpaceOnUse"><path d="M1.5 13V4.5L5 1.5l3.5 3V13z" fill={b.warna} /></pattern>
			{/each}
		</defs>
		{#each bagian as b, i (i)}
			{#each bidang(b.dari, b.sampai) as r (`${r.x}-${r.y}`)}<rect x={r.x * 10} y={r.y * 14} width={r.w * 10} height={r.h * 14} fill="url(#{id}-{i})" />{/each}
		{/each}
	</svg>
{/snippet}

<section class="bagian" id="kebutuhan">
	<div class="lebar tata">
		<div class="teks">
			<h2>{t('Ruang shalat sudah tidak mencukupi')}</h2>
			<div class="prosa">
				{#each paragraf(content.need) as p, i (i)}<p>{t(p)}</p>{/each}
			</div>
		</div>
		<figure class="foto">
			<img
				src="/foto/jamaah-luar-1200.webp"
				srcset="/foto/jamaah-luar-640.webp 640w, /foto/jamaah-luar-1200.webp 765w"
				sizes="(min-width: 62em) 45vw, 100vw"
				width="765"
				height="574"
				loading="lazy"
				alt={t('Jamaah bersujud dalam barisan panjang di lapangan depan masjid karena ruang di dalam sudah penuh')}
			/>
			<figcaption class="kecil redup">{t('Sebagian jamaah shalat di halaman luar Masjid MAAR 3.')}</figcaption>
		</figure>
	</div>

	{#if content.capacityNow > 0 && content.capacityNew > 0}
		<div class="lebar kapasitas">
			<h3>{t('Daya tampung, digambar sesuai skala')}</h3>
			<p class="redup">{per === 1 ? t('Satu sajadah kecil mewakili satu jamaah.') : t('Satu sajadah kecil mewakili {n} jamaah.', { n: angka(per) })}</p>
			<div class="banding">
				<p><strong>{latin(`±${angka(content.capacityNow)}`)}</strong> {t('jamaah saat ini, termasuk serambi utara dan selatan')}</p>
				{@render shaf(`${uid}-a`, [{ dari: 0, sampai: kini, warna: '#353a41' }])}
				<p><strong>{latin(`±${angka(content.capacityNew)}`)}</strong> {t('jamaah direncanakan, dua lantai beserta serambi')}</p>
				{@render shaf(`${uid}-b`, [{ dari: 0, sampai: Math.min(kini, baru), warna: '#353a41' }, { dari: Math.min(kini, baru), sampai: baru, warna: '#a5431c' }])}
			</div>
			{#if content.families > 0}
				<p class="keluarga">{t('Renovasi ini diharapkan memberi manfaat bagi')} <strong>{latin(`±${angka(content.families)}`)} {t('kepala keluarga')}</strong> {t('di perumahan.')}</p>
			{/if}
		</div>
	{/if}
</section>

{#if content.verse.text}
	<div class="ayat gelap"><div class="lebar"><Kutipan quote={content.verse} besar /></div></div>
{/if}

<style>
	.tata { display: grid; gap: 2rem clamp(2rem, 5vw, 5rem); }
	h2 { margin-bottom: 1.4rem; }
	.foto img { width: 100%; }
	.foto figcaption { margin-top: 0.6rem; }
	.kapasitas { margin-top: clamp(3rem, 6vw, 5rem); }
	.banding { margin-top: 1.4rem; display: grid; }
	.banding p { padding-top: 0.9rem; border-top: 1px solid var(--garis); }
	.banding strong { font-size: 1.7rem; font-weight: 700; font-stretch: 108%; }
	.banding svg { width: 100%; margin: 0.5rem 0 1.6rem; }
	:global([dir='rtl']) .banding svg { transform: scaleX(-1); }
	.keluarga { padding-top: 1.1rem; border-top: 1px solid var(--garis); font-size: 1.15em; }
	.ayat { padding-block: clamp(2.6rem, 6vw, 5rem); background: var(--roster); color: #fff; }
	.ayat .lebar { display: grid; }
	.ayat :global(figure) { max-width: 54rem; }
	@media (min-width: 62em) {
		.tata { grid-template-columns: 1fr 1fr; align-items: start; }
		.foto { margin-inline-end: calc(-1 * max(var(--tepi), (100vw - var(--lebar)) / 2 - 1rem)); }
		.banding { grid-template-columns: 15rem 1fr; column-gap: 2.5rem; }
		.banding p { padding-top: 1.2rem; }
		.banding svg { border-top: 1px solid var(--garis); padding-top: 1.2rem; margin: 0 0 1.6rem; }
		.banding strong { display: block; font-size: 2.6rem; line-height: 1.15; }
	}
</style>
