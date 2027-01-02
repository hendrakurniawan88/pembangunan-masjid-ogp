/** Bahasa halaman warga. Indonesia tetap di alamat lama; yang lain memakai awalan: /en, /nl, /ar. Admin hanya berbahasa Indonesia. */

export const BAHASA = {
	id: { nama: 'Indonesia', arah: 'ltr', tag: 'id', og: 'id_ID', angka: 'id-ID', tanggal: 'id-ID' },
	en: { nama: 'English', arah: 'ltr', tag: 'en-US', og: 'en_US', angka: 'en-US', tanggal: 'en-US' },
	nl: { nama: 'Nederlands', arah: 'ltr', tag: 'nl', og: 'nl_NL', angka: 'nl-NL', tanggal: 'nl-NL' },
	// Angka 0-9 dan kalender Masehi ditulis eksplisit, supaya jumlah dan tanggal sama dengan halaman lain.
	ar: { nama: 'العربية', arah: 'rtl', tag: 'ar', og: 'ar_SA', angka: 'ar-u-nu-latn', tanggal: 'ar-u-ca-gregory-nu-latn' }
} as const;

export type Bahasa = keyof typeof BAHASA;
export type Kamus = Record<string, string>;
export const SEMUA_BAHASA = Object.keys(BAHASA) as Bahasa[];

/** '/ar/laporan' -> { bahasa: 'ar', path: '/laporan' }; tanpa awalan -> Indonesia. */
export function pisahBahasa(pathname: string): { bahasa: Bahasa; path: string } {
	const m = /^\/(en|nl|ar)(?=\/|$)/.exec(pathname);
	return m ? { bahasa: m[1] as Bahasa, path: pathname.slice(3) || '/' } : { bahasa: 'id', path: pathname };
}

/** ('ar', '/laporan') -> '/ar/laporan'; ('ar', '/#donasi') -> '/ar#donasi' */
export const alamatBahasa = (bahasa: Bahasa, path: string) =>
	bahasa === 'id' ? path : `/${bahasa}${path.replace(/^\/(?=$|[?#])/, '')}`;

/** Hanya halaman warga yang punya versi bahasa lain. Admin, gambar, dan berkas lain tidak boleh terbuka lewat awalan bahasa. */
const HALAMAN = /^\/(?:(?:laporan|kabar|kabar\/[^/]+)\/?)?$/;
export function ruteBahasa(pathname: string): string | undefined {
	const { bahasa, path } = pisahBahasa(pathname);
	return bahasa !== 'id' && HALAMAN.test(path) ? path : undefined;
}

const kamus: Record<Exclude<Bahasa, 'id'>, () => Promise<{ default: Kamus }>> = {
	en: () => import('./terjemahan/en.ts'),
	nl: () => import('./terjemahan/nl.ts'),
	ar: () => import('./terjemahan/ar.ts')
};
/** Pengunjung hanya mengunduh kamus bahasanya sendiri; halaman Indonesia tidak mengunduh apa pun. */
export const muatKamus = async (bahasa: Bahasa): Promise<Kamus> => (bahasa === 'id' ? {} : (await kamus[bahasa]()).default);

/** Teks Latin di tengah kalimat Arab diberi pembatas arah, supaya tanda baca dan angkanya tidak berpindah tempat. */
export const kiriKeKanan = (bahasa: Bahasa, teks: string) => (BAHASA[bahasa].arah === 'rtl' ? `\u2066${teks}\u2069` : teks);

/**
 * Kuncinya adalah tulisan Indonesia itu sendiri. Bila admin mengubah tulisannya, terjemahan lama tidak lagi cocok dan
 * yang tampil adalah tulisan Indonesia yang baru: lebih baik belum diterjemahkan daripada terjemahan yang sudah salah.
 */
export function terjemahkan(bahasa: Bahasa, kamus: Kamus | undefined, teks: string, isi: Record<string, string | number> = {}): string {
	const hasil = bahasa === 'id' || !teks ? teks : (kamus?.[teks] ?? kiriKeKanan(bahasa, teks));
	return hasil.replace(/\{(\w+)\}/g, (utuh, nama) => (nama in isi ? String(isi[nama]) : utuh));
}
