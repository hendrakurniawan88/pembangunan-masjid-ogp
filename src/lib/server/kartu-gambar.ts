/** Menggambar kartu pratinjau 1200 x 630 dengan huruf situs sendiri; server Vercel tidak punya huruf sistem. */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { OverlayOptions } from 'sharp';
import { versiKartu, type Kartu } from './kartu.ts';
import judulTtf from './kartu/judul.ttf?inline';
import latarJpg from './kartu/latar.jpg?inline';
import logoPng from './kartu/logo.png?inline';
import teksTtf from './kartu/teks.ttf?inline';
import './images.ts'; // membatasi pembaca berkas sharp ke JPEG, PNG, dan WebP
import sharp from 'sharp';

const L = 1200, T = 630, TEPI = 56, PANEL = 600;
const WARNA = { roster: '#22252a', putih: '#ffffff', redup: '#d3d8d8', aksen: '#f0a27c' };
const isiBerkas = (dataUri: string) => Buffer.from(dataUri.slice(dataUri.indexOf(',') + 1), 'base64');

let huruf: { judul: string; teks: string } | undefined;
/** Fontconfig hanya diberi dua berkas ini, jadi hasilnya sama di semua mesin dan tidak memindai huruf sistem. */
function siapkanHuruf() {
	if (huruf) return huruf;
	const dir = mkdtempSync(join(tmpdir(), 'kartu-'));
	const berkas = { judul: join(dir, 'judul.ttf'), teks: join(dir, 'teks.ttf') };
	writeFileSync(berkas.judul, isiBerkas(judulTtf));
	writeFileSync(berkas.teks, isiBerkas(teksTtf));
	writeFileSync(join(dir, 'fonts.conf'), `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${dir}</dir><cachedir>${dir}</cachedir></fontconfig>`);
	process.env.FONTCONFIG_FILE = join(dir, 'fonts.conf');
	process.env.PANGOCAIRO_BACKEND = 'fontconfig';
	return (huruf = berkas);
}

/** Emoji, huruf Arab, dan tanda lain yang tidak ada di huruf ini akan tampil sebagai kotak, jadi dibuang. */
export const bersihkan = (s: string) =>
	s
		.replace(/[^\u0020-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]/g, (c) => (/\s/.test(c) ? ' ' : c.normalize('NFD').replace(/[^\u0020-\u007e]/g, '')))
		.replace(/[\u007f-\u009f]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
const markup = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface Tulisan { data: Buffer; width: number; height: number }
async function tulis(teks: string, jenis: 'judul' | 'teks', ukuran: number, warna: string, width: number): Promise<Tulisan> {
	const { data, info } = await sharp({
		text: {
			text: `<span foreground="${warna}">${markup(teks)}</span>`,
			font: `${jenis === 'judul' ? 'Kartu Judul' : 'Kartu Teks'} ${ukuran}`,
			fontfile: siapkanHuruf()[jenis], width, dpi: 72, rgba: true, wrap: 'word-char', spacing: jenis === 'judul' ? 0 : Math.round(ukuran * 0.25)
		}
	}).png().toBuffer({ resolveWithObject: true });
	return { data, width: info.width, height: info.height };
}

/** Ukuran terbesar yang muat; bila yang terkecil pun tidak muat, kata terakhir dibuang satu per satu. */
async function muat(teks: string, jenis: 'judul' | 'teks', ukuran: number[], warna: string, width: number, height: number): Promise<Tulisan | null> {
	const asli = bersihkan(teks).slice(0, 300);
	if (!asli) return null;
	for (const u of ukuran) {
		const hasil = await tulis(asli, jenis, u, warna, width);
		if (hasil.height <= height) return hasil;
	}
	const kata = asli.split(' ');
	while (kata.length > 1) {
		kata.pop();
		const hasil = await tulis(`${kata.join(' ').replace(/[\s.,;:…]+$/, '')}…`, jenis, ukuran.at(-1)!, warna, width);
		if (hasil.height <= height) return hasil;
	}
	return null;
}

const potong = (input: Buffer, width: number, height: number, position: string | number = sharp.strategy.attention) =>
	sharp(input).resize({ width, height, fit: 'cover', position }).removeAlpha().png().toBuffer();
const tempel = (t: Tulisan | null, left: number, top: number): OverlayOptions[] => (t ? [{ input: t.data, left, top }] : []);

/** Susunan bata seperti di beranda; bagian merah sama dengan persentase dana. */
function dinding(width: number, height: number, percent: number): OverlayOptions {
	const W = 75, H = 30, kolom = width / W, baris = height / H;
	const terisi = (Math.min(100, Math.max(0, percent)) / 100) * kolom * baris;
	const px = Buffer.alloc(width * height * 3);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const r = Math.floor((height - 1 - y) / H);
			const geser = r % 2 ? W / 2 : 0;
			const k = Math.floor((x + geser) / W);
			const dx = (x + geser) % W, dy = y % H;
			const merah = r * kolom + (x + 0.5) / W < terisi;
			const tepi = dx < 2 || dx >= W - 2 || dy < 2 || dy >= H - 2;
			const garis = !tepi && (dx < 4 || dx >= W - 4 || dy < 4 || dy >= H - 4);
			const warna = merah
				? tepi ? [91, 42, 28] : dy < 5 ? [232, 150, 114] : (k + r) % 2 ? [179, 75, 48] : [196, 88, 58]
				: garis ? [128, 84, 63] : tepi ? [38, 41, 46] : [46, 45, 47];
			px.set(warna, (y * width + x) * 3);
		}
	return { input: px, raw: { width, height, channels: 3 }, left: PANEL, top: 0 };
}

/** Bayangan di langit kanan atas supaya tulisan terbaca di atas ilustrasi. */
function bayangan(): OverlayOptions {
	const px = Buffer.alloc(L * T * 4);
	for (let y = 0; y < T; y++)
		for (let x = 0; x < L; x++) {
			const kuat = Math.min(1, Math.max(0, (x - 330) / 130)) * Math.min(1, Math.max(0, (400 - y) / 150));
			px.set([20, 27, 38, Math.round(215 * kuat)], (y * L + x) * 4);
		}
	return { input: px, raw: { width: L, height: T, channels: 4 }, left: 0, top: 0 };
}

async function susunFoto(foto: Buffer[]): Promise<OverlayOptions[]> {
	const w = L - PANEL;
	if (!foto.length) return [{ input: await potong(isiBerkas(latarJpg), w, T, 'centre'), left: PANEL, top: 0 }];
	const kotak =
		foto.length === 1 ? [[0, 0, w, T]] : foto.length === 2 ? [[0, 0, w, 313], [0, 317, w, 313]] : [[0, 0, w, 406], [0, 410, 298, 220], [302, 410, 298, 220]];
	return Promise.all(kotak.map(async ([x, y, lebar, tinggi], i) => ({ input: await potong(foto[i], lebar, tinggi), left: PANEL + x, top: y })));
}

/** alamat: nama host yang ditulis di kaki kartu. */
export async function gambarKartu(k: Kartu, foto: Buffer[] = [], alamat = ''): Promise<Buffer> {
	const lapis: OverlayOptions[] = [];
	const logo = isiBerkas(logoPng);
	const keterangan = async () => {
		const t = await tulis('Ilustrasi desain, bukan foto bangunan', 'teks', 19, WARNA.putih, 500);
		const w = t.width + 28, h = 40;
		lapis.push({ input: { create: { width: w, height: h, channels: 4, background: { r: 29, g: 32, b: 36, alpha: 0.85 } } }, left: L - w, top: T - h });
		lapis.push(...tempel(t, L - w + 14, T - h + Math.round((h - t.height) / 2)));
	};

	if (k.gaya === 'lebar') {
		const kiri = 440, lebar = L - kiri - TEPI;
		const judul = await muat(k.judul, 'judul', [54, 48, 42, 36], WARNA.putih, lebar, 130);
		const isi = await muat(k.isi, 'teks', [27, 24], WARNA.redup, lebar, 75);
		lapis.push({ input: await potong(isiBerkas(latarJpg), L, T, 'centre'), left: 0, top: 0 }, bayangan(), { input: logo, left: 40, top: 36 });
		lapis.push(...tempel(judul, kiri, 44), ...tempel(isi, kiri, 44 + (judul?.height ?? 0) + 26));
		await keterangan();
	} else {
		const lebar = PANEL - TEPI - 44;
		lapis.push(...(k.gaya === 'dinding' ? [dinding(L - PANEL, T, k.percent)] : await susunFoto(foto)));
		if (k.gaya === 'foto' && !foto.length) await keterangan();
		lapis.push({ input: logo, left: TEPI, top: 44 });
		lapis.push(...tempel(await tulis('Pembangunan', 'teks', 22, WARNA.redup, 400), TEPI + 90, 54), ...tempel(await tulis('Masjid MAAR 3', 'judul', 27, WARNA.putih, 400), TEPI + 90, 83));
		const label = await muat(k.label, 'teks', [25, 22], WARNA.aksen, lebar, 34);
		const judul = await muat(k.judul, 'judul', [58, 52, 46, 40, 35], WARNA.putih, lebar, 205);
		let y = 164;
		lapis.push(...tempel(label, TEPI, y));
		y += (label?.height ?? 0) + 18;
		lapis.push(...tempel(judul, TEPI, y));
		y += (judul?.height ?? 0) + 26;
		lapis.push(...tempel(await muat(k.isi, 'teks', [27, 25], WARNA.redup, lebar, 545 - y), TEPI, y));
		lapis.push(...tempel(await muat(alamat, 'teks', [22, 18], WARNA.aksen, lebar, 34), TEPI, 568));
	}
	return sharp({ create: { width: L, height: T, channels: 3, background: WARNA.roster } }).composite(lapis).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

/** Alamat dengan versi lain dialihkan ke versi sekarang, jadi tidak ada yang bisa memaksa server menggambar terus-menerus. */
export async function balasKartu(url: URL, k: Kartu, baca: (src: string) => Promise<Buffer | undefined>, fresh = true): Promise<Response> {
	const v = versiKartu(k);
	if (url.searchParams.size !== 1 || url.searchParams.get('v') !== v)
		return new Response(null, { status: 307, headers: { location: `${url.pathname}?v=${v}`, 'cache-control': 'public, max-age=0, s-maxage=30' } });
	// Satu per satu, supaya tiap kartu cukup memakai satu sambungan database.
	const foto: Buffer[] = [];
	for (const src of k.foto) {
		const b = await baca(src);
		if (b) foto.push(b);
	}
	const gambar = await gambarKartu(k, foto, url.host);
	return new Response(new Uint8Array(gambar), {
		headers: {
			'content-type': 'image/jpeg',
			'content-length': String(gambar.length),
			// Bukan immutable: kabar yang ditarik harus hilang dari CDN paling lama satu jam kemudian.
			'cache-control': fresh ? 'public, max-age=3600, s-maxage=3600' : 'no-store'
		}
	});
}
