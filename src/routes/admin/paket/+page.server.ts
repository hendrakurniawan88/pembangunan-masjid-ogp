import { attempt, existingId, need, rowId } from '#lib/server/action.ts';
import { deletePackage, listPackages, savePackage } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { parsePackage, parseVersion } from '#lib/validate.ts';

export const load = async ({ locals }) => ({ packages: await listPackages(requireAdmin(locals).sql) });

export const actions = {
	simpan: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		const id = rowId(form);
		return attempt(async () => {
			await savePackage(sql, email, id === '' ? null : id, parseVersion(form), need(parsePackage(form)));
			return 'Paket disimpan.';
		}, { id });
	},
	hapus: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		const id = rowId(form);
		return attempt(async () => {
			await deletePackage(sql, email, existingId(id), parseVersion(form));
			return 'Paket dihapus.';
		}, { id });
	}
};
