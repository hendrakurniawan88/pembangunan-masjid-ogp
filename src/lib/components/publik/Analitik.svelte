<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { bukaHalaman, catat, dihitung } from '#lib/analitik.ts';

	/** Bagian dianggap dibaca bila berada di tengah layar selama ini; yang hanya terlewat saat menggulir tidak dihitung. */
	const BACA_MS = 2000;

	let jalur = '';
	let berhenti = () => {};

	function amatiBagian() {
		const jam = new Map<Element, ReturnType<typeof setTimeout>>();
		const pengamat = new IntersectionObserver((entri) => {
			for (const { target, isIntersecting } of entri) {
				clearTimeout(jam.get(target));
				if (!isIntersecting) continue;
				jam.set(target, setTimeout(() => {
					pengamat.unobserve(target);
					catat('bagian', target.id || target.getAttribute('aria-labelledby') || '');
				}, BACA_MS));
			}
		}, { rootMargin: '-50% 0px -50% 0px' });
		for (const b of document.querySelectorAll('main section:is([id], [aria-labelledby])')) pengamat.observe(b);
		return () => {
			pengamat.disconnect();
			for (const j of jam.values()) clearTimeout(j);
		};
	}

	afterNavigate(() => {
		if (location.pathname === jalur) return; // saringan, halaman buku kas, dan #bagian bukan halaman baru
		jalur = location.pathname;
		berhenti();
		berhenti = () => {};
		if (!dihitung(location)) return;
		bukaHalaman(document.title);
		berhenti = amatiBagian();
	});

	/** Elemen cukup diberi data-lacak (jenis) dan data-konten (isi); <details> dihitung saat dibuka, lainnya saat diklik. */
	function klik(e: Event) {
		const el = (e.target as Element).closest<HTMLElement>('[data-lacak]');
		if (el && !(el instanceof HTMLDetailsElement)) catat(el.dataset.lacak!, el.dataset.konten ?? '');
	}
	function buka(e: Event) {
		const el = e.target;
		if (el instanceof HTMLDetailsElement && el.open && el.dataset.lacak) catat(el.dataset.lacak, el.dataset.konten ?? '');
	}

	onMount(() => {
		// Fase capture: `toggle` tidak menggelembung, dan klik tetap tercatat walau ditangani komponen.
		document.addEventListener('click', klik, true);
		document.addEventListener('toggle', buka, true);
		return () => {
			document.removeEventListener('click', klik, true);
			document.removeEventListener('toggle', buka, true);
			berhenti();
		};
	});
</script>
