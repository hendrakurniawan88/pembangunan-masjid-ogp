<script lang="ts" module>
	const JUTA = 1_000_000;
	/** Batas jumlah bata; di atas ini satu bata mewakili nilai yang lebih besar supaya bentuknya tetap terbaca. */
	const MAKS = 600;

	export interface Dinding { unit: number; jumlah: number; penuh: number; sebagian: number }
	export function hitungDinding(target: number, terkumpul: number): Dinding {
		let unit = 10 * JUTA;
		for (const k of [2, 2.5, 2, 2, 2.5, 2, 2, 2.5]) {
			if (target / unit <= MAKS) break;
			unit *= k;
		}
		const isi = Math.min(Math.max(terkumpul, 0), target) / unit;
		return { unit, jumlah: Math.ceil(target / unit), penuh: Math.floor(isi), sebagian: isi % 1 };
	}
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { angka, persen, rupiah, rupiahRingkas, t, tanggal } from '#lib/terjemah.ts';
	import type { FundSummary } from '#lib/types.ts';

	let { funds }: { funds: FundSummary | null } = $props();
	const uid = $props.id();
	const W = 38, H = 15;
	const contoh = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]];
	let dinding = $state<HTMLElement>();
	let bergerak = $state(false);
	/** diam: langsung utuh (tanpa JavaScript atau gerak dikurangi); tunggu: belum terlihat; susun: bata berjatuhan ke tempatnya. */
	let fase = $state<'diam' | 'tunggu' | 'susun'>('diam');

	onMount(() => {
		bergerak = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!bergerak || !dinding) return;
		fase = 'tunggu';
		const pengamat = new IntersectionObserver(([e]) => {
			if (!e?.isIntersecting) return;
			fase = 'susun';
			pengamat.disconnect();
		}, { threshold: 0.5 });
		pengamat.observe(dinding);
		return () => pengamat.disconnect();
	});

	async function ulangi() {
		fase = 'tunggu';
		await tick();
		void dinding?.offsetWidth; // paksa hitung ulang gaya supaya animasi mulai dari awal
		fase = 'susun';
	}

	const d = $derived(funds && funds.target > 0 ? hitungDinding(funds.target, funds.collected) : null);
	const kolom = $derived(d ? Math.min(d.jumlah, Math.ceil(Math.sqrt(d.jumlah * 0.75))) : 1);
	const baris = $derived(d ? Math.ceil(d.jumlah / kolom) : 0);
	const terpasang = $derived(d ? d.penuh + d.sebagian : 0);
	/** Baris yang sudah penuh jatuh utuh, baris teratas bata demi bata: jumlah elemen tetap kecil walau dana hampir terpenuhi. */
	const blok = $derived.by(() => {
		const penuh = Math.floor(terpasang / kolom);
		const sisa = terpasang - penuh * kolom;
		return [
			...Array.from({ length: penuh }, (_, i) => ({ i, x: 0, isi: kolom })),
			...Array.from({ length: Math.ceil(sisa) }, (_, x) => ({ i: penuh, x, isi: Math.min(1, sisa - x) }))
		];
	});
	const jeda = $derived(Math.min(190, 2400 / Math.max(1, blok.length)));
	const uraian = $derived(funds && d
		? t(d.sebagian > 0
				? 'Per {tanggal} terkumpul {terkumpul}, setara {bata} bata penuh dan sebagian bata berikutnya, atau {persen} dari kebutuhan {target}.'
				: 'Per {tanggal} terkumpul {terkumpul}, setara {bata} bata penuh, atau {persen} dari kebutuhan {target}.', {
				tanggal: tanggal(funds.collectedAsOf), terkumpul: rupiah(funds.collected), bata: angka(d.penuh), persen: persen(funds.percent), target: rupiah(funds.target)
			})
		: t('Ilustrasi susunan bata merah.'));
</script>

<figure class="pameran">
	<div class="judul">
		<h3>{d ? t('Dinding bata donasi') : t('Bata pembangunan')}</h3>
		<fieldset>
			<legend class="hanya-pembaca">{t('Sudut pandang bata')}</legend>
			<label><input class="hanya-pembaca" type="radio" name="{uid}-sudut" checked /><span>3D</span></label>
			<label><input class="hanya-pembaca datar" type="radio" name="{uid}-sudut" /><span>{t('Depan')}</span></label>
		</fieldset>
	</div>
	<div class="panggung" dir="ltr">
		{#if d && funds}
			<div class={["dinding", fase]} bind:this={dinding} role="img" aria-label={uraian} style:--kolom={kolom + (baris > 1 ? 0.5 : 0)} style:--baris={baris}>
				<svg class="rencana" viewBox="0 0 {(kolom + (baris > 1 ? 0.5 : 0)) * W} {baris * H}" aria-hidden="true">
					<defs>
						<pattern id="{uid}-rencana" width={W} height={H} patternUnits="userSpaceOnUse">
							<rect x="1.4" y="1.4" width={W - 2.8} height={H - 2.8} rx="1" />
						</pattern>
						<!-- Dua bata bersebelahan dengan rona berbeda, supaya deretannya tidak tampak seperti cetakan. -->
						<pattern id="{uid}-merah" width={W * 2} height={H} patternUnits="userSpaceOnUse">
							<rect width={W * 2} height={H} fill="#5b2a1c" />
							<rect x=".6" y=".6" width="36.8" height="13.8" rx="1" fill="#c4583a" />
							<rect x="38.6" y=".6" width="36.8" height="13.8" rx="1" fill="#b34b30" />
							<path d="M1.6 1.6h34.8M39.6 1.6h34.8M5 5.5h4m9 4h6m22-4h6m8 5h4" stroke="#ee9f7a" stroke-width="1" fill="none" />
							<path d="M1.6 13.6h34.8M39.6 13.6h34.8M12 4.5h3m13 6h4m12-1h3m17-5h4" stroke="#7e3522" stroke-width="1.2" fill="none" />
						</pattern>
					</defs>
					{#each { length: baris } as _, i (i)}
						{const lebar = $derived(Math.min(kolom, funds.target / d.unit - i * kolom))}
						<rect transform="translate({(i % 2) * W / 2}, {(baris - i - 1) * H})" width={lebar * W} height={H} fill="url(#{uid}-rencana)" />
					{/each}
				</svg>
				{#each blok as { i, x, isi }, n (`${i}-${x}`)}
					<div class="lapis" aria-hidden="true" style:--isi={isi} style:--geser={(i % 2) / 2 + x} style:--i={i} style:--jeda="{Math.round(n * jeda)}ms">
						<svg viewBox="{x * W} 0 {isi * W} {H}" preserveAspectRatio="none"><rect x={x * W} width={isi * W} height={H} fill="url(#{uid}-merah)" /></svg>
						<span class="atap"></span><span class="ujung awal"></span><span class="ujung akhir"></span>
					</div>
				{/each}
			</div>
		{:else}
			<div class="tumpukan" role="img" aria-label={uraian}>
				{#each contoh as [x, y], i (i)}
					<div class="bata" style:left={x * 3.82 + 'em'} style:bottom={y * 1.12 + 'em'}>
						<span class="muka"></span><span class="atas"></span>
						<span class="sisi kiri"></span><span class="sisi kanan"></span>
					</div>
				{/each}
			</div>
		{/if}
	</div>
	<figcaption>
		{#if d}
			<div>
				<p>{t('Satu bata mewakili')} <strong>{rupiahRingkas(d.unit)}</strong>.</p>
				<div class="legenda"><span>{t('Dana terkumpul')}</span><span>{t('Masih dibutuhkan')}</span></div>
			</div>
			{#if bergerak}<button type="button" class="jangan-cetak" onclick={ulangi}>{t('Susun ulang')}</button>{/if}
		{:else}
			<p>{t('Ilustrasi bata merah untuk pembangunan masjid.')}</p>
		{/if}
	</figcaption>
</figure>

<style>
	.pameran {
		padding: clamp(0.9rem, 2.2vw, 1.5rem); overflow: hidden; border-radius: var(--radius);
		background: radial-gradient(ellipse at 75% 40%, #394047 0, var(--roster) 75%); color: var(--putih);
	}
	.judul { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.6rem; }
	h3 { font-size: 1.08rem; }
	fieldset { display: inline-flex; padding: 0.12rem; border: 1px solid #747c82; border-radius: var(--radius); }
	label { position: relative; cursor: pointer; }
	fieldset label span { display: grid; place-items: center; min-height: 2.65rem; min-width: 2.65rem; padding-inline: 0.65rem; color: #e1e5e7; font-size: 0.82rem; font-weight: 620; border-radius: 2px; }
	input:checked + span { background: var(--beton); color: var(--roster); }
	input:focus-visible + span { outline: 3px solid var(--bata-terang); outline-offset: 3px; }
	.panggung {
		display: grid; place-items: center; min-height: 8rem; padding: clamp(1.4rem, 3vw, 2.2rem) 0.6rem clamp(1.8rem, 3.5vw, 2.6rem);
		perspective: 90rem; container-type: inline-size;
	}
	/* Satuan --b adalah lebar satu bata. Garis luar = masih dibutuhkan; bata padat = dana terkumpul. */
	.dinding {
		--b: calc(min(88cqi, 29rem) / var(--kolom)); --t: calc(var(--b) * 15 / 38); --tebal: calc(var(--b) * 0.55);
		position: relative; width: calc(var(--b) * var(--kolom)); height: calc(var(--t) * var(--baris));
		transform-style: preserve-3d; transform: rotateX(-14deg) rotateY(-18deg);
	}
	.pameran:has(.datar:checked) .dinding { transform: none; }
	.rencana { width: 100%; height: 100%; overflow: visible; fill: rgb(229 138 92 / 0.07); stroke: rgb(229 138 92 / 0.62); stroke-width: 0.9; }
	.lapis {
		position: absolute; left: calc(var(--b) * var(--geser)); bottom: calc(var(--t) * var(--i)); width: calc(var(--b) * var(--isi)); height: var(--t);
		transform-style: preserve-3d;
	}
	.lapis > * { position: absolute; top: 0; left: 0; }
	.lapis svg { width: 100%; height: 100%; transform: translateZ(var(--tebal)); }
	.atap { width: 100%; height: var(--tebal); transform-origin: top; transform: rotateX(90deg); background: repeating-linear-gradient(90deg, #dc8a65 0 calc(var(--b) * 0.96), #6d3322 0 var(--b)); }
	.ujung { width: var(--tebal); height: 100%; transform-origin: left; transform: rotateY(-90deg); background: linear-gradient(#94402a, #7b3321); }
	.lapis .akhir { left: 100%; }
	.tunggu .lapis { visibility: hidden; }
	/* visibility, bukan opacity: opacity membuat bata 3D menjadi pipih selama animasi. */
	.susun .lapis { animation: pasang 620ms cubic-bezier(0.35, 0, 0.6, 1) var(--jeda) backwards; }
	@keyframes pasang {
		0% { visibility: hidden; transform: translate3d(0, calc(var(--t) * -7), calc(var(--b) * 1.6)) rotateZ(-5deg); }
		1% { visibility: visible; }
		68% { transform: none; animation-timing-function: ease-out; }
		82% { transform: translate3d(0, calc(var(--t) * -0.28), 0); animation-timing-function: ease-in; }
		100% { visibility: visible; transform: none; }
	}
	.tumpukan {
		position: relative; width: 11.4em; height: 3.5em; font-size: clamp(.92rem, 2.3vw, 1.45rem);
		transform-style: preserve-3d; transform: rotateX(-19deg) rotateY(-18deg);
	}
	.bata { position: absolute; width: 3.75em; height: 1.06em; transform-style: preserve-3d; }
	.bata span { position: absolute; display: block; border-radius: .07em; box-shadow: inset 0 1px #ffffff32, inset 0 -.07em #45201448; }
	.muka {
		inset: 0;
		background:
			radial-gradient(ellipse at 20% 55%, #60241688 0 4%, transparent 6%) 0 0 / .69em .32em,
			radial-gradient(ellipse at 73% 32%, #f8bf9560 0 3%, transparent 6%) 0 0 / .48em .36em,
			linear-gradient(125deg, #cd7351, #b74f34 74%, #a9462b);
	}
	.bata:nth-child(3n + 1) .muka { filter: brightness(.92); }
	.atas {
		width: 100%; height: 1.65em; top: 0; transform-origin: top; transform: rotateX(-90deg);
		background: repeating-linear-gradient(163deg, transparent 0 .14em, #a9513420 .16em .18em), linear-gradient(102deg, #edb286, #d98c63);
	}
	.sisi { top: 0; width: 1.65em; height: 100%; transform-origin: left; transform: rotateY(90deg); background: linear-gradient(140deg, #a85136, #893c28); }
	.kiri { left: 0; }
	.kanan { left: 100%; }
	.pameran:has(.datar:checked) .tumpukan { transform: none; }
	figcaption { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.6rem 1rem; padding-top: 0.7rem; border-top: 1px solid #565c61; font-size: 0.87rem; }
	button { min-height: 2.75rem; padding: 0.3rem 0.9rem; border: 1px solid #8b9398; border-radius: var(--radius); background: transparent; font-weight: 620; }
	button:hover { background: var(--roster-2); }
	button:focus-visible { outline-color: var(--bata-terang); }
	.legenda { display: flex; flex-wrap: wrap; gap: 0.2rem 1.05rem; margin-top: 0.25rem; font-size: 0.8rem; color: #e0e4e6; }
	.legenda span { display: inline-flex; align-items: center; gap: 0.4rem; }
	.legenda span::before { content: ''; width: 0.95rem; height: 0.5rem; border: 1px solid #e89b76; background: #c4583a; }
	.legenda span + span::before { background: rgb(229 138 92 / 0.07); border-color: rgb(229 138 92 / 0.75); }
	@media (prefers-reduced-motion: no-preference) { .dinding, .tumpukan { transition: transform 350ms ease-out; } }
	@media print { .tunggu .lapis { visibility: visible; } }
	@media print { fieldset { display: none; } .dinding { transform: none; } }
</style>
