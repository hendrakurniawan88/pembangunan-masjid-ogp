import { attempt, existingId, need, rowId } from '#lib/server/action.ts';
import { adminBudget, deleteBudget, saveBudget } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { parseBudget, parseVersion } from '#lib/validate.ts';

export const load = ({ locals }) => adminBudget(requireAdmin(locals).sql);

export const actions = {
	simpan: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		const id = rowId(form);
		return attempt(async () => {
			await saveBudget(sql, email, id === '' ? null : id, parseVersion(form), need(parseBudget(form)));
			return 'RAB disimpan. Target dana dan kekurangan dihitung ulang otomatis.';
		}, { id });
	},
	hapus: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		const id = rowId(form);
		return attempt(async () => {
			await deleteBudget(sql, email, existingId(id), parseVersion(form));
			return 'Kelompok RAB dihapus. Target dana dihitung ulang otomatis.';
		}, { id });
	}
};
