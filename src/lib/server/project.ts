/** Fase, RAB, paket, kabar, pengaturan, dan riwayat: sisi admin. */
import { randomBytes, randomUUID } from 'node:crypto';
import { defaultContent, defaultDonation } from '../content.ts';
import { hariIni, tanggal } from '../format.ts';
import type {
	BudgetGroup,
	DonationSettings,
	FundSummary,
	HistoryRow,
	PackageAdmin,
	Paged,
	Phase,
	ProjectUpdate,
	SiteContent,
	Versioned
} from '../types.ts';
import { slug, type BudgetInput, type DonationSettingsInput, type PackageInput, type PhaseInput, type UpdateInput } from '../validate.ts';
import { assertVersion, log, paged, Refusal, snapshot, type ISql, type Sql, type TransactionSql } from './db.ts';
import { MAX_PHOTOS, type StoredImage } from './images.ts';
import { fundSummary } from './money.ts';

const NOT_SAVED = 'Belum tersimpan. Periksa isian yang ditandai merah.';

/* ---------- Fase ---------- */

export const listPhases = async (sql: ISql): Promise<Versioned<Phase>[]> => [
	...(await sql<Versioned<Phase>[]>`
		select id, title, month_start as "monthStart", month_end as "monthEnd", items, goal, status, progress,
			coalesce(started_on::text, '') as "startedOn", coalesce(finished_on::text, '') as "finishedOn", note, version
		from phases order by position, id`)
];

export const savePhase = (sql: Sql, admin: string, id: number, version: number, p: PhaseInput): Promise<void> =>
	sql.begin(async (tx) => {
		await tx`select 1 from phases where id = ${id} for update`;
		const before = (await listPhases(tx)).find((x) => x.id === id);
		assertVersion(before, version);
		await tx`
			update phases set ${tx({
				title: p.title, month_start: p.monthStart, month_end: p.monthEnd, items: tx.json(p.items), goal: p.goal, status: p.status,
				progress: p.progress, started_on: p.startedOn || null, finished_on: p.finishedOn || null, note: p.note, updated_by: admin
			})}, version = version + 1, updated_at = now() where id = ${id}`;
		await log(tx, admin, 'Mengubah fase', p.title, before, p);
	});

/* ---------- RAB ---------- */

export const listBudget = async (sql: ISql): Promise<Versioned<BudgetGroup>[]> => [
	...(await sql<Versioned<BudgetGroup>[]>`
		select g.id, g.code, g.title, g.note, g.version,
			coalesce((select jsonb_agg(jsonb_build_object('code', i.code, 'label', i.label, 'amount', i.amount) order by i.position, i.id)
				from budget_items i where i.group_id = g.id), '[]') as items,
			(select coalesce(sum(i.amount), 0)::bigint from budget_items i where i.group_id = g.id) as total,
			(select coalesce(sum(e.amount), 0)::bigint from expenses e where e.budget_group_id = g.id and e.voided_at is null) as spent
		from budget_groups g order by g.position, g.id`)
];

export const adminBudget = (sql: Sql): Promise<{ groups: Versioned<BudgetGroup>[]; total: number }> =>
	snapshot(sql, async (tx) => {
		const groups = await listBudget(tx);
		const [{ total }] = await tx<{ total: number }[]>`select coalesce(sum(amount), 0)::bigint as total from budget_items`;
		return { groups, total };
	});

/** id null = kelompok baru. */
export const saveBudget = (sql: Sql, admin: string, id: number | null, version: number, input: BudgetInput): Promise<void> =>
	sql.begin(async (tx) => {
		const { items, ...head } = input;
		let groupId = id;
		let before: BudgetGroup | null = null;
		if (groupId === null) {
			const [row] = await tx<{ id: number }[]>`
				insert into budget_groups (position, code, title, note, updated_by)
				select coalesce(max(position), -1) + 1, ${head.code}, ${head.title}, ${head.note}, ${admin} from budget_groups
				returning id`;
			groupId = row.id;
		} else {
			await tx`select 1 from budget_groups where id = ${groupId} for update`;
			const found = (await listBudget(tx)).find((g) => g.id === id);
			assertVersion(found, version);
			before = found;
			await tx`
				update budget_groups set ${tx({ ...head, updated_by: admin })}, version = version + 1, updated_at = now() where id = ${groupId}`;
			await tx`delete from budget_items where group_id = ${groupId}`;
		}
		await tx`insert into budget_items ${tx(items.map((item, position) => ({ group_id: groupId, position, ...item })))}`;
		await log(tx, admin, before ? 'Mengubah RAB' : 'Menambah kelompok RAB', `${input.code}. ${input.title}`,
			before && { code: before.code, title: before.title, note: before.note, items: before.items }, input);
	});

export const deleteBudget = (sql: Sql, admin: string, id: number, version: number): Promise<void> =>
	sql.begin(async (tx) => {
		await tx`select 1 from budget_groups where id = ${id} for update`;
		const before = (await listBudget(tx)).find((g) => g.id === id);
		assertVersion(before, version);
		if ((await tx`select 1 from expenses where budget_group_id = ${id} limit 1`).length)
			throw new Refusal(409, 'Kelompok ini tidak bisa dihapus karena sudah dipakai di pengeluaran, termasuk yang dibatalkan.');
		await tx`delete from budget_groups where id = ${id}`;
		await log(tx, admin, 'Menghapus kelompok RAB', `${before.code}. ${before.title}`, before, null);
	});

export const budgetOptions = async (sql: ISql): Promise<{ id: number; title: string }[]> => [
	...(await sql<{ id: number; title: string }[]>`select id, title from budget_groups order by position, id`)
];

/* ---------- Paket ---------- */

export const listPackages = async (sql: ISql): Promise<PackageAdmin[]> => [
	...(await sql<PackageAdmin[]>`
		select id, name, price, unit, description, active, version from packages order by position, id`)
];

export const savePackage = (sql: Sql, admin: string, id: number | null, version: number, input: PackageInput): Promise<void> =>
	sql.begin(async (tx) => {
		if (id === null) {
			await tx`
				insert into packages (position, name, price, unit, description, active, updated_by)
				select coalesce(max(position), -1) + 1, ${input.name}, ${input.price}::bigint, ${input.unit}, ${input.description},
					${input.active}::bool, ${admin} from packages`;
			await log(tx, admin, 'Menambah paket', input.name, null, input);
			return;
		}
		await tx`select 1 from packages where id = ${id} for update`;
		const before = (await listPackages(tx)).find((p) => p.id === id);
		assertVersion(before, version);
		await tx`update packages set ${tx({ ...input, updated_by: admin })}, version = version + 1, updated_at = now() where id = ${id}`;
		await log(tx, admin, 'Mengubah paket', input.name, before, input);
	});

export const deletePackage = (sql: Sql, admin: string, id: number, version: number): Promise<void> =>
	sql.begin(async (tx) => {
		await tx`select 1 from packages where id = ${id} for update`;
		const before = (await listPackages(tx)).find((p) => p.id === id);
		assertVersion(before, version);
		if ((await tx`select 1 from donations where package_id = ${id} limit 1`).length)
			throw new Refusal(409, 'Paket ini tidak bisa dihapus karena sudah dipakai di donasi. Matikan saja supaya tidak tampil di halaman warga.');
		await tx`delete from packages where id = ${id}`;
		await log(tx, admin, 'Menghapus paket', before.name, before, null);
	});

/** Paket aktif, ditambah paket yang sudah terpilih walau sekarang tidak aktif. */
export const packageOptions = async (sql: ISql, selected: number | null): Promise<{ id: number; name: string }[]> => [
	...(await sql<{ id: number; name: string }[]>`
		select id, name from packages where active or id = ${selected} order by position, id`)
];

/* ---------- Kabar dan foto ---------- */

const updateColumns = (sql: ISql) => sql`
	u.id, u.slug, u.title, u.body, u.date, u.phase_id as "phaseId", u.published, u.version,
	u.updated_by as "updatedBy", u.updated_at as "updatedAt",
	coalesce((select jsonb_agg(jsonb_build_object('mediaId', m.id, 'alt', p.alt, 'previewUrl', '/admin/media/' || m.id,
			'width', m.width, 'height', m.height) order by p.position)
		from update_photos p join media m on m.id = p.media_id where p.update_id = u.id), '[]') as photos`;

export const listUpdates = (sql: Sql, page: number): Promise<Paged<ProjectUpdate>> =>
	snapshot(sql, async (tx) => {
		const [{ total }] = await tx<{ total: number }[]>`select count(*) as total from updates`;
		return paged(page, 20, total, (limit, offset) => tx<ProjectUpdate[]>`
			select ${updateColumns(tx)} from updates u order by u.date desc, u.created_at desc, u.id limit ${limit} offset ${offset}`);
	});

export const getUpdate = async (sql: ISql, id: string): Promise<ProjectUpdate | undefined> =>
	(await sql<ProjectUpdate[]>`select ${updateColumns(sql)} from updates u where u.id = ${id}`)[0];

const lockUpdate = async (tx: TransactionSql, id: string) => {
	await tx`select 1 from updates where id = ${id} for update`;
	return getUpdate(tx, id);
};
const updateTrace = (u: UpdateInput): UpdateInput => ({
	title: u.title, date: u.date, phaseId: u.phaseId, body: u.body, published: u.published
});
const checkPhase = async (tx: TransactionSql, id: number | null) => {
	if (id !== null && !(await tx`select 1 from phases where id = ${id} for key share`).length)
		throw new Refusal(400, NOT_SAVED, { phaseId: 'Tahap ini tidak ada. Pilih yang lain.' });
};
const updateRow = (input: UpdateInput, admin: string) => ({
	title: input.title, body: input.body, date: input.date, phase_id: input.phaseId, published: input.published, updated_by: admin
});

export const createUpdate = (sql: Sql, admin: string, input: UpdateInput): Promise<string> =>
	sql.begin(async (tx) => {
		await checkPhase(tx, input.phaseId);
		const id = randomUUID();
		// Alamat halaman tidak ikut berubah saat judul disunting, supaya tautan yang sudah dibagikan tetap hidup.
		await tx`insert into updates ${tx({ id, slug: `${slug(input.title)}-${randomBytes(3).toString('hex')}`, ...updateRow(input, admin) })}`;
		await log(tx, admin, 'Menambah kabar', input.title, null, input);
		return id;
	});

export const saveUpdate = (sql: Sql, admin: string, id: string, version: number, input: UpdateInput): Promise<void> =>
	sql.begin(async (tx) => {
		const before = await lockUpdate(tx, id);
		assertVersion(before, version);
		await checkPhase(tx, input.phaseId);
		await tx`update updates set ${tx(updateRow(input, admin))}, version = version + 1, updated_at = now() where id = ${id}`;
		await log(tx, admin, 'Mengubah kabar', input.title, updateTrace(before), input);
	});

export const deleteUpdate = (sql: Sql, admin: string, id: string, version: number): Promise<void> =>
	sql.begin(async (tx) => {
		const before = await lockUpdate(tx, id);
		assertVersion(before, version);
		await tx`delete from media where id in (select media_id from update_photos where update_id = ${id})`;
		await tx`delete from updates where id = ${id}`;
		await log(tx, admin, 'Menghapus kabar', before.title, { ...updateTrace(before), foto: before.photos.length }, null);
	});

const insertMedia = (tx: TransactionSql, images: StoredImage[]) =>
	tx`insert into media ${tx(images.map(({ id, large, small, width, height }) => ({ id, large, small, width, height })))}`;
const gone = () => new Refusal(409, 'Kabar atau foto ini sudah dihapus admin lain. Muat ulang halaman.');

/** Semua foto tersimpan, atau tidak sama sekali. */
export const addPhotos = (sql: Sql, admin: string, id: string, images: StoredImage[], alt: string): Promise<void> =>
	sql.begin(async (tx) => {
		const update = await lockUpdate(tx, id);
		if (!update) throw gone();
		if (update.photos.length + images.length > MAX_PHOTOS) {
			const message = `Maksimal ${MAX_PHOTOS} foto per kabar. Sekarang sudah ada ${update.photos.length}.`;
			throw new Refusal(400, message, { foto: message });
		}
		const [{ last }] = await tx<{ last: number }[]>`
			select coalesce(max(position), -1) as last from update_photos where update_id = ${id}`;
		await insertMedia(tx, images);
		await tx`insert into update_photos ${tx(images.map((m, i) => ({ media_id: m.id, update_id: id, position: last + 1 + i, alt })))}`;
		await log(tx, admin, 'Menambah foto kabar', update.title, null, { foto: images.map((m) => m.id), alt });
	});

export const saveAlt = (sql: Sql, admin: string, id: string, mediaId: string, alt: string): Promise<void> =>
	sql.begin(async (tx) => {
		const update = await lockUpdate(tx, id);
		const photo = update?.photos.find((p) => p.mediaId === mediaId);
		if (!update || !photo) throw gone();
		await tx`update update_photos set alt = ${alt} where media_id = ${mediaId}`;
		await log(tx, admin, 'Mengubah keterangan foto', update.title, { foto: mediaId, alt: photo.alt }, { foto: mediaId, alt });
	});

export const deletePhoto = (sql: Sql, admin: string, id: string, mediaId: string): Promise<void> =>
	sql.begin(async (tx) => {
		const update = await lockUpdate(tx, id);
		const photo = update?.photos.find((p) => p.mediaId === mediaId);
		if (!update || !photo) throw gone();
		await tx`delete from media where id = ${mediaId}`;
		await log(tx, admin, 'Menghapus foto kabar', update.title, { foto: mediaId, alt: photo.alt }, null);
	});

/** Pratinjau admin: foto kabar yang belum terbit juga boleh dilihat. */
export const adminMedia = async (sql: ISql, id: string, large: boolean): Promise<Buffer | undefined> =>
	(await sql<{ bytes: Buffer }[]>`select ${large ? sql`large` : sql`small`} as bytes from media where id = ${id}`)[0]?.bytes;

/* ---------- Pengaturan ---------- */

/** Nilai bawaan mengisi kolom yang ditambahkan ke tipe setelah baris ini tersimpan. */
export async function getContentSettings(sql: ISql, lock = false): Promise<{ content: SiteContent; version: number }> {
	const [row] = await sql<{ data: SiteContent; version: number }[]>`
		select data, version from settings where key = 'konten' ${lock ? sql`for update` : sql``}`;
	if (!row) throw new Error('Tabel settings kosong. Jalankan npm run db:migrate.');
	return { content: { ...defaultContent, ...row.data }, version: row.version };
}
export async function getDonationSettings(sql: ISql, lock = false): Promise<{ donation: DonationSettings; version: number }> {
	const [row] = await sql<{ data: DonationSettings; version: number }[]>`
		select data, version from settings where key = 'donasi' ${lock ? sql`for update` : sql``}`;
	if (!row) throw new Error('Tabel settings kosong. Jalankan npm run db:migrate.');
	return { donation: { ...defaultDonation, ...row.data }, version: row.version };
}

const storeSettings = (tx: TransactionSql, admin: string, key: 'konten' | 'donasi', data: SiteContent | DonationSettings) => tx`
	update settings set data = ${tx.json(data as never)}, version = version + 1, updated_at = now(), updated_by = ${admin} where key = ${key}`;

export const saveContent = (sql: Sql, admin: string, version: number, input: SiteContent): Promise<void> =>
	sql.begin(async (tx) => {
		const before = await getContentSettings(tx, true);
		assertVersion(before, version);
		await storeSettings(tx, admin, 'konten', input);
		await log(tx, admin, 'Mengubah isi halaman', 'Isi halaman warga', before.content, input);
	});

const BANK_FIELDS = { bank: 'nama bank', accountName: 'nama pemilik rekening', accountNumber: 'nomor rekening', qrisMediaId: 'QRIS' } as const;

export interface DonationSaved {
	before: DonationSettings;
	after: DonationSettings;
	/** Bagian rekening yang berubah, dalam bahasa sehari-hari; kosong bila tidak ada. */
	bankChanges: string[];
}

export const lastFour = (account: string) => (account ? `berakhiran ${account.slice(-4)}` : 'kosong');
/** Riwayat mencatat bahwa nomor berubah, tanpa menyalin nomor lengkapnya. */
const masked = ({ opening: _, ...d }: DonationSettings) => ({ ...d, accountNumber: lastFour(d.accountNumber) });

const storeDonation = (
	sql: Sql,
	admin: string,
	version: number,
	action: string,
	change: (before: DonationSettings, tx: TransactionSql) => Promise<DonationSettings> | DonationSettings
): Promise<DonationSaved> =>
	sql.begin(async (tx) => {
		const row = await getDonationSettings(tx, true);
		assertVersion(row, version);
		const before = row.donation;
		const after = await change(before, tx);
		// Tidak ada yang bisa diverifikasi selama nomor dan QRIS sama-sama kosong.
		after.accountVerified &&= !!(after.accountNumber || after.qrisMediaId);
		await storeSettings(tx, admin, 'donasi', after);
		const bankChanges = (Object.keys(BANK_FIELDS) as (keyof typeof BANK_FIELDS)[])
			.filter((k) => before[k] !== after[k])
			.map((k) => BANK_FIELDS[k]);
		// jsonb tidak menjaga urutan kunci, jadi bandingkan isinya satu per satu.
		if ((['amount', 'asOf', 'source'] as const).some((k) => before.opening[k] !== after.opening[k]))
			await log(tx, admin, 'Mengubah saldo awal', 'Saldo awal', before.opening, after.opening);
		await log(tx, admin, action, 'Rekening dan donasi', masked(before), { ...masked(after), ...(bankChanges.length && { berubah: bankChanges }) });
		return { before, after, bankChanges };
	});

/**
 * Bila bank, nama, atau nomor berubah, rekening selalu disimpan sebagai belum diverifikasi walau dicentang: server tidak bisa
 * membedakan centang baru dari centang lama. Admin mencocokkan nomor yang tersimpan, lalu mencentang dalam kiriman kedua.
 * Tanggal saldo awal tidak boleh melewati donasi yang sudah tercatat, agar tidak terhitung dua kali.
 */
export const saveDonationSettings = (sql: Sql, admin: string, version: number, input: DonationSettingsInput) =>
	storeDonation(sql, admin, version, 'Mengubah pengaturan donasi', async (before, tx) => {
		const [{ first }] = await tx<{ first: string | null }[]>`
			select min(received_on) as first from donations where voided_at is null`;
		if (first && first <= input.opening.asOf)
			throw new Refusal(400, NOT_SAVED, {
				openingAsOf: `Sudah ada donasi tercatat pada ${tanggal(first)}. Tanggal saldo awal harus sebelum tanggal itu.`
			});
		const changed = (['bank', 'accountName', 'accountNumber'] as const).some((k) => before[k] !== input[k]);
		return { ...input, qrisMediaId: before.qrisMediaId, accountVerified: input.accountVerified && !changed };
	});

/** image null = menghapus QRIS. Gambar lama ikut dihapus. */
export const saveQris = (sql: Sql, admin: string, version: number, image: StoredImage | null, verified: boolean) =>
	storeDonation(sql, admin, version, image ? 'Mengganti QRIS' : 'Menghapus QRIS', async (before, tx) => {
		if (!image && !before.qrisMediaId) throw new Refusal(409, 'Belum ada QRIS yang bisa dihapus.');
		if (image) await insertMedia(tx, [image]);
		if (before.qrisMediaId) await tx`delete from media where id = ${before.qrisMediaId}`;
		return { ...before, qrisMediaId: image?.id ?? null, accountVerified: verified };
	});

/* ---------- Ringkasan dan riwayat ---------- */

const historyColumns = (sql: ISql) => sql`id::text as id, at, email, action, label, before, after`;

export const listHistory = (sql: Sql, page: number): Promise<Paged<HistoryRow>> =>
	snapshot(sql, async (tx) => {
		const [{ total }] = await tx<{ total: number }[]>`select count(*) as total from history`;
		return paged(page, 50, total, (limit, offset) => tx<HistoryRow[]>`
			select ${historyColumns(tx)} from history order by history.id desc limit ${limit} offset ${offset}`);
	});

export interface Todo {
	key: string;
	text: string;
	href: string;
}

export const dashboard = (sql: Sql): Promise<{ funds: FundSummary; todo: Todo[]; recent: HistoryRow[] }> =>
	snapshot(sql, async (tx) => {
		const [funds, { donation }, { content }, phases, recent] = await Promise.all([
			fundSummary(tx),
			getDonationSettings(tx),
			getContentSettings(tx),
			listPhases(tx),
			tx<HistoryRow[]>`select ${historyColumns(tx)} from history order by history.id desc limit 10`
		]);
		const settings = '/admin/pengaturan';
		const checks: [boolean, Todo][] = [
			[!donation.accountNumber, { key: 'rekening', text: 'Isi nomor rekening donasi.', href: settings }],
			[
				!donation.accountVerified && !!(donation.accountNumber || donation.qrisMediaId),
				{ key: 'verifikasi', text: 'Cocokkan rekening dan QRIS dengan buku rekening, lalu centang verifikasi. Sebelum itu keduanya tidak tampil.', href: settings }
			],
			[!donation.qrisMediaId, { key: 'qris', text: 'Unggah gambar QRIS.', href: settings }],
			[!donation.contacts.length, { key: 'kontak', text: 'Tambahkan nomor kontak panitia.', href: settings }],
			[
				funds.donationCount === 0,
				{ key: 'donasi', text: `Catat donasi yang masuk setelah ${tanggal(funds.opening.asOf)}. Belum ada yang tercatat.`, href: '/admin/donasi/baru' }
			],
			[
				phases.every((p) => p.status === 'rencana'),
				{ key: 'fase', text: 'Perbarui status pembangunan. Semua tahap masih berstatus Rencana.', href: '/admin/pembangunan' }
			],
			[
				!content.groundbreakingActual,
				{ key: 'peletakan', text: 'Isi tanggal peletakan batu pertama bila sudah terlaksana.', href: '/admin/konten' }
			]
		];
		return { funds, todo: checks.filter(([show]) => show).map(([, t]) => t), recent: [...recent] };
	});

/** Isian awal untuk halaman tambah kabar. */
export const blankUpdate = (): ProjectUpdate => ({
	id: '', slug: '', title: '', body: '', date: hariIni(), phaseId: null, published: false, photos: [], version: 0, updatedBy: '', updatedAt: ''
});
