/** Analitik: hanya situs asli, tidak pernah admin, dan tidak pernah mengganggu halaman. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ga = vi.hoisted(() => ({ isSupported: vi.fn(), setConsent: vi.fn(), initializeAnalytics: vi.fn(), logEvent: vi.fn() }));
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({})) }));
vi.mock('firebase/analytics', () => ga);

const SITUS = 'https://pembangunan.masjidogp.or.id';
const muat = async (alamat: string) => {
	vi.resetModules();
	vi.stubGlobal('location', new URL(alamat));
	return import('../src/lib/analitik.ts');
};

beforeEach(() => {
	vi.clearAllMocks();
	ga.isSupported.mockResolvedValue(true);
	ga.initializeAnalytics.mockReturnValue('ga');
});
afterEach(() => vi.unstubAllGlobals());

describe('analitik', () => {
	it.each([
		[`${SITUS}/`, true],
		[`${SITUS}/kabar/administrasi`, true],
		[`${SITUS}/admin`, false],
		[`${SITUS}/admin/donatur/1`, false],
		['http://localhost:5174/', false],
		['https://pratinjau.vercel.app/', false]
	])('%s dihitung: %s', async (alamat, ya) => {
		const { catat, dihitung } = await muat(alamat);
		expect(dihitung(new URL(alamat))).toBe(ya);
		await catat('tanya', 'Uji');
		expect(ga.logEvent).toHaveBeenCalledTimes(ya ? 1 : 0);
		expect(ga.initializeAnalytics).toHaveBeenCalledTimes(ya ? 1 : 0);
	});

	it('memberi nama acara menurut jenisnya dan memotong isi yang panjang', async () => {
		const { acara } = await muat(SITUS);
		expect(acara('donasi', 'salin-rekening')).toEqual(['donation_intent', { content_type: 'donasi', content_id: 'salin-rekening' }]);
		expect(acara('bagian', 'anggaran')[0]).toBe('section_view');
		const [nama, isi] = acara('tanya', ` ${'a'.repeat(150)}`);
		expect(nama).toBe('select_content');
		expect(isi.content_id).toHaveLength(100);
	});

	it('halaman pertama diserahkan ke GA, perpindahan berikutnya dikirim sekali', async () => {
		const { bukaHalaman } = await muat(SITUS);
		await bukaHalaman('Beranda');
		expect(ga.initializeAnalytics).toHaveBeenCalledOnce();
		expect(ga.logEvent).not.toHaveBeenCalled();
		await bukaHalaman('Laporan');
		expect(ga.logEvent.mock.calls).toEqual([['ga', 'page_view', { page_title: 'Laporan', page_location: `${SITUS}/` }]]);
	});

	it('menolak semua pemakaian data untuk iklan', async () => {
		await (await muat(SITUS)).catat('tanya', 'Uji');
		expect(ga.setConsent).toHaveBeenCalledWith(expect.objectContaining({ ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }));
	});

	it('diam saja bila browser tidak mendukung atau diblokir', async () => {
		ga.isSupported.mockResolvedValue(false);
		await expect((await muat(SITUS)).catat('tanya', 'Uji')).resolves.toBeUndefined();
		ga.isSupported.mockRejectedValue(new Error('diblokir'));
		await expect((await muat(SITUS)).catat('tanya', 'Uji')).resolves.toBeUndefined();
		expect(ga.logEvent).not.toHaveBeenCalled();
	});
});
