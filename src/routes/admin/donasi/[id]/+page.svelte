<script lang="ts">
	import { untrack } from 'svelte';
	import type { ActionResult, Donation } from '#lib/types.ts';
	import { channelLabel, rupiah, tanggal } from '#lib/format.ts';
	import Batal from '#lib/components/admin/Batal.svelte';
	import Centang from '#lib/components/admin/Centang.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Opsi from '#lib/components/admin/Opsi.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Pilih from '#lib/components/admin/Pilih.svelte';
	import PilihDonatur from '#lib/components/admin/PilihDonatur.svelte';
	import Uang from '#lib/components/admin/Uang.svelte';

	interface Data {
		isNew: boolean;
		donation: Donation;
		donors: { id: string; name: string; publicLabel: string }[];
		packages: { id: number; name: string }[];
		openingAsOf: string;
		today: string;
	}
	let { data, form }: { data: Data; form: ActionResult | null } = $props();
	const d = $derived(data.donation);
	const errors = $derived(form?.errors ?? {});

	let isi = $state(untrack(() => ({
		tanggal: data.donation.receivedOn, jumlah: data.donation.amount, cara: data.donation.channel as string,
		donorId: data.donation.donorId ?? '', namaBaru: '', sembunyi: data.donation.hideName
	})));
	const donatur = $derived(data.donors.find((x) => x.id === isi.donorId));
	const termasukSaldoAwal = $derived(!!isi.tanggal && isi.tanggal <= data.openingAsOf);
</script>

<svelte:head><title>{data.isNew ? 'Catat donasi' : 'Ubah donasi'} | Admin Masjid MAAR 3</title></svelte:head>

<div class="sempit susun">
	<div>
		<a class="kembali" href="/admin/donasi">Kembali ke Donasi</a>
		<h1>{data.isNew ? 'Catat donasi' : `Donasi ${rupiah(d.amount)}`}</h1>
		{#if !data.isNew}<p class="ket">Terakhir diubah oleh {d.updatedBy}.</p>{/if}
	</div>
	<Pesan {form} />
	{#if d.voidedAt}
		<div class="pesan salah"><p><strong>Donasi ini dibatalkan dan tidak dihitung.</strong> Alasan: {d.voidReason}</p></div>
	{/if}

	{#if !d.voidedAt}
	<Formulir action="?/simpan" tombol="Simpan donasi" class="kartu susun">
		<input type="hidden" name="id" value={d.id} />
		<input type="hidden" name="version" value={d.version} />

		<div class="dua">
			<div class="susun rapat">
				<Isian name="receivedOn" type="date" label="Tanggal diterima" bind:value={isi.tanggal} max={data.today} required error={errors.receivedOn} />
				{#if termasukSaldoAwal && !errors.receivedOn}
					<p class="pesan" role="status">Donasi sampai {tanggal(data.openingAsOf)} sudah termasuk dalam saldo awal, jadi tidak perlu dicatat lagi.</p>
				{/if}
			</div>
			<Uang name="amount" label="Jumlah" bind:nilai={isi.jumlah} besar required error={errors.amount} />
		</div>

		<div class="susun rapat">
			<Opsi name="channel" label="Cara donasi" options={Object.entries(channelLabel).map(([value, label]) => ({ value, label }))} bind:value={isi.cara} error={errors.channel} />
			{#if isi.cara === 'kitabisa'}
				<p class="pesan" role="status">Catat jumlah yang masuk ke rekening masjid, setelah dipotong biaya Kitabisa. Bukan jumlah yang tertulis di halaman Kitabisa.</p>
			{/if}
		</div>

		<PilihDonatur donors={data.donors} bind:donorId={isi.donorId} bind:namaBaru={isi.namaBaru} {errors} />

		<!-- Tanpa nama tidak ada yang perlu disembunyikan, jadi pilihannya baru muncul setelah donatur diisi. -->
		<div class={['tampil', { anonim: !isi.donorId && !isi.namaBaru.trim() }]}>
			<Centang name="hideName" label="Sembunyikan nama untuk donasi ini" bind:checked={isi.sembunyi} error={errors.hideName}>
				Jumlah, tanggal, cara, dan paket tetap tampil di halaman warga. Hanya namanya yang menjadi Hamba Allah.
			</Centang>
			<p class="js-saja" aria-live="polite">
				{#if isi.donorId && !isi.sembunyi}
					Akan tampil sebagai: <strong>{donatur?.publicLabel ?? 'Hamba Allah'}</strong>. <a href="/admin/donatur/{isi.donorId}" target="_blank">Lihat izin donatur</a>
				{:else}
					Akan tampil sebagai: <strong>Hamba Allah</strong>{#if isi.namaBaru.trim() && !isi.sembunyi}. Nama donatur baru belum tampil sampai izinnya dicatat di halaman Donatur.{/if}
				{/if}
			</p>
		</div>

		<Pilih name="packageId" label="Paket" value={d.packageId ? String(d.packageId) : ''} options={[{ value: '', label: 'Tanpa paket' }, ...data.packages.map((p) => ({ value: String(p.id), label: p.name }))]} error={errors.packageId} />
		<Isian name="reference" label="Nomor referensi" hint="Dari mutasi bank atau bukti transfer. Hanya untuk panitia." value={d.reference} maxlength={120} error={errors.reference} />
		<Isian name="note" label="Catatan" hint="Hanya untuk panitia. Nomor telepon dan alamat ditulis di data Donatur, bukan di sini." value={d.note} rows={2} maxlength={1000} error={errors.note} />
	</Formulir>
	{:else}
		<dl class="kartu">
			<div><dt>Tanggal diterima</dt><dd>{tanggal(d.receivedOn)}</dd></div>
			<div><dt>Jumlah</dt><dd><s>{rupiah(d.amount)}</s></dd></div>
			<div><dt>Cara donasi</dt><dd>{channelLabel[d.channel]}</dd></div>
			<div><dt>Donatur</dt><dd>{d.donorName || 'Hamba Allah'}</dd></div>
			{#if d.packageName}<div><dt>Paket</dt><dd>{d.packageName}</dd></div>{/if}
			{#if d.reference}<div><dt>Nomor referensi</dt><dd>{d.reference}</dd></div>{/if}
			{#if d.note}<div><dt>Catatan</dt><dd>{d.note}</dd></div>{/if}
		</dl>
	{/if}

	{#if !data.isNew}<Batal sebutan="donasi" catatan={d} error={errors.voidReason} />{/if}
</div>

<style>
	.ket { color: var(--tinta-2); overflow-wrap: anywhere; }
	.tampil { display: grid; gap: 0.5rem; padding: 0.5rem 0.9rem 0.9rem; border-left: 3px solid var(--roster); background: var(--beton); }
	.tampil p { padding-left: 2.25rem; }
	@media (scripting: enabled) {
		.anonim { padding-block: 0.7rem; }
		.anonim > :global(.centang) { display: none; }
		.anonim p { padding-left: 0; }
	}
</style>
