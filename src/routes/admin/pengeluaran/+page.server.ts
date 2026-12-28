import { listExpenses } from '#lib/server/money.ts';
import { budgetOptions } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { filterParams, pageParam } from '#lib/validate.ts';

export async function load({ locals, url }) {
	const { sql } = requireAdmin(locals);
	const { cari, bulan, kelompok, status } = filterParams(url);
	const filter = { cari, bulan, kelompok, status };
	const [list, groups] = await Promise.all([listExpenses(sql, filter, pageParam(url)), budgetOptions(sql)]);
	return { list, filter, groups };
}
