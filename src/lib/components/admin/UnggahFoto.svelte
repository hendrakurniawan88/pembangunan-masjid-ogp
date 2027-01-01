<!--
	Unggah foto kabar. Tanpa JavaScript: form biasa. Dengan JavaScript: foto dikecilkan di peramban
	(maks. 1600 px, sekaligus membuang data lokasi), lalu dikirim satu per satu dengan keterangannya.
-->
<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import type { ActionResult } from '#lib/types.ts';

	type Status = 'siap' | 'kirim' | 'gagal';
	interface Antre { file: File; url: string; alt: string; status: Status; galat: string }
	const maksSisi = 1600;
	const maksUkuran = 4 * 1024 * 1024;
	const jenis = 'image/jpeg,image/png,image/webp';

	let siap = $state(false);
	onMount(() => { siap = true; });
	let antre = $state<Antre[]>([]);
	let sibuk = $state(false);
	let kabar = $state('');
	let berhasil = $state(true);
	let kotak = $state<HTMLElement>();
	let ke = $state(0);
	let jumlah = $state(0);
	onDestroy(() => antre.forEach((a) => URL.revokeObjectURL(a.url)));

	async function pilih(e: Event & { currentTarget: HTMLInputElement }) {
		const el = e.currentTarget;
		antre.push(...[...(el.files ?? [])].map((file) => ({ file, url: URL.createObjectURL(file), alt: '', status: 'siap' as Status, galat: '' })));
		el.value = '';
		kabar = '';
		await tick();
		document.querySelector<HTMLElement>('.antre input')?.focus();
	}
	function lepas(a: Antre) {
		URL.revokeObjectURL(a.url);
		antre = antre.filter((x) => x.url !== a.url);
	}

	async function kecilkan(file: File): Promise<Blob> {
		const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
		const skala = Math.min(1, maksSisi / Math.max(gambar.width, gambar.height));
		const kanvas = document.createElement('canvas');
		kanvas.width = Math.round(gambar.width * skala);
		kanvas.height = Math.round(gambar.height * skala);
		const c = kanvas.getContext('2d')!;
		c.fillStyle = '#fff';
		c.fillRect(0, 0, kanvas.width, kanvas.height);
		c.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
		gambar.close();
		return new Promise((ok, no) => kanvas.toBlob((b) => (b ? ok(b) : no(new Error('kanvas'))), 'image/jpeg', 0.85));
	}

	/** '' bila berhasil, selain itu alasan gagal. */
	async function kirimSatu(a: Antre): Promise<string> {
		let isi: Blob;
		try {
			isi = await kecilkan(a.file);
		} catch {
			if (!jenis.split(',').includes(a.file.type)) return 'Jenis berkas ini tidak dapat dibaca. Pakai foto JPG, PNG, atau WebP.';
			isi = a.file;
		}
		if (isi.size > maksUkuran) return 'Foto masih lebih dari 4 MB. Pilih foto yang lebih kecil.';
		const badan = new FormData();
		badan.append('foto', isi, isi === a.file ? a.file.name : 'foto.jpg');
		badan.append('alt', a.alt);
		try {
			const jawab = await fetch('?/foto', { method: 'POST', body: badan, headers: { accept: 'application/json', 'x-sveltekit-action': 'true' } });
			const hasil = deserialize<ActionResult & Record<string, unknown>, ActionResult & Record<string, unknown>>(await jawab.text());
			if (hasil.type === 'success') return '';
			if (hasil.type === 'failure') return Object.values(hasil.data?.errors ?? {})[0] || hasil.data?.message || 'Foto ditolak server.';
			if (hasil.type === 'redirect') return 'Waktu masuk Anda sudah habis. Masuk lagi di tab baru, lalu coba lagi.';
			return 'Server sedang bermasalah. Coba lagi sebentar lagi.';
		} catch {
			return 'Kiriman terputus. Periksa sinyal, lalu coba lagi.';
		}
	}

	async function unggah(e: SubmitEvent) {
		e.preventDefault();
		if (sibuk) return;
		sibuk = true;
		const giliran = [...antre];
		jumlah = giliran.length;
		ke = 0;
		let masuk = 0;
		for (const a of giliran) {
			ke++;
			a.status = 'kirim';
			a.galat = await kirimSatu(a);
			a.status = a.galat ? 'gagal' : 'siap';
			if (!a.galat) {
				masuk++;
				lepas(a);
			}
		}
		if (masuk) await refreshAll();
		berhasil = !antre.length;
		kabar = berhasil ? `${masuk} foto tersimpan.` : `${masuk} foto tersimpan, ${antre.length} belum. Lihat alasannya di bawah tiap foto, lalu coba lagi.`;
		sibuk = false;
		await tick();
		kotak?.focus();
	}
</script>

{#if kabar}<p class={['pesan', berhasil ? 'baik' : 'salah']} role="status" tabindex="-1" bind:this={kotak}>{kabar}</p>{/if}

{#if siap}
	<form class="susun" method="POST" action="?/foto" enctype="multipart/form-data" onsubmit={unggah}>
		<div class="isian">
			<label for="foto">Tambah foto</label>
			<small id="foto-hint">Boleh memilih beberapa sekaligus. Foto besar dikecilkan otomatis sebelum dikirim.</small>
			<input id="foto" type="file" accept={jenis} multiple onchange={pilih} disabled={sibuk} aria-describedby="foto-hint" />
		</div>
		{#if antre.length}
			<ul class="antre">
				{#each antre as a, i (a.url)}
					<li>
						<img src={a.url} alt="Pratinjau {a.file.name}" />
						<div class="isian">
							<label for="alt-baru-{i}">Keterangan foto {i + 1}</label>
							<input id="alt-baru-{i}" bind:value={a.alt} maxlength="200" required disabled={sibuk} placeholder="Contoh: pekerja memasang besi kolom" aria-invalid={a.galat ? 'true' : undefined} aria-describedby={a.galat ? `alt-baru-${i}-galat` : undefined} />
							{#if a.galat}<p class="galat" id="alt-baru-{i}-galat">{a.galat}</p>{/if}
							{#if a.status === 'kirim'}<p class="kirim">Mengunggah…</p>
							{:else}<button type="button" class="urung" disabled={sibuk} onclick={() => { lepas(a); kabar = ''; }}>Tidak jadi<span class="hanya-pembaca"> foto {i + 1}</span></button>{/if}
						</div>
					</li>
				{/each}
			</ul>
			{#if sibuk}<progress max={jumlah} value={ke - 1} aria-label="Kemajuan unggah foto"></progress>{/if}
			<button class="tombol" disabled={sibuk} data-sibuk={sibuk || undefined}><span aria-live="polite">{sibuk ? `Mengunggah ${ke} dari ${jumlah}…` : `Unggah ${antre.length} foto`}</span></button>
		{/if}
	</form>
{:else}
	<form class="susun" method="POST" action="?/foto" enctype="multipart/form-data">
		<div class="isian">
			<label for="foto">Tambah foto</label>
			<small id="foto-hint">JPG, PNG, atau WebP. Semua foto dalam satu kiriman paling besar 4 MB.</small>
			<input id="foto" name="foto" type="file" accept={jenis} multiple required aria-describedby="foto-hint" />
		</div>
		<div class="isian"><label for="alt-baru">Keterangan foto</label><input id="alt-baru" name="alt" maxlength="200" required /></div>
		<button class="tombol">Unggah foto</button>
	</form>
{/if}

<style>
	form > .tombol { justify-self: start; }
	.antre { display: grid; gap: 0.8rem; }
	.antre li { display: grid; grid-template-columns: 6rem 1fr; gap: 0.9rem; padding-top: 0.8rem; border-top: 1px solid var(--garis); }
	.antre img { width: 6rem; height: 6rem; object-fit: cover; border-radius: 2px; background: var(--beton-2); }
	.urung { justify-self: start; min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--galat); font-weight: 600; text-decoration: underline; text-underline-offset: 0.2em; }
	.kirim { font-weight: 600; }
	progress { width: 100%; height: 0.8rem; accent-color: var(--bata); }
</style>
