/** Dipakai komponen halaman warga. Semuanya membaca bahasa dari alamat yang sedang dibuka. */
import { page } from '$app/state';
import { alamatBahasa, BAHASA, kiriKeKanan, pisahBahasa, terjemahkan, type Bahasa, type Kamus } from './bahasa.ts';
import { buatFormat } from './format.ts';

const format = Object.fromEntries(Object.keys(BAHASA).map((b) => [b, buatFormat(b as Bahasa)])) as Record<Bahasa, ReturnType<typeof buatFormat>>;

export const bahasa = (): Bahasa => pisahBahasa(page.url.pathname).bahasa;
export const arah = () => BAHASA[bahasa()].arah;
export const t = (teks: string, isi?: Record<string, string | number>) =>
	terjemahkan(bahasa(), (page.data as { kamus?: Kamus } | undefined)?.kamus, teks, isi);
/** Alamat halaman warga dalam bahasa yang sedang dibuka. */
export const tautan = (path: string) => alamatBahasa(bahasa(), path);
export const latin = (teks: string) => kiriKeKanan(bahasa(), teks);

export const rupiah = (n: number) => format[bahasa()].rupiah(n);
export const rupiahRingkas = (n: number) => format[bahasa()].rupiahRingkas(n);
export const angka = (n: number) => format[bahasa()].angka(n);
export const persen = (n: number) => format[bahasa()].persen(n);
export const tanggal = (d: string) => format[bahasa()].tanggal(d);
export const tanggalRingkas = (d: string) => format[bahasa()].tanggalRingkas(d);
export const bulan = (m: string) => format[bahasa()].bulan(m);
