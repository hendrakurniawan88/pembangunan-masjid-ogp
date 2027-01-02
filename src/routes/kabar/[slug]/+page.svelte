<script lang="ts">
	import Bagikan from '#lib/components/publik/Bagikan.svelte';
	import Kerangka from '#lib/components/publik/Kerangka.svelte';
	import Meta from '#lib/components/publik/Meta.svelte';
	import { paragraf } from '#lib/format.ts';
	import { bahasa, t, tanggal, tautan } from '#lib/terjemah.ts';
	import type { ShareCard, UpdateDetail } from '#lib/types.ts';

	let { data }: { data: { update: UpdateDetail; card: ShareCard } } = $props();
	const u = $derived(data.update);
	const path = $derived(`/kabar/${u.slug}`);
	const utama = $derived(u.photos[0]);
	/** Server memakai judul kabar bila foto tidak berketerangan; judul tidak perlu diulang di bawah foto. */
	const keterangan = (alt: string) => (alt === u.title ? '' : alt);
</script>

<Meta {path} asli title={u.title} description={u.excerpt || 'Kabar pembangunan Masjid MAAR 3.'} card={data.card} type="article" published={u.date} section={u.phase} />

<Kerangka>
	<article class="bagian lebar">
		<a class="tautan-baris jangan-cetak" href={tautan('/kabar')}>{t('Semua kabar')}</a>
		<h1 lang="id" dir="ltr">{u.title}</h1>
		<p class="redup waktu"><time datetime={u.date}>{tanggal(u.date)}</time>{#if u.phase}{t(', fase {nama}', { nama: t(u.phase).toLowerCase() })}{/if}</p>
		{#if bahasa() !== 'id'}<p class="redup">{t('Kabar ditulis dalam bahasa Indonesia.')}</p>{/if}
		{#if utama}
			<figure class="utama">
				<img src={utama.src} srcset="{utama.srcSmall} 640w, {utama.src} 1600w" sizes="(min-width: 76em) 72rem, 100vw" width={utama.width} height={utama.height} alt={utama.alt} fetchpriority="high" />
				{#if keterangan(utama.alt)}<figcaption class="kecil redup" lang="id" dir="ltr">{utama.alt}</figcaption>{/if}
			</figure>
		{/if}
		<div class="prosa" lang="id" dir="ltr">{#each paragraf(u.body) as p, i (i)}<p>{p}</p>{/each}</div>
		{#if u.photos.length > 1}
			<div class="foto">
				{#each u.photos.slice(1) as f, i (i)}
					<figure>
						<a href={f.src} data-lacak="foto" data-konten={f.alt || u.title} aria-label={f.alt ? t('Perbesar foto: {nama}', { nama: f.alt }) : t('Perbesar foto')}><img src={f.src} srcset="{f.srcSmall} 640w, {f.src} 1600w" sizes="(min-width: 48em) 36rem, 100vw" width={f.width} height={f.height} loading="lazy" alt={f.alt} /></a>
						{#if keterangan(f.alt)}<figcaption class="kecil redup" lang="id" dir="ltr">{f.alt}</figcaption>{/if}
					</figure>
				{/each}
			</div>
		{/if}
		<div class="aksi jangan-cetak">
			<a class="tombol" href={tautan('/#donasi')} data-lacak="ajakan" data-konten="kabar">{t('Donasi sekarang')}</a>
			<Bagikan {path} title={u.title} text={`${u.title}. ${t('Kabar pembangunan Masjid MAAR 3:')}`} />
		</div>
	</article>
</Kerangka>

<style>
	h1 { font-size: clamp(1.9rem, 1.3rem + 2.4vw, 3.1rem); max-width: 26ch; }
	.waktu { margin-top: 0.8rem; }
	figure img { width: 100%; background: var(--beton-2); }
	figcaption { margin-top: 0.5rem; }
	.utama { margin-top: 1.6rem; }
	.utama img { max-height: 80vh; object-fit: contain; }
	.prosa { margin-top: 1.8rem; font-size: 1.05em; }
	.foto { display: grid; gap: 1.6rem 1.5rem; margin-top: 2.4rem; align-items: start; }
	.aksi { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2.6rem; padding-top: 1.6rem; border-top: 1px solid var(--garis); }
	@media (min-width: 48em) { .foto { grid-template-columns: 1fr 1fr; } }
</style>
