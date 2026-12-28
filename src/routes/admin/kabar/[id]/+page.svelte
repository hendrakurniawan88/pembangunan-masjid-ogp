<script lang="ts">
	import type { ActionResult, ProjectUpdate } from '#lib/types.ts';
	import Centang from '#lib/components/admin/Centang.svelte';
	import Formulir from '#lib/components/admin/Formulir.svelte';
	import Hapus from '#lib/components/admin/Hapus.svelte';
	import Isian from '#lib/components/admin/Isian.svelte';
	import Pesan from '#lib/components/admin/Pesan.svelte';
	import Pilih from '#lib/components/admin/Pilih.svelte';
	import UnggahFoto from '#lib/components/admin/UnggahFoto.svelte';

	interface Data { isNew: boolean; update: ProjectUpdate; phases: { id: number; title: string }[]; today: string }
	let { data, form }: { data: Data; form: ActionResult | null } = $props();
	const u = $derived(data.update);
	const errors = $derived(form?.errors ?? {});
</script>

<svelte:head><title>{data.isNew ? 'Tulis kabar' : u.title} | Admin Masjid MAAR 3</title></svelte:head>

<div class="sempit susun">
	<div>
		<a class="kembali" href="/admin/kabar">Kembali ke Kabar</a>
		<h1>{data.isNew ? 'Tulis kabar' : u.title}</h1>
		{#if !data.isNew}
			<p class="status">
				<span class={['lencana', u.published ? 'baik' : 'tunda']}>{u.published ? 'Terbit' : 'Draf'}</span>
				{#if u.published}<a href="/kabar/{u.slug}" target="_blank">Lihat di situs</a>
				{:else}<span>Belum terlihat oleh warga.</span>{/if}
			</p>
		{/if}
	</div>
	<Pesan {form} tersimpan={u.published ? 'Kabar tersimpan dan sudah terbit.' : 'Draf tersimpan. Tambahkan foto di bawah, lalu terbitkan.'} />

	{#key u.id}
		<Formulir action="?/simpan" tombol="Simpan kabar" class="kartu susun">
			<input type="hidden" name="version" value={u.version} />
			<Isian name="title" label="Judul" value={u.title} maxlength={120} required error={errors.title} />
			<div class="dua">
				<Isian name="date" type="date" label="Tanggal" value={u.date} max={data.today} required error={errors.date} />
				<Pilih name="phaseId" label="Tahapan" value={u.phaseId ? String(u.phaseId) : ''} options={[{ value: '', label: 'Kabar umum' }, ...data.phases.map((p) => ({ value: String(p.id), label: p.title }))]} error={errors.phaseId} />
			</div>
			<Isian name="body" label="Isi" hint="Beri satu baris kosong untuk memulai paragraf baru." value={u.body} rows={9} maxlength={10000} required error={errors.body} />
			<Centang name="published" label="Terbitkan di halaman warga" checked={u.published} error={errors.published}>
				{u.published ? 'Hapus centang lalu simpan untuk menyembunyikannya lagi.' : 'Biarkan kosong selama masih draf, misalnya bila foto belum ditambahkan.'}
			</Centang>
		</Formulir>
	{/key}

	<section class="kartu susun">
		<h2>Foto</h2>
		{#if data.isNew}
			<p>Simpan kabar ini dulu. Setelah itu foto dapat ditambahkan di sini.</p>
		{:else}
			<p class="pesan">Foto yang memperlihatkan anak-anak atau orang yang mudah dikenali perlu izin orangnya, atau izin orang tuanya untuk anak.</p>
			{#if u.photos.length}
				<ul class="foto">
					{#each u.photos as f, i (f.mediaId)}
						<li>
							<img src={f.previewUrl} alt={f.alt || `Foto ${i + 1}`} width={f.width} height={f.height} loading="lazy" />
							<div>
								<Formulir action="?/ubahFoto" tombol="Simpan keterangan" gaya="garis" class="susun rapat">
									<input type="hidden" name="mediaId" value={f.mediaId} />
									<Isian name="alt" id="alt-{f.mediaId}" label="Keterangan foto {i + 1}" value={f.alt} maxlength={200} required />
								</Formulir>
								<details>
									<summary>Hapus foto<span class="hanya-pembaca"> {i + 1}</span></summary>
									<Formulir action="?/hapusFoto" tombol="Ya, hapus foto ini" sibuk="Menghapus…" gaya="bahaya"><input type="hidden" name="mediaId" value={f.mediaId} /></Formulir>
								</details>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
			<UnggahFoto />
		{/if}
	</section>

	{#if !data.isNew}
		<Hapus action="?/hapus" judul="Hapus kabar ini" tombol="Ya, hapus kabar ini" isian={{ version: u.version }}>
			<p>Kabar dan fotonya hilang dari situs dan tidak dapat dikembalikan. Bila hanya ingin menyembunyikannya, hapus centang “Terbitkan di halaman warga” lalu simpan.</p>
		</Hapus>
	{/if}
</div>

<style>
	.status { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem 0.9rem; min-height: 2.75rem; }
	.status a { display: inline-flex; align-items: center; min-height: 2.75rem; }
	.foto { display: grid; gap: 1rem; }
	.foto li { display: grid; gap: 0.8rem; padding-bottom: 1rem; border-bottom: 1px solid var(--garis); }
	.foto img { width: 100%; max-height: 16rem; object-fit: contain; object-position: left; background: var(--beton-2); border-radius: 2px; }
	details summary { color: var(--galat); }
	@media (min-width: 640px) { .foto li { grid-template-columns: 14rem 1fr; } .foto img { height: 11rem; object-fit: cover; } }
</style>
