<script lang="ts" module>
	const JUTA = 1_000_000;
	/** Batas jumlah roster; di atas ini satu roster mewakili nilai yang lebih besar supaya bentuknya tetap terbaca. */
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
	/** Jumlah kolom antara min dan maks yang paling sedikit menyisakan tempat kosong di baris teratas. */
	function kolomTerbaik(n: number, min: number, maks: number, ideal: number): number {
		let terbaik = min;
		let nilai = Infinity;
		for (let k = min; k <= maks; k++) {
			const sisa = (Math.ceil(n / k) * k - n) * 10 + Math.abs(k - ideal);
			if (sisa < nilai) [terbaik, nilai] = [k, sisa];
		}
		return Math.min(terbaik, n);
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { angka, persen, rupiah, rupiahRingkas, tanggal } from '#lib/format.ts';
	import type { FundSummary } from '#lib/types.ts';

	let { funds }: { funds: FundSummary } = $props();
	const uid = $props.id();
	const U = 20;

	const d = $derived(hitungDinding(funds.target, funds.collected));
	const susunan = $derived(
		[
			{ kelas: 'ponsel', k: kolomTerbaik(d.jumlah, 14, 20, 17) },
			{ kelas: 'lebar-layar', k: kolomTerbaik(d.jumlah, 28, 40, 34) }
		].map(({ kelas, k }) => ({ kelas, k, baris: Math.ceil(d.jumlah / k), p: `${uid}-${kelas}` }))
	);
	/** Persegi panjang yang menutup n roster pertama, dihitung dari kiri bawah. */
	function bidang(n: number, k: number, baris: number) {
		const utuh = Math.floor(n / k);
		const sisa = n % k;
		return [
			{ x: 0, y: (baris - utuh) * U, w: k * U, h: utuh * U },
			{ x: 0, y: (baris - utuh - 1) * U, w: sisa * U, h: U }
		].filter((r) => r.w > 0 && r.h > 0);
	}
	const uraian = $derived(
		`Dinding dari ${angka(d.jumlah)} roster; satu roster mewakili ${rupiahRingkas(d.unit)}. ` +
			`Per ${tanggal(funds.collectedAsOf)} terkumpul ${rupiah(funds.collected)}, setara ${angka(d.penuh)} roster terisi penuh` +
			`${d.sebagian > 0 ? ' dan satu roster terisi sebagian' : ''}, atau ${persen(funds.percent)} dari kebutuhan ${rupiah(funds.target)}.`
	);

	let dinding: HTMLDivElement;
	/** Hanya disembunyikan oleh JavaScript, dan hanya bila dinding belum terlihat: tanpa JavaScript isinya langsung tampil. */
	let tunggu = $state(false);
	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || dinding.getBoundingClientRect().top < innerHeight * 0.7) return;
		tunggu = true;
		const io = new IntersectionObserver(
			([e]) => {
				if (!e?.isIntersecting) return;
				tunggu = false;
				io.disconnect();
			},
			{ threshold: 0.35 }
		);
		io.observe(dinding);
		return () => io.disconnect();
	});
</script>

{#snippet roster(id: string, atas: string, kiri: string, kanan: string, bawah: string, lubang: string)}
	<pattern {id} width={U} height={U} patternUnits="userSpaceOnUse">
		<rect width="20" height="20" fill="#15171a" />
		<path d="M.7.7h18.6L14 6H6z" fill={atas} />
		<path d="M.7.7 6 6v8L.7 19.3z" fill={kiri} />
		<path d="M19.3.7v18.6L14 14V6z" fill={kanan} />
		<path d="M.7 19.3 6 14h8l5.3 5.3z" fill={bawah} />
		<rect x="6" y="6" width="8" height="8" fill={lubang} />
	</pattern>
{/snippet}

<div class={["dinding", { tunggu }]} bind:this={dinding} role="img" aria-label={uraian}>
	{#each susunan as s (s.kelas)}
		<svg class={s.kelas} viewBox="0 0 {s.k * U} {s.baris * U}" aria-hidden="true">
			<defs>
				{@render roster(`${s.p}-k`, '#5a626b', '#4a5159', '#363c43', '#2d3238', '#1b1e22')}
				{@render roster(`${s.p}-b`, '#dd7745', '#c65c2d', '#a5431c', '#8d3812', '#ffd7b0')}
			</defs>
			{#each bidang(d.jumlah, s.k, s.baris) as r (r.y)}<rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#{s.p}-k)" />{/each}
			<g class="isi">
				{#each bidang(d.penuh, s.k, s.baris) as r (r.y)}<rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#{s.p}-b)" />{/each}
				{#if d.sebagian > 0}
					<rect x={(d.penuh % s.k) * U} y={(s.baris - Math.floor(d.penuh / s.k) - d.sebagian) * U} width={U} height={d.sebagian * U} fill="url(#{s.p}-b)" />
				{/if}
			</g>
		</svg>
	{/each}
</div>

<style>
	.dinding { background: #15171a; }
	svg { width: 100%; }
	.lebar-layar { display: none; }
	.isi { clip-path: inset(0); transition: clip-path 1.6s cubic-bezier(0.3, 0.1, 0.2, 1) 0.2s; }
	.tunggu .isi { clip-path: inset(0 100% 0 0); transition: none; }
	@media (min-width: 48em) { .ponsel { display: none; } .lebar-layar { display: block; } }
	@media print { .tunggu .isi { clip-path: none; } }
</style>
