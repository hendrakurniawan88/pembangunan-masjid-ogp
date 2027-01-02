/** Halaman warga dirender utuh dalam tiap bahasa; tulisan yang lupa diterjemahkan membuat tes ini gagal. */
import { readdirSync, readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import * as b from '../src/lib/bahasa.ts';
import { buatFormat } from '../src/lib/format.ts';
import { offlineReport, offlineSite } from '../src/lib/server/public.ts';
import type { FundSummary, LedgerRow, PublicSite } from '../src/lib/types.ts';

const { page } = vi.hoisted(() => ({ page: { url: new URL('http://localhost/'), data: {} as object, status: 200 } }));
vi.mock('$app/state', () => ({ page, navigating: { to: null } }));
vi.mock('$app/navigation', () => ({ afterNavigate() {} }));

const ASING = ['en', 'nl', 'ar'] as const;
const kamus = Object.fromEntries(await Promise.all(ASING.map(async (k) => [k, await b.muatKamus(k)]))) as Record<(typeof ASING)[number], b.Kamus>;

describe('alamat', () => {
	it.each([
		['/', 'id', '/'], ['/laporan', 'id', '/laporan'], ['/ar', 'ar', '/'], ['/en/', 'en', '/'], ['/nl/kabar/uji', 'nl', '/kabar/uji'], ['/arsip', 'id', '/arsip'], ['/fr', 'id', '/fr']
	])('%s dibaca sebagai %s %s', (pathname, bahasa, path) => expect(b.pisahBahasa(pathname)).toEqual({ bahasa, path }));
	it.each([['/', '/ar'], ['/laporan?hal=2#buku-kas', '/ar/laporan?hal=2#buku-kas'], ['/#donasi', '/ar#donasi'], ['/?a=1', '/ar?a=1']])('%s menjadi %s', (path, hasil) => {
		expect(b.alamatBahasa('ar', path)).toBe(hasil);
		expect(b.alamatBahasa('id', path)).toBe(path);
	});
	it('hanya halaman warga yang terbuka lewat awalan bahasa', () => {
		for (const [dari, ke] of [['/ar', '/'], ['/en/laporan', '/laporan'], ['/nl/kabar', '/kabar'], ['/ar/kabar/uji', '/kabar/uji']]) expect(b.ruteBahasa(dari)).toBe(ke);
		for (const x of ['/', '/laporan', '/admin', '/ar/admin', '/ar/admin/donasi', '/ar//admin', '/ar/media/x/besar', '/ar/kabar/uji/bagikan.jpg', '/ar/ar', '/ar/sitemap.xml'])
			expect(b.ruteBahasa(x)).toBeUndefined();
	});
});

describe('kamus', () => {
	const sela = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
	it.each(ASING)('%s lengkap dan memakai isian yang sama', (k) => {
		expect(Object.keys(kamus[k]).sort()).toEqual(Object.keys(kamus.en).sort());
		for (const [asal, hasil] of Object.entries(kamus[k])) {
			expect(hasil.trim(), asal).not.toBe('');
			expect(sela(hasil), asal).toEqual(sela(asal));
		}
	});
	it('memuat setiap tulisan t(…) di kode, termasuk keadaan yang jarang tampil', () => {
		const src = new URL('../src/', import.meta.url);
		const berkas = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svelte') && !f.includes('admin'));
		const kunci = berkas.flatMap((f) => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]));
		expect(kunci.length).toBeGreaterThan(150);
		expect(kunci.filter((k) => !(k in kamus.en))).toEqual([]);
	});
	it('tulisan yang sudah diubah admin tampil dalam bahasa Indonesia, bukan terjemahan lama', () => {
		expect(b.terjemahkan('en', kamus.en, 'Judul baru dari admin')).toBe('Judul baru dari admin');
		expect(b.terjemahkan('ar', kamus.ar, 'Judul baru dari admin')).toBe('\u2066Judul baru dari admin\u2069');
		expect(b.terjemahkan('en', undefined, 'Fase {n}', { n: 2 })).toBe('Fase 2');
		expect(b.terjemahkan('ar', kamus.ar, '')).toBe('');
	});
});

describe('angka dan tanggal', () => {
	const rapi = (s: string) => s.replace(/[\u2066\u2069\u200f]/g, '').replace(/\u00a0/g, ' ');
	it.each([
		['id', 'Rp2.380.000.000', 'Rp2,38 miliar', 'Rp62,7 juta', '2,6%', '9 Januari 2026'],
		['en', 'IDR 2,380,000,000', 'IDR 2.38 billion', 'IDR 62.7 million', '2.6%', 'January 9, 2026'],
		['nl', 'IDR 2.380.000.000', 'IDR 2,38 miljard', 'IDR 62,7 miljoen', '2,6%', '9 januari 2026'],
		['ar', 'IDR 2,380,000,000', 'IDR 2,380,000,000', 'IDR 62,796,802', '2.6%', '9 يناير 2026']
	] as const)('%s', (k, utuh, miliar, juta, persen, tanggal) => {
		const f = buatFormat(k);
		expect([f.rupiah(2_380_000_000), f.rupiahRingkas(2_380_000_000), f.rupiahRingkas(62_796_802), f.persen(2.6), f.tanggal('2026-01-09')].map(rapi)).toEqual([utuh, miliar, juta, persen, tanggal]);
		expect(rapi(f.rupiahRingkas(500))).toMatch(/500$/);
	});
});

const funds: FundSummary = {
	target: 2_380_000_000, opening: { amount: 62_796_802, asOf: '2026-01-09' }, donated: 12_000_000, donationCount: 3, collected: 74_796_802, spent: 5_000_000,
	balance: 69_796_802, shortfall: 2_305_203_198, percent: 3.1, collectedAsOf: '2026-12-01', asOf: '2026-12-02', monthly: [{ month: '2026-12', in: 12_000_000, out: 5_000_000 }], byChannel: []
};
const rows: LedgerRow[] = [
	{ kind: 'masuk', date: '2026-12-01', amount: 1_000_000, label: 'Dana', detail: 'Transfer bank · Wakaf Karpet' },
	{ kind: 'masuk', date: '2026-12-01', amount: 11_000_000, label: 'Hamba Allah', detail: 'QRIS' },
	{ kind: 'keluar', date: '2026-12-02', amount: 5_000_000, label: 'Karpet shalat', detail: 'Pekerjaan persiapan' }
];
const dasar = offlineSite(null);
const lengkap: PublicSite = {
	...dasar, funds, latest: rows,
	phases: dasar.phases.map((p, i) => ({ ...p, status: (['selesai', 'berjalan', 'rencana', 'rencana'] as const)[i] })),
	donation: { ...dasar.donation, accountNumber: '1234567890', contacts: [{ name: 'Panitia Uji', role: '', phone: '0800-0000-000' }] }
};

describe.each(ASING)('halaman dalam bahasa %s', (k) => {
	const buka = async (path: string, berkas: string, data: object) => {
		const hilang: string[] = [];
		page.url = new URL(`https://situs.test${b.alamatBahasa(k, path)}`);
		page.data = { kamus: new Proxy(kamus[k], { get: (o, s: string) => o[s] ?? (hilang.push(s), undefined) }) };
		const { default: Halaman } = await import(/* @vite-ignore */ new URL(`../src/routes/${berkas}+page.svelte`, import.meta.url).href);
		const { head, body } = await render(Halaman, { props: { data } });
		return { head, body, hilang };
	};
	const card = { src: '/bagikan/beranda.jpg?v=1', alt: 'Kartu' };

	it.each([['lengkap', lengkap], ['tanpa database', dasar]])('beranda %s tidak menyisakan tulisan Indonesia', async (_, site) => {
		const { head, body, hilang } = await buka('/', '', { site, card });
		expect(hilang).toEqual([]);
		expect(head).toContain(`<link rel="canonical" href="https://situs.test/${k}"`);
		for (const x of ['hreflang="id" href="https://situs.test/"', 'hreflang="ar" href="https://situs.test/ar"', 'hreflang="x-default" href="https://situs.test/"']) expect(head).toContain(x);
		expect(head).toContain('content="https://situs.test/og.jpg"');
		expect(body).toContain(`href="/${k}/laporan"`);
		expect(body).not.toMatch(/href="\/(laporan|kabar)?"(?![^>]*hreflang)/);
		expect(body).toContain(kamus[k]['Donasi dari luar Indonesia']);
	});
	it('laporan menerjemahkan catatan, tetapi tidak nama donatur', async () => {
		for (const jenis of ['', 'masuk', 'keluar']) {
			const { body, hilang } = await buka('/laporan', 'laporan/', { funds, budget: lengkap.budget, ledger: { rows, page: 1, pages: 2, total: 60 }, jenis, card });
			expect(hilang).toEqual([]);
			expect(body.replace(/[\u2066\u2069]/g, '')).toMatch(/class="label[^"]*">Dana</);
			expect(body).toContain(kamus[k]['Hamba Allah']);
			expect(body).toContain(`href="/${k}/laporan?jenis=masuk#buku-kas"`);
		}
		expect((await buka('/laporan', 'laporan/', { ...offlineReport(null), jenis: '', card })).hilang).toEqual([]);
	});
	it('kabar tetap berbahasa Indonesia dan menunjuk halaman aslinya', async () => {
		const update = { slug: 'uji', title: 'Judul kabar', body: 'Isi', excerpt: 'Isi', date: '2026-12-01', phase: 'Struktur', photos: [], photo: null };
		const daftar = await buka('/kabar', 'kabar/', { updates: { rows: [update], page: 1, pages: 1, total: 1 }, card: null });
		expect(daftar.hilang).toEqual([]);
		expect(daftar.body).toContain(`href="/${k}/kabar/uji"`);
		const { head, body, hilang } = await buka('/kabar/uji', 'kabar/[slug]/', { update, card });
		expect(hilang).toEqual([]);
		expect(head).toContain('<link rel="canonical" href="https://situs.test/kabar/uji"');
		expect(head).not.toContain('hreflang=');
		expect(body).toMatch(/<h1 lang="id" dir="ltr"[^>]*>Judul kabar/);
	});
});
