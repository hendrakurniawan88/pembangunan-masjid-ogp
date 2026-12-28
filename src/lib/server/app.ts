import { dev } from '$app/env';
import {
	ADMIN_EMAILS,
	AUTH_SECRET,
	DATABASE_URL,
	SMTP_HOST,
	SMTP_PASS,
	SMTP_PORT,
	SMTP_USER
} from '$app/env/private';
import type { PublicSite } from '../types.ts';
import { createAuth } from './auth.ts';
import { connect } from './db.ts';
import { createMailer } from './mail.ts';
import { getReport, getSite, offlineReport, offlineSite, type LedgerKind, type Report } from './public.ts';

/** Fungsi serverless: sedikit koneksi. */
export const sql = DATABASE_URL ? connect(DATABASE_URL, { max: 3, idle_timeout: 20, connect_timeout: 8 }) : null;

export const mailer =
	SMTP_USER && SMTP_PASS
		? createMailer({ host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER, pass: SMTP_PASS })
		: null;

const send = mailer
	? mailer.sendCode
	: dev
		? async (_email: string, code: string) => console.info(`[dev] Kode masuk: ${code}`)
		: null;

/** null bila variabel lingkungan admin belum lengkap. */
export const admin =
	sql && AUTH_SECRET && ADMIN_EMAILS.length && send
		? { sql, emails: ADMIN_EMAILS, auth: createAuth({ sql, secret: AUTH_SECRET, admins: ADMIN_EMAILS, send }) }
		: null;

export const logFailure = (what: string, e: unknown) =>
	console.error(`${what}:`, e instanceof Error ? e.message : 'galat tak dikenal');

/** CDN menyimpan 30 detik, jadi lonjakan pengunjung tidak membebani database. */
export const publicCache = (fresh: boolean) => ({
	'cache-control': fresh ? 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' : 'no-store'
});

/** Isi terakhir yang berhasil dibaca oleh instance ini. */
let lastGood: PublicSite | null = null;

export async function loadSite(): Promise<{ site: PublicSite; fresh: boolean }> {
	if (!sql) return { site: offlineSite(null), fresh: false };
	try {
		lastGood = await getSite(sql);
		return { site: lastGood, fresh: true };
	} catch (e) {
		logFailure('Gagal membaca beranda dari database', e);
		return { site: offlineSite(lastGood), fresh: false };
	}
}

export async function loadReport(kind: LedgerKind, page: number): Promise<Report & { fresh: boolean }> {
	if (!sql) return { ...offlineReport(null), fresh: false };
	try {
		return { ...(await getReport(sql, kind, page)), fresh: true };
	} catch (e) {
		logFailure('Gagal membaca laporan dari database', e);
		return { ...offlineReport(lastGood), fresh: false };
	}
}
