/** PostgreSQL sungguhan dari compose.yaml, di skema sementara yang dihapus setelah selesai. */
import { randomBytes } from 'node:crypto';
import type { Sql } from 'postgres';
import { migrate } from '../scripts/migrate.ts';
import { connect } from '../src/lib/server/db.ts';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://pembangunan:hanya-untuk-lokal@127.0.0.1:5434/pembangunan';
export const A = 'admin.satu@contoh.test';

export async function openDatabase(): Promise<{ sql: Sql; close: () => Promise<void> }> {
	const schema = `uji_${randomBytes(4).toString('hex')}`;
	const root = connect(url, { max: 1, connect_timeout: 3 });
	await root`create schema ${root(schema)}`.catch((e) => {
		throw new Error(`Database uji tidak siap. Jalankan: docker compose up -d --wait (${e.message})`);
	});
	const sql = connect(url, { max: 10, connection: { search_path: schema } });
	const close = async () => {
		await sql.end();
		await root.unsafe(`drop schema if exists ${schema} cascade`);
		await root.end();
	};
	try {
		await migrate(sql);
	} catch (e) {
		await close();
		throw e;
	}
	return { sql, close };
}

/** Formulir dengan nilai tunggal atau berulang. */
export function form(values: Record<string, string | string[] | File | File[]>): FormData {
	const f = new FormData();
	for (const [k, v] of Object.entries(values)) for (const x of Array.isArray(v) ? v : [v]) f.append(k, x);
	return f;
}
