<script lang="ts" module>
	/** Satu-satunya tempat alamat dan nama situs ditulis. */
	export const ASAL = 'https://pembangunan.masjidogp.or.id';
	export const NAMA = 'Pembangunan Masjid MAAR 3';
</script>

<script lang="ts">
	import type { Picture } from '#lib/types.ts';

	/** Jangan masukkan jumlah dana terkumpul ke judul atau deskripsi: pratinjau WhatsApp disimpan lama dan angkanya cepat usang. */
	let { path, title, description, photo = null, type = 'website', noindex = false }: {
		path: string;
		title: string;
		description: string;
		photo?: Picture | null;
		type?: 'website' | 'article';
		noindex?: boolean;
	} = $props();

	const url = $derived(ASAL + path);
	const image = $derived(
		photo
			? { url: ASAL + photo.src, width: photo.width, height: photo.height, alt: photo.alt || title }
			: { url: `${ASAL}/og.jpg`, width: 1200, height: 630, alt: 'Ilustrasi desain Masjid MAAR 3 dua lantai dengan menara, dinding roster hitam, dan bata' }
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
	<meta property="og:image:width" content={String(image.width)} />
	<meta property="og:image:height" content={String(image.height)} />
	<meta property="og:image:alt" content={image.alt} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
