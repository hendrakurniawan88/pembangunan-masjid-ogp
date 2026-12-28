import { listDonors } from '#lib/server/money.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { filterParams, pageParam } from '#lib/validate.ts';

export async function load({ locals, url }) {
	const { sql } = requireAdmin(locals);
	const { cari } = filterParams(url);
	return { list: await listDonors(sql, cari, pageParam(url)), cari };
}
