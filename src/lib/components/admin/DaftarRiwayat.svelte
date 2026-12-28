<!-- Riwayat perubahan dengan beda sebelum dan sesudah dalam bahasa sehari-hari. -->
<script lang="ts">
	import type { HistoryRow } from '#lib/types.ts';
	import { beda } from './riwayat.ts';

	let { rows }: { rows: HistoryRow[] } = $props();
	const waktu = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
	const daftar = $derived(rows.map((h) => ({ ...h, ubah: beda(h.before, h.after) })));
	const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
</script>

{#if rows.length}
	<ul class="kartu">
		{#each daftar as h (h.id)}
			<li>
				<p><strong>{besar(h.action)}</strong> {h.label}</p>
				<p class="siapa">{h.email}, {waktu.format(new Date(h.at))} WIB</p>
				{#if h.ubah.length}
					<details>
						<summary>Lihat {h.ubah.length} isian<span class="hanya-pembaca"> pada {h.action} {h.label}</span></summary>
						<dl>
							{#each h.ubah as u, i (i)}
								<div>
									<dt>{u.nama}</dt>
									<dd>
										{#if u.sebelum !== null}<del><span class="hanya-pembaca">Sebelum: </span>{u.sebelum || '(kosong)'}</del>{/if}
										{#if u.sesudah !== null}<ins><span class="hanya-pembaca">Sesudah: </span>{u.sesudah || '(kosong)'}</ins>{/if}
									</dd>
								</div>
							{/each}
						</dl>
					</details>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="kosong">Belum ada perubahan. Setiap simpanan admin akan tercatat di sini.</p>
{/if}

<style>
	ul { padding-block: 0.2rem; }
	li { padding-block: 0.75rem; overflow-wrap: anywhere; }
	li + li { border-top: 1px solid var(--garis); }
	.siapa { font-size: 0.92em; color: var(--tinta-2); }
	summary { font-weight: 550; font-size: 0.94em; }
	dl { display: grid; gap: 0.7rem; padding: 0.2rem 0 0.4rem 1.1rem; }
	dt { font-size: 0.92em; color: var(--tinta-2); }
	dd { display: grid; gap: 0.15rem; justify-items: start; white-space: pre-line; }
	del, ins { padding: 0.05rem 0.4rem; border-radius: 2px; }
	del { background: var(--beton-2); color: var(--tinta-2); }
	ins { background: var(--rambat-muda); color: #274520; text-decoration: none; }
	@media (min-width: 720px) {
		dl div { display: grid; grid-template-columns: 12rem 1fr; gap: 1rem; }
	}
</style>
