import { error } from '@sveltejs/kit';
import { sql } from '#lib/server/app.ts';
import { balasKartu } from '#lib/server/kartu-gambar.ts';
import { kartuKabar } from '#lib/server/kartu.ts';
import { getNews, mediaFromSrc } from '#lib/server/public.ts';

export async function GET({ params, url }) {
	if (!sql) error(503, 'Gambar belum bisa dimuat.');
	const db = sql;
	const update = await getNews(db, params.slug);
	if (!update) error(404, 'Gambar tidak ditemukan.');
	return balasKartu(url, kartuKabar(update), (src) => mediaFromSrc(db, src));
}
