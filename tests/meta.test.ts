/** Tag pratinjau harus memakai alamat yang sedang dibuka: gambar di domain yang belum aktif tidak bisa diambil WhatsApp. */
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

const { page } = vi.hoisted(() => ({ page: { url: new URL('http://localhost/') } }));
vi.mock('$app/state', () => ({ page }));

const { default: Meta } = await import('../src/lib/components/publik/Meta.svelte');
const { default: Bagikan } = await import('../src/lib/components/publik/Bagikan.svelte');

const isi = (head: string, nama: string) => head.match(new RegExp(`<meta (?:property|name)="${nama}" content="([^"]*)"`))?.[1];

describe.each(['https://situs.vercel.app', 'https://domain.contoh.test'])('dibuka lewat %s', (asal) => {
	const buka = async (card: { src: string; alt: string } | null) => {
		page.url = new URL(`${asal}/laporan?hal=2`);
		return (await render(Meta, { props: { path: '/laporan', title: 'Judul', description: 'Isi', card } })).head;
	};
	it('gambar, alamat, dan kanonis memakai host yang sama', async () => {
		const head = await buka({ src: '/bagikan/laporan.jpg?v=abc', alt: 'Kartu' });
		for (const nama of ['og:image', 'twitter:image']) expect(isi(head, nama)).toBe(`${asal}/bagikan/laporan.jpg?v=abc`);
		expect(isi(head, 'og:url')).toBe(`${asal}/laporan`);
		expect(head).toContain(`<link rel="canonical" href="${asal}/laporan"`);
	});
	it('tanpa kartu memakai og.jpg', async () => {
		expect(isi(await buka(null), 'og:image')).toBe(`${asal}/og.jpg`);
	});
	it('tombol bagikan memakai host yang sama', async () => {
		page.url = new URL(`${asal}/kabar/uji`);
		const { body } = await render(Bagikan, { props: { path: '/kabar/uji', title: 'Uji', text: 'Uji' } });
		expect(body).toContain(encodeURIComponent(`${asal}/kabar/uji`));
	});
});
