<script lang="ts">
	import { kelompokRekening, waLink } from '#lib/format.ts';
	import { bahasa, latin, rupiah, t } from '#lib/terjemah.ts';
	import type { DonationPackage, PublicDonation, Quote } from '#lib/types.ts';
	import Bagikan from './Bagikan.svelte';
	import Kutipan from './Kutipan.svelte';

	let { donation, packages, hadith, gagal = false }: { donation: PublicDonation; packages: DonationPackage[]; hadith: Quote; gagal?: boolean } = $props();

	const kontak = $derived(donation.contacts.filter((c) => waLink(c.phone)));
	const harga = (p: DonationPackage) => latin(rupiah(p.price) + (p.unit ? ` / ${p.unit}` : ''));
	/** Panitia membaca pesan dalam bahasa Indonesia, donatur dalam bahasanya sendiri: kirim keduanya. */
	const pesan = $derived([...new Set([t(donation.confirmMessage), donation.confirmMessage])].join('\n\n'));
	const pesanPaket = (p: DonationPackage) => `${pesan} Paket: ${p.name} (${harga(p)}).`.trim();

	let salin = $state<'' | 'ya' | 'gagal'>('');
	let nomor: HTMLElement | undefined = $state();
	async function salinNomor() {
		salin = '';
		try {
			await navigator.clipboard.writeText(donation.accountNumber.replace(/\D/g, ''));
			salin = 'ya';
		} catch {
			// Papan klip ditolak: pilihkan nomornya supaya tinggal ditekan "Salin".
			if (nomor) getSelection()?.selectAllChildren(nomor);
			salin = 'gagal';
		}
	}
</script>

{#snippet kitabisa()}
	{#if donation.kitabisa.length}
		<div class="blok">
			<h3>Kitabisa</h3>
			<ul class="tautan">
				{#each donation.kitabisa as k, i (i)}<li><a class={["tombol", { garis: donation.accountNumber }]} href={k.url} data-lacak="donasi" data-konten="kitabisa: {k.label}" target="_blank" rel="noopener noreferrer">{k.label}</a></li>{/each}
			</ul>
			<p class="kecil redup">{t('Tombol membuka halaman Kitabisa.')}</p>
		</div>
	{/if}
{/snippet}

<section class="bagian donasi" id="donasi">
	<div class="lebar tata">
		<div class="ajakan">
			<h2>{t('Salurkan donasi Bapak/Ibu')}</h2>
			<Kutipan quote={hadith} />
		</div>

		<div class="cara" id="cara-donasi">
			<!-- Selama rekening belum terverifikasi, Kitabisa adalah jalan yang bisa dipakai: tampilkan lebih dulu. -->
			{#if bahasa() !== 'id'}
				<div class="blok">
					<h3>{t('Donasi dari luar Indonesia')}</h3>
					<p>{t('Kitabisa dan QRIS dibuat untuk pembayaran di Indonesia dan mungkin tidak menerima bank Anda. Transfer internasional memerlukan kode BIC/SWIFT, yang belum tercantum di halaman ini.')}</p>
					<p>{kontak.length ? t('Tanyakan data transfer internasional kepada panitia sebelum mengirim uang.') : t('Jangan mengirim uang sebelum panitia memberikan data transfer internasional.')}</p>
				</div>
			{/if}
			{#if !donation.accountNumber}{@render kitabisa()}{/if}
			<div class="blok">
				<h3>{t('Transfer bank')}</h3>
				{#if donation.accountNumber}
					<p>{donation.bank}</p>
					<p class="nomor angka" ><bdi dir="ltr" bind:this={nomor}>{kelompokRekening(donation.accountNumber)}</bdi></p>
					<button type="button" class="tombol" data-lacak="donasi" data-konten="salin-rekening" onclick={salinNomor}>{salin === 'ya' ? t('Nomor tersalin') : t('Salin nomor')}</button>
					<p class="hasil" aria-live="polite">
						{#if salin === 'ya'}{t('Nomor rekening sudah disalin. Tempelkan di aplikasi bank.')}{:else if salin === 'gagal'}{t('Tidak dapat menyalin otomatis. Nomor sudah dipilih; tekan lama lalu pilih Salin.')}{/if}
					</p>
					<p class="penerima"><span>{t('Nama penerima yang harus muncul di aplikasi bank')}</span> <strong>{donation.accountName}</strong></p>
					<p class="kecil redup">{t('Bila nama yang muncul berbeda, jangan lanjutkan transfer. Percayai hanya nomor yang tercantum di halaman ini.')}</p>
				{:else}
					<p>
						{gagal ? t('Nomor rekening sedang tidak dapat dimuat.') : t('Nomor rekening belum ditampilkan di halaman ini.')}
						{#if donation.kitabisa.length && kontak.length}{t('Untuk saat ini, silakan berdonasi lewat Kitabisa atau tanyakan kepada panitia.')}
						{:else if donation.kitabisa.length}{t('Untuk saat ini, silakan berdonasi lewat Kitabisa atau tanyakan langsung kepada panitia di masjid.')}
						{:else if kontak.length}{t('Untuk saat ini, silakan tanyakan kepada panitia lewat WhatsApp.')}
						{:else}{t('Untuk saat ini, silakan tanyakan langsung kepada panitia di masjid.')}{/if}
					</p>
					<p class="kecil redup">{t('Demi keamanan, percayai hanya nomor rekening yang tercantum di halaman ini, bukan dari pesan berantai.')}</p>
				{/if}
			</div>

			{#if donation.qris}
				<div class="blok">
					<h3>QRIS</h3>
					<img class="qris" src={donation.qris.src} width={donation.qris.width} height={donation.qris.height} loading="lazy" alt={donation.qris.alt || `QRIS ${donation.accountName}`} />
					<p class="kecil redup">{t('Pindai dengan aplikasi bank atau dompet digital, lalu cocokkan nama penerimanya. Di ponsel, simpan gambar ini dan unggah dari galeri.')}</p>
				</div>
			{/if}

			{#if donation.accountNumber}{@render kitabisa()}{/if}

			{#if kontak.length}
				<div class="blok">
					<h3>{t('Konfirmasi donasi')}</h3>
					<p>{t('Setelah berdonasi, kabari panitia supaya donasi tercatat dengan benar.')}</p>
					<ul class="tautan">
						{#each kontak as c, i (i)}
							<li>
								<a class="tombol garis" href={waLink(c.phone, pesan)} data-lacak="donasi" data-konten="konfirmasi-whatsapp" target="_blank" rel="noopener noreferrer">{latin(`WhatsApp ${c.name}`)}{c.role ? `, ${t(c.role)}` : ''}</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div class="blok">
				<h3>{t('Nama donatur')}</h3>
				<p>{t('Di halaman ini donatur ditulis sebagai “Hamba Allah”, kecuali Bapak/Ibu mengizinkan nama ditampilkan. Sampaikan izin itu saat konfirmasi kepada panitia.')}</p>
			</div>
		</div>

		<div class="samping">
			{#if packages.length}
				<h3>{t('Paket donasi, bila berkenan')}</h3>
				<p>{t('Paket bersifat pilihan. Jumlah berapa pun dapat disalurkan.')}</p>
				<ul class="paket">
					{#each packages as p (p.id)}
						<li>
							<p class="nama">{t(p.name)}</p>
							<p class="harga angka">{harga(p)}</p>
							{#if p.description}<p class="ket">{t(p.description)}</p>{/if}
							{#if kontak[0]}
								<a href={waLink(kontak[0].phone, pesanPaket(p))} data-lacak="donasi" data-konten="paket: {p.name}" target="_blank" rel="noopener noreferrer" aria-label={t('Konfirmasi {nama} lewat WhatsApp', { nama: t(p.name) })}>{t('Konfirmasi paket ini')}</a>
							{:else}
								<a href="#cara-donasi" data-lacak="donasi" data-konten="paket: {p.name}" aria-label={t('Cara berdonasi untuk {nama}', { nama: t(p.name) })}>{t('Cara berdonasi')}</a>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
			<div class="ajak">
				<h3>{t('Ajak yang lain')}</h3>
				<p>{t('Menyampaikan kabar ini juga sangat membantu.')}</p>
				<Bagikan title={t('Pembangunan Masjid MAAR 3')} text={t('Pembangunan Masjid MAAR 3 di Orchid Green Park. Rencana, laporan dana, dan cara berdonasi dapat dilihat di sini:')} />
			</div>
		</div>
	</div>
</section>

<style>
	.donasi { background: var(--bata); color: #fff; }
	.donasi > .lebar > :not(.cara) :global(:focus-visible) { outline-color: #fff; }
	.tata { display: grid; gap: 2.2rem clamp(2rem, 5vw, 5rem); }
	.ajakan { display: grid; gap: 1.2rem; }
	.cara { background: var(--putih); color: var(--tinta); border-top: 0.85rem solid var(--roster); padding: 0 clamp(1.1rem, 3vw, 2.2rem); }
	.blok { display: grid; gap: 0.7rem; padding-block: 1.6rem; }
	.blok + .blok { border-top: 1px solid var(--garis); }
	.nomor { font-size: clamp(1.75rem, 1.1rem + 3.4vw, 2.9rem); font-weight: 720; line-height: 1.15; font-stretch: 104%; overflow-wrap: anywhere; user-select: all; }
	.hasil:empty { display: none; }
	.hasil { font-weight: 600; }
	.penerima span { display: block; color: var(--tinta-2); font-size: 0.95rem; }
	.penerima strong { font-size: 1.3rem; line-height: 1.25; }
	.qris { width: min(100%, 22rem); border: 1px solid var(--garis); }
	.tautan { display: grid; gap: 0.6rem; }
	.cara .tombol { width: 100%; }
	.samping { display: grid; gap: 0.6rem; align-content: start; }
	.paket { margin-top: 0.6rem; border-top: 1px solid rgb(255 255 255 / 0.45); }
	.paket li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.1rem 1rem; align-items: baseline; padding: 0.9rem 0 0.4rem; border-bottom: 1px solid rgb(255 255 255 / 0.45); }
	.nama, .harga { font-size: 1.15rem; font-weight: 680; }
	.ket { grid-column: 1 / -1; }
	.paket a { grid-column: 1 / -1; justify-self: start; display: inline-flex; align-items: center; min-height: 2.75rem; color: #fff; font-weight: 650; }
	.ajak { display: grid; gap: 0.6rem; margin-top: 1.8rem; }
	.ajak :global(.tombol) { justify-self: start; color: #fff; }
	.ajak :global(.tombol:hover) { background: var(--bata-tua); color: #fff; }
	@media (min-width: 62em) {
		.tata { grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); grid-template-rows: auto 1fr; }
		.cara { grid-area: 1 / 2 / span 2; align-self: start; }
	}
</style>
