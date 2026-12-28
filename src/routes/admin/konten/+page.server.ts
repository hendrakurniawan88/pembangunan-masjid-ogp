import { attempt, need } from '#lib/server/action.ts';
import { getContentSettings, saveContent } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { parseContent, parseVersion } from '#lib/validate.ts';

export const load = ({ locals }) => getContentSettings(requireAdmin(locals).sql);

export const actions = {
	simpan: async ({ request, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await saveContent(sql, email, parseVersion(form), need(parseContent(form)));
			return 'Isi halaman disimpan. Halaman warga menyesuaikan dalam sekitar 1 menit.';
		});
	}
};
