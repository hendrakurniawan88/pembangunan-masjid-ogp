/** Pembantu tampilan admin yang murni: isian uang dan perbandingan riwayat. */
import { describe, expect, it } from 'vitest';
import { dariTempelan, galatBaris, keAngka, rapikan, terbilang } from '../src/lib/components/admin/isian.ts';
import { beda } from '../src/lib/components/admin/riwayat.ts';
import { parseMoney } from '../src/lib/validate.ts';

describe('isian uang', () => {
	it.each([
		[0, 'nol rupiah'], [11, 'sebelas rupiah'], [15, 'lima belas rupiah'], [111, 'seratus sebelas rupiah'], [1000, 'seribu rupiah'],
		[2_020, 'dua ribu dua puluh rupiah'], [1_500_000, 'satu juta lima ratus ribu rupiah'], [2_380_000_000, 'dua miliar tiga ratus delapan puluh juta rupiah']
	])('terbilang %d', (n, text) => expect(terbilang(n)).toBe(text));
	it('tempelan dari bank dan kursor saat mengetik', () => {
		expect(['Rp 1.500.000,00', '1,500,000.00', '1.500.000'].map(dariTempelan)).toEqual([1_500_000, 1_500_000, 1_500_000]);
		expect(keAngka('abc')).toBe(0);
		expect(rapikan('1500000', 7)).toEqual({ teks: '1.500.000', kursor: 9 });
		expect(rapikan('1.5000', 2)).toEqual({ teks: '15.000', kursor: 1 });
		expect([rapikan('', 0), rapikan('00', 2)]).toEqual([{ teks: '', kursor: 0 }, { teks: '0', kursor: 1 }]);
	});
	it('teks yang dirapikan selalu terbaca sama oleh server', () => {
		for (const n of [1, 999, 1000, 62_796_802, 999_999_999_999]) expect(parseMoney(rapikan(String(n), 0).teks)).toBe(n);
	});
	it('galat baris hanya muncul di barisnya', () => {
		const errors = { a: 'Baris 2: isi nama.', b: 'Wajib.' };
		expect([0, 1].map((i) => galatBaris(errors, 'a', i))).toEqual([undefined, 'isi nama.']);
		expect([0, 1].map((i) => galatBaris(errors, 'b', i))).toEqual(['Wajib.', undefined]);
	});
});

describe('perbandingan riwayat', () => {
	it('hanya menyebut yang berubah, dengan format yang bisa dibaca', () => {
		const before = { id: 'x', amount: 1000, channel: 'tunai', receivedOn: '2026-02-01', hideName: false, donorId: 'a', packageId: null, note: 'tetap' };
		const after = { id: 'y', amount: 2000, channel: 'qris', receivedOn: '2026-02-01', hideName: true, donorId: null, packageId: 3, note: 'tetap' };
		expect(beda(before, after)).toEqual([
			{ nama: 'Jumlah', sebelum: 'Rp1.000', sesudah: 'Rp2.000' },
			{ nama: 'Cara donasi', sebelum: 'Tunai', sesudah: 'QRIS' },
			{ nama: 'Nama disembunyikan', sebelum: 'Tidak', sesudah: 'Ya' },
			{ nama: 'Donatur', sebelum: null, sesudah: 'Dikosongkan' },
			{ nama: 'Paket', sebelum: null, sesudah: 'Dipilih' }
		]);
	});
	it('data baru, data terhapus, dan isi bertingkat', () => {
		expect(beda(null, { berubah: ['phone'], foto: ['a', 'b'] })).toEqual([
			{ nama: 'Isian yang diubah', sebelum: null, sesudah: 'Nomor WhatsApp' },
			{ nama: 'Foto', sebelum: null, sesudah: '2 foto' }
		]);
		expect(beda({ contacts: [{ name: 'Panitia Uji' }], opening: { asOf: '2026-01-09' } }, null)).toEqual([
			{ nama: 'Kontak 1, Nama', sebelum: 'Panitia Uji', sesudah: null },
			{ nama: 'Saldo awal, Sampai tanggal', sebelum: '9 Januari 2026', sesudah: null }
		]);
	});
});
