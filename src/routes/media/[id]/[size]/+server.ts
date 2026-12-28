import { error } from '@sveltejs/kit';
import { sql } from '#lib/server/app.ts';
import { publicMedia } from '#lib/server/public.ts';
import { isUuid } from '#lib/validate.ts';

export async function GET({ params }) {
	const { id, size } = params;
	if (!isUuid(id) || (size !== 'besar' && size !== 'kecil')) error(404, 'Gambar tidak ditemukan.');
	if (!sql) error(503, 'Gambar belum bisa dimuat.');
	const bytes = await publicMedia(sql, id, size === 'besar');
	if (!bytes) error(404, 'Gambar tidak ditemukan.');
	return new Response(new Uint8Array(bytes), {
		headers: {
			'content-type': 'image/webp',
			'content-length': String(bytes.length),
			'x-content-type-options': 'nosniff',
			// Bukan immutable: foto yang ditarik dari kabar harus hilang dari CDN paling lama satu jam kemudian.
			'cache-control': 'public, max-age=3600, s-maxage=3600'
		}
	});
}
