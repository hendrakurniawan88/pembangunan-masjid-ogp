import { error } from '@sveltejs/kit';
import { adminMedia } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { isUuid } from '#lib/validate.ts';

/** Ukuran kecil, atau besar dengan ?ukuran=besar. */
export async function GET({ params, locals, url }) {
	const { sql } = requireAdmin(locals);
	const bytes = isUuid(params.id) ? await adminMedia(sql, params.id, url.searchParams.get('ukuran') === 'besar') : undefined;
	if (!bytes) error(404, 'Gambar tidak ditemukan.');
	return new Response(new Uint8Array(bytes), {
		headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' }
	});
}
