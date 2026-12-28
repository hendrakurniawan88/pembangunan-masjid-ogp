/**
 * Semua yang boleh dilihat warga. Kontak, catatan, referensi, vendor, id transaksi, dan email admin
 * tidak pernah dipilih di berkas ini.
 */
import { defaultBudget, defaultContent, defaultDonation, defaultPackages, defaultPhases } from '../content.ts';
import { channelLabel, paragraf } from '../format.ts';
import type {
	BudgetGroup,
	Channel,
	DonationSettings,
	FundSummary,
	LedgerRow,
	Paged,
	Phase,
	Picture,
	PublicDonation,
	PublicSite,
	UpdateDetail,
	UpdateSummary
} from '../types.ts';
import { paged, snapshot, type ISql, type Sql } from './db.ts';
import { fundSummary } from './money.ts';
import { getContentSettings, getDonationSettings, listBudget, listPackages, listPhases } from './project.ts';

export type LedgerKind = '' | 'masuk' | 'keluar';
export interface Report {
	funds: FundSummary | null;
	budget: BudgetGroup[];
	ledger: Paged<LedgerRow>;
}

const picture = (id: string, width: number, height: number, alt: string): Picture => ({
	src: `/media/${id}/besar`, srcSmall: `/media/${id}/kecil`, width, height, alt
});

/* ---------- Buku kas ---------- */

const ledgerRows = async (tx: ISql, kind: LedgerKind, limit: number, offset: number): Promise<LedgerRow[]> => {
	const rows = await tx<(Omit<LedgerRow, 'detail'> & { channel: Channel | null; extra: string })[]>`
		select kind, date, amount, label, channel, extra from (
			select 'masuk' as kind, d.received_on as date, d.amount,
				case when n.consent_public and not d.hide_name then coalesce(nullif(n.public_name, ''), n.name) else 'Hamba Allah' end as label,
				d.channel, coalesce(p.name, '') as extra, d.created_at, d.id
			from donations d left join donors n on n.id = d.donor_id left join packages p on p.id = d.package_id
			where d.voided_at is null
			union all
			select 'keluar', e.spent_on, e.amount, e.description, null, coalesce(g.title, ''), e.created_at, e.id
			from expenses e left join budget_groups g on g.id = e.budget_group_id
			where e.voided_at is null
		) x
		where ${kind}::text = '' or kind = ${kind}
		order by date desc, created_at desc, id limit ${limit} offset ${offset}`;
	return rows.map(({ kind, date, amount, label, channel, extra }) => ({
		kind, date, amount, label, detail: [channel && channelLabel[channel], extra].filter(Boolean).join(' · ')
	}));
};

/** Kolom versi hanya berguna di admin. */
const publicBudget = async (tx: ISql): Promise<BudgetGroup[]> => (await listBudget(tx)).map(({ version: _, ...g }) => g);

export const getReport = (sql: Sql, kind: LedgerKind, page: number): Promise<Report> =>
	snapshot(sql, async (tx) => {
		const [funds, budget, [{ masuk, keluar }]] = await Promise.all([
			fundSummary(tx),
			publicBudget(tx),
			tx<{ masuk: number; keluar: number }[]>`
				select (select count(*) from donations where voided_at is null) as masuk,
					(select count(*) from expenses where voided_at is null) as keluar`
		]);
		const total = { '': masuk + keluar, masuk, keluar }[kind];
		return { funds, budget, ledger: await paged(page, 50, total, (limit, offset) => ledgerRows(tx, kind, limit, offset)) };
	});

/* ---------- Kabar ---------- */

export function excerpt(body: string, max = 180): string {
	const text = paragraf(body).join(' ').replace(/\s+/g, ' ');
	if (text.length <= max) return text;
	const cut = text.slice(0, max);
	const space = cut.lastIndexOf(' ');
	return `${cut.slice(0, space > max / 2 ? space : max).replace(/[\s.,;:]+$/, '')}…`;
}

interface StoredPhoto {
	id: string;
	width: number;
	height: number;
	alt: string;
}
type StoredNews = { slug: string; title: string; body: string; date: string; phase: string; photos: StoredPhoto[] };

const newsColumns = (sql: ISql) => sql`
	u.slug, u.title, u.body, u.date, coalesce(f.title, '') as phase,
	coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'width', m.width, 'height', m.height, 'alt', p.alt) order by p.position)
		from update_photos p join media m on m.id = p.media_id where p.update_id = u.id), '[]') as photos`;

/** Foto tanpa keterangan memakai judul kabar, supaya pembaca layar tetap mendapat konteks. */
const pictures = (u: StoredNews) => u.photos.map((p) => picture(p.id, p.width, p.height, p.alt || u.title));

const newsRows = async (sql: ISql, limit: number, offset: number): Promise<UpdateSummary[]> =>
	(
		await sql<StoredNews[]>`
			select ${newsColumns(sql)} from updates u left join phases f on f.id = u.phase_id
			where u.published order by u.date desc, u.created_at desc, u.id limit ${limit} offset ${offset}`
	).map((u) => ({
		slug: u.slug, title: u.title, excerpt: excerpt(u.body), date: u.date, phase: u.phase, photo: pictures(u)[0] ?? null
	}));

export const listNews = (sql: Sql, page: number): Promise<Paged<UpdateSummary>> =>
	snapshot(sql, async (tx) => {
		const [{ total }] = await tx<{ total: number }[]>`select count(*) as total from updates where published`;
		return paged(page, 12, total, (limit, offset) => newsRows(tx, limit, offset));
	});

export async function getNews(sql: ISql, slug: string): Promise<UpdateDetail | null> {
	const [u] = await sql<StoredNews[]>`
		select ${newsColumns(sql)} from updates u left join phases f on f.id = u.phase_id where u.published and u.slug = ${slug}`;
	if (!u) return null;
	return { slug: u.slug, title: u.title, body: u.body, excerpt: excerpt(u.body), date: u.date, phase: u.phase, photos: pictures(u) };
}

export async function latestNews(sql: ISql): Promise<UpdateDetail | null> {
	const [u] = await sql<{ slug: string }[]>`select slug from updates where published order by date desc, created_at desc, id limit 1`;
	return u ? getNews(sql, u.slug) : null;
}

export const newsAddresses = (sql: ISql) =>
	sql<{ slug: string; date: string }[]>`select slug, date from updates where published order by date desc, created_at desc limit 5000`;

/* ---------- Gambar ---------- */

/** Hanya foto pada kabar yang sedang terbit, atau QRIS yang sudah diverifikasi. */
export const publicMedia = async (sql: ISql, id: string, large: boolean): Promise<Buffer | undefined> =>
	(
		await sql<{ bytes: Buffer }[]>`
			select ${large ? sql`m.large` : sql`m.small`} as bytes from media m
			where m.id = ${id} and (
				exists (select 1 from update_photos p join updates u on u.id = p.update_id where p.media_id = m.id and u.published)
				or exists (select 1 from settings s where s.key = 'donasi'
					and s.data->>'qrisMediaId' = m.id::text and (s.data->>'accountVerified')::bool)
			)`
	)[0]?.bytes;

/** Foto kabar dari alamat publiknya, dengan aturan tampil yang sama. */
export const mediaFromSrc = (sql: ISql, src: string) => publicMedia(sql, src.split('/')[2], true);

/* ---------- Beranda ---------- */

const publicDonation = (d: DonationSettings, qris: Picture | null): PublicDonation => ({
	bank: d.bank,
	accountName: d.accountName,
	accountNumber: d.accountVerified ? d.accountNumber : '',
	qris: d.accountVerified ? qris : null,
	kitabisa: d.kitabisa.filter((k) => k.active).map(({ label, url }) => ({ label, url })),
	contacts: d.contacts,
	confirmMessage: d.confirmMessage
});

export const getSite = (sql: Sql): Promise<PublicSite> =>
	snapshot(sql, async (tx) => {
		const [{ content }, { donation }, phases, budget, packages, funds, latest, updates, [qris]] = await Promise.all([
			getContentSettings(tx),
			getDonationSettings(tx),
			listPhases(tx),
			publicBudget(tx),
			listPackages(tx),
			fundSummary(tx),
			ledgerRows(tx, '', 8, 0),
			newsRows(tx, 3, 0),
			tx<{ id: string; width: number; height: number }[]>`
				select m.id, m.width, m.height from media m join settings s on s.key = 'donasi' and s.data->>'qrisMediaId' = m.id::text`
		]);
		return {
			content,
			donation: publicDonation(donation, qris ? picture(qris.id, qris.width, qris.height, `QRIS ${donation.accountName}`) : null),
			phases: phases.map(({ version: _, ...p }): Phase => p),
			budget,
			packages: packages.filter((p) => p.active).map(({ active: _a, version: _v, ...p }) => p),
			funds,
			latest,
			updates
		};
	});

/**
 * Halaman tanpa database: tulisan tetap tampil, tetapi tanpa angka dana, nomor rekening, QRIS, dan kabar,
 * karena semuanya tidak bisa dipastikan masih berlaku.
 */
export function offlineSite(last: PublicSite | null): PublicSite {
	const base: PublicSite = last ?? {
		content: defaultContent,
		donation: publicDonation(defaultDonation, null),
		phases: defaultPhases.map((p, i) => ({
			id: i + 1, ...p, status: 'rencana', progress: 0, startedOn: '', finishedOn: '', note: ''
		})),
		budget: defaultBudget.map((g, i) => ({ id: i + 1, ...g, total: g.items.reduce((n, x) => n + x.amount, 0), spent: 0 })),
		packages: defaultPackages.map((p, i) => ({ id: i + 1, ...p })),
		funds: null,
		latest: [],
		updates: []
	};
	return { ...base, donation: { ...base.donation, accountNumber: '', qris: null }, funds: null, latest: [], updates: [] };
}
export const offlineReport = (last: PublicSite | null): Report => ({
	funds: null,
	budget: offlineSite(last).budget,
	ledger: { rows: [], page: 1, pages: 1, total: 0 }
});
