<script lang="ts">
	interface Gambar { file: string; w: number; h: number; teks: string }
	const utama: Gambar = { file: 'perspektif-kiri', w: 1600, h: 973, teks: 'Dari kiri depan: menara, dinding tanaman rambat, dan serambi bertiang' };
	const pandangan: Gambar[] = [
		{ file: 'perspektif-fasad', w: 1600, h: 922, teks: 'Bagian depan dari dekat: pintu utama di antara dua tangga, nama masjid di dinding roster' },
		{ file: 'perspektif-kanan', w: 1600, h: 968, teks: 'Dari kanan depan: tempat wudhu pria di bawah atap ringan' },
		{ file: 'perspektif-depan', w: 1600, h: 831, teks: 'Dari depan' },
		{ file: 'atas-kiri', w: 1600, h: 932, teks: 'Dari atas, sisi menara' },
		{ file: 'atas-kanan', w: 1600, h: 913, teks: 'Dari atas, sisi tempat wudhu pria' }
	];
	const tampak: Gambar[] = [
		{ file: 'tampak-depan', w: 1600, h: 950, teks: 'Tampak depan' },
		{ file: 'tampak-belakang', w: 1600, h: 941, teks: 'Tampak belakang' },
		{ file: 'tampak-samping-1', w: 1205, h: 1202, teks: 'Tampak samping, sisi menara' },
		{ file: 'tampak-samping-2', w: 1191, h: 1180, teks: 'Tampak samping, sisi seberang menara' }
	];
	const denah = [
		{ file: 'denah-1', h: 866, nama: 'Lantai 1', isi: ['Pintu masuk utama', 'Tangga', 'Ramp (jalur landai)', 'Area shalat pria', 'Area shalat wanita', 'Mihrab', 'Tempat wudhu pria', 'Tempat wudhu wanita', 'Gudang', 'Serambi', 'Sekat yang dapat dipindah'] },
		{ file: 'denah-2', h: 936, nama: 'Lantai 2', isi: ['Tangga', 'Area shalat pria', 'Ruang takmir/DKM', 'Menara', 'Tangki air', 'Void (ruang terbuka ke lantai bawah)', 'Atap Alderon'] }
	];
</script>

{#snippet gambar(g: Gambar, sizes: string)}
	<figure class={g.file}>
		<a href="/desain/{g.file}-1600.webp" aria-label="Perbesar gambar: {g.teks}">
			<img src="/desain/{g.file}-1600.webp" srcset="/desain/{g.file}-800.webp 800w, /desain/{g.file}-1600.webp {g.w}w" {sizes} width={g.w} height={g.h} loading="lazy" alt="Gambar rancangan. {g.teks}" />
		</a>
		<figcaption>{g.teks}</figcaption>
	</figure>
{/snippet}

<section class="bagian putih" id="desain">
	<div class="lebar">
		<div class="kepala">
			<h2>Rancangan masjid dua lantai</h2>
			<p class="pengantar">Pelat beton putih, dinding roster hitam, bata, dan tanaman rambat. Area shalat berada di kedua lantai. Ketuk gambar untuk memperbesar.</p>
		</div>
		{@render gambar(utama, '(min-width: 76em) 72rem, 100vw')}
		<div class="deret pandangan">
			{#each pandangan as g (g.file)}{@render gambar(g, '(min-width: 48em) 45vw, 80vw')}{/each}
		</div>

		<h3>Tampak dari empat sisi</h3>
		<div class="deret tampak">
			{#each tampak as g (g.file)}{@render gambar(g, '(min-width: 48em) 40vw, 80vw')}{/each}
		</div>

		{#each denah as d (d.file)}
			<div class="denah">
				<h3>Denah {d.nama.toLowerCase()}</h3>
				<div class="gulir">
					<a href="/desain/{d.file}-1600.webp" aria-label="Perbesar denah {d.nama.toLowerCase()}">
						<img src="/desain/{d.file}-1600.webp" srcset="/desain/{d.file}-800.webp 800w, /desain/{d.file}-1600.webp 1600w" sizes="(min-width: 62em) 48rem, (min-width: 40em) 100vw, 36rem" width="1600" height={d.h} loading="lazy" alt="Denah {d.nama.toLowerCase()} dengan nomor ruang; artinya ada di daftar keterangan" />
					</a>
				</div>
				<div>
					<p class="geser kecil redup">Geser denah ke samping untuk melihat seluruhnya.</p>
					<ol aria-label="Keterangan nomor pada denah {d.nama.toLowerCase()}">
						{#each d.isi as ruang, i (i)}<li><span aria-hidden="true">{i + 1}</span>{ruang}</li>{/each}
					</ol>
				</div>
			</div>
		{/each}
		<p class="kecil redup kredit">Gambar desain: Wasath Architect. Semua gambar adalah rancangan, bukan foto bangunan.</p>
	</div>
</section>

<style>
	.kepala { margin-bottom: 1.6rem; }
	figure a { display: block; }
	img { width: 100%; }
	figcaption { margin-top: 0.5rem; font-size: 0.92rem; line-height: 1.45; color: var(--tinta-2); }
	h3 { margin: clamp(2.5rem, 5vw, 4rem) 0 1.2rem; }
	/* Ponsel: deret digeser; gambar berikutnya sengaja terlihat sebagian. */
	.deret { display: flex; gap: 1rem; margin: 1.6rem calc(-1 * var(--tepi)) 0; padding-inline: var(--tepi); overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: var(--tepi); }
	.deret figure { flex: 0 0 78%; scroll-snap-align: start; }
	.tampak { align-items: end; margin-top: 0; }
	.tampak .tampak-samping-1, .tampak .tampak-samping-2 { flex-basis: 50%; }
	.kredit { margin-top: 1.4rem; }
	.gulir { overflow-x: auto; border-block: 1px solid var(--garis); padding-block: 1rem; }
	.gulir img { width: 36rem; max-width: none; }
	.geser { margin: 0.5rem 0 0; }
	ol { margin: 0.8rem 0 1rem; }
	li { display: flex; gap: 0.8rem; align-items: center; padding: 0.45rem 0; border-bottom: 1px solid var(--garis); line-height: 1.35; }
	li span { flex: none; display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: #55585c; color: #fff; font-size: 0.85rem; font-weight: 700; }

	@media (min-width: 40em) { .gulir img { width: 100%; } .geser { display: none; } ol { columns: 2; column-gap: 2rem; } li { break-inside: avoid; } }
	@media (min-width: 48em) {
		.deret { display: grid; gap: 2rem 1.5rem; margin-inline: 0; padding: 0; overflow: visible; }
		.pandangan { grid-template-columns: repeat(6, 1fr); }
		.pandangan figure { grid-column: span 2; }
		.pandangan .perspektif-fasad, .pandangan .perspektif-kanan { grid-column: span 3; }
		.pandangan img { aspect-ratio: 1600 / 960; object-fit: contain; object-position: bottom; }
		/* Gambar rata bawah seperti berdiri di satu garis tanah; keterangan rata atas. */
		.tampak { grid-template: auto auto / 1.6fr 1.6fr 1fr 1fr; row-gap: 0; }
		.tampak figure { display: grid; grid-row: span 2; grid-template-rows: subgrid; align-self: stretch; }
		.tampak figure a { align-self: end; }
	}
	@media (min-width: 62em) {
		.denah { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; gap: 0 3rem; align-items: start; }
		.denah h3 { grid-column: 1 / -1; }
		.denah ol { columns: 1; margin-top: 0; border-top: 1px solid var(--garis); }
	}
</style>
