import { attempt, existingId, need, rowId } from '#lib/server/action.ts';
import { listPhases, savePhase } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { parsePhase, parseVersion } from '#lib/validate.ts';

export const load = async ({ locals }) => ({ phases: await listPhases(requireAdmin(locals).sql) });

export const actions = {
	simpan: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		const id = rowId(form);
		return attempt(async () => {
			await savePhase(sql, email, existingId(id), parseVersion(form), need(parsePhase(form)));
			return 'Tahap disimpan. Halaman warga menyesuaikan dalam sekitar 1 menit.';
		}, { id });
	}
};
