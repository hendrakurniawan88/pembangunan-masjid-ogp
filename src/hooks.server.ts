import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { BAHASA, pisahBahasa } from '#lib/bahasa.ts';
import { admin, logFailure } from '#lib/server/app.ts';
import { SESSION_COOKIE } from '#lib/server/session.ts';

const LOGIN = '/admin/masuk';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.admin = null;
	const route = event.route.id;
	const isAdmin = route === '/admin' || route?.startsWith('/admin/');

	if (isAdmin) {
		const token = event.cookies.get(SESSION_COOKIE);
		if (admin && token)
			event.locals.admin = await admin.auth.getSession(token).catch((e) => {
				logFailure('Gagal memeriksa sesi admin', e);
				error(503, 'Database belum bisa dihubungi. Coba lagi beberapa saat lagi.');
			});
		// Satu gerbang untuk semua halaman, data, dan aksi admin.
		if (!event.locals.admin && route !== LOGIN) redirect(303, LOGIN);
	}

	const { tag, arah } = BAHASA[pisahBahasa(event.url.pathname).bahasa];
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%bahasa%', tag).replace('%arah%', arah)
	});
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	// Hanya lewat https, supaya localhost tetap bisa dibuka dengan http.
	if (event.url.protocol === 'https:') response.headers.set('strict-transport-security', 'max-age=31536000');
	if (isAdmin) {
		response.headers.set('cache-control', 'no-store');
		response.headers.set('x-robots-tag', 'noindex, nofollow');
		// Admin tidak memakai analitik, jadi tidak boleh memuat apa pun dari luar.
		const csp = response.headers.get('content-security-policy');
		if (csp) response.headers.set('content-security-policy', csp.replace(/ https:\/\/[^\s;]+/g, ''));
	}
	return response;
};
