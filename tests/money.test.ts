import { randomUUID } from 'node:crypto';
import type { Sql } from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { migrate } from '../scripts/migrate.ts';
import { defaultContent, defaultDonation } from '../src/lib/content.ts';
import { snapshot } from '../src/lib/server/db.ts';
import * as money from '../src/lib/server/money.ts';
import * as project from '../src/lib/server/project.ts';
import { getReport, getSite } from '../src/lib/server/public.ts';
import type { DonationInput, DonorInput, ExpenseInput } from '../src/lib/validate.ts';
import { A, openDatabase } from './database.ts';

let sql: Sql;
let close: () => Promise<void>;
beforeAll(async () => void ({ sql, close } = await openDatabase()));
afterAll(() => close?.());
beforeEach(async () => {
	await sql`truncate donations, expenses, donors, history`;
	await sql`update settings set data = ${sql.json(defaultDonation as never)} where key = 'donasi'`;
});

const OPENING = 62_796_802;
const TARGET = 2_380_000_000;
const NONE = { cari: '', bulan: '', cara: '', status: '' };
const donation = (over: Partial<DonationInput> = {}): DonationInput => ({
	receivedOn: '2026-02-10', amount: 1_000_000, channel: 'transfer', donorId: null, newDonorName: '', packageId: null,
	reference: '', note: '', hideName: false, ...over
});
const expense = (over: Partial<ExpenseInput> = {}): ExpenseInput => ({
	spentOn: '2026-03-05', amount: 400_000, description: 'Semen uji', budgetGroupId: null, vendor: '', reference: '', note: '', ...over
});
const donor = (over: Partial<DonorInput> = {}): DonorInput => ({
	name: 'Donatur Uji Satu', publicName: '', consentPublic: false, consentNote: '', phone: '', email: '', address: '', note: '', ...over
});
const funds = () => snapshot(sql, money.fundSummary);
const give = async (over: Partial<DonationInput> = {}) => {
	const id = randomUUID();
	await money.saveDonation(sql, A, id, null, donation(over));
	return id;
};
const spend = async (over: Partial<ExpenseInput> = {}) => {
	const id = randomUUID();
	await money.saveExpense(sql, A, id, null, expense(over));
	return id;
};
const setOpening = async (asOf: string, amount = OPENING) => {
	const { donation: d, version } = await project.getDonationSettings(sql);
	const { qrisMediaId: _, ...input } = d;
	return project.saveDonationSettings(sql, A, version, { ...input, opening: { ...d.opening, asOf, amount } });
};

describe('data awal', () => {
	it('jumlah RAB dan kekurangan sesuai proposal, tanpa donasi atau pengeluaran', async () => {
		expect(await funds()).toEqual({
			target: TARGET, opening: { amount: OPENING, asOf: '2026-01-09' }, donated: 0, donationCount: 0, collected: OPENING, spent: 0,
			balance: OPENING, shortfall: 2_317_203_198, percent: 2.6, collectedAsOf: '2026-01-09', asOf: '2026-01-09', monthly: [], byChannel: []
		});
		const site = await getSite(sql);
		expect(site.content).toEqual(defaultContent);
		expect(site.budget.map((g) => g.total).reduce((a, b) => a + b)).toBe(TARGET);
		expect(site.phases.map((p) => [p.status, p.progress])).toEqual(Array(4).fill(['rencana', 0]));
		expect(site.packages).toHaveLength(3);
	});
	it('migrasi ulang tidak menimpa isi yang sudah disunting', async () => {
		const { content, version } = await project.getContentSettings(sql);
		await project.saveContent(sql, A, version, { ...content, notice: 'Sudah disunting' });
		expect(await migrate(sql)).toBe(false);
		expect((await project.getContentSettings(sql)).content.notice).toBe('Sudah disunting');
		expect((await funds()).target).toBe(TARGET);
	});
});

describe('jumlah dana', () => {
	it('mengikuti donasi, pembatalan, pemulihan, dan pengeluaran', async () => {
		await give({ amount: 5_000_000, channel: 'qris' });
		const id = await give({ amount: 2_000_000, receivedOn: '2026-04-01' });
		await spend();
		expect(await funds()).toMatchObject({
			donated: 7_000_000, donationCount: 2, collected: OPENING + 7_000_000, spent: 400_000, balance: OPENING + 6_600_000,
			shortfall: TARGET - OPENING - 7_000_000, asOf: '2026-04-01',
			monthly: [
				{ month: '2026-04', in: 2_000_000, out: 0 },
				{ month: '2026-03', in: 0, out: 400_000 },
				{ month: '2026-02', in: 5_000_000, out: 0 }
			],
			byChannel: [{ channel: 'qris', amount: 5_000_000, count: 1 }, { channel: 'transfer', amount: 2_000_000, count: 1 }]
		});
		await money.voidDonation(sql, A, id, 1, 'Salah catat');
		expect(await funds()).toMatchObject({ donated: 5_000_000, donationCount: 1, asOf: '2026-03-05' });
		await money.restoreDonation(sql, A, id, 2);
		expect(await funds()).toMatchObject({ donated: 7_000_000, donationCount: 2 });
	});
	it('pengeluaran tidak memajukan tanggal dana terkumpul', async () => {
		await spend({ spentOn: '2026-12-01' });
		expect(await funds()).toMatchObject({ collected: OPENING, collectedAsOf: '2026-01-09', asOf: '2026-12-01' });
		await give({ receivedOn: '2026-02-10' });
		expect(await funds()).toMatchObject({ collectedAsOf: '2026-02-10', asOf: '2026-12-01' });
	});
	it('nominal terbesar tetap tepat, dan kekurangan serta persen tidak melewati batas', async () => {
		await give({ amount: 999_999_999_999 });
		await give({ amount: 999_999_999_999 });
		expect(await funds()).toMatchObject({ collected: 1_999_999_999_998 + OPENING, shortfall: 0, percent: 100 });
	});
	it('jumlah, tabel bulanan, RAB, dan buku kas selalu cocok, juga saat ada yang menulis', async () => {
		const [group] = await project.listBudget(sql);
		await Promise.all([
			...Array.from({ length: 40 }, (_, i) => give({ amount: 1000 + i, receivedOn: `2026-0${2 + (i % 5)}-15` })),
			...Array.from({ length: 25 }, (_, i) => spend({ amount: 10 + i, spentOn: `2026-0${3 + (i % 4)}-15`, budgetGroupId: group.id })),
			...Array.from({ length: 10 }, async () => {
				const { funds: f, ledger } = await getReport(sql, '', 1);
				expect(ledger.total).toBeGreaterThanOrEqual(f!.donationCount);
				if (ledger.pages === 1)
					expect(ledger.rows.reduce((n, r) => n + (r.kind === 'masuk' ? r.amount : -r.amount), 0)).toBe(f!.donated - f!.spent);
			})
		]);
		const one = await getReport(sql, '', 1);
		const two = await getReport(sql, '', 2);
		const rows = [...one.ledger.rows, ...two.ledger.rows];
		const sum = (kind: string) => rows.filter((r) => r.kind === kind).reduce((n, r) => n + r.amount, 0);
		expect(one.ledger).toMatchObject({ total: 65, pages: 2, page: 1 });
		expect([one.ledger.rows.length, two.ledger.rows.length]).toEqual([50, 15]);
		expect(sum('masuk')).toBe(one.funds!.donated);
		expect(sum('keluar')).toBe(one.funds!.spent);
		expect(one.funds!.monthly.reduce((n, m) => n + m.in, 0)).toBe(one.funds!.donated);
		expect(one.funds!.monthly.reduce((n, m) => n + m.out, 0)).toBe(one.funds!.spent);
		expect(one.budget[0].spent).toBe(one.funds!.spent);
		expect(rows.map((r) => r.date)).toEqual(rows.map((r) => r.date).toSorted().reverse());
		expect(new Set(rows.map((r) => `${r.kind}${r.amount}`)).size).toBe(65);
		expect((await getReport(sql, 'keluar', 99)).ledger).toMatchObject({ total: 25, page: 1 });
		expect((await getReport(sql, 'masuk', 1)).ledger.rows.every((r) => r.kind === 'masuk')).toBe(true);
	});
	it('urutan halaman tetap walau tanggal dan waktu catatnya sama', async () => {
		await sql`insert into donations (id, received_on, amount, channel, updated_by, created_at)
			select gen_random_uuid(), '2026-02-01', n, 'tunai', ${A}, '2026-02-01T00:00:00Z' from generate_series(1, 120) n`;
		const seen = [];
		for (const page of [1, 2, 3]) seen.push(...(await getReport(sql, '', page)).ledger.rows.map((r) => r.amount));
		expect(new Set(seen).size).toBe(120);
	});
});

describe('tanggal saldo awal', () => {
	it('donasi pada atau sebelum tanggal saldo awal ditolak', async () => {
		for (const receivedOn of ['2026-01-09', '2025-12-31'])
			await expect(give({ receivedOn })).rejects.toMatchObject({ status: 400, errors: { receivedOn: expect.stringContaining('9 Januari 2026') } });
		const id = await give({ receivedOn: '2026-01-10' });
		await expect(money.saveDonation(sql, A, id, 1, donation({ receivedOn: '2026-01-09' }))).rejects.toMatchObject({ status: 400 });
		expect((await funds()).donationCount).toBe(1);
	});
	it('tidak bisa dimajukan melewati donasi yang tercatat; donasi batal tidak menghalangi tetapi tidak bisa dipulihkan', async () => {
		const id = await give({ receivedOn: '2026-02-10' });
		await expect(setOpening('2026-02-10')).rejects.toMatchObject({ status: 400, errors: { openingAsOf: expect.stringContaining('10 Februari 2026') } });
		await setOpening('2026-02-09');
		await money.voidDonation(sql, A, id, 1, 'Salah catat');
		await setOpening('2026-02-28', 70_000_000);
		await expect(money.restoreDonation(sql, A, id, 2)).rejects.toMatchObject({ status: 400, message: expect.stringContaining('28 Februari 2026') });
		expect(await funds()).toMatchObject({ donated: 0, collected: 70_000_000 });
		const [h] = await sql`select before, after from history where action = 'Mengubah saldo awal' order by id desc limit 1`;
		expect(h).toMatchObject({ before: { amount: OPENING, asOf: '2026-02-09' }, after: { amount: 70_000_000, asOf: '2026-02-28' } });
	});
	it('tetap berlaku saat donasi dan saldo awal diubah bersamaan', async () => {
		for (let i = 0; i < 15; i++) {
			await sql`truncate donations`;
			await sql`update settings set data = ${sql.json(defaultDonation as never)} where key = 'donasi'`;
			const r = await Promise.allSettled([give({ receivedOn: '2026-05-01' }), setOpening('2026-05-31'), give({ receivedOn: '2026-05-02' })]);
			expect(r.some((x) => x.status === 'fulfilled')).toBe(true);
			const f = await funds();
			const [{ bad }] = await sql`select count(*) as bad from donations where received_on <= ${f.opening.asOf}`;
			expect(bad).toBe(0);
		}
	});
});

describe('menyimpan donasi dan pengeluaran', () => {
	it('kiriman ganda tersimpan satu kali dan tetap berhasil, termasuk donatur barunya', async () => {
		const id = randomUUID();
		const input = donation({ newDonorName: 'Donatur Uji Satu' });
		await Promise.all([1, 2, 3].map(() => money.saveDonation(sql, A, id, null, input)));
		expect((await money.listDonors(sql, '', 1)).rows).toMatchObject([{ name: 'Donatur Uji Satu', donationCount: 1, donationTotal: 1_000_000, consentPublic: false }]);
		expect((await funds()).donationCount).toBe(1);
		await expect(money.saveDonation(sql, A, id, null, { ...input, amount: 5 })).rejects.toMatchObject({ status: 409 });

		const e = randomUUID();
		await Promise.all([1, 2, 3].map(() => money.saveExpense(sql, A, e, null, expense())));
		await expect(money.saveExpense(sql, A, e, null, expense({ amount: 5 }))).rejects.toMatchObject({ status: 409 });
		expect((await funds()).spent).toBe(400_000);
		expect(await sql`select action from history order by id`).toHaveLength(3);
	});
	it('versi lama ditolak dan tidak mengubah apa pun', async () => {
		const d = await give();
		const e = await spend();
		const r = await Promise.allSettled([2, 3, 4].map((amount) => money.saveDonation(sql, A, d, 1, donation({ amount }))));
		expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
		await money.saveExpense(sql, A, e, 1, expense({ amount: 7 }));
		for (const stale of [
			() => money.saveDonation(sql, A, d, 1, donation()),
			() => money.voidDonation(sql, A, d, 1, 'x'),
			() => money.restoreDonation(sql, A, d, 2),
			() => money.saveExpense(sql, A, e, 1, expense()),
			() => money.voidExpense(sql, A, e, 1, 'x'),
			() => money.saveDonation(sql, A, randomUUID(), 1, donation())
		])
			await expect(stale()).rejects.toMatchObject({ status: 409 });
		expect((await money.getExpense(sql, e))).toMatchObject({ amount: 7, version: 2, voidedAt: null });
	});
	it('yang dibatalkan tetap di daftar, tidak bisa disunting, dan bisa dipulihkan', async () => {
		const id = await spend();
		await money.voidExpense(sql, A, id, 1, 'Nota ganda');
		expect(await money.getExpense(sql, id)).toMatchObject({ voidReason: 'Nota ganda', voidedAt: expect.stringMatching(/^\d{4}-.*Z$/), updatedBy: A });
		await expect(money.saveExpense(sql, A, id, 2, expense())).rejects.toMatchObject({ status: 409, message: expect.stringContaining('Pulihkan dulu') });
		await expect(money.voidExpense(sql, A, id, 2, 'lagi')).rejects.toMatchObject({ status: 409 });
		const list = (status: string) => money.listExpenses(sql, { cari: '', bulan: '', kelompok: '', status }, 1);
		expect(await list('')).toMatchObject({ total: 1, sum: 0 });
		expect(await list('batal')).toMatchObject({ total: 1, sum: 400_000 });
		await money.restoreExpense(sql, A, id, 2);
		expect(await list('')).toMatchObject({ total: 1, sum: 400_000 });
		expect(await list('batal')).toMatchObject({ total: 0, sum: 0, pages: 1 });
		const d = await give();
		await money.voidDonation(sql, A, d, 1, 'Salah');
		await expect(money.saveDonation(sql, A, d, 2, donation())).rejects.toMatchObject({ status: 409 });
	});
	it('menolak paket, donatur, dan kelompok yang tidak ada', async () => {
		await expect(give({ packageId: 9999 })).rejects.toMatchObject({ errors: { packageId: expect.any(String) } });
		await expect(give({ donorId: randomUUID() })).rejects.toMatchObject({ errors: { donorId: expect.any(String) } });
		await expect(spend({ budgetGroupId: 9999 })).rejects.toMatchObject({ errors: { budgetGroupId: expect.any(String) } });
	});
	it('menyaring daftar dan ekspor; % dicari apa adanya', async () => {
		await give({ newDonorName: 'Donatur Uji 100%', reference: 'REF-1', channel: 'tunai' });
		await give({ amount: 3_000_000, receivedOn: '2026-03-01' });
		const find = async (f: object) => (await money.listDonations(sql, { ...NONE, ...f }, 1)).total;
		expect(await find({ cari: '0%' })).toBe(1);
		expect(await find({ cari: '1%0' })).toBe(0);
		expect(await find({ cari: 'ref-1' })).toBe(1);
		expect(await find({ bulan: '2026-03' })).toBe(1);
		expect(await find({ cara: 'tunai' })).toBe(1);
		expect(await money.exportDonations(sql, { ...NONE, cara: 'tunai' })).toHaveLength(1);
		const [group] = await project.listBudget(sql);
		await spend({ budgetGroupId: group.id, vendor: 'Toko Uji' });
		const e = await money.listExpenses(sql, { cari: 'toko', bulan: '2026-03', kelompok: String(group.id), status: '' }, 1);
		expect(e.rows).toMatchObject([{ budgetGroupTitle: group.title }]);
	});
});

describe('donatur', () => {
	it('nama hanya tampil dengan izin, dan bisa disembunyikan per donasi', async () => {
		const id = randomUUID();
		await money.saveDonor(sql, A, id, null, donor());
		await give({ donorId: id, packageId: (await project.listPackages(sql))[0].id });
		const labels = async () => (await getReport(sql, 'masuk', 1)).ledger.rows.map((r) => r.label);
		expect(await labels()).toEqual(['Hamba Allah']);
		expect((await getSite(sql)).latest[0].detail).toBe('Transfer bank · Wakaf Kolom');
		await money.saveDonor(sql, A, id, 1, donor({ consentPublic: true, consentNote: 'WA' }));
		expect(await labels()).toEqual(['Donatur Uji Satu']);
		await money.saveDonor(sql, A, id, 2, donor({ consentPublic: true, consentNote: 'WA', publicName: 'Keluarga Uji' }));
		expect(await labels()).toEqual(['Keluarga Uji']);
		await give({ donorId: id, hideName: true, receivedOn: '2026-02-11' });
		expect(await labels()).toEqual(['Hamba Allah', 'Keluarga Uji']);
	});
	it('formulir donasi menunjukkan nama yang benar-benar akan tampil', async () => {
		const label = async (over: Parameters<typeof donor>[0]) => {
			const id = randomUUID();
			await money.saveDonor(sql, A, id, null, donor(over));
			return (await money.donorOptions(sql)).find((d) => d.id === id)?.publicLabel;
		};
		expect(await label({ name: 'Donatur Uji Satu' })).toBe('Hamba Allah');
		expect(await label({ name: 'Donatur Uji Dua', consentPublic: true })).toBe('Donatur Uji Dua');
		expect(await label({ name: 'Donatur Uji Tiga', consentPublic: true, publicName: 'Keluarga Uji' })).toBe('Keluarga Uji');
	});
	it('riwayat tidak menyalin kontak, hanya nama kolom yang berubah', async () => {
		const id = randomUUID();
		await money.saveDonor(sql, A, id, null, donor({ phone: '0800-000-0000', email: 'uji@contoh.test', address: 'Alamat Uji', note: 'Catatan Uji' }));
		await money.saveDonor(sql, A, id, 1, donor({ phone: '0800-000-1111', email: 'uji@contoh.test', address: 'Alamat Uji', note: 'Catatan Uji' }));
		const history = JSON.stringify(await sql`select before, after, label from history`);
		for (const secret of ['0800', 'uji@contoh.test', 'Alamat Uji', 'Catatan Uji']) expect(history).not.toContain(secret);
		const [h] = await sql`select after from history order by id desc limit 1`;
		expect(h.after.berubah).toEqual(['phone']);
	});
	it('riwayat donasi hanya mencatat bahwa catatan ada atau diubah, bukan isinya', async () => {
		const id = await give({ note: 'Rahasia satu' });
		await money.saveDonation(sql, A, id, 1, donation({ note: 'Rahasia dua' }));
		const log = await sql<{ note: string }[]>`select after->>'note' as note from history where after ? 'note' order by id`;
		expect(log.map((r) => r.note)).toEqual(['(ada isinya)', '(diubah)']);
		expect(JSON.stringify(await sql`select before, after from history`)).not.toContain('Rahasia');
	});
	it('pencarian donatur hanya lewat nama', async () => {
		await money.saveDonor(sql, A, randomUUID(), null, donor({ phone: '0800-000-0000', email: 'uji@contoh.test' }));
		const count = async (cari: string) => (await money.listDonors(sql, cari, 1)).rows.length;
		expect(await Promise.all(['uji satu', '0800', 'contoh.test'].map(count))).toEqual([1, 0, 0]);
	});
	it('menghapus donatur menghilangkan datanya tanpa mengubah jumlah', async () => {
		const id = randomUUID();
		await money.saveDonor(sql, A, id, null, donor({ consentPublic: true }));
		await give({ donorId: id });
		expect((await money.getDonor(sql, id))?.donations).toHaveLength(1);
		await expect(money.deleteDonor(sql, A, id, 9)).rejects.toMatchObject({ status: 409 });
		await money.deleteDonor(sql, A, id, 1);
		expect(await money.getDonor(sql, id)).toBeNull();
		expect((await funds()).donated).toBe(1_000_000);
		expect((await getSite(sql)).latest[0].label).toBe('Hamba Allah');
		expect(await money.donorOptions(sql)).toEqual([]);
	});
});
