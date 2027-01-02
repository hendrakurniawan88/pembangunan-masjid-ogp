<script lang="ts">
	import { catat } from '#lib/analitik.ts';
	import { t } from '#lib/terjemah.ts';

	interface Gambar { file: string; w: number; h: number; teks: string }
	const pandangan = [
		{ file: 'perspektif-kiri', nama: 'Kiri depan', w: 1600, h: 973, teks: 'Menara, dinding tanaman rambat, dan serambi bertiang di sisi kiri masjid.' },
		{ file: 'perspektif-depan', nama: 'Depan', w: 1600, h: 831, teks: 'Pintu masuk dan kedua tangga terlihat dari depan masjid.' },
		{ file: 'perspektif-kanan', nama: 'Kanan depan', w: 1600, h: 968, teks: 'Tempat wudhu pria berada di bawah atap ringan di sisi kanan.' },
		{ file: 'atas-kanan', nama: 'Atas kanan', w: 1600, h: 913, teks: 'Pandangan dari atas sisi tempat wudhu pria.' },
		{ file: 'atas-kiri', nama: 'Atas kiri', w: 1600, h: 932, teks: 'Pandangan dari atas sisi menara.' },
		{ file: 'perspektif-fasad', nama: 'Detail fasad', w: 1600, h: 922, teks: 'Pintu utama di antara dua tangga dan nama masjid pada dinding roster.' }
	];
	let indeks = $state(0);
	const aktif = $derived(pandangan[indeks]);
	let awalSentuh: { x: number; y: number } | undefined;

	function pilih(e: MouseEvent, i: number) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		indeks = i;
	}

	function mulaiGeser(e: TouchEvent) {
		const titik = e.touches[0];
		awalSentuh = e.touches.length === 1 ? { x: titik.clientX, y: titik.clientY } : undefined;
	}

	function akhirGeser(e: TouchEvent) {
		if (!awalSentuh) return;
		const titik = e.changedTouches[0];
		const dx = titik.clientX - awalSentuh.x;
		const dy = titik.clientY - awalSentuh.y;
		awalSentuh = undefined;
		if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
			indeks = (indeks + (dx < 0 ? 1 : -1) + pandangan.length) % pandangan.length;
			catat('desain', pandangan[indeks].nama);
		}
	}
	const tampak: Gambar[] = [
		{ file: 'tampak-depan', w: 1600, h: 950, teks: 'Tampak depan' },
		{ file: 'tampak-belakang', w: 1600, h: 941, teks: 'Tampak belakang' },
		{ file: 'tampak-samping-1', w: 1205, h: 1202, teks: 'Tampak samping, sisi menara' },
		{ file: 'tampak-samping-2', w: 1191, h: 1180, teks: 'Tampak samping, sisi seberang menara' }
	];
	const denah = [
		{ file: 'denah-1', h: 866, nama: 'Denah lantai 1', isi: ['Pintu masuk utama', 'Tangga', 'Ramp (jalur landai)', 'Area shalat pria', 'Area shalat wanita', 'Mihrab', 'Tempat wudhu pria', 'Tempat wudhu wanita', 'Gudang', 'Serambi', 'Sekat yang dapat dipindah'] },
		{ file: 'denah-2', h: 936, nama: 'Denah lantai 2', isi: ['Tangga', 'Area shalat pria', 'Ruang takmir/DKM', 'Menara', 'Tangki air', 'Void (ruang terbuka ke lantai bawah)', 'Atap Alderon'] }
	];
</script>

{#snippet gambar(g: Gambar, sizes: string)}
	<figure class={g.file}>
		<a href="/desain/{g.file}-1600.webp" data-lacak="gambar" data-konten={g.file} aria-label={t('Perbesar gambar: {nama}', { nama: t(g.teks) })}>
			<img src="/desain/{g.file}-1600.webp" srcset="/desain/{g.file}-800.webp 800w, /desain/{g.file}-1600.webp {g.w}w" {sizes} width={g.w} height={g.h} loading="lazy" alt={t('Gambar rancangan. {teks}', { teks: t(g.teks) })} />
		</a>
		<figcaption>{t(g.teks)}</figcaption>
	</figure>
{/snippet}

<section class="bagian putih" id="desain">
	<div class="lebar">
		<div class="kepala">
			<h2>{t('Rancangan masjid dua lantai')}</h2>
			<p class="pengantar">{t('Pelat beton putih, dinding roster hitam, bata, dan tanaman rambat. Area shalat berada di kedua lantai.')}</p>
		</div>
		<div class="penampil">
			<figure class="maket">
				<div class="papan" role="group" aria-label={t('Sudut pandang rancangan masjid')} ontouchstart={mulaiGeser} ontouchend={akhirGeser} ontouchcancel={() => (awalSentuh = undefined)}>
					{#key aktif.file}
						<img class="lembar" src="/desain/{aktif.file}-800.webp" srcset="/desain/{aktif.file}-800.webp 800w, /desain/{aktif.file}-1600.webp 1600w" sizes="(min-width: 70em) 50rem, (min-width: 52em) 65vw, 90vw" width={aktif.w} height={aktif.h} loading="lazy" alt={t('Rancangan masjid dari sudut {nama}', { nama: t(aktif.nama).toLowerCase() })} />
					{/key}
				</div>
				<figcaption>
					<span aria-live="polite">{t(aktif.teks)}</span>
					<a href="/desain/{aktif.file}-1600.webp" data-lacak="gambar" data-konten={aktif.file} aria-label={t('Perbesar gambar: {nama}', { nama: t(aktif.nama) })}>{t('Perbesar')} <span aria-hidden="true">↗</span></a>
				</figcaption>
			</figure>
			<div class="pilihan">
				<h3>{t('Sudut pandang')}</h3>
				<ul aria-label={t('Pilih sudut pandang rancangan')}>
					{#each pandangan as g, i (g.file)}
						<li>
							<a href="/desain/{g.file}-1600.webp" data-lacak="desain" data-konten={g.nama} onclick={(e) => pilih(e, i)} aria-current={indeks === i ? 'true' : undefined}>
								<img src="/desain/{g.file}-800.webp" width={g.w} height={g.h} loading="lazy" alt="" />
								<span>{t(g.nama)}</span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		</div>

		<h3>{t('Tampak dari empat sisi')}</h3>
		<div class="deret tampak">
			{#each tampak as g (g.file)}{@render gambar(g, '(min-width: 48em) 40vw, 80vw')}{/each}
		</div>

		{#each denah as d (d.file)}
			<div class="denah">
				<h3>{t(d.nama)}</h3>
				<div class="gulir">
					<a href="/desain/{d.file}-1600.webp" data-lacak="gambar" data-konten={d.file} aria-label={t('Perbesar gambar: {nama}', { nama: t(d.nama) })}>
						<img src="/desain/{d.file}-1600.webp" srcset="/desain/{d.file}-800.webp 800w, /desain/{d.file}-1600.webp 1600w" sizes="(min-width: 62em) 48rem, (min-width: 40em) 100vw, 36rem" width="1600" height={d.h} loading="lazy" alt={t('{nama} dengan nomor ruang; artinya ada di daftar keterangan', { nama: t(d.nama) })} />
					</a>
				</div>
				<div>
					<p class="geser kecil redup">{t('Geser denah ke samping untuk melihat seluruhnya.')}</p>
					<ol aria-label={t('Keterangan nomor: {nama}', { nama: t(d.nama) })}>
						{#each d.isi as ruang, i (i)}<li><span aria-hidden="true">{i + 1}</span>{t(ruang)}</li>{/each}
					</ol>
				</div>
			</div>
		{/each}
		<p class="kecil redup kredit">{t('Seluruh ilustrasi menampilkan rancangan Wasath Architect.')}</p>
	</div>
</section>

<style>
	.kepala { margin-bottom: 1.6rem; }
	figure a { display: block; }
	img { width: 100%; }
	figcaption { margin-top: 0.5rem; font-size: 0.92rem; line-height: 1.45; color: var(--tinta-2); }
	h3 { margin: clamp(2.5rem, 5vw, 4rem) 0 1.2rem; }
	.penampil { display: grid; background: var(--roster); border-radius: 0.65rem; overflow: clip; }
	.maket { min-width: 0; padding: clamp(0.8rem, 2vw, 1.6rem); }
	.papan { display: grid; place-items: center; position: relative; aspect-ratio: 5 / 3; overflow: hidden; perspective: 65rem; background: #faf9f5; border-radius: 0.16rem; touch-action: pan-y pinch-zoom; }
	.papan::before, .papan::after { content: ''; position: absolute; width: 0.7rem; height: 0.7rem; z-index: 1; pointer-events: none; border: solid #9a8577; }
	.papan::before { top: 3%; left: 2%; border-width: 1px 0 0 1px; }
	.papan::after { bottom: 3%; right: 2%; border-width: 0 1px 1px 0; }
	.lembar { width: 96%; height: 94%; min-height: 0; object-fit: contain; mix-blend-mode: multiply; }
	@media (prefers-reduced-motion: no-preference) {
		.lembar { animation: buka-lembar 350ms ease-out; }
		@keyframes buka-lembar { from { transform: rotateY(-7deg) scale(0.965); opacity: 0.6; } to { transform: none; opacity: 1; } }
	}
	.maket figcaption { display: flex; align-items: start; justify-content: space-between; gap: 1rem; margin: 0.65rem 0 0; color: #e1e2e0; }
	.maket figcaption > span { margin-block: 0.45rem; }
	.maket figcaption a { display: inline-flex; gap: 0.35rem; align-items: center; min-height: 2.75rem; color: #fff; font-weight: 650; white-space: nowrap; }
	.penampil :focus-visible { outline-color: var(--bata-terang); }
	.pilihan { padding: 1rem clamp(0.8rem, 2vw, 1.6rem); background: var(--roster-2); color: white; }
	.pilihan h3 { margin: 0 0 0.85rem; font-size: 1.08rem; }
	.pilihan ul { display: grid; gap: 0.55rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
	.pilihan a { display: flex; gap: 0.55rem; align-items: center; height: 100%; min-height: 2.75rem; padding: 0.32rem; border: 1px solid #62666b; border-radius: var(--radius); text-decoration: none; color: #fff; font-size: 0.84rem; line-height: 1.25; }
	.pilihan a:hover { background: var(--roster); }
	.pilihan a[aria-current] { border-color: var(--bata-terang); box-shadow: inset 0 0 0 1px var(--bata-terang); background: #47362e; font-weight: 680; }
	.pilihan img { width: 32%; max-width: 3.5rem; aspect-ratio: 3 / 2; object-fit: contain; background: white; border-radius: 2px; }
	@media (min-width: 52em) {
		.penampil { grid-template-columns: minmax(0, 1fr) minmax(11.5rem, 24%); }
		.pilihan { display: flex; flex-direction: column; justify-content: center; }
		.pilihan ul { grid-template-columns: 1fr; }
	}
	/* Ponsel: deret digeser; gambar berikutnya sengaja terlihat sebagian. */
	.deret { display: flex; gap: 1rem; margin: 1.6rem calc(-1 * var(--tepi)) 0; padding-inline: var(--tepi); overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: var(--tepi); }
	.deret figure { flex: 0 0 78%; scroll-snap-align: start; }
	.tampak { align-items: end; margin-top: 0; }
	.tampak .tampak-samping-1, .tampak .tampak-samping-2 { flex-basis: 50%; }
	.kredit { margin-top: 1.4rem; }
	.gulir { overflow-x: auto; border-block: 1px solid var(--garis); padding-block: 1rem; }
	.gulir img { width: 36rem; max-width: none; }
	.geser { margin: 0.5rem 0 0; }
	.denah ol { margin: 0.8rem 0 1rem; }
	.denah li { display: flex; gap: 0.8rem; align-items: center; padding: 0.45rem 0; border-bottom: 1px solid var(--garis); line-height: 1.35; }
	.denah li span { flex: none; display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: #55585c; color: #fff; font-size: 0.85rem; font-weight: 700; }

	@media (min-width: 40em) { .gulir img { width: 100%; } .geser { display: none; } .denah ol { columns: 2; column-gap: 2rem; } .denah li { break-inside: avoid; } }
	@media (min-width: 48em) {
		.deret { display: grid; gap: 2rem 1.5rem; margin-inline: 0; padding: 0; overflow: visible; }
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
