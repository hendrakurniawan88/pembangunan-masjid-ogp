import { listHistory } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { pageParam } from '#lib/validate.ts';

export async function load({ locals, url }) {
	const { sql } = requireAdmin(locals);
	return { list: await listHistory(sql, pageParam(url)) };
}
