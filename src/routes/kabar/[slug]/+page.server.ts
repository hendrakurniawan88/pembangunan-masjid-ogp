import { error } from '@sveltejs/kit';
import { logFailure, publicCache, sql } from '#lib/server/app.ts';
import { kartuKabar, tautanKartu } from '#lib/server/kartu.ts';
import { getNews } from '#lib/server/public.ts';

export async function load({ params, setHeaders }) {
	const update = await (sql ? getNews(sql, params.slug) : Promise.reject(new Error('DATABASE_URL kosong'))).catch((e) => {
		logFailure('Gagal membaca kabar', e);
		error(503, 'Kabar belum bisa dimuat. Coba lagi beberapa saat lagi.');
	});
	if (!update) error(404, 'Kabar ini tidak ada atau sudah tidak ditampilkan.');
	setHeaders(publicCache(true));
	return { update, card: tautanKartu(`/kabar/${update.slug}/bagikan.jpg`, kartuKabar(update)) };
}
