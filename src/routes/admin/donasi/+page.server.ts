import { listDonations } from '#lib/server/money.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { filterParams, pageParam } from '#lib/validate.ts';

export async function load({ locals, url }) {
	const { sql } = requireAdmin(locals);
	const { cari, bulan, cara, status } = filterParams(url);
	const filter = { cari, bulan, cara, status };
	return { list: await listDonations(sql, filter, pageParam(url)), filter };
}
