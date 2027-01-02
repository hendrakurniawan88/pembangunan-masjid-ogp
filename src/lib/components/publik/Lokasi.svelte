<script lang="ts">
	import { waLink } from '#lib/format.ts';
	import { latin, t } from '#lib/terjemah.ts';
	import type { Contact } from '#lib/types.ts';

	let { address, mapsUrl, contacts }: { address: string; mapsUrl: string; contacts: Contact[] } = $props();
	const kontak = $derived(contacts.filter((c) => waLink(c.phone)));
</script>

<section class="bagian gelap" id="lokasi">
	<div class="lebar tata">
		<div>
			<h2>{kontak.length ? t('Lokasi dan kontak') : t('Lokasi masjid')}</h2>
			<address>{t(address)}</address>
			{#if mapsUrl}<a class="tombol garis" href={mapsUrl} data-lacak="kontak" data-konten="peta" target="_blank" rel="noopener noreferrer">{t('Buka di Google Maps')}</a>{/if}
		</div>
		{#if kontak.length}
			<div>
				<h3>{t('Hubungi panitia')}</h3>
				<ul>
					{#each kontak as c, i (i)}
						<li>
							<p><strong>{c.name}</strong>{#if c.role}<br />{t(c.role)}{/if}</p>
							<a class="tautan-baris angka" href={waLink(c.phone)} data-lacak="kontak" data-konten="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp {c.name}, {c.phone}">{latin(`WhatsApp ${c.phone}`)}</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</section>

<style>
	.tata { display: grid; gap: 2.5rem clamp(2rem, 5vw, 5rem); }
	address { margin: 1rem 0 1.5rem; max-width: 32rem; font-style: normal; font-size: 1.15em; white-space: pre-line; }
	.garis { color: #fff; }
	.garis:hover { background: var(--roster-2); color: #fff; }
	h3 { margin-bottom: 0.6rem; }
	li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.2rem 1.5rem; padding: 0.7rem 0; border-top: 1px solid #596069; }
	li a { color: #fff; }
	@media (min-width: 62em) { .tata { grid-template-columns: 1fr 1fr; } }
</style>
