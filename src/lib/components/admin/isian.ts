/** Pembantu isian di halaman admin. Murni, tanpa DOM. */
import { angka } from '#lib/format.ts';

const kata = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
const satuan: [number, string][] = [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu'], [100, 'ratus'], [10, 'puluh']];

function eja(n: number): string {
	if (n < 12) return kata[n];
	if (n < 20) return `${eja(n - 10)} belas`;
	const [nilai, nama] = satuan.find(([v]) => n >= v)!;
	const depan = Math.floor(n / nilai);
	const awal = depan === 1 && (nilai === 100 || nilai === 1e3) ? `se${nama}` : `${eja(depan)} ${nama}`;
	return `${awal} ${eja(n % nilai)}`.trim();
}

/** 1500000 -> "satu juta lima ratus ribu rupiah" */
export const terbilang = (n: number) => `${n > 0 ? eja(Math.floor(n)) : 'nol'} rupiah`;

/** Batas aman bilangan bulat JavaScript; di atas ini angka bisa berubah diam-diam. */
const digitMaks = 15;
export const keAngka = (teks: string) => Number(teks.replace(/\D/g, '').slice(0, digitMaks)) || 0;

/** Teks tempelan dari mutasi bank: "Rp 1.500.000,00" dan "1,500,000.00" -> 1500000. */
export const dariTempelan = (teks: string) => keAngka(teks.trim().replace(/[.,]\d{1,2}$/, ''));

/** Titik ribuan sambil mengetik. `kursor` dihitung dari jumlah digit di kirinya supaya tidak melompat. */
export function rapikan(teks: string, kursor: number): { teks: string; kursor: number } {
	const digitKiri = teks.slice(0, kursor).replace(/\D/g, '').replace(/^0+/, '').length;
	const nilai = keAngka(teks);
	if (!nilai) {
		const nol = /0/.test(teks) ? '0' : '';
		return { teks: nol, kursor: nol.length };
	}
	const rapi = angka(nilai);
	let posisi = 0;
	for (let sisa = digitKiri; sisa > 0 && posisi < rapi.length; posisi++) if (rapi[posisi] !== '.') sisa--;
	return { teks: rapi, kursor: posisi };
}

/** Galat baris berulang ("Baris 3: ...") hanya ditampilkan di baris itu; galat tanpa nomor di baris pertama. */
export function galatBaris(errors: Record<string, string>, nama: string, i: number): string | undefined {
	const teks = errors[nama];
	const m = teks?.match(/^Baris (\d+): (.*)$/s);
	if (m) return Number(m[1]) === i + 1 ? m[2] : undefined;
	return i === 0 ? teks : undefined;
}
