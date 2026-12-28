/** Membuat tabel dan mengisi data awal satu kali. Aman dijalankan ulang: isi yang sudah ada tidak disentuh. */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import type { Sql } from 'postgres';
import { defaultBudget, defaultContent, defaultDonation, defaultPackages, defaultPhases } from '../src/lib/content.ts';
import { connect } from '../src/lib/server/db.ts';

export async function migrate(sql: Sql): Promise<boolean> {
	const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
	return sql.begin(async (tx) => {
		// Dua migrasi bersamaan (misalnya dua deploy) diantrekan.
		await tx`select pg_advisory_xact_lock(hashtextextended('pembangunan-masjid:' || current_schema(), 0))`;
		await tx.unsafe(schema);
		const seeded = await tx`
			insert into settings (key, data) values ('konten', ${tx.json(defaultContent as never)})
			on conflict (key) do nothing returning key`;
		if (!seeded.length) return false;
		await tx`insert into settings (key, data) values ('donasi', ${tx.json(defaultDonation as never)})`;
		for (const [position, p] of defaultPhases.entries())
			await tx`insert into phases ${tx({
				position, title: p.title, month_start: p.monthStart, month_end: p.monthEnd, items: tx.json(p.items), goal: p.goal
			})}`;
		for (const [position, g] of defaultBudget.entries()) {
			const [{ id }] = await tx<{ id: number }[]>`
				insert into budget_groups ${tx({ position, code: g.code, title: g.title, note: g.note })} returning id`;
			await tx`insert into budget_items ${tx(g.items.map((item, i) => ({ group_id: id, position: i, ...item })))}`;
		}
		await tx`insert into packages ${tx(defaultPackages.map((p, position) => ({ position, ...p })))}`;
		return true;
	});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const url = process.env.DATABASE_URL;
	if (!url) {
		console.error('DATABASE_URL belum diisi. Lihat .env.example.');
		process.exit(1);
	}
	const sql = connect(url, { max: 1 });
	try {
		console.log((await migrate(sql)) ? 'Tabel dibuat dan data awal dari proposal diisi.' : 'Tabel sudah ada; isi tidak diubah.');
	} finally {
		await sql.end();
	}
}
