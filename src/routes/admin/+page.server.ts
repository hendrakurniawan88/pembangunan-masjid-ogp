import { redirect } from '@sveltejs/kit';
import { dashboard } from '#lib/server/project.ts';
import { requireAdmin, SESSION_COOKIE } from '#lib/server/session.ts';

export const load = ({ locals }) => dashboard(requireAdmin(locals).sql);

export const actions = {
	keluar: async ({ locals, cookies }) => {
		const { auth } = requireAdmin(locals);
		const token = cookies.get(SESSION_COOKIE);
		if (token) await auth.logout(token);
		cookies.delete(SESSION_COOKIE, { path: '/admin' });
		redirect(303, '/admin/masuk');
	}
};
