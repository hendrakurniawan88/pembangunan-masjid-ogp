<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form }: { data: { ready: boolean; waiting: boolean }; form: { message?: string } | null } = $props();
	/** Aksi yang sedang dikirim, supaya hanya tombolnya yang berputar. */
	let busy = $state('');
	let gangguan = $state('');
	const tunggu = enhance(({ action }) => {
		busy = action.search;
		gangguan = '';
		return async ({ update, result }) => {
			if (result.type === 'error') gangguan = 'Tidak tersambung ke server. Periksa sinyal, lalu coba lagi.';
			else await update({ reset: false });
			busy = '';
		};
	});
	const fokus = (el: HTMLElement) => el.focus();
	const pesan = $derived(gangguan || form?.message || '');
</script>

<svelte:head><title>Masuk admin | Masjid MAAR 3</title></svelte:head>

<section class="kartu susun">
	<h1>Masuk admin</h1>
	{#if pesan}{#key form}<p class="pesan salah" id="pesan-masuk" role="alert" tabindex="-1" {@attach fokus}>{pesan}</p>{/key}{/if}
	{#if !data.ready}
		<p class="pesan">Login admin belum disiapkan di server. Lihat README, bagian Environment Variables.</p>
	{:else if data.waiting}
		<p>Bila email Anda terdaftar sebagai admin, kode 6 angka sudah dikirim. Kode berlaku 10 menit. Belum masuk? Periksa folder Spam.</p>
		<form class="susun" method="POST" action="?/periksa" {@attach tunggu}>
			<div class="isian">
				<label for="kode">Kode dari email</label>
				<input id="kode" name="kode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" maxlength="7" required aria-describedby={pesan ? 'pesan-masuk' : undefined} {@attach (el) => { if (!pesan) el.focus(); }} />
			</div>
			<button class="tombol" disabled={!!busy} data-sibuk={busy === '?/periksa' || undefined}>{busy === '?/periksa' ? 'Memeriksa…' : 'Masuk'}</button>
		</form>
		<form method="POST" action="?/ulang" {@attach tunggu}><button class="tombol garis kecil" disabled={!!busy} data-sibuk={busy === '?/ulang' || undefined}>{busy === '?/ulang' ? 'Menyiapkan…' : 'Minta kode baru atau ganti email'}</button></form>
	{:else}
		<p>Masukkan email admin Anda. Kami kirim kode 6 angka ke email itu, jadi tidak perlu kata sandi.</p>
		<form class="susun" method="POST" action="?/kirim" {@attach tunggu}>
			<div class="isian">
				<label for="email">Email</label>
				<input id="email" name="email" type="email" autocomplete="email" required aria-describedby={pesan ? 'pesan-masuk' : undefined} />
			</div>
			<button class="tombol" disabled={!!busy} data-sibuk={!!busy || undefined}>{busy ? 'Mengirim…' : 'Kirim kode'}</button>
		</form>
	{/if}
</section>

<style>
	section { max-width: 27rem; margin: clamp(0.5rem, 6vh, 4rem) auto 0; }
	form .tombol { width: 100%; }
	#kode { min-height: 3.6rem; font-size: 1.8rem; font-weight: 680; font-variant-numeric: tabular-nums; letter-spacing: 0.22em; text-align: center; }
</style>
