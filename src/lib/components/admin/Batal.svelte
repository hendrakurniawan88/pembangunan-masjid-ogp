<!-- Membatalkan atau memulihkan catatan uang. Catatan uang tidak pernah dihapus. -->
<script lang="ts">
	import { rupiah } from '#lib/format.ts';
	import Formulir from './Formulir.svelte';
	import Isian from './Isian.svelte';

	interface Props {
		/** "donasi" atau "pengeluaran" */
		sebutan: string;
		catatan: { amount: number; version: number; voidedAt: string | null; voidReason: string };
		error?: string;
	}
	let { sebutan, catatan, error }: Props = $props();
</script>

{#if catatan.voidedAt}
	<section class="kartu">
		<h2>Pulihkan {sebutan} ini</h2>
		<p>Bila dipulihkan, {rupiah(catatan.amount)} dihitung lagi dalam semua total dan tampil di halaman warga.</p>
		<Formulir action="?/pulihkan" tombol="Pulihkan" sibuk="Memulihkan…" gaya="garis">
			<input type="hidden" name="version" value={catatan.version} />
		</Formulir>
	</section>
{:else}
	<details class="bahaya" open={!!error}>
		<summary>Batalkan {sebutan} ini</summary>
		<div class="isi">
			<p>Untuk catatan ganda atau salah. {rupiah(catatan.amount)} tidak lagi dihitung dan hilang dari halaman warga. Catatannya tetap ada di sini dengan alasannya, dan dapat dipulihkan.</p>
			<Formulir action="?/batalkan" tombol="Ya, batalkan {sebutan}" sibuk="Membatalkan…" gaya="bahaya" class="susun">
				<input type="hidden" name="version" value={catatan.version} />
				<Isian name="voidReason" label="Alasan dibatalkan" hint="Contoh: tercatat dua kali, atau salah jumlah." maxlength={200} required {error} />
			</Formulir>
		</div>
	</details>
{/if}

<style>
	section { display: grid; gap: 0.7rem; }
	.isi { display: grid; gap: 0.8rem; padding: 0.2rem 0 0.6rem; }
</style>
