<script lang="ts">
	import { untrack } from 'svelte';
	import type { ActionResult, SiteContent } from '#lib/types.ts';
	import Baris from '#lib/components/admin/Baris.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import { galatBaris } from '#lib/components/admin/isian.ts';

	let { data, form }: { data: { content: SiteContent; version: number }; form: ActionResult | null } = $props();
	const c = $derived(data.content);
	const errors = $derived(form?.errors ?? {});
	let goals = $state(untrack(() => data.content.goals.map((x) => ({ ...x }))));
	let faq = $state(untrack(() => data.content.faq.map((x) => ({ ...x }))));

	const bagian = [
		['pembuka', 'Pembuka'], ['kebutuhan', 'Kebutuhan'], ['tujuan', 'Tujuan'], ['kutipan', 'Ayat dan hadits'], ['batu', 'Peletakan batu pertama'],
		['profil', 'Profil dan legalitas'], ['laporan', 'Pelaporan'], ['tanya', 'Tanya jawab'], ['lokasi', 'Lokasi']
	];
</script>

<svelte:head><title>Isi halaman | Admin Masjid MAAR 3</title></svelte:head>

<div class="kepala">
	<h1>Isi halaman</h1>
	<p>Tulisan di halaman warga. Angka dana tidak diatur di sini, karena dihitung dari Donasi, Pengeluaran, dan Anggaran (RAB).</p>
</div>
<nav aria-label="Bagian di halaman ini">
	{#each bagian as [id, judul] (id)}<a href="#{id}">{judul}</a>{/each}
</nav>

<div class="sempit susun">
	<Pesan {form} />
	<Formulir action="?/simpan" tombol="Simpan isi halaman" class="susun" lengket>
		<input type="hidden" name="version" value={data.version} />

		<section class="kartu susun" id="pembuka">
			<h2>Pembuka</h2>
			<Isian name="notice" label="Pengumuman" hint="Tampil paling atas. Kosongkan bila tidak ada." value={c.notice} rows={2} maxlength={200} error={errors.notice} />
			<Isian name="heroTitle" label="Judul utama" value={c.heroTitle} maxlength={120} required error={errors.heroTitle} />
			<Isian name="heroLead" label="Kalimat pembuka" value={c.heroLead} rows={3} maxlength={400} required error={errors.heroLead} />
		</section>

		<section class="kartu susun" id="kebutuhan">
			<h2>Kebutuhan</h2>
			<Isian name="need" label="Mengapa perlu dibangun" hint="Beri satu baris kosong untuk memulai paragraf baru." value={c.need} rows={8} maxlength={5000} required error={errors.need} />
			<div class="tiga">
				<Isian name="capacityNow" type="number" inputmode="numeric" label="Daya tampung sekarang" value={c.capacityNow} min={1} required error={errors.capacityNow} />
				<Isian name="capacityNew" type="number" inputmode="numeric" label="Daya tampung nanti" value={c.capacityNew} min={1} required error={errors.capacityNew} />
				<Isian name="families" type="number" inputmode="numeric" label="Jumlah keluarga" value={c.families} min={1} required error={errors.families} />
			</div>
		</section>

		<section class="kartu susun" id="tujuan">
			<h2>Tujuan</h2>
			<Baris bind:rows={goals} kosong={() => ({ title: '', body: '' })} sebutan="tujuan">
				{#snippet isi(g, i)}
					<Isian name="goalTitle" id="goalTitle-{i + 1}" label="Judul tujuan {i + 1}" bind:value={g.title} maxlength={200} polos error={galatBaris(errors, 'goalTitle', i)} />
					<Isian name="goalBody" id="goalBody-{i + 1}" label="Penjelasan" bind:value={g.body} rows={3} maxlength={1500} polos error={galatBaris(errors, 'goalBody', i)} />
				{/snippet}
			</Baris>
		</section>

		<section class="kartu susun" id="kutipan">
			<h2>Ayat dan hadits</h2>
			<p class="pesan">Cocokkan teks dan sumbernya dengan mushaf atau kitab, dan minta ustadz memeriksanya sebelum disimpan.</p>
			<Isian name="verseText" label="Teks ayat" value={c.verse.text} rows={3} maxlength={600} required error={errors.verseText} />
			<Isian name="verseSource" label="Sumber ayat" value={c.verse.source} maxlength={200} required error={errors.verseSource} />
			<Isian name="hadithBuildText" label="Hadits membangun masjid" value={c.hadithBuild.text} rows={3} maxlength={600} required error={errors.hadithBuildText} />
			<Isian name="hadithBuildSource" label="Sumber hadits membangun masjid" value={c.hadithBuild.source} maxlength={200} required error={errors.hadithBuildSource} />
			<Isian name="hadithTrustText" label="Hadits amanah" value={c.hadithTrust.text} rows={3} maxlength={600} required error={errors.hadithTrustText} />
			<Isian name="hadithTrustSource" label="Sumber hadits amanah" value={c.hadithTrust.source} maxlength={200} required error={errors.hadithTrustSource} />
		</section>

		<section class="kartu susun" id="batu">
			<h2>Peletakan batu pertama</h2>
			<Isian name="groundbreakingPlan" label="Rencana" value={c.groundbreakingPlan} maxlength={120} error={errors.groundbreakingPlan} />
			<Isian name="groundbreakingActual" label="Tanggal pelaksanaan" hint="Isi hanya bila sudah terjadi. Selama kosong, halaman warga menyebutnya rencana." value={c.groundbreakingActual} maxlength={120} error={errors.groundbreakingActual} />
		</section>

		<section class="kartu susun" id="profil">
			<h2>Profil dan legalitas</h2>
			<Isian name="profile" label="Profil masjid" hint="Beri satu baris kosong untuk memulai paragraf baru." value={c.profile} rows={8} maxlength={5000} required error={errors.profile} />
			<Isian name="legal" label="Legalitas" hint="Satu baris satu butir." value={c.legal.join('\n')} rows={6} error={errors.legal} />
			<Isian name="activities" label="Kegiatan masjid" hint="Satu baris satu butir." value={c.activities.join('\n')} rows={6} error={errors.activities} />
		</section>

		<section class="kartu susun" id="laporan">
			<h2>Pelaporan</h2>
			<Isian name="reporting" label="Cara pelaporan" hint="Satu baris satu butir." value={c.reporting.join('\n')} rows={4} error={errors.reporting} />
			<Isian name="reportUrl" type="url" inputmode="url" label="Tautan laporan lain" hint="Laporan daring milik panitia, diawali https://" value={c.reportUrl} maxlength={500} error={errors.reportUrl} />
		</section>

		<section class="kartu susun" id="tanya">
			<h2>Tanya jawab</h2>
			<Baris bind:rows={faq} kosong={() => ({ q: '', a: '' })} sebutan="pertanyaan">
				{#snippet isi(f, i)}
					<Isian name="faqQ" id="faqQ-{i + 1}" label="Pertanyaan {i + 1}" bind:value={f.q} maxlength={200} polos error={galatBaris(errors, 'faqQ', i)} />
					<Isian name="faqA" id="faqA-{i + 1}" label="Jawaban" bind:value={f.a} rows={3} maxlength={1500} polos error={galatBaris(errors, 'faqA', i)} />
				{/snippet}
			</Baris>
		</section>

		<section class="kartu susun" id="lokasi">
			<h2>Lokasi</h2>
			<Isian name="address" label="Alamat" value={c.address} rows={2} maxlength={300} required error={errors.address} />
			<Isian name="mapsUrl" type="url" inputmode="url" label="Tautan peta" hint="Dari Google Maps, diawali https://" value={c.mapsUrl} maxlength={500} error={errors.mapsUrl} />
		</section>
	</Formulir>
</div>

<style>
	nav { display: flex; flex-wrap: wrap; gap: 0 1.1rem; margin-bottom: 1rem; }
	nav a { display: inline-flex; align-items: center; min-height: 2.75rem; }
	section { scroll-margin-top: 4.5rem; }
	.tiga { display: grid; gap: 1.15rem; }
	@media (min-width: 640px) { .tiga { grid-template-columns: repeat(3, 1fr); align-items: end; } }
</style>
