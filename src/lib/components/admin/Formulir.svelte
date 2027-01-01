<!-- Form admin: tetap jalan tanpa JavaScript; dengan JavaScript ada status sibuk dan isian tidak hilang bila gagal. -->
<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { enhance } from '$app/forms';

	interface Props {
		action: string;
		children?: Snippet;
		tombol?: string;
		sibuk?: string;
		gaya?: 'utama' | 'garis' | 'bahaya';
		/** Tombol bergaris sampai ada yang diubah, untuk halaman dengan banyak kartu terbuka. */
		tenang?: boolean;
		/** Tombol simpan menempel di bawah layar, untuk form panjang. */
		lengket?: boolean;
		enctype?: 'multipart/form-data';
		class?: string;
		/** Dipanggil sesudah berhasil disimpan dan data dimuat ulang. */
		sesudah?: () => void;
		/** Tautan atau tombol lain di samping tombol simpan. */
		samping?: Snippet;
	}
	let { action, children, tombol = 'Simpan', sibuk = 'Menyimpan…', gaya = 'utama', lengket = false, tenang = false, enctype, class: kelas = '', sesudah, samping }: Props = $props();

	let busy = $state(false);
	let berubah = $state(false);
	let gangguan = $state('');
	let kotak = $state<HTMLElement>();

	const kirim = enhance(() => {
		busy = true;
		gangguan = '';
		return async ({ update, result }) => {
			if (result.type === 'error') {
				gangguan = result.location
					? 'Server sedang bermasalah, jadi belum tentu tersimpan. Isian Anda masih ada di layar. Tunggu sebentar, lalu coba lagi.'
					: 'Tidak tersambung ke server. Isian Anda masih ada di layar. Periksa sinyal, lalu coba lagi.';
			} else if (result.type === 'redirect' && new URL(result.location, location.href).pathname === '/admin/masuk') {
				gangguan = 'masuk';
			} else {
				await update({ reset: false, navigate: false });
				if (result.type === 'success') {
					berubah = false;
					sesudah?.();
				}
			}
			busy = false;
			if (gangguan) {
				await tick();
				kotak?.focus();
			}
		};
	});
</script>

<form method="POST" {action} {enctype} class={kelas} oninput={() => (berubah = true)} {@attach kirim}>
	{@render children?.()}
	{#if gangguan}
		<div class="pesan salah" role="alert" tabindex="-1" bind:this={kotak}>
			{#if gangguan === 'masuk'}
				<p><strong>Waktu masuk Anda sudah habis, jadi belum tersimpan.</strong> <a href="/admin/masuk" target="_blank">Masuk lagi di tab baru</a>, lalu kembali ke sini dan tekan “{tombol}”.</p>
			{:else}<p><strong>{gangguan}</strong></p>{/if}
		</div>
	{/if}
	<div class={['kaki', { lengket }]}>
		<button class={['tombol', tenang && !berubah ? 'garis' : gaya]} disabled={busy} data-sibuk={busy || undefined}>{busy ? sibuk : tombol}</button>
		{@render samping?.()}
		{#if berubah && !busy && gaya === 'utama'}<span class="belum">Belum disimpan</span>{/if}
	</div>
</form>

<style>
	.kaki { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; }
	.belum { font-size: 0.94em; color: var(--tunda); font-weight: 600; }
	.lengket { position: sticky; bottom: 0; z-index: 5; margin-inline: calc(-1 * var(--sisi, 0px)); padding: 0.7rem var(--sisi, 0px) calc(0.7rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--garis); background: var(--beton); }
	@media (min-width: 1000px) { .lengket { margin-inline: 0; padding-inline: 0; } }
	@media (max-width: 559px) { .kaki :is(.utama, .garis:first-child) { flex: 1 1 100%; } .belum { order: -1; width: 100%; text-align: center; } }
</style>
