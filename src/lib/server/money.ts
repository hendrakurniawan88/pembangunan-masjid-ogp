/** Donasi, donatur, dan pengeluaran: hanya untuk halaman admin, kecuali fundSummary yang tidak memuat data orang. */
import { randomUUID } from 'node:crypto';
import { rupiah, tanggal } from '../format.ts';
import type { Donation, Donor, Expense, FundSummary, Paged, PagedMoney } from '../types.ts';
import type { DonationInput, DonorInput, ExpenseInput } from '../validate.ts';
import { assertVersion, conflict, contains, log, paged, Refusal, snapshot, type ISql, type Sql, type TransactionSql } from './db.ts';

export const ADMIN_PAGE_SIZE = 50;
const NOT_SAVED = 'Belum tersimpan. Periksa isian yang ditandai merah.';

/** Panggil di dalam snapshot() bersama buku kas atau daftar lain yang harus cocok dengannya. */
export async function fundSummary(tx: ISql): Promise<FundSummary> {
	const [[total], monthly, byChannel] = await Promise.all([
		tx<(Omit<FundSummary, 'opening' | 'monthly' | 'byChannel'> & { openingAmount: number; openingAsOf: string })[]>`
			with o as (
				select (data->'opening'->>'amount')::bigint as amount, (data->'opening'->>'asOf')::date as as_of
				from settings where key = 'donasi'
			), t as (
				select coalesce(sum(amount), 0)::bigint as target from budget_items
			), d as (
				select coalesce(sum(amount), 0)::bigint as donated, count(*) as n, max(received_on) as last
				from donations where voided_at is null
			), e as (
				select coalesce(sum(amount), 0)::bigint as spent, max(spent_on) as last from expenses where voided_at is null
			), s as (
				select o.*, t.target, d.donated, d.n, e.spent, o.amount + d.donated as collected,
					greatest(o.as_of, d.last) as collected_latest, greatest(o.as_of, d.last, e.last) as latest
				from o, t, d, e
			)
			select target, amount as "openingAmount", as_of as "openingAsOf", donated, n as "donationCount", collected, spent,
				collected - spent as balance,
				greatest(0, target - collected) as shortfall,
				case when target = 0 then 0 else least(1000, collected * 1000 / target)::float8 / 10 end as percent,
				collected_latest as "collectedAsOf", latest as "asOf"
			from s`,
		tx<FundSummary['monthly']>`
			select to_char(date, 'YYYY-MM') as month, sum(masuk)::bigint as "in", sum(keluar)::bigint as "out"
			from (
				select received_on as date, amount as masuk, 0 as keluar from donations where voided_at is null
				union all
				select spent_on, 0, amount from expenses where voided_at is null
			) x group by 1 order by 1 desc`,
		tx<FundSummary['byChannel']>`
			select channel, sum(amount)::bigint as amount, count(*) as count
			from donations where voided_at is null group by channel order by 2 desc, 1`
	]);
	if (!total) throw new Error('Tabel settings kosong. Jalankan npm run db:migrate.');
	const { openingAmount, openingAsOf, ...rest } = total;
	return { ...rest, opening: { amount: openingAmount, asOf: openingAsOf }, monthly: [...monthly], byChannel: [...byChannel] };
}

/* ---------- Saldo awal ---------- */

/** Mengunci saldo awal, supaya donasi dan perubahan tanggal saldo awal yang bersamaan saling menunggu. */
async function lockOpening(tx: TransactionSql): Promise<string> {
	const [row] = await tx<{ asOf: string }[]>`
		select data->'opening'->>'asOf' as "asOf" from settings where key = 'donasi' for update`;
	if (!row) throw new Error('Tabel settings kosong. Jalankan npm run db:migrate.');
	return row.asOf;
}

const insideOpening = (asOf: string) =>
	`Tanggal donasi harus setelah ${tanggal(asOf)}, karena donasi sampai tanggal itu sudah termasuk saldo awal.`;

/* ---------- Donasi ---------- */

const donationColumns = (sql: ISql) => sql`
	d.id, d.received_on as "receivedOn", d.amount, d.channel, d.donor_id as "donorId", coalesce(dn.name, '') as "donorName",
	d.hide_name as "hideName", d.package_id as "packageId", coalesce(p.name, '') as "packageName", d.reference, d.note,
	d.voided_at as "voidedAt", d.void_reason as "voidReason", d.version, d.updated_by as "updatedBy", d.updated_at as "updatedAt"`;
const donationTables = (sql: ISql) => sql`
	from donations d left join donors dn on dn.id = d.donor_id left join packages p on p.id = d.package_id`;

export const getDonation = async (sql: ISql, id: string): Promise<Donation | undefined> =>
	(await sql<Donation[]>`select ${donationColumns(sql)} ${donationTables(sql)} where d.id = ${id}`)[0];

const lockDonation = async (tx: TransactionSql, id: string): Promise<Donation | undefined> =>
	(await tx<Donation[]>`select ${donationColumns(tx)} ${donationTables(tx)} where d.id = ${id} for update of d`)[0];

export interface DonationFilter {
	cari: string;
	bulan: string;
	cara: string;
	status: string;
}

const donationWhere = (sql: ISql, f: DonationFilter) => sql`
	where ${f.status === 'batal' ? sql`d.voided_at is not null` : sql`true`}
	${f.bulan ? sql`and to_char(d.received_on, 'YYYY-MM') = ${f.bulan}` : sql``}
	${f.cara ? sql`and d.channel = ${f.cara}` : sql``}
	${
		f.cari
			? sql`and (dn.name ilike ${contains(f.cari)} or dn.public_name ilike ${contains(f.cari)}
				or d.reference ilike ${contains(f.cari)} or d.note ilike ${contains(f.cari)})`
			: sql``
	}`;

/** Yang dibatalkan ikut di daftar tetapi tidak di jumlah, kecuali daftar memang disaring ke yang batal. */
export const listDonations = (sql: Sql, filter: DonationFilter, page: number): Promise<PagedMoney<Donation>> =>
	snapshot(sql, async (tx) => {
		const [{ total, sum }] = await tx<{ total: number; sum: number }[]>`
			select count(*) as total,
				coalesce(sum(d.amount) filter (where ${filter.status === 'batal'}::bool or d.voided_at is null), 0)::bigint as sum
			${donationTables(tx)} ${donationWhere(tx, filter)}`;
		const list = await paged(page, ADMIN_PAGE_SIZE, total, (limit, offset) => tx<Donation[]>`
			select ${donationColumns(tx)} ${donationTables(tx)} ${donationWhere(tx, filter)}
			order by d.received_on desc, d.created_at desc, d.id limit ${limit} offset ${offset}`);
		return { ...list, sum };
	});

export const exportDonations = (sql: Sql, filter: DonationFilter) =>
	sql<Donation[]>`
		select ${donationColumns(sql)} ${donationTables(sql)} ${donationWhere(sql, filter)}
		order by d.received_on desc, d.created_at desc, d.id`;

const moneyLabel = (amount: number, date: string) => `${rupiah(amount)}, ${tanggal(date)}`;
/** Isi donasi untuk riwayat: donatur hanya lewat id dan catatan tidak disalin, supaya data orang tidak tertinggal di riwayat. */
const donationTrace = (d: Donation) => ({
	receivedOn: d.receivedOn, amount: d.amount, channel: d.channel, donorId: d.donorId, hideName: d.hideName,
	packageId: d.packageId, reference: d.reference, note: d.note ? '(ada isinya)' : ''
});

const alreadyStored = () =>
	new Refusal(409, 'Data ini sudah tercatat sebelumnya dengan isi yang berbeda. Buka dari daftar bila ingin mengubahnya.');
const isVoided = () => new Refusal(409, 'Data ini sudah dibatalkan. Pulihkan dulu sebelum mengubahnya.');

/** version null = donasi baru. Formulir baru yang terkirim dua kali (id sama) tersimpan satu kali dan tetap dianggap berhasil. */
export const saveDonation = (sql: Sql, admin: string, id: string, version: number | null, input: DonationInput): Promise<void> =>
	sql.begin(async (tx) => {
		const asOf = await lockOpening(tx);
		const before = await lockDonation(tx, id);
		if (version === null) {
			if (before) {
				const same =
					before.receivedOn === input.receivedOn && before.amount === input.amount && before.channel === input.channel &&
					before.packageId === input.packageId && before.reference === input.reference && before.note === input.note &&
					before.hideName === input.hideName && !before.voidedAt &&
					(input.newDonorName ? before.donorName === input.newDonorName : before.donorId === input.donorId);
				if (!same) throw alreadyStored();
				return;
			}
		} else {
			assertVersion(before, version);
			if (before.voidedAt) throw isVoided();
		}
		if (input.receivedOn <= asOf) throw new Refusal(400, NOT_SAVED, { receivedOn: insideOpening(asOf) });
		if (input.packageId !== null && !(await tx`select 1 from packages where id = ${input.packageId} for key share`).length)
			throw new Refusal(400, NOT_SAVED, { packageId: 'Paket ini sudah tidak ada. Pilih yang lain.' });
		if (input.donorId && !(await tx`select 1 from donors where id = ${input.donorId} for key share`).length)
			throw new Refusal(400, NOT_SAVED, { donorId: 'Donatur ini sudah tidak ada. Pilih yang lain.' });

		let donorId = input.donorId;
		if (input.newDonorName) {
			donorId = randomUUID();
			await tx`insert into donors ${tx({ id: donorId, name: input.newDonorName, updated_by: admin })}`;
			await log(tx, admin, 'Menambah donatur', input.newDonorName, null, { berubah: ['name'], consentPublic: false });
		}
		const row = {
			received_on: input.receivedOn, amount: input.amount, channel: input.channel, donor_id: donorId, hide_name: input.hideName,
			package_id: input.packageId, reference: input.reference, note: input.note, updated_by: admin
		};
		if (before) await tx`update donations set ${tx(row)}, version = version + 1, updated_at = now() where id = ${id}`;
		else await tx`insert into donations ${tx({ id, ...row })}`;
		const { newDonorName: _, ...after } = input;
		await log(tx, admin, before ? 'Mengubah donasi' : 'Mencatat donasi', moneyLabel(input.amount, input.receivedOn),
			before ? donationTrace(before) : null, { id, ...after, donorId, note: !input.note ? '' : before?.note && before.note !== input.note ? '(diubah)' : '(ada isinya)' });
	});

/* ---------- Batal dan pulih ---------- */

/** reason null = memulihkan. Donasi yang dipulihkan diperiksa lagi terhadap tanggal saldo awal. */
const setVoid = (sql: Sql, admin: string, kind: 'donations' | 'expenses', id: string, version: number, reason: string | null): Promise<void> =>
	sql.begin(async (tx) => {
		const donation = kind === 'donations';
		const asOf = donation && reason === null ? await lockOpening(tx) : null;
		const [row] = await tx<{ version: number; date: string; amount: number; voided: boolean; reason: string }[]>`
			select version, ${tx(donation ? 'received_on' : 'spent_on')} as date, amount, voided_at is not null as voided, void_reason as reason
			from ${tx(kind)} where id = ${id} for update`;
		assertVersion(row, version);
		if (row.voided === (reason !== null)) throw conflict();
		if (asOf && row.date <= asOf) throw new Refusal(400, `Donasi tidak bisa dipulihkan. ${insideOpening(asOf)}`);
		await tx`
			update ${tx(kind)} set voided_at = ${reason === null ? null : tx`now()`}, void_reason = ${reason ?? ''},
				version = version + 1, updated_at = now(), updated_by = ${admin}
			where id = ${id}`;
		await log(tx, admin, `${reason === null ? 'Memulihkan' : 'Membatalkan'} ${donation ? 'donasi' : 'pengeluaran'}`,
			moneyLabel(row.amount, row.date), { id, dibatalkan: row.voided, alasan: row.reason }, { id, dibatalkan: reason !== null, alasan: reason ?? '' });
	});

export const voidDonation = (sql: Sql, admin: string, id: string, version: number, reason: string) =>
	setVoid(sql, admin, 'donations', id, version, reason);
export const restoreDonation = (sql: Sql, admin: string, id: string, version: number) =>
	setVoid(sql, admin, 'donations', id, version, null);
export const voidExpense = (sql: Sql, admin: string, id: string, version: number, reason: string) =>
	setVoid(sql, admin, 'expenses', id, version, reason);
export const restoreExpense = (sql: Sql, admin: string, id: string, version: number) =>
	setVoid(sql, admin, 'expenses', id, version, null);

/* ---------- Donatur ---------- */

const donorColumns = (sql: ISql) => sql`
	n.id, n.name, n.public_name as "publicName", n.consent_public as "consentPublic", n.consent_note as "consentNote",
	n.phone, n.email, n.address, n.note, n.version,
	(select count(*) from donations d where d.donor_id = n.id and d.voided_at is null) as "donationCount",
	(select coalesce(sum(amount), 0)::bigint from donations d where d.donor_id = n.id and d.voided_at is null) as "donationTotal"`;

export const listDonors = (sql: Sql, cari: string, page: number): Promise<Paged<Donor>> =>
	snapshot(sql, async (tx) => {
		const where = tx`${
			cari
				? tx`where n.name ilike ${contains(cari)} or n.public_name ilike ${contains(cari)}`
				: tx``
		}`;
		const [{ total }] = await tx<{ total: number }[]>`select count(*) as total from donors n ${where}`;
		return paged(page, ADMIN_PAGE_SIZE, total, (limit, offset) => tx<Donor[]>`
			select ${donorColumns(tx)} from donors n ${where} order by lower(n.name), n.id limit ${limit} offset ${offset}`);
	});

export const getDonor = (sql: Sql, id: string): Promise<{ donor: Donor; donations: Donation[] } | null> =>
	snapshot(sql, async (tx) => {
		const [donor] = await tx<Donor[]>`select ${donorColumns(tx)} from donors n where n.id = ${id}`;
		if (!donor) return null;
		const donations = await tx<Donation[]>`
			select ${donationColumns(tx)} ${donationTables(tx)} where d.donor_id = ${id}
			order by d.received_on desc, d.created_at desc, d.id`;
		return { donor, donations: [...donations] };
	});

export const donorOptions = async (sql: ISql): Promise<{ id: string; name: string; publicLabel: string }[]> => [
	...(await sql<{ id: string; name: string; publicLabel: string }[]>`
		select id, name, case when consent_public then coalesce(nullif(public_name, ''), name) else 'Hamba Allah' end as "publicLabel"
		from donors order by lower(name), id`)
];

const donorRow = (d: DonorInput) => ({
	name: d.name, public_name: d.publicName, consent_public: d.consentPublic, consent_note: d.consentNote,
	phone: d.phone, email: d.email, address: d.address, note: d.note
});

/** version null = donatur baru. Riwayat hanya memuat nama kolom yang berubah, bukan isinya. */
export const saveDonor = (sql: Sql, admin: string, id: string, version: number | null, input: DonorInput): Promise<void> =>
	sql.begin(async (tx) => {
		if (version === null) {
			await tx`insert into donors ${tx({ id, ...donorRow(input), updated_by: admin })}`;
			const filled = (Object.keys(input) as (keyof DonorInput)[]).filter((k) => input[k]);
			await log(tx, admin, 'Menambah donatur', input.name, null, { berubah: filled, consentPublic: input.consentPublic });
			return;
		}
		const [before] = await tx<(DonorInput & { version: number })[]>`
			select name, public_name as "publicName", consent_public as "consentPublic", consent_note as "consentNote",
				phone, email, address, note, version
			from donors where id = ${id} for update`;
		assertVersion(before, version);
		await tx`
			update donors set ${tx(donorRow(input))}, version = version + 1, updated_at = now(), updated_by = ${admin} where id = ${id}`;
		const changed = (Object.keys(input) as (keyof DonorInput)[]).filter((k) => input[k] !== before[k]);
		await log(tx, admin, 'Mengubah donatur', input.name, { consentPublic: before.consentPublic },
			{ berubah: changed, consentPublic: input.consentPublic });
	});

/** Data orangnya hilang; donasinya tetap tercatat sebagai Hamba Allah, sehingga total tidak berubah. */
export const deleteDonor = (sql: Sql, admin: string, id: string, version: number): Promise<void> =>
	sql.begin(async (tx) => {
		// Urutan kunci sama dengan saveDonation, supaya keduanya tidak saling mengunci.
		await lockOpening(tx);
		const [row] = await tx<{ name: string; version: number }[]>`select name, version from donors where id = ${id} for update`;
		assertVersion(row, version);
		const donations = await tx<{ id: string }[]>`select id from donations where donor_id = ${id}`;
		await tx`delete from donors where id = ${id}`;
		await log(tx, admin, 'Menghapus donatur', row.name, { id, donasi: donations.map((d) => d.id) }, null);
	});

/* ---------- Pengeluaran ---------- */

const expenseColumns = (sql: ISql) => sql`
	e.id, e.spent_on as "spentOn", e.amount, e.description, e.budget_group_id as "budgetGroupId",
	coalesce(g.title, '') as "budgetGroupTitle", e.vendor, e.reference, e.note, e.voided_at as "voidedAt",
	e.void_reason as "voidReason", e.version, e.updated_by as "updatedBy", e.updated_at as "updatedAt"`;
const expenseTables = (sql: ISql) => sql`from expenses e left join budget_groups g on g.id = e.budget_group_id`;

export const getExpense = async (sql: ISql, id: string): Promise<Expense | undefined> =>
	(await sql<Expense[]>`select ${expenseColumns(sql)} ${expenseTables(sql)} where e.id = ${id}`)[0];

export interface ExpenseFilter {
	cari: string;
	bulan: string;
	kelompok: string;
	status: string;
}

export const listExpenses = (sql: Sql, f: ExpenseFilter, page: number): Promise<PagedMoney<Expense>> =>
	snapshot(sql, async (tx) => {
		const where = tx`
			where ${f.status === 'batal' ? tx`e.voided_at is not null` : tx`true`}
			${f.bulan ? tx`and to_char(e.spent_on, 'YYYY-MM') = ${f.bulan}` : tx``}
			${f.kelompok ? tx`and e.budget_group_id = ${f.kelompok}` : tx``}
			${
				f.cari
					? tx`and (e.description ilike ${contains(f.cari)} or e.vendor ilike ${contains(f.cari)}
						or e.reference ilike ${contains(f.cari)} or e.note ilike ${contains(f.cari)})`
					: tx``
			}`;
		const [{ total, sum }] = await tx<{ total: number; sum: number }[]>`
			select count(*) as total,
				coalesce(sum(e.amount) filter (where ${f.status === 'batal'}::bool or e.voided_at is null), 0)::bigint as sum
			${expenseTables(tx)} ${where}`;
		const list = await paged(page, ADMIN_PAGE_SIZE, total, (limit, offset) => tx<Expense[]>`
			select ${expenseColumns(tx)} ${expenseTables(tx)} ${where}
			order by e.spent_on desc, e.created_at desc, e.id limit ${limit} offset ${offset}`);
		return { ...list, sum };
	});

const expenseTrace = (e: ExpenseInput): ExpenseInput => ({
	spentOn: e.spentOn, amount: e.amount, description: e.description, budgetGroupId: e.budgetGroupId,
	vendor: e.vendor, reference: e.reference, note: e.note
});

/** version null = pengeluaran baru; kiriman ganda dengan id sama tersimpan satu kali. */
export const saveExpense = (sql: Sql, admin: string, id: string, version: number | null, input: ExpenseInput): Promise<void> =>
	sql.begin(async (tx) => {
		if (input.budgetGroupId !== null && !(await tx`select 1 from budget_groups where id = ${input.budgetGroupId} for key share`).length)
			throw new Refusal(400, NOT_SAVED, { budgetGroupId: 'Kelompok RAB ini sudah tidak ada. Pilih yang lain.' });
		const row = {
			spent_on: input.spentOn, amount: input.amount, description: input.description, budget_group_id: input.budgetGroupId,
			vendor: input.vendor, reference: input.reference, note: input.note, updated_by: admin
		};
		const label = `${input.description}, ${moneyLabel(input.amount, input.spentOn)}`;
		if (version === null) {
			const added = await tx`insert into expenses ${tx({ id, ...row })} on conflict (id) do nothing returning id`;
			if (!added.length) {
				const stored = await getExpense(tx, id);
				if (!stored || stored.voidedAt || JSON.stringify(expenseTrace(stored)) !== JSON.stringify(expenseTrace(input))) throw alreadyStored();
				return;
			}
			await log(tx, admin, 'Mencatat pengeluaran', label, null, { id, ...input });
			return;
		}
		const [before] = await tx<Expense[]>`select ${expenseColumns(tx)} ${expenseTables(tx)} where e.id = ${id} for update of e`;
		assertVersion(before, version);
		if (before.voidedAt) throw isVoided();
		await tx`update expenses set ${tx(row)}, version = version + 1, updated_at = now() where id = ${id}`;
		await log(tx, admin, 'Mengubah pengeluaran', label, expenseTrace(before), { id, ...input });
	});
