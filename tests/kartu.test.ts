/** Kartu pratinjau tanpa database, supaya bisa juga dijalankan di mesin tanpa huruf sistem. */
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { defaultContent } from '../src/lib/content.ts';
import { balasKartu, bersihkan, gambarKartu } from '../src/lib/server/kartu-gambar.ts';
import { kartuBeranda, kartuKabar, kartuLaporan, tautanKartu, versiKartu } from '../src/lib/server/kartu.ts';
import type { FundSummary, Picture } from '../src/lib/types.ts';

const funds = { target: 2_380_000_000, collected: 62_796_802, shortfall: 2_317_203_198, percent: 2.6, collectedAsOf: '2026-01-09' } as FundSummary;
const foto = (n: number): Picture => ({ src: `/media/uji-${n}/besar`, srcSmall: '', width: 1600, height: 900, alt: '' });
const kabar = (over = {}) => kartuKabar({ title: 'Pengecoran Uji', date: '2026-12-01', excerpt: 'Balok lantai dua dicor.', phase: 'Struktur', photos: [1, 2, 3, 4].map(foto), ...over });
const warna = (background: string, width = 900, height = 1200) => sharp({ create: { width, height, channels: 3, background } }).webp().toBuffer();
const titik = async (jpg: Buffer, left: number, top: number) => [...(await sharp(jpg).extract({ left, top, width: 1, height: 1 }).raw().toBuffer())];

describe('isi kartu', () => {
	it('angka dana selalu bertanggal', () => {
		expect(kartuLaporan(funds)).toMatchObject({ label: 'Terkumpul per 9 Januari 2026', judul: 'Rp62.796.802', isi: expect.stringContaining('Masih dibutuhkan Rp2.317.203.198') });
		for (const f of [null, { ...funds, target: 0 }]) expect(JSON.stringify(kartuLaporan(f))).not.toMatch(/Rp/);
	});
	it('kabar memakai paling banyak tiga foto dan tidak mengulang judul', () => {
		expect(kabar().foto).toHaveLength(3);
		expect(kabar({ excerpt: 'pengecoran uji' }).isi).toBe('Fase struktur');
		expect(kabar({ excerpt: 'Pengecoran Uji', phase: '' }).isi).toBe('');
	});
	it('alamat berubah bila isi berubah', () => {
		expect(tautanKartu('/a.jpg', kabar())).toEqual({ src: `/a.jpg?v=${versiKartu(kabar())}`, alt: 'Pengecoran Uji. Kabar, 1 Desember 2026. Balok lantai dua dicor.' });
		expect(versiKartu(kabar())).not.toBe(versiKartu(kabar({ title: 'Lain' })));
	});
	it('membuang tanda yang tidak ada di huruf kartu', () => {
		expect(bersihkan('Cor  🏗️ lantai\n2 ﷺ “siap” ±5 ā')).toBe('Cor lantai 2 “siap” ±5 a');
	});
});

describe('gambar kartu', () => {
	const ukuran = async (jpg: Buffer) => {
		const { format, width, height } = await sharp(jpg).metadata();
		expect({ format, width, height }).toEqual({ format: 'jpeg', width: 1200, height: 630 });
		expect(jpg.length).toBeLessThan(300_000); // WhatsApp mengabaikan gambar yang terlalu besar
	};
	it('beranda, laporan, dan kabar tanpa foto', async () => {
		for (const k of [kartuBeranda(defaultContent), kartuLaporan(funds), kartuLaporan(null), kabar({ photos: [] })]) await ukuran(await gambarKartu(k));
	});
	it('bata merah mengikuti persentase', async () => {
		const [r, g] = await titik(await gambarKartu({ ...kartuLaporan(funds), percent: 100 }), 930, 15);
		const [r0, g0] = await titik(await gambarKartu({ ...kartuLaporan(funds), percent: 0 }), 930, 15);
		expect(r - g).toBeGreaterThan(80);
		expect(Math.abs(r0 - g0)).toBeLessThan(20);
	});
	it('foto mengisi sisi kanan', async () => {
		const [merah, hijau, biru] = await Promise.all(['#c00000', '#00a000', '#0000c0'].map((c) => warna(c)));
		const tiga = await gambarKartu(kabar(), [merah, hijau, biru]);
		await ukuran(tiga);
		expect((await titik(tiga, 900, 200))[0]).toBeGreaterThan(150);
		expect((await titik(tiga, 700, 520))[1]).toBeGreaterThan(120);
		expect((await titik(tiga, 1050, 520))[2]).toBeGreaterThan(150);
		await ukuran(await gambarKartu(kabar(), [merah]));
		await ukuran(await gambarKartu(kabar(), [merah, hijau]));
	});
	it('tulisan panjang, markup, dan kosong tidak merusak kartu', async () => {
		const panjang = 'Pekerjaan pengecoran & pembesian <b>balok</b> lantai dua '.repeat(8);
		await ukuran(await gambarKartu(kabar({ title: panjang, excerpt: panjang })));
		await ukuran(await gambarKartu(kabar({ title: '🏗️', excerpt: 'x'.repeat(300) })));
	});
	it('hanya versi sekarang yang digambar', async () => {
		const k = kabar();
		const baca = vi.fn(async (src: string) => (src.includes('uji-1') ? warna('#00a000') : undefined));
		const buka = (q: string, fresh?: boolean) => balasKartu(new URL(`http://localhost/k.jpg${q}`), k, baca, fresh);
		for (const q of ['', '?v=lama', `?v=${versiKartu(k)}&x=1`]) {
			const r = await buka(q);
			expect([r.status, r.headers.get('location')]).toEqual([307, `/k.jpg?v=${versiKartu(k)}`]);
		}
		expect(baca).not.toHaveBeenCalled();
		const r = await buka(`?v=${versiKartu(k)}`);
		expect([r.status, r.headers.get('content-type'), r.headers.get('cache-control')]).toEqual([200, 'image/jpeg', 'public, max-age=3600, s-maxage=3600']);
		expect((await buka(`?v=${versiKartu(k)}`, false)).headers.get('cache-control')).toBe('no-store');
	});
});
