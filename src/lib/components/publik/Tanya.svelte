<script lang="ts">
	import { paragraf } from '#lib/format.ts';
	import { t } from '#lib/terjemah.ts';
	import type { Faq } from '#lib/types.ts';

	let { faq }: { faq: Faq[] } = $props();
</script>

{#if faq.length}
	<section class="bagian putih" id="tanya">
		<div class="lebar tata">
			<h2>{t('Pertanyaan yang sering diajukan')}</h2>
			<div>
				{#each faq as f, i (i)}
					<details data-lacak="tanya" data-konten={f.q}>
						<summary>{t(f.q)}</summary>
						<div class="prosa">{#each paragraf(f.a) as p, n (n)}<p>{t(p)}</p>{/each}</div>
					</details>
				{/each}
			</div>
		</div>
	</section>
{/if}

<style>
	.tata { display: grid; gap: 1.6rem clamp(2rem, 6vw, 6rem); }
	details { border-top: 1px solid var(--garis); }
	details:last-child { border-bottom: 1px solid var(--garis); }
	summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 3.4rem; padding: 0.7rem 0; font-weight: 650; font-size: 1.08em; line-height: 1.35; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	summary::after { content: ''; flex: none; width: 0.65rem; height: 0.65rem; margin-inline-end: 0.3rem; border: solid var(--bata); border-width: 0 2.5px 2.5px 0; transform: translateY(-25%) rotate(45deg); }
	details[open] summary::after { transform: translateY(25%) rotate(225deg); }
	.prosa { padding-bottom: 1.3rem; }
	@media (min-width: 62em) { .tata { grid-template-columns: 22rem minmax(0, 1fr); } }
</style>
