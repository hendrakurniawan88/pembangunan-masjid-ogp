<script lang="ts">
	import { t } from '#lib/terjemah.ts';
	import type { PublicSite, ShareCard } from '#lib/types.ts';
	import Anggaran from '#lib/components/publik/Anggaran.svelte';
	import Dana from '#lib/components/publik/Dana.svelte';
	import Desain from '#lib/components/publik/Desain.svelte';
	import Donasi from '#lib/components/publik/Donasi.svelte';
	import Hero from '#lib/components/publik/Hero.svelte';
	import Kabar from '#lib/components/publik/Kabar.svelte';
	import Kebutuhan from '#lib/components/publik/Kebutuhan.svelte';
	import Kerangka from '#lib/components/publik/Kerangka.svelte';
	import Lokasi from '#lib/components/publik/Lokasi.svelte';
	import Meta from '#lib/components/publik/Meta.svelte';
	import Profil from '#lib/components/publik/Profil.svelte';
	import StatusDana from '#lib/components/publik/StatusDana.svelte';
	import Tahapan from '#lib/components/publik/Tahapan.svelte';
	import Tanya from '#lib/components/publik/Tanya.svelte';

	let { data }: { data: { site: PublicSite; card: ShareCard } } = $props();
	const site = $derived(data.site);
	/** Tanpa database, status, kabar, dan rekening tidak bisa dipastikan: katakan apa adanya, jangan "belum ada". */
	const gagal = $derived(site.funds === null);
</script>

<Meta path="/" title={t('Pembangunan Masjid MAAR 3, Orchid Green Park')} description={t(site.content.heroLead)} card={data.card} />

<Kerangka beranda notice={site.content.notice} tanpa={site.content.faq.length ? [] : ['tanya']}>
	<Hero title={site.content.heroTitle} lead={site.content.heroLead} />
	<StatusDana funds={site.funds} />
	<Tahapan {gagal} phases={site.phases} plan={site.content.groundbreakingPlan} actual={site.content.groundbreakingActual} />
	<Kabar {gagal} updates={site.updates} />
	<Kebutuhan content={site.content} />
	<Desain />
	<Anggaran budget={site.budget} />
	<Dana funds={site.funds} latest={site.latest} content={site.content} />
	<Donasi {gagal} donation={site.donation} packages={site.packages} hadith={site.content.hadithBuild} />
	<Profil content={site.content} />
	<Tanya faq={site.content.faq} />
	<Lokasi address={site.content.address} mapsUrl={site.content.mapsUrl} contacts={site.donation.contacts} />
</Kerangka>
