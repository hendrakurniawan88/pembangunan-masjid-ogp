<script lang="ts">
	import { bahasa, t, tautan } from '#lib/terjemah.ts';
	import type { UpdateSummary } from '#lib/types.ts';
	import KartuKabar from './KartuKabar.svelte';

	let { updates, gagal = false }: { updates: UpdateSummary[]; gagal?: boolean } = $props();
</script>

<section class="bagian putih" id="kabar">
	<div class="lebar">
		<h2>{t('Kabar pembangunan')}</h2>
		{#if updates.length}
			{#if bahasa() !== 'id'}<p class="pengantar">{t('Kabar ditulis dalam bahasa Indonesia.')}</p>{/if}
			<div class="daftar">
				{#each updates as u (u.slug)}<KartuKabar update={u} />{/each}
			</div>
			<a class="tautan-baris" href={tautan('/kabar')}>{t('Lihat semua kabar')}</a>
		{:else if gagal}
			<p class="pengantar">{t('Kabar sedang tidak dapat dimuat. Silakan buka kembali beberapa saat lagi.')}</p>
		{:else}
			<p class="pengantar">{t('Belum ada kabar yang diterbitkan. Foto dan catatan kemajuan dari panitia akan tampil di sini.')}</p>
		{/if}
	</div>
</section>

<style>
	.daftar { margin-top: 1.8rem; border-bottom: 1px solid var(--garis); margin-bottom: 0.8rem; }
</style>
