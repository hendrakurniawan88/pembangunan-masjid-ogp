import { randomUUID } from 'node:crypto';
import type { Sql } from 'postgres';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAX_BYTES, readImages } from '../src/lib/server/images.ts';
import * as money from '../src/lib/server/money.ts';
import * as project from '../src/lib/server/project.ts';
import * as site from '../src/lib/server/public.ts';
import type { UpdateInput } from '../src/lib/validate.ts';
import { A, form, openDatabase } from './database.ts';

let sql: Sql;
let close: () => Promise<void>;
beforeAll(async () => void ({ sql, close } = await openDatabase()));
afterAll(() => close?.());

const solid = (width = 300, height = 200) => sharp({ create: { width, height, channels: 3, background: '#a0522d' } });
/** File menyalin bytes ke ArrayBuffer biasa, yang diminta tipe BlobPart. */
const file = (bytes: Buffer | string, name = 'foto.jpg', type = 'image/jpeg') =>
	new File([typeof bytes === 'string' ? bytes : new Uint8Array(bytes)], name, { type });
const jpeg = async (w?: number, h?: number) => file(await solid(w, h).jpeg().toBuffer());
const read = (files: File[], kind: 'foto' | 'qris' = 'foto') => readImages(form({ [kind]: files }), kind, kind);
const media = async () => (await sql<{ n: number }[]>`select count(*) as n from media`)[0].n;

describe('mengolah unggahan', () => {
	it('membuang EXIF dan GPS, memutar sesuai EXIF, dan membuat dua ukuran WebP', async () => {
		const original = await solid(3000, 2000)
			.withExif({ IFD0: { Copyright: 'RAHASIA-EXIF' }, IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '6/1 24/1 0/1' } })
			.withMetadata({ orientation: 6 }).jpeg().toBuffer();
		expect((await sharp(original).metadata()).exif).toBeDefined();
		const [image] = await read([file(original)]);
		expect([image.width, image.height]).toEqual([1067, 1600]);
		for (const [bytes, max] of [[image.large, 1600], [image.small, 640]] as const) {
			const m = await sharp(bytes).metadata();
			expect(m).toMatchObject({ format: 'webp', height: max });
			expect([m.exif, m.xmp, m.icc, m.orientation]).toEqual([undefined, undefined, undefined, undefined]);
			expect(bytes.includes('RAHASIA-EXIF')).toBe(false);
		}
	});
	it('menerima PNG dan WebP tanpa memperbesar; QRIS transparan mendapat latar putih', async () => {
		const [a, b] = await read([file(await solid().png().toBuffer()), file(await solid().webp().toBuffer())]);
		expect([a.width, b.height]).toEqual([300, 200]);
		const clear = await sharp({ create: { width: 50, height: 50, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
		const [qris] = await read([file(clear)], 'qris');
		expect((await sharp(qris.large).stats()).channels[0].min).toBeGreaterThan(250);
	});
	it.each([
		['bukan gambar', () => file('ini bukan foto')],
		['jpeg palsu', () => file(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('<script>alert(1)</script>')]))],
		['SVG', () => file('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9"/></svg>')],
		['GIF', async () => file(await solid().gif().toBuffer())],
		['TIFF', async () => file(await solid().tiff().toBuffer())],
		['jpeg terpotong', async () => file((await solid(800, 800).jpeg().toBuffer()).subarray(0, 700))],
		['terlalu banyak piksel', async () => file(await solid(8000, 7000).png().toBuffer())]
	])('menolak %s', async (_, make) => {
		await expect(read([await make()])).rejects.toMatchObject({ status: 400, errors: { foto: expect.stringContaining('JPG, PNG, atau WebP') } });
	});
	it('menolak berkas kosong, terlalu besar, dan terlalu banyak', async () => {
		await expect(read([])).rejects.toMatchObject({ message: 'Pilih foto lebih dulu.' });
		await expect(read([new File([], '')])).rejects.toMatchObject({ message: 'Pilih foto lebih dulu.' });
		await expect(read([file(Buffer.alloc(MAX_BYTES + 1))])).rejects.toMatchObject({ errors: { foto: expect.stringContaining('tiap foto maksimal 4 MB') } });
		await expect(read([file(Buffer.alloc(3e6)), file(Buffer.alloc(3e6))])).rejects.toMatchObject({ errors: { foto: expect.stringContaining('Kirim beberapa foto dulu') } });
		await expect(read(await Promise.all(Array.from({ length: 7 }, () => jpeg())))).rejects.toMatchObject({ errors: { foto: 'Maksimal 6 foto sekali kirim.' } });
		await expect(read([await jpeg(), await jpeg()], 'qris')).rejects.toMatchObject({ errors: { qris: 'Maksimal 1 foto sekali kirim.' } });
	});
});

describe('kabar', () => {
	const input: UpdateInput = { title: 'Pengecoran Uji', date: '2026-12-01', phaseId: null, body: 'Paragraf satu.\n\nParagraf dua.', published: false };

	it('draf tidak terlihat; setelah terbit teks dan fotonya terlihat; setelah ditarik hilang lagi', async () => {
		const [phase] = await project.listPhases(sql);
		const id = await project.createUpdate(sql, A, { ...input, phaseId: phase.id });
		const { slug } = (await project.getUpdate(sql, id))!;
		expect(slug).toMatch(/^pengecoran-uji-[0-9a-f]{6}$/);
		await project.addPhotos(sql, A, id, await read([await jpeg(), await jpeg()]), '');
		const [photo, second] = (await project.getUpdate(sql, id))!.photos;
		expect(photo).toMatchObject({ width: 300, height: 200, previewUrl: `/admin/media/${photo.mediaId}` });

		const visible = async () => [
			!!(await site.getNews(sql, slug)), (await site.listNews(sql, 1)).total, !!(await site.publicMedia(sql, photo.mediaId, true)),
			(await site.newsAddresses(sql)).length, (await site.getSite(sql)).updates.length
		];
		expect(await visible()).toEqual([false, 0, false, 0, 0]);
		expect(await project.adminMedia(sql, photo.mediaId, false)).toBeInstanceOf(Buffer);

		await project.saveUpdate(sql, A, id, 1, { ...input, phaseId: phase.id, published: true });
		expect(await visible()).toEqual([true, 1, true, 1, 1]);
		await project.saveAlt(sql, A, id, second.mediaId, 'Tukang memasang besi');
		expect(await site.getNews(sql, slug)).toMatchObject({
			phase: 'Struktur', excerpt: 'Paragraf satu. Paragraf dua.',
			photos: [{ src: `/media/${photo.mediaId}/besar`, srcSmall: `/media/${photo.mediaId}/kecil`, alt: 'Pengecoran Uji' }, { alt: 'Tukang memasang besi' }]
		});

		await expect(project.saveUpdate(sql, A, id, 1, input)).rejects.toMatchObject({ status: 409 });
		await project.saveUpdate(sql, A, id, 2, { ...input, title: 'Judul baru' });
		expect((await project.getUpdate(sql, id))?.slug).toBe(slug);
		expect(await visible()).toEqual([false, 0, false, 0, 0]);

		await project.deletePhoto(sql, A, id, photo.mediaId);
		expect(await media()).toBe(1);
		await expect(project.deletePhoto(sql, A, id, photo.mediaId)).rejects.toMatchObject({ status: 409 });
		await project.deleteUpdate(sql, A, id, 3);
		expect(await media()).toBe(0);
		expect(await project.getUpdate(sql, id)).toBeUndefined();
	});
	it('satu berkas rusak membatalkan seluruh kiriman, dan batas 20 foto berlaku juga saat bersamaan', async () => {
		const id = await project.createUpdate(sql, A, input);
		await expect(read([await jpeg(), file('rusak')])).rejects.toMatchObject({ status: 400 });
		expect(await media()).toBe(0);
		const batches = await Promise.all(Array.from({ length: 5 }, async () => read(await Promise.all(Array.from({ length: 5 }, () => jpeg(20, 20))))));
		const r = await Promise.allSettled(batches.map((b) => project.addPhotos(sql, A, id, b, 'uji')));
		expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(4);
		expect(await media()).toBe(20);
		await expect(project.addPhotos(sql, A, randomUUID(), batches[0], '')).rejects.toMatchObject({ status: 409 });
		await expect(project.createUpdate(sql, A, { ...input, phaseId: 9999 })).rejects.toMatchObject({ errors: { phaseId: expect.any(String) } });
		expect((await project.listUpdates(sql, 1)).rows[0].photos).toHaveLength(20);
		await project.deleteUpdate(sql, A, id, 1);
	});
	it('ringkasan dipotong di batas kata', () => {
		const text = site.excerpt('kata '.repeat(60));
		expect(text.length).toBeLessThanOrEqual(181);
		expect(text).toMatch(/kata…$/);
		expect(site.excerpt('x'.repeat(300))).toHaveLength(181);
	});
});

describe('rekening dan QRIS', () => {
	const save = async (over: object) => {
		const { donation, version } = await project.getDonationSettings(sql);
		const { qrisMediaId: _, ...input } = donation;
		return project.saveDonationSettings(sql, A, version, { ...input, accountVerified: false, ...over });
	};
	const shown = async () => (await site.getSite(sql)).donation;

	it('tampil hanya setelah diverifikasi, dan perubahan tanpa centang menyembunyikannya lagi', async () => {
		expect(await save({ accountNumber: '1234567890' })).toMatchObject({ bankChanges: ['nomor rekening'], after: { accountVerified: false } });
		expect((await shown()).accountNumber).toBe('');
		await save({ accountVerified: true });
		expect((await shown()).accountNumber).toBe('1234567890');
		await save({ accountNumber: '9999999999' });
		expect((await shown()).accountNumber).toBe('');
		// Centang lama yang ikut terkirim bersama nomor baru tidak boleh meloloskan nomor itu.
		await save({ accountVerified: true });
		expect((await save({ accountNumber: '8888888888', accountVerified: true })).after.accountVerified).toBe(false);
		expect((await shown()).accountNumber).toBe('');
		await save({ accountVerified: true });
		expect((await save({ accountName: 'NAMA UJI', accountVerified: true })).after.accountVerified).toBe(false);
		await save({ accountVerified: true });
		expect((await shown()).accountNumber).toBe('8888888888');

		const [image] = await read([await jpeg()], 'qris');
		let { version } = await project.getDonationSettings(sql);
		expect((await project.saveQris(sql, A, version, image, false)).after.accountVerified).toBe(false);
		expect(await site.publicMedia(sql, image.id, true)).toBeUndefined();
		expect(await shown()).toMatchObject({ accountNumber: '', qris: null });
		await save({ accountVerified: true });
		expect(await site.publicMedia(sql, image.id, false)).toBeInstanceOf(Buffer);
		expect((await shown()).qris).toMatchObject({ src: `/media/${image.id}/besar`, width: 300 });

		await expect(project.saveQris(sql, A, version, null, true)).rejects.toMatchObject({ status: 409 });
		({ version } = await project.getDonationSettings(sql));
		const [next] = await read([await jpeg()], 'qris');
		await project.saveQris(sql, A, version, next, true);
		expect(await media()).toBe(1);
		expect((await project.saveQris(sql, A, version + 1, null, false)).bankChanges).toEqual(['QRIS']);
		expect(await media()).toBe(0);
		await expect(project.saveQris(sql, A, version + 2, null, false)).rejects.toMatchObject({ status: 409 });
		expect((await save({ accountNumber: '', accountVerified: true })).after.accountVerified).toBe(false);
		expect(JSON.stringify(await sql`select before, after from history`)).not.toMatch(/1234567890|9999999999|8888888888/);
	});
	it('saldo awal yang tidak berubah tidak masuk riwayat, walau jsonb mengubah urutan kuncinya', async () => {
		const count = async () => (await sql<{ n: number }[]>`select count(*)::int as n from history where action = 'Mengubah saldo awal'`)[0].n;
		const before = await count();
		const { donation } = await project.getDonationSettings(sql);
		await save({});
		expect(await count()).toBe(before);
		await save({ opening: { ...donation.opening, amount: donation.opening.amount + 1 } });
		expect(await count()).toBe(before + 1);
		await save({ opening: donation.opening });
	});
	it('hanya tautan Kitabisa yang aktif yang tampil', async () => {
		const { kitabisa } = (await project.getDonationSettings(sql)).donation;
		await save({ kitabisa: [{ ...kitabisa[0], active: false }, kitabisa[1]] });
		expect((await shown()).kitabisa).toEqual([{ label: kitabisa[1].label, url: kitabisa[1].url }]);
	});
});

describe('fase, RAB, paket, dan ringkasan', () => {
	it('fase: tersimpan, versi lama ditolak, dan database menolak status yang tidak masuk akal', async () => {
		const [p] = await project.listPhases(sql);
		const { id, version, ...input } = p;
		await project.savePhase(sql, A, id, version, { ...input, status: 'berjalan', progress: 30, startedOn: '2026-06-16' });
		await expect(project.savePhase(sql, A, id, version, input)).rejects.toMatchObject({ status: 409 });
		expect((await site.getSite(sql)).phases[0]).toEqual({ ...input, id, status: 'berjalan', progress: 30, startedOn: '2026-06-16' });
		await expect(sql`update phases set status = 'selesai' where id = ${id}`).rejects.toThrow(/check constraint/);
		await expect(sql`update phases set started_on = null where id = ${id}`).rejects.toThrow(/check constraint/);
	});
	it('RAB: target ikut berubah; kelompok yang dipakai pengeluaran tidak bisa dihapus', async () => {
		const input = { code: '7', title: 'Kelompok Uji', note: '', items: [{ code: '7.1', label: 'Butir', amount: 1000 }, { code: '7.2', label: 'Butir dua', amount: 500 }] };
		await project.saveBudget(sql, A, null, 0, input);
		let { groups, total } = await project.adminBudget(sql);
		expect(total).toBe(2_380_001_500);
		const added = groups.at(-1)!;
		expect(added).toMatchObject({ ...input, total: 1500, spent: 0 });
		await project.saveBudget(sql, A, added.id, 1, { ...input, items: input.items.slice(1) });
		await expect(project.saveBudget(sql, A, added.id, 1, input)).rejects.toMatchObject({ status: 409 });
		const expense = randomUUID();
		await money.saveExpense(sql, A, expense, null, {
			spentOn: '2026-12-01', amount: 100, description: 'Uji', budgetGroupId: added.id, vendor: '', reference: '', note: ''
		});
		await expect(project.deleteBudget(sql, A, added.id, 2)).rejects.toMatchObject({ status: 409, message: expect.stringContaining('pengeluaran') });
		await sql`delete from expenses`;
		await project.deleteBudget(sql, A, added.id, 2);
		({ total } = await project.adminBudget(sql));
		expect(total).toBe(2_380_000_000);
		expect(await project.budgetOptions(sql)).toHaveLength(6);
	});
	it('paket: tidak aktif tidak tampil; yang sudah dipakai tidak bisa dihapus', async () => {
		const input = { name: 'Paket Uji', price: 1000, unit: '', description: '', active: false };
		await project.savePackage(sql, A, null, 0, input);
		const added = (await project.listPackages(sql)).at(-1)!;
		expect((await site.getSite(sql)).packages.map((p) => p.name)).not.toContain('Paket Uji');
		expect(await project.packageOptions(sql, null)).toHaveLength(3);
		expect(await project.packageOptions(sql, added.id)).toHaveLength(4);
		await project.savePackage(sql, A, added.id, 1, { ...input, price: 2000 });
		await expect(project.savePackage(sql, A, added.id, 1, input)).rejects.toMatchObject({ status: 409 });
		await money.saveDonation(sql, A, randomUUID(), null, {
			receivedOn: '2026-12-01', amount: 2000, channel: 'tunai', donorId: null, newDonorName: '', packageId: added.id, reference: '', note: '', hideName: false
		});
		await expect(project.deletePackage(sql, A, added.id, 2)).rejects.toMatchObject({ status: 409, message: expect.stringContaining('donasi') });
		await sql`delete from donations`;
		await project.deletePackage(sql, A, added.id, 2);
		expect(await project.listPackages(sql)).toHaveLength(3);
	});
	it('ringkasan menyebut yang belum lengkap, dan riwayat berurutan dari yang terbaru', async () => {
		const { todo, recent, funds } = await project.dashboard(sql);
		expect(todo.map((t) => t.key)).toEqual(['rekening', 'qris', 'kontak', 'donasi', 'peletakan']);
		expect(funds.target).toBe(2_380_000_000);
		expect(recent).toHaveLength(10);
		const history = await project.listHistory(sql, 1);
		expect(history.rows[0]).toMatchObject({ email: A, action: 'Menghapus paket', id: expect.any(String) });
		expect(Number(history.rows[0].id)).toBeGreaterThan(Number(history.rows[1].id));
	});
});

describe('kerahasiaan halaman warga', () => {
	it('tidak ada kontak, catatan, id, vendor, email admin, atau nama tersembunyi di data publik', async () => {
		const hidden = randomUUID();
		const secret = { publicName: 'SENSOR-publik', phone: '0800-000-0000', email: 'sensor@contoh.test', address: 'SENSOR-alamat', note: 'SENSOR-catatan', consentNote: 'SENSOR-izin' };
		await money.saveDonor(sql, A, hidden, null, { name: 'SENSOR-nama', consentPublic: false, ...secret });
		const open = randomUUID();
		await money.saveDonor(sql, A, open, null, { ...secret, name: 'SENSOR-asli', publicName: 'Donatur Uji Tampil', consentPublic: true });
		const donation = { receivedOn: '2026-12-02', amount: 5000, channel: 'transfer' as const, newDonorName: '', packageId: null, reference: 'SENSOR-ref', note: 'SENSOR-donasi', hideName: false };
		const ids: string[] = [hidden, open];
		for (const donorId of [hidden, open]) {
			ids.push(randomUUID());
			await money.saveDonation(sql, A, ids.at(-1)!, null, { ...donation, donorId });
		}
		ids.push(randomUUID());
		await money.saveExpense(sql, A, ids.at(-1)!, null, {
			spentOn: '2026-12-03', amount: 700, description: 'Pasir uji', budgetGroupId: null, vendor: 'SENSOR-toko', reference: 'SENSOR-nota', note: 'SENSOR-biaya'
		});
		ids.push(randomUUID());
		await money.saveDonation(sql, A, ids.at(-1)!, null, { ...donation, donorId: open });
		await money.voidDonation(sql, A, ids.at(-1)!, 1, 'SENSOR-alasan');
		const news = await project.createUpdate(sql, A, { title: 'Kabar uji', date: '2026-12-01', phaseId: null, body: 'Isi', published: true });
		await project.createUpdate(sql, A, { title: 'SENSOR-draf', date: '2026-12-01', phaseId: null, body: 'Isi', published: false });
		ids.push(news);
		const { slug } = (await project.getUpdate(sql, news))!;

		const everything = JSON.stringify([
			await site.getSite(sql), await site.getReport(sql, '', 1), await site.getReport(sql, 'masuk', 1), await site.getReport(sql, 'keluar', 1),
			await site.listNews(sql, 1), await site.getNews(sql, slug), await site.newsAddresses(sql)
		]);
		expect(everything).toContain('Donatur Uji Tampil');
		expect(everything).toContain('Pasir uji');
		expect(everything).not.toMatch(/SENSOR|0800|sensor@|admin\.satu/);
		for (const id of ids) expect(everything).not.toContain(id);
		for (const key of ['donorId', 'vendor', 'reference', 'updatedBy', 'version', 'qrisMediaId', 'accountVerified']) expect(everything).not.toContain(`"${key}"`);
	});
});

describe('tanpa database', () => {
	it('beranda dan laporan tetap punya isi, tanpa angka dana dan rekening', async () => {
		const fallback = site.offlineSite(null);
		expect(fallback).toMatchObject({ funds: null, latest: [], donation: { accountNumber: '', qris: null } });
		expect(fallback.budget.reduce((n, g) => n + g.total, 0)).toBe(2_380_000_000);
		const last = await site.getSite(sql);
		const stale = site.offlineSite({ ...last, donation: { ...last.donation, accountNumber: '1234567890' } });
		expect(stale).toMatchObject({ content: last.content, funds: null, updates: [], donation: { accountNumber: '' } });
		expect(site.offlineReport(null)).toMatchObject({ funds: null, ledger: { rows: [], total: 0 } });
	});
});
