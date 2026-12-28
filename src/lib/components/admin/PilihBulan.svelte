<!-- Saringan bulan. Daftar pilihan dipakai karena type="month" belum didukung semua peramban. -->
<script lang="ts">
	import { bulan, hariIni } from '#lib/format.ts';
	let { value }: { value: string } = $props();

	/** Saldo awal proposal berhenti di Januari 2026, jadi catatan dimulai dari sana. */
	const awal = 2026 * 12;
	const pilihan = $derived.by(() => {
		const [y, m] = hariIni().split('-').map(Number);
		const semua: string[] = [];
		for (let i = y * 12 + m - 1; i >= awal; i--) semua.push(`${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);
		return value && !semua.includes(value) ? [value, ...semua] : semua;
	});
</script>

<div class="isian">
	<label for="bulan">Bulan</label>
	<select id="bulan" name="bulan" {value}>
		<option value="">Semua bulan</option>
		{#each pilihan as b (b)}<option value={b}>{bulan(b)}</option>{/each}
	</select>
</div>
