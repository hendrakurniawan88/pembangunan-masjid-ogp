<script lang="ts" module>
	/** Satu-satunya tempat nama situs ditulis. */
	export const NAMA = 'Pembangunan Masjid MAAR 3';
</script>

<script lang="ts">
	import { page } from '$app/state';
	import type { ShareCard } from '#lib/types.ts';

	/** Jangan masukkan jumlah dana ke judul atau deskripsi: pratinjau WhatsApp disimpan lama. Di gambar kartu, angka selalu bertanggal. */
	let { path, title, description, card = null, type = 'website', published = '', section = '', noindex = false }: {
		path: string;
		title: string;
		description: string;
		card?: ShareCard | null;
		type?: 'website' | 'article';
		/** Tanggal terbit 'YYYY-MM-DD' dan fase, untuk kabar. */
		published?: string;
		section?: string;
		noindex?: boolean;
	} = $props();

	/** Dari alamat yang sedang dibuka: domain yang belum aktif membuat WhatsApp gagal mengambil gambar. */
	const asal = $derived(page.url.origin);
	const url = $derived(asal + path);
	const image = $derived(
		card
			? { url: asal + card.src, alt: card.alt }
			: { url: `${asal}/og.jpg`, alt: 'Ilustrasi desain Masjid MAAR 3 dua lantai dengan menara, dinding roster hitam, dan bata' }
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}<meta name="robots" content="noindex" />{:else}<link rel="canonical" href={url} />{/if}
	<meta property="og:type" content={type} />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:site_name" content={NAMA} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={image.url} />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={image.alt} />
	{#if type === 'article'}
		{#if published}<meta property="article:published_time" content={published} />{/if}
		{#if section}<meta property="article:section" content={section} />{/if}
	{/if}
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image.url} />
	<meta name="twitter:image:alt" content={image.alt} />
</svelte:head>
