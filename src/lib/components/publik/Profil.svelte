<script lang="ts">
	import { paragraf } from '#lib/format.ts';
	import { t } from '#lib/terjemah.ts';
	import type { SiteContent } from '#lib/types.ts';

	let { content }: { content: SiteContent } = $props();
</script>

<section class="bagian" id="profil">
	<div class="lebar">
		<h2>{t('Tentang Masjid MAAR 3')}</h2>
		<div class="tata atas">
			<div class="prosa">{#each paragraf(content.profile) as p, i (i)}<p>{t(p)}</p>{/each}</div>
			{#if content.legal.length}
				<div>
					<h3>{t('Legalitas dan dukungan')}</h3>
					<ul>{#each content.legal as l, i (i)}<li>{t(l)}</li>{/each}</ul>
				</div>
			{/if}
		</div>
	</div>
	<figure class="lebar">
		<img src="/foto/masjid-sekarang-1130.webp" srcset="/foto/masjid-sekarang-640.webp 640w, /foto/masjid-sekarang-1130.webp 1130w" sizes="(min-width: 76em) 72rem, 94vw" width="1130" height="680" loading="lazy" alt={t('Masjid MAAR 3 satu lantai beratap genteng merah dengan kubah kecil, di tepi lapangan')} />
		<figcaption class="kecil redup">{t('Bangunan Masjid MAAR 3 satu lantai, dilihat dari lapangan.')}</figcaption>
	</figure>
	<div class="lebar tata">
		{#if content.goals.length}
			<div>
				<h3>{t('Tujuan pembangunan')}</h3>
				<dl>
					{#each content.goals as g, i (i)}<div><dt>{t(g.title)}</dt><dd>{t(g.body)}</dd></div>{/each}
				</dl>
			</div>
		{/if}
		{#if content.activities.length}
			<div>
				<h3>{t('Kegiatan masjid')}</h3>
				<ul>{#each content.activities as a, i (i)}<li>{t(a)}</li>{/each}</ul>
			</div>
		{/if}
	</div>
</section>

<style>
	.tata { display: grid; gap: 2.5rem clamp(2rem, 5vw, 5rem); }
	.atas { margin-top: 1.4rem; }
	h3 { margin-bottom: 0.6rem; }
	li, dl > div { padding: 0.7rem 0; border-top: 1px solid var(--garis); line-height: 1.5; }
	dt { font-weight: 650; }
	figure { margin-block: clamp(2.5rem, 5vw, 4.5rem); }
	figure img { width: 100%; }
	figcaption { padding-top: 0.6rem; }
	@media (min-width: 62em) { .tata { grid-template-columns: 1.25fr 1fr; } }
</style>
