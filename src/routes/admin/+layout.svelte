<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	import { beforeNavigate } from '$app/navigation';
	import '#lib/components/admin/admin.css';

	let { data, children }: { data: { admin: string | null }; children: Snippet } = $props();

	const menu = [
		{ judul: 'Keuangan', isi: [
			{ href: '/admin', label: 'Ringkasan' },
			{ href: '/admin/donasi', label: 'Donasi' },
			{ href: '/admin/pengeluaran', label: 'Pengeluaran' },
			{ href: '/admin/donatur', label: 'Donatur' }
		] },
		{ judul: 'Pembangunan', isi: [
			{ href: '/admin/kabar', label: 'Kabar' },
			{ href: '/admin/pembangunan', label: 'Tahapan' },
			{ href: '/admin/rab', label: 'Anggaran (RAB)' }
		] },
		{ judul: 'Halaman warga', isi: [
			{ href: '/admin/pengaturan', label: 'Rekening & kontak' },
			{ href: '/admin/paket', label: 'Paket' },
			{ href: '/admin/konten', label: 'Isi halaman' }
		] },
		{ judul: 'Catatan', isi: [{ href: '/admin/riwayat', label: 'Riwayat' }] }
	];
	const jalur = $derived(page.url.pathname);
	const aktif = (href: string) => (href === '/admin' ? jalur === href : jalur === href || jalur.startsWith(`${href}/`));

	let laci = $state<HTMLElement>();
	// Ditutup saat mulai berpindah, supaya garis kemajuan di belakangnya terlihat. Saat keluar tetap terbuka: statusnya ada di tombol.
	beforeNavigate(({ willUnload }) => {
		if (!willUnload && laci?.matches(':popover-open')) laci.hidePopover();
	});
	let keluar = $state(false);
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class={['admin', { berlaci: data.admin }]}>
	<a class="lompat" href="#isi">Langsung ke isi</a>
	<header>
		<a class="merek" href="/admin">
			<img src={asset('logo-dkm.png')} alt="" width="36" height="36" />
			<span>Admin <b>Masjid MAAR 3</b></span>
		</a>
		{#if data.admin}
			<a class="situs" href="/" target="_blank">Lihat situs</a>
			<button type="button" class="buka" popovertarget="menu-admin">Menu</button>
		{/if}
	</header>

	{#if data.admin}
		<!-- Popover: terbuka di ponsel tanpa JavaScript; di layar lebar tampil tetap sebagai bilah samping. -->
		<div class="laci" id="menu-admin" popover bind:this={laci}>
			<nav aria-label="Menu admin">
				{#each menu as g (g.judul)}
					<p id="menu-{g.judul}">{g.judul}</p>
					<ul aria-labelledby="menu-{g.judul}">
						{#each g.isi as t (t.href)}<li><a href={t.href} aria-current={aktif(t.href) ? 'page' : undefined}>{t.label}</a></li>{/each}
					</ul>
				{/each}
			</nav>
			<a class="situs-laci" href="/" target="_blank">Lihat situs</a>
			<form method="POST" action="/admin?/keluar" onsubmit={() => (keluar = true)}>
				<span>Masuk sebagai {data.admin}</span>
				<button type="submit" disabled={keluar} data-sibuk={keluar || undefined}>{keluar ? 'Keluar…' : 'Keluar'}</button>
			</form>
		</div>
	{/if}

	<main id="isi" tabindex="-1">{@render children()}</main>
</div>

<style>
	.admin { min-height: 100dvh; display: grid; grid-template: auto 1fr / minmax(0, 1fr); }
	header { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.4rem; padding: 0.35rem var(--sisi); background: var(--roster); color: #fff; }
	header :focus-visible { outline-color: var(--bata-terang); }
	.merek { display: flex; align-items: center; gap: 0.65rem; min-height: 2.9rem; margin-right: auto; color: #fff; text-decoration: none; line-height: 1.15; }
	.merek img { border-radius: 50%; background: #fff; }
	.merek b { font-weight: 680; font-stretch: 112%; }
	.situs { display: flex; align-items: center; white-space: nowrap; min-height: 2.75rem; padding: 0 0.7rem; color: #fff; }
	.situs:hover { color: #fff; }
	.buka { min-height: 2.75rem; padding: 0 1rem; border: 1.5px solid rgb(255 255 255 / 0.55); border-radius: var(--radius); background: none; font-weight: 650; }
	main { width: 100%; max-width: 68rem; padding: 1.3rem var(--sisi) 4rem; outline: 0; }

	.laci { background: var(--putih); color: var(--tinta); }
	nav p { padding: 0 0.8rem 0 calc(0.8rem + 4px); margin-top: 1rem; font-size: 0.86em; color: var(--tinta-2); }
	nav p:first-child { margin-top: 0; }
	nav a { display: flex; align-items: center; min-height: 2.75rem; padding: 0 0.8rem; border-left: 4px solid transparent; color: var(--tinta); font-weight: 550; text-decoration: none; }
	nav a:hover { background: var(--beton-2); color: var(--tinta); }
	nav a[aria-current] { border-color: var(--bata); background: var(--beton-2); font-weight: 700; }
	.situs-laci { display: none; }
	form { display: grid; gap: 0.5rem; margin-top: 1rem; padding: 0.9rem 0.8rem 0 calc(0.8rem + 4px); border-top: 1px solid var(--garis); font-size: 0.92em; color: var(--tinta-2); overflow-wrap: anywhere; }
	form button { min-height: 2.75rem; border: 1.5px solid var(--roster-2); border-radius: var(--radius); background: none; color: var(--tinta); font-weight: 600; }
	form button:hover { background: var(--beton-2); }

	@media (max-width: 479px) {
		.situs { display: none; }
		.situs-laci { display: flex; align-items: center; min-height: 2.75rem; margin-top: 0.6rem; padding-left: calc(0.8rem + 4px); }
	}
	@media (max-width: 999px) {
		.laci { position: fixed; inset: 3.6rem 0 auto auto; width: min(21rem, 100vw); max-height: calc(100dvh - 3.6rem); margin: 0; padding: 1rem; overflow-y: auto; border: 1px solid var(--garis); border-top: 0; }
		.laci::backdrop { background: rgb(29 32 36 / 0.45); }
	}
	@media (min-width: 1000px) {
		.berlaci { grid-template-columns: 15.5rem minmax(0, 1fr); }
		header { grid-column: 1 / -1; }
		.buka { display: none; }
		.laci { position: sticky; inset: auto; top: 3.6rem; display: block; width: auto; height: calc(100dvh - 3.6rem); margin: 0; padding: 1rem 0.9rem; overflow-y: auto; border: 0; border-right: 1px solid var(--garis); }
		nav a { min-height: max(44px, 2.35rem); }
		nav p { margin-top: 0.7rem; }
		.berlaci main { --sisi: clamp(2rem, 3.5vw, 3.5rem); padding-top: 1.7rem; }
	}
</style>
