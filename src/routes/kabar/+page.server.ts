import { error } from '@sveltejs/kit';
import { logFailure, publicCache, sql } from '#lib/server/app.ts';
import { kartuKabar, tautanKartu } from '#lib/server/kartu.ts';
import { latestNews, listNews } from '#lib/server/public.ts';
import { pageParam } from '#lib/validate.ts';

/** Berurutan di satu sambungan database. */
const bacaKabar = async (db: NonNullable<typeof sql>, hal: number) => [await listNews(db, hal), await latestNews(db)] as const;

export async function load({ url, setHeaders }) {
	// Daftar kosong akan terbaca sebagai "belum ada kabar", jadi gangguan dinyatakan apa adanya.
	const [updates, latest] = await (sql ? bacaKabar(sql, pageParam(url)) : Promise.reject(new Error('DATABASE_URL kosong'))).catch((e) => {
		logFailure('Gagal membaca kabar', e);
		error(503, 'Kabar belum bisa dimuat. Coba lagi beberapa saat lagi.');
	});
	setHeaders(publicCache(true));
	return { updates, card: latest && tautanKartu('/bagikan/kabar.jpg', kartuKabar(latest, 'Kabar terbaru')) };
}
