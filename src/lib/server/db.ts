import postgres, { type ISql, type Options, type Sql, type TransactionSql } from 'postgres';
import type { Paged } from '../types.ts';
import type { Errors } from '../validate.ts';

/**
 * Satu-satunya cara membuka koneksi: bigint menjadi number (nominal dibatasi jauh di bawah 2^53),
 * date tetap 'YYYY-MM-DD', dan timestamptz menjadi teks ISO, sesuai kontrak di types.ts.
 * Tanpa prepared statement agar cocok dengan pooler.
 */
export const connect = (url: string, options: Options<{}> = {}): Sql =>
	postgres(url, {
		prepare: false,
		onnotice: () => {},
		...options,
		types: {
			bigint: { to: 20, from: [20], serialize: String, parse: Number },
			tanggal: { to: 1082, from: [1082], serialize: String, parse: (v: string) => v },
			waktu: {
				to: 1184,
				from: [1184],
				serialize: (v: Date | string) => (v instanceof Date ? v.toISOString() : v),
				parse: (v: string) => new Date(v).toISOString()
			}
		}
	}) as unknown as Sql;

/** Semua kueri di dalamnya melihat keadaan data yang sama, sehingga total, tabel bulanan, dan buku kas tidak bisa berbeda. */
export const snapshot = <T>(sql: Sql, fn: (tx: TransactionSql) => Promise<T>): Promise<T> =>
	sql.begin('isolation level repeatable read read only', fn) as Promise<T>;

/** Penolakan yang boleh dibaca admin. Melemparnya di dalam transaksi membatalkan semua perubahan. */
export class Refusal extends Error {
	status: number;
	errors: Errors;
	constructor(status: number, message: string, errors: Errors = {}) {
		super(message);
		this.status = status;
		this.errors = errors;
	}
}

export const conflict = () =>
	new Refusal(409, 'Data ini baru saja diubah atau dihapus admin lain, jadi perubahan Anda belum disimpan. Muat ulang halaman, lalu ulangi.');

export function assertVersion<T extends { version: number }>(row: T | undefined, version: number): asserts row is T {
	if (!row || row.version !== version) throw conflict();
}

export const log = (tx: TransactionSql, email: string, action: string, label: string, before: unknown, after: unknown) => tx`
	insert into history (email, action, label, before, after)
	values (${email}, ${action}, ${label}, ${before == null ? null : tx.json(before as never)}, ${after == null ? null : tx.json(after as never)})`;

/** Halaman di luar jangkauan ditarik ke halaman terakhir. */
export async function paged<T>(
	page: number,
	size: number,
	total: number,
	rows: (limit: number, offset: number) => PromiseLike<readonly T[]>
): Promise<Paged<T>> {
	const pages = Math.max(1, Math.ceil(total / size));
	const current = Math.min(Math.max(1, page), pages);
	return { rows: [...(await rows(size, (current - 1) * size))], page: current, pages, total };
}

/** Pola ILIKE; % dan _ yang diketik admin dicari apa adanya. */
export const contains = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export type { ISql, Sql, TransactionSql };
