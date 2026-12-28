import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { Refusal } from './db.ts';

/** Vercel menolak kiriman di atas sekitar 4,5 MB sebelum sampai ke sini; batas ini membuat pesannya jelas dan sama di mana pun. */
export const MAX_BYTES = 4 * 1024 * 1024;
export const MAX_FILES = 6;
export const MAX_PHOTOS = 20;
const MAX_PIXELS = 50_000_000;
const LARGE = 1600;
const SMALL = 640;

// Hanya pembaca JPEG, PNG, dan WebP yang dinyalakan. SVG, PDF, TIFF, dan lainnya ditolak sebelum diurai.
sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({
	operation: ['VipsForeignLoadJpegBuffer', 'VipsForeignLoadPngBuffer', 'VipsForeignLoadWebpBuffer']
});

export interface StoredImage {
	id: string;
	large: Buffer;
	small: Buffer;
	width: number;
	height: number;
}

/** Berkas yang benar-benar dipilih; kolom berkas kosong terkirim sebagai berkas 0 byte tanpa nama. */
export const pickedFiles = (form: FormData, name: string): File[] =>
	form.getAll(name).filter((f): f is File => typeof f !== 'string' && (f.size > 0 || f.name !== ''));

const refuse = (field: string, message: string) => new Refusal(400, message, { [field]: message });

async function encode(file: File, field: string, kind: 'foto' | 'qris'): Promise<StoredImage> {
	const input = Buffer.from(await file.arrayBuffer());
	const open = () => {
		const image = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: 'error' }).rotate();
		return kind === 'qris' ? image.flatten({ background: '#ffffff' }) : image;
	};
	// QRIS harus tetap tajam agar mudah dipindai.
	const webp = kind === 'qris' ? { quality: 92, smartSubsample: true } : { quality: 80 };
	const size = (max: number) => ({ width: max, height: max, fit: 'inside', withoutEnlargement: true }) as const;
	try {
		const { format } = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
		if (format !== 'jpeg' && format !== 'png' && format !== 'webp') throw new Error('format');
		// Tanpa withMetadata(), sharp membuang EXIF, GPS, dan XMP.
		const { data, info } = await open().resize(size(LARGE)).webp(webp).toBuffer({ resolveWithObject: true });
		const small = await open().resize(size(SMALL)).webp(webp).toBuffer();
		return { id: randomUUID(), large: data, small, width: info.width, height: info.height };
	} catch {
		throw refuse(
			field,
			'Ada berkas yang tidak bisa dibaca sebagai foto. Gunakan JPG, PNG, atau WebP yang utuh. Foto HEIC dari iPhone perlu disimpan sebagai JPG lebih dulu.'
		);
	}
}

/** Memeriksa dan mengolah semua berkas sebelum satu pun disimpan. */
export async function readImages(form: FormData, field: string, kind: 'foto' | 'qris'): Promise<StoredImage[]> {
	const files = pickedFiles(form, field);
	const max = kind === 'qris' ? 1 : MAX_FILES;
	if (!files.length) throw refuse(field, 'Pilih foto lebih dulu.');
	if (files.length > max) throw refuse(field, `Maksimal ${max} foto sekali kirim.`);
	if (files.some((f) => f.size > MAX_BYTES)) throw refuse(field, 'Ukuran tiap foto maksimal 4 MB. Perkecil fotonya, lalu coba lagi.');
	if (files.reduce((n, f) => n + f.size, 0) > MAX_BYTES)
		throw refuse(field, 'Jumlah ukuran foto sekali kirim maksimal 4 MB. Kirim beberapa foto dulu, lalu sisanya.');
	const images: StoredImage[] = [];
	// Satu per satu, agar memori fungsi serverless tidak melonjak.
	for (const file of files) images.push(await encode(file, field, kind));
	return images;
}
