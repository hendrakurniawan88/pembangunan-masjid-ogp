<!-- Hasil simpan: berhasil, gagal dengan daftar isian yang perlu diperbaiki, atau bentrok dengan admin lain. Fokus pindah ke sini. -->
<script lang="ts">
	import { page } from '$app/state';
	import type { ActionResult } from '#lib/types.ts';
	import { nama as sebutan } from './riwayat.ts';

	interface Props {
		form: ActionResult | null;
		/** Teks bila halaman dibuka dengan ?tersimpan=1. */
		tersimpan?: string;
		/** Awalan id isian, untuk halaman dengan beberapa kartu. */
		awalan?: string;
	}
	let { form, tersimpan = '', awalan = '' }: Props = $props();
	/** Galat baris berulang diawali "Baris 3:", dan id isiannya berakhiran -3. */
	const daftar = $derived(
		Object.entries(form?.errors ?? {}).map(([nama, teks]) => {
			const baris = teks.match(/^Baris (\d+):/)?.[1];
			return { nama, teks, id: awalan + nama + (baris ? `-${baris}` : '') };
		})
	);
	/** 409 juga dipakai untuk penolakan lain, misalnya paket yang sudah terpakai; memuat ulang hanya berguna bila datanya berubah. */
	const bentrok = $derived(!form?.saved && page.status === 409 && /muat ulang/i.test(form?.message ?? ''));
	const dariUrl = $derived(!form && tersimpan && page.url.searchParams.get('tersimpan') === '1' ? tersimpan : '');
	const fokus = (el: HTMLElement) => el.focus();

	function tuju(e: MouseEvent, id: string) {
		const el = document.getElementById(id) ?? document.getElementById(`${id}-1`);
		if (!el) return;
		e.preventDefault();
		for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
		el.focus();
		el.scrollIntoView({ block: 'center' });
	}
</script>

{#if form?.message || daftar.length}
	{#key form}
		<div class={['pesan', form?.saved ? 'baik' : 'salah']} role={form?.saved ? 'status' : 'alert'} tabindex="-1" {@attach fokus}>
			<p><strong>{form?.message || 'Belum tersimpan. Periksa isian berikut.'}</strong></p>
			{#if daftar.length}
				<ul>
					{#each daftar as d (d.nama)}<li><a href="#{d.id}" onclick={(e) => tuju(e, d.id)}>{sebutan[d.nama] ?? 'Isian'}: {d.teks}</a></li>{/each}
				</ul>
			{/if}
			{#if bentrok}
				<p>Salin dulu tulisan Anda bila perlu, karena isian di halaman ini akan diganti dengan data terbaru.</p>
				<a class="tombol garis kecil" href={page.url.pathname} data-sveltekit-reload>Muat data terbaru</a>
			{/if}
		</div>
	{/key}
{:else if dariUrl}
	<div class="pesan baik" role="status" tabindex="-1" {@attach fokus}><p><strong>{dariUrl}</strong></p></div>
{/if}

<style>
	ul { margin-top: 0.3rem; display: grid; }
	li a { display: block; padding-block: 0.6rem; color: inherit; }
	p + .tombol { margin-top: 0.6rem; }
	p + p, ul + p { margin-top: 0.4rem; }
</style>
