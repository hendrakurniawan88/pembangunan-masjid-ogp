<script lang="ts">
	import { untrack } from 'svelte';
	import type { ActionResult, Donation, Donor } from '#lib/types.ts';
	import { channelLabel, rupiah, tanggalRingkas } from '#lib/format.ts';
	import Centang from '#lib/components/admin/Centang.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Hapus from '#lib/components/admin/Hapus.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Tabel from '#lib/components/admin/Tabel.svelte';

	let { data, form }: { data: { isNew: boolean; donor: Donor; donations: Donation[] }; form: ActionResult | null } = $props();
	const d = $derived(data.donor);
	const errors = $derived(form?.errors ?? {});
	let isi = $state(untrack(() => ({ nama: data.donor.name, tampil: data.donor.publicName, izin: data.donor.consentPublic })));
	const sebagai = $derived(isi.izin ? isi.tampil.trim() || isi.nama.trim() || 'nama donatur' : 'Hamba Allah');
</script>

<svelte:head><title>{data.isNew ? 'Tambah donatur' : d.name} | Admin Masjid MAAR 3</title></svelte:head>

<div class="sempit susun">
	<div>
		<a class="kembali" href="/admin/donatur">Kembali ke Donatur</a>
		<h1>{data.isNew ? 'Tambah donatur' : d.name}</h1>
	</div>
	<Pesan {form} />

	<Formulir action="?/simpan" tombol="Simpan donatur" class="susun">
		<input type="hidden" name="version" value={d.version} />
		<section class="kartu susun">
			<Isian name="name" label="Nama" hint="Untuk pencatatan panitia." bind:value={isi.nama} maxlength={120} required error={errors.name} />
		</section>

		<section class="kartu susun">
			<h2>Nama di halaman warga</h2>
			<Centang name="consentPublic" label="Donatur sudah mengizinkan namanya tampil untuk umum" bind:checked={isi.izin} error={errors.consentPublic}>
				<p>Yang tampil: nama donatur di samping tanggal, jumlah, cara, dan paket setiap donasinya. Siapa pun di internet dapat melihatnya, termasuk donasi yang sudah lalu.</p>
				<p>Jangan centang bila belum bertanya langsung. Tanpa izin, namanya tampil sebagai Hamba Allah.</p>
			</Centang>
			<Isian name="consentNote" label="Kapan dan bagaimana izin diberikan" hint="Wajib bila izin dicentang. Contoh: WA 3 Januari 2027." value={d.consentNote} maxlength={200} required={isi.izin} error={errors.consentNote} />
			<Isian name="publicName" label="Nama yang ditampilkan" hint="Kosongkan bila sama dengan nama di atas. Contoh: Keluarga Bapak Ahmad." bind:value={isi.tampil} maxlength={120} error={errors.publicName} />
			<p class="js-saja lihat" aria-live="polite">Akan tampil sebagai: <strong>{sebagai}</strong></p>
		</section>

		<section class="kartu susun">
			<div><h2>Kontak</h2><p class="ket">Hanya untuk panitia, tidak pernah tampil di halaman warga.</p></div>
			<div class="dua">
				<Isian name="phone" label="Nomor WhatsApp" type="tel" inputmode="tel" value={d.phone} maxlength={30} error={errors.phone} />
				<Isian name="email" label="Email" type="email" value={d.email} maxlength={254} error={errors.email} />
			</div>
			<Isian name="address" label="Alamat" value={d.address} rows={2} maxlength={300} error={errors.address} />
			<Isian name="note" label="Catatan" value={d.note} rows={2} maxlength={1000} error={errors.note} />
		</section>
	</Formulir>

	{#if !data.isNew}
		<section class="susun rapat daftar">
			<h2>Donasi dari donatur ini</h2>
			{#if data.donations.length}
				<p class="ket">{d.donationCount} donasi, {rupiah(d.donationTotal)}, tanpa yang dibatalkan.</p>
				<Tabel kolom={['Tanggal', 'Cara', 'Paket', 'Jumlah']} kanan={['Jumlah']} rows={data.donations} batal={(x) => !!x.voidedAt}>
					{#snippet sel(x)}
						<td role="cell" class="utama"><a href="/admin/donasi/{x.id}">{tanggalRingkas(x.receivedOn)}</a> {#if x.voidedAt}<span class="lencana salah">Dibatalkan</span>{/if}</td>
						<td role="cell" class="meta awal">{channelLabel[x.channel]}</td>
						<td role="cell" class="meta">{x.packageName}</td>
						<td role="cell" class="kanan"><span class={['nominal', { masuk: !x.voidedAt }]}>+{rupiah(x.amount)}</span></td>
					{/snippet}
				</Tabel>
			{:else}<p class="ket">Belum ada donasi yang dicatat atas nama ini.</p>{/if}
		</section>

		<Hapus action="?/hapus" judul="Hapus donatur ini" tombol="Ya, hapus {d.name}" isian={{ version: d.version }}>
			<p>Nama dan kontaknya dihapus. Donasinya tetap tercatat dan tetap dihitung, tetapi tampil sebagai Hamba Allah.</p>
		</Hapus>
	{/if}
</div>

<style>
	.daftar { margin-top: 1rem; }
	.ket { color: var(--tinta-2); }
	.lihat { padding: 0.7rem 0.9rem; border-left: 3px solid var(--roster); background: var(--beton); }
</style>
