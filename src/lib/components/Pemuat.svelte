<!-- Garis kemajuan di atas layar selama halaman, saringan, atau halaman daftar berikutnya dimuat. -->
<script lang="ts">
	import { navigating } from '$app/state';
	import { t } from '#lib/terjemah.ts';

	/** Perpindahan yang lebih cepat dari ini tidak perlu indikator; kedipannya justru mengganggu. */
	const JEDA_MS = 150;
	let tampil = $state(false);

	$effect(() => {
		if (!navigating.to) return;
		const jam = setTimeout(() => (tampil = true), JEDA_MS);
		return () => {
			clearTimeout(jam);
			tampil = false;
		};
	});
</script>

{#if tampil}<div class="pemuat jangan-cetak" aria-hidden="true"><span></span></div>{/if}
<p class="hanya-pembaca" role="status">{tampil ? t('Memuat halaman…') : ''}</p>

<style>
	.pemuat { position: fixed; inset: 0 0 auto; z-index: 200; height: 4px; background: var(--roster); pointer-events: none; }
	/* Lama muat tidak diketahui: maju cepat lalu melambat, dan tidak pernah penuh sebelum selesai. */
	span { display: block; height: 100%; background: var(--bata-terang); transform-origin: left; animation: maju 10s cubic-bezier(0.1, 0.7, 0.2, 1) forwards; }
	@keyframes maju { from { transform: scaleX(0.08); } to { transform: scaleX(0.94); } }
</style>
