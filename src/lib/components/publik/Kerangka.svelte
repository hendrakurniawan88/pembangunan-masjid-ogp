<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { alamatBahasa, BAHASA, pisahBahasa, SEMUA_BAHASA } from '#lib/bahasa.ts';
	import { bahasa, t, tautan } from '#lib/terjemah.ts';
	import { NAMA } from './Meta.svelte';

	/** tanpa: id bagian yang sedang tidak tampil, supaya menunya tidak menuju ke mana-mana. */
	let { beranda = false, notice = '', tanpa = [], children }: { beranda?: boolean; notice?: string; tanpa?: string[]; children: Snippet } = $props();

	const awal = $derived(beranda ? '' : tautan('/'));
	const path = $derived(pisahBahasa(page.url.pathname).path);
	const semua = [
		{ id: 'kebutuhan', label: 'Kebutuhan' },
		{ id: 'desain', label: 'Desain' },
		{ id: 'tahapan', label: 'Tahapan' },
		{ id: 'kabar', label: 'Kabar' },
		{ id: 'anggaran', label: 'Anggaran' },
		{ id: 'dana', label: 'Dana' },
		{ id: 'profil', label: 'Profil' },
		{ id: 'tanya', label: 'Tanya jawab' },
		{ id: 'lokasi', label: 'Lokasi' }
	];
	const menu = $derived(semua.filter((m) => !tanpa.includes(m.id)));

	let terbuka = $state(false);
	let kotak: HTMLDetailsElement | undefined = $state();

	function tutupDenganEsc(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !terbuka) return;
		terbuka = false;
		kotak?.querySelector('summary')?.focus();
	}
	function tutupDariLuar(e: PointerEvent) {
		if (terbuka && !kotak?.contains(e.target as Node)) terbuka = false;
	}
</script>

<svelte:window onkeydown={tutupDenganEsc} onpointerdown={tutupDariLuar} />

<a class="lompat" href="#isi">{t('Langsung ke isi')}</a>

<!-- Muat ulang penuh: lang dan dir pada <html> ditulis server. -->
<nav class="bahasa gelap jangan-cetak" aria-label={t('Pilih bahasa')}>
	<div class="lebar">
		{#each SEMUA_BAHASA as b (b)}<a href={alamatBahasa(b, path) + page.url.search} lang={BAHASA[b].tag} hreflang={BAHASA[b].tag} aria-current={b === bahasa() ? 'true' : undefined} data-sveltekit-reload data-lacak="bahasa" data-konten={b}>{BAHASA[b].nama}</a>{/each}
	</div>
</nav>

{#if notice}<p class="pengumuman jangan-cetak"><span class="lebar">{t(notice)}</span></p>{/if}

<header class="kepala jangan-cetak">
	<div class="lebar">
		<a class="merek" href={tautan('/')} aria-label={t('{nama}, beranda', { nama: t(NAMA) })}>
			<img src="/logo-dkm.png" alt="" width="187" height="188" />
			<span>{t('Masjid MAAR 3')}<small>Orchid Green Park</small></span>
		</a>
		<nav aria-label={t('Menu utama')}>
			{#each menu.filter((m) => ['desain', 'tahapan', 'kabar', 'anggaran'].includes(m.id)) as m (m.id)}<a href="{awal}#{m.id}">{t(m.label)}</a>{/each}
		</nav>
		<a class="laporan" href={tautan('/laporan')}>{t('Laporan dana')}</a>
		<a class="tombol" href="{awal}#donasi" data-lacak="ajakan" data-konten="kepala">{t('Donasi')} <span aria-hidden="true">↗</span></a>
	</div>
</header>

<!-- Ponsel: menu dan donasi selalu terjangkau ibu jari. <details> tetap berfungsi tanpa JavaScript. -->
<nav class="bilah gelap jangan-cetak" aria-label={t('Menu dan donasi')}>
	<details bind:this={kotak} bind:open={terbuka}>
		<summary>
			<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" stroke-width="2" /></svg>
			{t('Menu')}
		</summary>
		<ul>
			{#each menu as m (m.id)}<li><a href="{awal}#{m.id}" onclick={() => (terbuka = false)}>{t(m.label)}</a></li>{/each}
			<li><a href={tautan('/laporan')} onclick={() => (terbuka = false)}>{t('Laporan dana lengkap')}</a></li>
		</ul>
	</details>
	<a class="tombol" href="{awal}#donasi" data-lacak="ajakan" data-konten="bilah-ponsel" onclick={() => (terbuka = false)}>{t('Donasi sekarang')}</a>
</nav>

<main id="isi" tabindex="-1">{@render children()}</main>

<footer class="kaki gelap jangan-cetak">
	<div class="lebar">
		<p class="nama">{t(NAMA)}</p>
		<p>{t('Dikelola oleh panitia pembangunan dan DKM Masjid Muniroh Abdullah Ar-Rukban 3, Orchid Green Park.')}</p>
		<p class="privasi">{t('Situs ini memakai Google Analytics dan cookie-nya untuk mengetahui halaman dan bagian yang dibuka pengunjung, supaya isinya dapat diperbaiki. Nama, nomor telepon, dan data donasi tidak dikirim, dan datanya tidak dipakai untuk iklan.')}</p>
		<ul>
			<li><a href={tautan('/')}>{t('Beranda')}</a></li>
				{#each menu.filter((m) => ['kebutuhan', 'profil', 'tanya', 'lokasi'].includes(m.id)) as m (m.id)}<li><a href="{awal}#{m.id}">{t(m.label)}</a></li>{/each}
			<li><a href={tautan('/laporan')}>{t('Laporan dana')}</a></li>
			<li><a href={tautan('/kabar')}>{t('Kabar pembangunan')}</a></li>
			<li><!-- Muat ulang penuh: skrip Google dari halaman warga tidak boleh ikut hidup di admin. --><a href="/admin" rel="nofollow" data-sveltekit-reload>{t('Masuk panitia')}</a></li>
		</ul>
	</div>
</footer>

<style>
	main:focus { outline: none; }
	.bahasa { background: var(--roster); color: #fff; }
	.bahasa .lebar { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 0.2rem; }
	.bahasa a { display: inline-flex; align-items: center; min-height: 2.75rem; padding-inline: 0.6rem; color: #e1e2e0; font-size: 0.86rem; font-weight: 600; text-decoration: none; border-bottom: 3px solid transparent; }
	.bahasa a:last-child { margin-inline-end: -0.6rem; }
	.bahasa a:hover { color: #fff; text-decoration: underline; }
	.bahasa a[aria-current] { color: #fff; border-bottom-color: var(--bata-terang); }

	.pengumuman { background: var(--tunda-bg); color: var(--tunda); font-weight: 600; }
	.pengumuman span { display: block; padding-block: 0.7rem; white-space: pre-line; }

	.kepala { background: var(--putih); border-bottom: 1px solid var(--garis); }
	.kepala .lebar { display: flex; align-items: center; gap: 1rem; min-height: 4.25rem; }
	.merek { display: flex; align-items: center; gap: 0.7rem; min-height: 2.75rem; margin-inline-end: auto; color: var(--tinta); text-decoration: none; font-weight: 680; font-stretch: 108%; line-height: 1.15; }
	.merek small { display: block; color: var(--tinta-2); font-size: .65rem; font-weight: 555; letter-spacing: .08em; text-transform: uppercase; margin-top: .22rem; }
	.laporan { display: inline-flex; align-items: center; min-height: 2.75rem; font-size: .86rem; color: var(--tinta); text-decoration: none; font-weight: 600; }
	.laporan:hover { color: var(--bata); text-decoration: underline; }
	.merek img { width: 2.9rem; height: auto; flex: none; }
	.kepala nav, .kepala .tombol { display: none; }

	.bilah {
		position: fixed; inset: auto 0 0; z-index: 20; display: flex; gap: 0.6rem;
		padding: 0.5rem var(--tepi) calc(0.5rem + env(safe-area-inset-bottom)); background: var(--roster); border-top: 1px solid var(--roster-2);
	}
	.bilah .tombol { flex: 1; min-width: 0; padding-inline: 0.6rem; }
	summary { display: flex; align-items: center; gap: 0.5rem; min-height: 3.1rem; padding: 0 1rem; border: 2px solid #7d858d; border-radius: var(--radius); color: #fff; font-weight: 650; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	details[open] summary { background: var(--roster-2); }
	.bilah ul { position: absolute; inset: auto 0 100%; max-height: calc(100dvh - 5rem); overflow-y: auto; padding: 0.5rem var(--tepi); background: var(--roster); border-top: 0.6rem solid var(--putih); }
	.bilah li + li { border-top: 1px solid var(--roster-2); }
	.bilah li a { display: flex; align-items: center; min-height: 3rem; color: #fff; text-decoration: none; font-weight: 600; }

	.kaki { padding-block: 2.5rem calc(2.5rem + 4.2rem + env(safe-area-inset-bottom)); background: var(--roster); color: #cdd2d3; border-top: 1px solid var(--roster-2); }
	.kaki .nama { margin-bottom: 0.4rem; color: #fff; font-weight: 680; font-stretch: 108%; }
	.kaki p { max-width: 40rem; }
	.kaki .privasi { margin-top: 0.8rem; font-size: 0.9em; }
	.kaki ul { display: flex; flex-wrap: wrap; gap: 0 1.6rem; margin-top: 0.8rem; }
	.kaki a { display: inline-flex; align-items: center; min-height: 2.75rem; color: #fff; }

	/* Fokus dan jangkar tidak boleh tertutup bilah bawah. */
	:global(html:has(.bilah)) { scroll-padding-top: 1rem; scroll-padding-bottom: 5.5rem; }

	@media (min-width: 58em) {
		.bilah { display: none; }
		.kepala { position: sticky; top: 0; z-index: 20; }
		.kepala nav { display: flex; }
		.kepala nav a { display: flex; align-items: center; min-height: 2.75rem; padding: 0 0.6rem; color: var(--tinta); text-decoration: none; font-size: 0.88rem; font-weight: 580; white-space: nowrap; }
		.kepala nav a:hover { color: var(--bata); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.4em; }
		.merek, .laporan { white-space: nowrap; }
		.kepala .tombol { display: inline-flex; min-height: 2.75rem; }
		.kaki { padding-bottom: 2.5rem; }
		:global(html:has(.bilah)) { scroll-padding-top: 4.4rem; scroll-padding-bottom: 1rem; }
	}
</style>
