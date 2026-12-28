<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import type { ActionResult, DonationSettings } from '#lib/types.ts';
	import { kelompokRekening, tanggal } from '#lib/format.ts';
	import Baris from '#lib/components/admin/Baris.svelte';
	import Centang from '#lib/components/admin/Centang.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Pilih from '#lib/components/admin/Pilih.svelte';
	import Uang from '#lib/components/admin/Uang.svelte';
	import { galatBaris } from '#lib/components/admin/isian.ts';

	interface Data { donation: DonationSettings; version: number; qrisPreview: string | null }
	let { data, form }: { data: Data; form: ActionResult | null } = $props();
	const d = $derived(data.donation);
	const errors = $derived(form?.errors ?? {});
	const cocok = 'Saya sudah mencocokkan nomor, nama pemilik, dan QRIS dengan buku rekening';

	const salin = () => ({
		bank: data.donation.bank, pemilik: data.donation.accountName, nomor: kelompokRekening(data.donation.accountNumber), sah: data.donation.accountVerified,
		kitabisa: data.donation.kitabisa.map((k) => ({ label: k.label, url: k.url, aktif: k.active ? 'ya' : 'tidak' })),
		kontak: data.donation.contacts.map((k) => ({ ...k })),
		sampai: data.donation.opening.asOf
	});
	let ketikan = $state(untrack(salin));
	const digit = (s: string) => s.replace(/\D/g, '');
	const rekeningBerubah = $derived(ketikan.bank !== d.bank || ketikan.pemilik !== d.accountName || digit(ketikan.nomor) !== d.accountNumber);
	let dilepas = $state(false);
	/** Data rekening yang diketik ulang harus dicocokkan lagi, jadi centangnya dilepas. */
	function rekeningDiketik() {
		if (ketikan.sah) dilepas = true;
		ketikan.sah = false;
	}
	/** Simpan QRIS juga dapat mengubah status verifikasi; samakan tanpa menimpa isian lain yang belum disimpan. */
	$effect(() => {
		void data.version;
		untrack(() => { ketikan.sah = d.accountVerified && !rekeningBerubah; });
	});

	let gambar = $state('');
	let galatGambar = $state('');
	let sahQris = $state(false);
	let berkas = $state<HTMLInputElement>();
	function pilihQris(e: Event & { currentTarget: HTMLInputElement }) {
		URL.revokeObjectURL(gambar);
		const f = e.currentTarget.files?.[0];
		galatGambar = f && f.size > 4 * 1024 * 1024 ? 'Gambar lebih dari 4 MB. Pakai tangkapan layar atau gambar yang lebih kecil.' : '';
		gambar = f && !galatGambar ? URL.createObjectURL(f) : '';
		if (galatGambar) e.currentTarget.value = '';
		sahQris = false;
	}
	onDestroy(() => { if (gambar) URL.revokeObjectURL(gambar); });
</script>

<svelte:head><title>Rekening & kontak | Admin Masjid MAAR 3</title></svelte:head>

<div class="sempit susun">
	<div class="kepala"><h1>Rekening & kontak</h1></div>
	<Pesan {form} />

	<Formulir action="?/simpan" tombol="Simpan rekening & kontak" class="susun" lengket sesudah={() => { ketikan = salin(); dilepas = false; }}>
		<input type="hidden" name="version" value={data.version} />

		<section class="kartu susun">
			<header><h2>Rekening donasi</h2><span class={['lencana', d.accountVerified ? 'baik' : 'tunda']}>{d.accountVerified ? 'Tampil di halaman warga' : 'Belum tampil di halaman warga'}</span></header>
			<div class="pesan salah">
				<p><strong>Salah satu angka berarti donasi warga masuk ke rekening orang lain.</strong> Buka buku rekening, lalu cocokkan angka demi angka. Jangan menyalin dari pesan WhatsApp.</p>
				<p>Setiap perubahan rekening atau QRIS dikirim ke email semua admin.</p>
			</div>
			<Isian name="bank" label="Bank" bind:value={ketikan.bank} oninput={rekeningDiketik} maxlength={80} required error={errors.bank} />
			<Isian name="accountName" label="Nama pemilik rekening" hint="Persis seperti di buku rekening." bind:value={ketikan.pemilik} oninput={rekeningDiketik} maxlength={80} required error={errors.accountName} />
			<Isian name="accountNumber" label="Nomor rekening" inputmode="numeric" bind:value={ketikan.nomor} oninput={rekeningDiketik} maxlength={30} error={errors.accountNumber} />
			{#if digit(ketikan.nomor)}
				<p class="periksa js-saja">Bacakan dan cocokkan: <strong>{kelompokRekening(digit(ketikan.nomor))}</strong> <span>{digit(ketikan.nomor).length} angka</span></p>
			{/if}
			<div class="verifikasi">
				<Centang name="accountVerified" label={cocok} bind:checked={ketikan.sah} error={errors.accountVerified}>
					Selama belum dicentang, nomor rekening dan QRIS tidak tampil di halaman warga.
				</Centang>
				<p class="lepas" role="status">{#if dilepas && !ketikan.sah}Centang dilepas karena data rekening berubah. Cocokkan lagi dengan buku rekening, lalu centang.{/if}</p>
			</div>
			<p>Gambar QRIS diganti <a href="#qris">di bagian bawah halaman ini</a>.</p>
		</section>

		<section class="kartu susun">
			<h2>Kitabisa</h2>
			<Baris bind:rows={ketikan.kitabisa} kosong={() => ({ label: '', url: '', aktif: 'ya' })} sebutan="tautan">
				{#snippet isi(k, i)}
					<Isian name="kitabisaLabel" id="kitabisaLabel-{i + 1}" label="Nama galang dana {i + 1}" bind:value={k.label} maxlength={80} polos error={galatBaris(errors, 'kitabisaLabel', i)} />
					<Isian name="kitabisaUrl" id="kitabisaUrl-{i + 1}" type="url" inputmode="url" label="Tautan" bind:value={k.url} maxlength={300} polos error={galatBaris(errors, 'kitabisaUrl', i)} />
					<Pilih name="kitabisaActive" id="kitabisaActive-{i + 1}" label="Di halaman warga" bind:value={k.aktif} options={[{ value: 'ya', label: 'Ditampilkan' }, { value: 'tidak', label: 'Tidak ditampilkan' }]} />
				{/snippet}
			</Baris>
		</section>

		<section class="kartu susun">
			<h2>Kontak panitia</h2>
			<p class="pesan">Nama dan nomor di sini tampil untuk umum dan dapat dilihat siapa pun di internet. Minta izin orangnya lebih dulu.</p>
			<Baris bind:rows={ketikan.kontak} kosong={() => ({ name: '', role: '', phone: '' })} sebutan="kontak">
				{#snippet isi(k, i)}
					<div class="dua">
						<Isian name="contactName" id="contactName-{i + 1}" label="Nama kontak {i + 1}" bind:value={k.name} maxlength={80} polos error={galatBaris(errors, 'contactName', i)} />
						<Isian name="contactRole" id="contactRole-{i + 1}" label="Tugas" bind:value={k.role} maxlength={80} polos error={galatBaris(errors, 'contactRole', i)} />
					</div>
					<Isian name="contactPhone" id="contactPhone-{i + 1}" type="tel" inputmode="tel" label="Nomor WhatsApp" bind:value={k.phone} maxlength={30} polos error={galatBaris(errors, 'contactPhone', i)} />
				{/snippet}
			</Baris>
			<Isian name="confirmMessage" label="Pesan konfirmasi" hint="Sudah terisi saat warga membuka WhatsApp dari halaman donasi." value={d.confirmMessage} rows={3} maxlength={300} error={errors.confirmMessage} />
		</section>

		<section class="kartu susun">
			<h2>Saldo awal</h2>
			<div class="pesan">
				<p>Saldo awal adalah semua donasi yang diterima sampai tanggal di bawah, dijadikan satu angka. Angka ini langsung menambah dana terkumpul dan saldo di halaman warga.</p>
				<p>Donasi sampai tanggal itu tidak perlu dicatat satu per satu, supaya tidak terhitung dua kali. Catat mulai hari sesudahnya.</p>
			</div>
			<div class="dua">
				<Uang name="openingAmount" label="Jumlah saldo awal" nilai={d.opening.amount} nol required error={errors.openingAmount} />
				<Isian name="openingAsOf" type="date" label="Sampai tanggal" bind:value={ketikan.sampai} required error={errors.openingAsOf} />
			</div>
			{#if ketikan.sampai !== d.opening.asOf}
				<p class="pesan" role="status">Tanggal berubah dari {tanggal(d.opening.asOf)}. Pastikan jumlahnya juga sesuai dengan tanggal yang baru.</p>
			{/if}
			<Isian name="openingSource" label="Sumber" hint="Dokumen asal angka ini." value={d.opening.source} maxlength={200} required error={errors.openingSource} />
		</section>
	</Formulir>

	<section class="kartu susun" id="qris">
		<h2>QRIS</h2>
		{#if data.qrisPreview}
			<figure>
				<img src={data.qrisPreview} alt="QRIS yang tersimpan" />
				<figcaption>QRIS yang tersimpan. {d.accountVerified ? 'Tampil di halaman warga.' : 'Belum tampil, karena rekening belum dicocokkan.'}</figcaption>
			</figure>
		{:else}<p>Belum ada QRIS. Warga tetap dapat berdonasi lewat transfer dan Kitabisa.</p>{/if}
		{#if rekeningBerubah}<p class="pesan">Ada perubahan rekening di atas yang belum disimpan. Simpan dulu, baru ganti QRIS.</p>{/if}
		<Formulir action="?/qris" enctype="multipart/form-data" tombol={data.qrisPreview ? 'Ganti QRIS' : 'Simpan QRIS'} sibuk="Mengunggah…" class="susun" sesudah={() => { gambar = ''; sahQris = false; if (berkas) berkas.value = ''; }}>
			<input type="hidden" name="version" value={data.version} />
			<div class="isian">
				<label for="qris-berkas">Gambar QRIS {data.qrisPreview ? 'baru' : ''}</label>
				<small id="qris-hint">JPG, PNG, atau WebP, paling besar 4 MB. Pindai dulu dengan aplikasi bank Anda dan pastikan nama penerimanya benar.</small>
				<input id="qris-berkas" name="qris" type="file" bind:this={berkas} accept="image/jpeg,image/png,image/webp" required onchange={pilihQris} aria-invalid={errors.qris || galatGambar ? 'true' : undefined} aria-describedby="qris-hint qris-galat" />
				<p class="galat" id="qris-galat" role="alert">{galatGambar || errors.qris || ''}</p>
			</div>
			{#if gambar}<figure><img src={gambar} alt="Pratinjau QRIS yang dipilih" /><figcaption>Pratinjau, belum tersimpan.</figcaption></figure>{/if}
			<Centang name="accountVerified" id="qris-cocok" label={cocok} bind:checked={sahQris}>
				Bila tidak dicentang, QRIS tersimpan tetapi nomor rekening dan QRIS disembunyikan dari halaman warga.
			</Centang>
		</Formulir>
		{#if data.qrisPreview}
			<details class="bahaya">
				<summary>Hapus QRIS</summary>
				<Formulir action="?/hapusQris" tombol="Ya, hapus QRIS" sibuk="Menghapus…" gaya="bahaya" class="susun hapus-qris">
					<input type="hidden" name="version" value={data.version} />
					<p>QRIS hilang dari halaman warga. Karena data rekening berubah, nomor rekening perlu dicocokkan lagi.</p>
					<Centang name="accountVerified" id="hapus-cocok" label="Saya sudah mencocokkan nomor dan nama pemilik dengan buku rekening">
						Bila tidak dicentang, nomor rekening ikut disembunyikan dari halaman warga.
					</Centang>
				</Formulir>
			</details>
		{/if}
	</section>
</div>

<style>
	.kepala { margin-bottom: 0; }
	header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem 1rem; }
	.pesan p + p { margin-top: 0.4rem; }
	.periksa { padding: 0.7rem 0.9rem; border-left: 3px solid var(--roster); background: var(--beton); }
	.periksa strong { display: block; font-size: 1.6rem; line-height: 1.3; font-variant-numeric: tabular-nums; letter-spacing: 0.03em; }
	.periksa span { color: var(--tinta-2); }
	.verifikasi { padding: 0.5rem 0.9rem 0.8rem; border: 2px solid var(--roster); border-radius: var(--radius); }
	.lepas:not(:empty) { margin-top: 0.5rem; padding-left: 2.25rem; color: var(--tunda); font-weight: 600; }
	.lepas:empty, #qris-galat:empty { display: none; }
	:global(.hapus-qris) { padding: 0.2rem 0 0.8rem; }
	#qris { scroll-margin-top: 4.5rem; }
	figure { display: grid; gap: 0.4rem; justify-items: start; }
	figure img { width: 14rem; border: 1px solid var(--garis); background: #fff; }
	figcaption { font-size: 0.94em; color: var(--tinta-2); }
</style>
