import { error } from '@sveltejs/kit';
import { loadSite, logFailure, sql } from '#lib/server/app.ts';
import { balasKartu } from '#lib/server/kartu-gambar.ts';
import { kartuBeranda, kartuKabar, kartuLaporan } from '#lib/server/kartu.ts';
import { latestNews, mediaFromSrc } from '#lib/server/public.ts';

/** Pratinjau untuk /, /laporan, dan /kabar. */
export async function GET({ params, url }) {
	const { nama } = params;
	if (nama !== 'beranda' && nama !== 'laporan' && nama !== 'kabar') error(404, 'Gambar tidak ditemukan.');
	const baca = async (src: string) => (sql ? mediaFromSrc(sql, src) : undefined);
	if (nama === 'kabar' && sql) {
		const terbaru = await latestNews(sql).catch((e) => {
			logFailure('Gagal membaca kabar', e);
			return null;
		});
		if (terbaru) return balasKartu(url, kartuKabar(terbaru, 'Kabar terbaru'), baca);
	}
	const { site, fresh } = await loadSite();
	return balasKartu(url, nama === 'laporan' ? kartuLaporan(site.funds) : kartuBeranda(site.content), baca, fresh);
}
