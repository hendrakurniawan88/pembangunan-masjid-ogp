import { error } from '@sveltejs/kit';
import { logFailure, publicCache, sql } from '#lib/server/app.ts';
import { listNews } from '#lib/server/public.ts';
import { pageParam } from '#lib/validate.ts';

export async function load({ url, setHeaders }) {
	// Daftar kosong akan terbaca sebagai "belum ada kabar", jadi gangguan dinyatakan apa adanya.
	const updates = await (sql ? listNews(sql, pageParam(url)) : Promise.reject(new Error('DATABASE_URL kosong'))).catch((e) => {
		logFailure('Gagal membaca kabar', e);
		error(503, 'Kabar belum bisa dimuat. Coba lagi beberapa saat lagi.');
	});
	setHeaders(publicCache(true));
	return { updates };
}
