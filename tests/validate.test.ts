import { describe, expect, it } from 'vitest';
import { defaultContent, defaultDonation } from '../src/lib/content.ts';
import { toCsv } from '../src/lib/csv.ts';
import * as format from '../src/lib/format.ts';
import * as v from '../src/lib/validate.ts';
import { form } from './database.ts';

const TODAY = '2026-12-28';
type Values = Parameters<typeof form>[0];
const errors = <T>(r: v.Result<T>) => (r.ok ? {} : r.errors);
const value = <T>(r: v.Result<T>) => {
	if (!r.ok) throw new Error(JSON.stringify(r.errors));
	return r.value;
};

describe('nilai dasar', () => {
	it.each([
		['1.500.000', 1_500_000], ['Rp1.500.000', 1_500_000], ['rp 1500000', 1_500_000], ['Rp. 250.000', 250_000], ['0', 0],
		['999.999.999.999', v.MAX_MONEY], ['1.000.000.000.000', NaN], ['1.5', NaN], ['1.500,50', NaN], ['1,500,000', NaN], ['-5', NaN],
		['1e9', NaN], ['', NaN], ['dua juta', NaN]
	])('uang %s', (text, expected) => expect(v.parseMoney(text)).toBe(expected));
	it.each([['2026-02-28', true], ['2026-02-29', false], ['2026-13-01', false], ['28-02-2026', false], ['', false]])('tanggal %s', (d, ok) =>
		expect(v.isDate(d)).toBe(ok)
	);
	it('tautan hanya https, dan Kitabisa hanya dari kitabisa.com', () => {
		expect(v.httpsUrl('https://contoh.test/a?b=1')).toBe('https://contoh.test/a?b=1');
		for (const bad of ['javascript:alert(1)', 'http://contoh.test', 'data:text/html,x', 'https://a@b.test', 'https://b.test:99', '//b.test', ''])
			expect(v.httpsUrl(bad)).toBe('');
		expect(v.kitabisaUrl('https://kitabisa.com/campaign/x')).toBe('https://kitabisa.com/campaign/x');
		expect(v.kitabisaUrl('https://www.kitabisa.com/x')).toBe('https://www.kitabisa.com/x');
		for (const bad of ['https://kitabisa.com.jahat.test/x', 'https://jahatkitabisa.com/x', 'javascript://kitabisa.com/%0aalert(1)', 'https://kitabisa.com@jahat.test'])
			expect(v.kitabisaUrl(bad)).toBe('');
	});
	it('nomor telepon, slug, versi, dan karakter kendali', () => {
		expect(v.phone('+62 800 000 0000')).toBe('0800-0000-000');
		expect(v.phone('12345')).toBe('');
		expect(v.slug('  Pengecoran Lantai 2: “Selesai”! ')).toBe('pengecoran-lantai-2-selesai');
		expect(v.slug('مسجد')).toBe('kabar');
		expect(v.parseVersion(form({ version: '7' }))).toBe(7);
		expect(v.parseVersion(form({ version: '1; drop' }))).toBe(0);
		expect(v.clean(' a\u0000b\r\nc\rd ')).toBe('ab\nc\nd');
		expect(v.clean(null)).toBe('');
	});
	it('saringan yang tidak dikenali diabaikan', () => {
		const at = (q: string) => new URL(`https://x.test/?${q}`);
		expect(v.filterParams(at('cari=+uji+&bulan=2026-03&cara=qris&kelompok=2&status=batal'))).toEqual({ cari: 'uji', bulan: '2026-03', cara: 'qris', kelompok: '2', status: 'batal' });
		expect(v.filterParams(at("bulan=2026-13&cara=x&kelompok='&status=y"))).toEqual({ cari: '', bulan: '', cara: '', kelompok: '', status: '' });
		expect([v.pageParam(at('hal=3')), v.pageParam(at('hal=-1')), v.pageParam(at('hal=abc')), v.pageParam(at(''))]).toEqual([3, 1, 1, 1]);
	});
});

describe('donasi, pengeluaran, donatur', () => {
	const donation: Values = { receivedOn: '2026-12-28', amount: 'Rp1.500.000', channel: 'qris', packageId: '2', hideName: 'on', note: 'a\r\nb' };
	it('donasi lengkap', () => {
		expect(value(v.parseDonation(form(donation), TODAY))).toEqual({
			receivedOn: '2026-12-28', amount: 1_500_000, channel: 'qris', donorId: null, newDonorName: '', packageId: 2, reference: '', note: 'a\nb', hideName: true
		});
	});
	it.each<[string, Values, string]>([
		['tanggal besok', { receivedOn: '2026-12-29' }, 'receivedOn'],
		['tahun salah ketik', { receivedOn: '0206-12-01' }, 'receivedOn'],
		['tanggal rusak', { receivedOn: '2026-02-31' }, 'receivedOn'],
		['tanpa tanggal', { receivedOn: '' }, 'receivedOn'],
		['jumlah nol', { amount: '0' }, 'amount'],
		['jumlah kosong', { amount: '' }, 'amount'],
		['jumlah terlalu besar', { amount: '1.000.000.000.000' }, 'amount'],
		['cara tak dikenal', { channel: 'cek' }, 'channel'],
		['paket aneh', { packageId: 'x' }, 'packageId'],
		['donatur aneh', { donorId: 'x' }, 'donorId'],
		['donatur ganda', { donorId: crypto.randomUUID(), newDonorName: 'Uji' }, 'newDonorName'],
		['catatan terlalu panjang', { note: 'x'.repeat(1001) }, 'note']
	])('donasi ditolak: %s', (_, over, key) => expect(Object.keys(errors(v.parseDonation(form({ ...donation, ...over }), TODAY)))).toEqual([key]));
	it('pengeluaran wajib punya uraian; pembatalan wajib punya alasan', () => {
		const expense = { spentOn: '2026-12-01', amount: '10.000', description: 'Paku  uji', budgetGroupId: '' };
		expect(value(v.parseExpense(form(expense), TODAY))).toMatchObject({ amount: 10_000, description: 'Paku uji', budgetGroupId: null });
		expect(errors(v.parseExpense(form({ ...expense, description: ' ' }), TODAY))).toHaveProperty('description');
		expect(value(v.parseVoid(form({ voidReason: 'Salah' })))).toBe('Salah');
		expect(errors(v.parseVoid(form({})))).toEqual({ voidReason: 'Tulis alasan pembatalan.' });
	});
	it('donatur: izin tampil perlu keterangan', () => {
		expect(value(v.parseDonor(form({ name: 'Donatur Uji Satu', phone: '0800-000-0000', email: 'uji@contoh.test' })))).toMatchObject({ consentPublic: false });
		expect(Object.keys(errors(v.parseDonor(form({ name: '', consentPublic: 'on', phone: 'abc', email: 'x' }))))).toEqual(['name', 'consentNote', 'email', 'phone']);
	});
});

describe('fase', () => {
	const base: Values = { title: 'Struktur', monthStart: '1', monthEnd: '8', items: 'a\n\n b ', goal: '', note: '' };
	const parse = (over: Values) => v.parsePhase(form({ ...base, ...over }), TODAY);
	it('menerima setiap status dengan isian yang sesuai', () => {
		expect(value(parse({ status: 'rencana' }))).toMatchObject({ items: ['a', 'b'], progress: 0 });
		expect(value(parse({ status: 'berjalan', progress: '45', startedOn: '2026-06-16' }))).toMatchObject({ progress: 45 });
		expect(value(parse({ status: 'selesai', startedOn: '2026-06-16', finishedOn: '2026-06-16' }))).toMatchObject({ progress: 100 });
	});
	it.each<[string, Values, string[]]>([
		['status kosong', {}, ['progress', 'status', 'startedOn']],
		['rencana dengan progres dan tanggal', { status: 'rencana', progress: '5', startedOn: '2026-06-16', finishedOn: '2026-06-17' }, ['progress', 'startedOn', 'finishedOn']],
		['berjalan tanpa isian', { status: 'berjalan' }, ['progress', 'startedOn']],
		['berjalan 100', { status: 'berjalan', progress: '100', startedOn: '2026-06-16', finishedOn: '2026-06-17' }, ['progress', 'finishedOn']],
		['selesai tanpa tanggal', { status: 'selesai', progress: '90' }, ['progress', 'startedOn', 'finishedOn']],
		['selesai terbalik', { status: 'selesai', startedOn: '2026-06-16', finishedOn: '2026-06-15' }, ['finishedOn']],
		['mulai di masa depan', { status: 'berjalan', progress: '1', startedOn: '2027-01-01' }, ['startedOn']],
		['bulan terbalik', { status: 'rencana', monthEnd: '0', monthStart: '9' }, ['monthEnd']],
		['bulan selesai lebih awal', { status: 'rencana', monthStart: '9' }, ['monthEnd']],
		['terlalu banyak butir', { status: 'rencana', items: 'x\n'.repeat(21) }, ['items']],
		['butir terlalu panjang', { status: 'rencana', items: 'x'.repeat(201) }, ['items']]
	])('ditolak: %s', (_, over, keys) => expect(Object.keys(errors(parse(over))).sort()).toEqual(keys.sort()));
});

describe('RAB, paket, kabar', () => {
	it('baris kosong dilewati, baris salah disebut nomornya', () => {
		const rab = (over: Values) => v.parseBudget(form({ code: '1', title: 'T', itemCode: ['1.1', '', ''], itemLabel: ['A', '', 'B'], itemAmount: ['1.000', '', '2.000'], ...over }));
		expect(value(rab({})).items).toEqual([{ code: '1.1', label: 'A', amount: 1000 }, { code: '', label: 'B', amount: 2000 }]);
		expect(errors(rab({ itemAmount: ['1.000', '', '0'] })).itemAmount).toMatch(/^Baris 3:/);
		expect(errors(rab({ itemLabel: ['', '', 'B'], itemCode: ['x'.repeat(11), '', ''] }))).toMatchObject({ itemLabel: expect.stringMatching(/^Baris 1:/), itemCode: expect.stringMatching(/^Baris 1:/) });
		expect(errors(rab({ itemCode: [], itemLabel: [], itemAmount: [] }))).toHaveProperty('itemLabel');
		expect(errors(rab({ itemLabel: Array(61).fill('A'), itemAmount: Array(61).fill('1') })).itemLabel).toContain('Maksimal 60 baris');
	});
	it('paket, kabar, dan keterangan foto', () => {
		expect(value(v.parsePackage(form({ name: 'P', price: '5.000', active: 'on' })))).toMatchObject({ price: 5000, active: true });
		expect(errors(v.parsePackage(form({ name: 'P', price: '' })))).toHaveProperty('price');
		expect(value(v.parseUpdate(form({ title: 'T', date: TODAY, phaseId: '', body: 'b' }), TODAY))).toMatchObject({ phaseId: null, published: false });
		expect(Object.keys(errors(v.parseUpdate(form({ date: '2027-01-01' }), TODAY)))).toEqual(['title', 'date', 'body']);
		expect(value(v.parseAlt(form({ alt: ' x ' })))).toBe('x');
	});
});

describe('isi halaman dan pengaturan', () => {
	const c = defaultContent;
	const content: Values = {
		notice: '', heroTitle: c.heroTitle, heroLead: c.heroLead, need: c.need, capacityNow: '160', capacityNew: '500', families: '300',
		verseText: c.verse.text, verseSource: c.verse.source, hadithBuildText: c.hadithBuild.text, hadithBuildSource: c.hadithBuild.source,
		hadithTrustText: c.hadithTrust.text, hadithTrustSource: c.hadithTrust.source, goalTitle: c.goals.map((g) => g.title), goalBody: c.goals.map((g) => g.body),
		groundbreakingPlan: c.groundbreakingPlan, groundbreakingActual: '', profile: c.profile, legal: c.legal.join('\n'), activities: c.activities.join('\n'),
		reporting: c.reporting.join('\r\n'), faqQ: [...c.faq.map((f) => f.q), ''], faqA: [...c.faq.map((f) => f.a), ''], address: c.address, mapsUrl: c.mapsUrl, reportUrl: c.reportUrl
	};
	it('isi bawaan lolos tanpa berubah sedikit pun', () => expect(value(v.parseContent(form(content)))).toEqual(c));
	it('menolak tautan berbahaya, angka aneh, dan pasangan yang tidak lengkap', () => {
		const e = errors(v.parseContent(form({ ...content, mapsUrl: 'javascript:alert(1)', capacityNow: '-1', faqA: [''], goalTitle: ['', 'x'], heroTitle: '' })));
		expect(Object.keys(e).sort()).toEqual(['capacityNow', 'faqA', 'goalTitle', 'heroTitle', 'mapsUrl']);
	});

	const d = defaultDonation;
	const settings: Values = {
		bank: d.bank, accountName: d.accountName, accountNumber: '', kitabisaLabel: d.kitabisa.map((k) => k.label), kitabisaUrl: d.kitabisa.map((k) => k.url),
		kitabisaActive: ['ya', 'ya'], confirmMessage: d.confirmMessage, openingAmount: '62.796.802', openingAsOf: d.opening.asOf, openingSource: d.opening.source
	};
	const parse = (over: Values) => v.parseDonationSettings(form({ ...settings, ...over }), TODAY);
	it('pengaturan bawaan lolos tanpa berubah; nomor rekening boleh kosong', () => {
		const { qrisMediaId: _, ...expected } = d;
		expect(value(parse({}))).toEqual(expected);
		expect(value(parse({ accountNumber: '1234-5678 90', accountVerified: 'on' }))).toMatchObject({ accountNumber: '1234567890', accountVerified: true });
	});
	it('status aktif mengikuti barisnya walau ada baris kosong', () => {
		const r = value(parse({ kitabisaLabel: ['', 'B'], kitabisaUrl: ['', 'https://kitabisa.com/b'], kitabisaActive: ['ya', 'tidak'] }));
		expect(r.kitabisa).toEqual([{ label: 'B', url: 'https://kitabisa.com/b', active: false }]);
	});
	it('kontak dan kesalahan', () => {
		expect(value(parse({ contactName: ['Panitia Uji', ''], contactRole: ['', ''], contactPhone: ['0800-000-0000', ''] })).contacts).toEqual([{ name: 'Panitia Uji', role: '', phone: '0800-0000-000' }]);
		const e = errors(parse({ accountNumber: '12a', kitabisaUrl: ['https://jahat.test', 'x'], kitabisaLabel: ['', 'B'], contactName: '', contactRole: 'x'.repeat(81), contactPhone: '1', openingAmount: 'x', openingAsOf: '2027-01-01' }));
		expect(Object.keys(e).sort()).toEqual(['accountNumber', 'contactName', 'contactPhone', 'contactRole', 'kitabisaLabel', 'kitabisaUrl', 'openingAmount', 'openingAsOf']);
		expect(e.kitabisaUrl).toMatch(/^Baris 1:/);
	});
});

describe('CSV', () => {
	it('mengutip dan mematikan rumus; angka tidak diubah', () => {
		expect(toCsv([['a,b', 'c"d', 'e\nf', -5], ['=1+1', '+62', '-x', '@SUM(A1)'], ['\tx', '\rx', 'aman', '=A,"B"']])).toBe(
			`\uFEFF"a,b","c""d","e\nf",-5\r\n'=1+1,'+62,'-x,'@SUM(A1)\r\n'\tx,"'\rx",aman,"'=A,""B"""\r\n`
		);
	});
});

describe('format', () => {
	it('uang, persen, tanggal', () => {
		expect(format.rupiah(62_796_802)).toBe('Rp62.796.802');
		expect(format.rupiah(-5000)).toBe('-Rp5.000');
		expect(format.angka(1234)).toBe('1.234');
		expect([2_380_000_000, 62_796_802, 999_999, 2_317_203_198].map(format.rupiahRingkas)).toEqual(['Rp2,38 miliar', 'Rp62,7 juta', 'Rp999.999', 'Rp2,31 miliar']);
		expect(format.persen(2.6)).toBe('2,6%');
		expect([format.tanggal('2026-01-09'), format.tanggalRingkas('2026-01-09'), format.bulan('2026-01')]).toEqual(['9 Januari 2026', '9 Jan 2026', 'Januari 2026']);
		expect([format.tanggal(''), format.tanggalRingkas('')]).toEqual(['', '']);
	});
	it('hari ini memakai WIB', () => {
		expect(format.hariIni(new Date('2026-12-28T16:59:59Z'))).toBe('2026-12-28');
		expect(format.hariIni(new Date('2026-12-28T17:00:00Z'))).toBe('2026-12-29');
	});
	it('paragraf, WhatsApp, dan nomor rekening', () => {
		expect(format.paragraf('a\n\n b\nc \n \n')).toEqual(['a', 'b\nc']);
		expect(format.waLink('0800-000-0000', 'a b')).toBe('https://wa.me/628000000000?text=a%20b');
		expect(format.waLink('+62800')).toBe('https://wa.me/62800');
		expect(format.waLink('')).toBe('');
		expect(format.kelompokRekening('1234567890')).toBe('1234 5678 90');
		expect([format.channelLabel.qris, format.statusLabel.berjalan]).toEqual(['QRIS', 'Sedang berjalan']);
	});
});
