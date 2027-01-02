import { alamatBahasa, SEMUA_BAHASA } from '#lib/bahasa.ts';
import { logFailure, publicCache, sql } from '#lib/server/app.ts';
import { newsAddresses } from '#lib/server/public.ts';

export async function GET({ url }) {
	let fresh = !!sql;
	const news = sql
		? await newsAddresses(sql).catch((e) => {
				logFailure('Gagal membaca peta situs', e);
				fresh = false;
				return [];
			})
		: [];
	// slug hanya berisi huruf kecil, angka, dan tanda hubung, jadi aman ditulis langsung ke XML.
	const pages = [
		// Isi kabar hanya berbahasa Indonesia, jadi alamat bahasa lainnya tidak didaftarkan.
		...SEMUA_BAHASA.flatMap((b) => ['/', '/laporan', '/kabar'].map((path) => `<url><loc>${url.origin}${alamatBahasa(b, path)}</loc></url>`)),
		...news.map((n) => `<url><loc>${url.origin}/kabar/${n.slug}</loc><lastmod>${n.date}</lastmod></url>`)
	];
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml; charset=utf-8', ...publicCache(fresh) } }
	);
}
