<script lang="ts">
	let { title, lead }: { title: string; lead: string } = $props();
	const set = (nama: string, lebar: number[], ext: string) => lebar.map((w) => `/foto/${nama}-${w}.${ext} ${w}w`).join(', ');
	const PONSEL = '(max-width: 74.99em)';
</script>

<section class="hero" id="atas">
	<figure>
		<picture>
			<source media={PONSEL} type="image/avif" srcset={set('hero-ponsel', [760, 1200], 'avif')} sizes="100vw" />
			<source media={PONSEL} type="image/webp" srcset={set('hero-ponsel', [760, 1200], 'webp')} sizes="100vw" />
			<source type="image/avif" srcset={set('hero-lebar', [1000, 1600, 2400], 'avif')} sizes="100vw" />
			<img
				src="/foto/hero-lebar-1600.webp"
				srcset={set('hero-lebar', [1000, 1600, 2400], 'webp')}
				sizes="100vw"
				width="2400"
				height="1438"
				alt="Rancangan Masjid MAAR 3 dua lantai saat senja: menara putih, dinding roster hitam bertuliskan nama masjid, dan dinding bata di lantai bawah"
				fetchpriority="high"
			/>
		</picture>
		<figcaption>Ilustrasi desain, bukan foto bangunan</figcaption>
	</figure>
	<div class="lebar">
		<div class="teks">
			<h1>{title}</h1>
			<p>{lead}</p>
			<div class="aksi">
				<a class="tombol utama" href="#donasi">Donasi sekarang</a>
				<a class="tombol garis" href="#tahapan">Lihat rencana pembangunan</a>
			</div>
		</div>
	</div>
</section>

<style>
	.hero { position: relative; background: var(--roster); color: #fff; }
	figure { position: relative; }
	img { width: 100%; aspect-ratio: 1200 / 907; max-height: 76vh; object-fit: cover; object-position: 50% 40%; }
	figcaption { position: absolute; right: 0; bottom: 0; padding: 0.3rem 0.7rem; background: rgb(29 32 36 / 0.82); color: #fff; font-size: 0.82rem; line-height: 1.4; }
	.teks { padding-block: 1.6rem 2.4rem; }
	h1 { font-size: clamp(1.75rem, 1.05rem + 3.4vw, 3rem); }
	.teks p { margin-top: 1rem; max-width: 46rem; color: #e6e9e8; font-size: 1.08em; }
	.aksi { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.6rem; }
	.aksi .tombol { flex: 1 1 14rem; max-width: 24rem; }
	/* Bilah bawah di ponsel sudah memuat tombol yang sama. */
	.aksi .utama { display: none; }
	.aksi .garis { color: #fff; }
	.aksi .garis:hover { background: rgb(255 255 255 / 0.14); color: #fff; }

	/* Layar lebar: tulisan menempati langit di kanan menara, di atas garis atap. */
	@media (min-width: 75em) {
		.hero { display: grid; min-height: min(54vw, 100svh - 7.5rem); }
		.hero > * { grid-area: 1 / 1; }
		figure { position: absolute; inset: 0; }
		figure::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 12%, rgb(20 27 38 / 0.82) 40%); mask-image: linear-gradient(#000 42%, transparent 68%); }
		img { height: 100%; aspect-ratio: auto; max-height: none; object-position: 50% 45%; }
		figcaption { z-index: 1; }
		.hero > .lebar { position: relative; }
		.teks { width: 62%; margin-left: auto; padding-block: clamp(1.5rem, 2.8vw, 3.5rem) 25vw; }
		h1 { font-size: clamp(2rem, 3.5vw, 2.9rem); }
		.aksi .tombol { flex: none; }
		.aksi .utama { display: inline-flex; }
	}
</style>
