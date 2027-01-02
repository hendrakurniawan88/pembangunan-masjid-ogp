/** Semua berkas rute admin dan hook dijalankan langsung; hanya perekat ke lingkungan (app.ts) yang diganti. */
import { readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { Sql } from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { A, form, openDatabase } from './database.ts';

const app = vi.hoisted(() => ({
	sql: null as unknown,
	admin: null as unknown,
	mailer: null as unknown,
	getSession: async (_token: string): Promise<string | null> => null,
	logFailure: () => {},
	loadSite: async (): Promise<unknown> => null,
	publicCache: (fresh: boolean) => ({ 'cache-control': fresh ? 'public' : 'no-store' })
}));
vi.mock('../src/lib/server/app.ts', () => app);

let sql: Sql;
let close: () => Promise<void>;
const mails: unknown[][] = [];
beforeAll(async () => {
	({ sql, close } = await openDatabase());
	app.sql = sql;
	const { getSite } = await import('../src/lib/server/public.ts');
	app.loadSite = async () => ({ site: await getSite(sql), fresh: true });
	app.admin = { sql, emails: [A], auth: { getSession: (t: string) => app.getSession(t), logout: async () => {} } };
	app.mailer = { sendBankChanged: async (...args: unknown[]) => void mails.push(args) };
});
afterAll(() => close?.());
beforeEach(() => void (mails.length = 0));

type Handler = (event: object) => unknown;
interface Route {
	load?: Handler;
	GET?: Handler;
	actions?: Record<string, Handler>;
}
const root = new URL('../src/routes/admin/', import.meta.url);
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('server.ts'));
const route = (path: string): Promise<Route> => import(/* @vite-ignore */ new URL(path, root).href);

const event = (over: { admin?: string | null; body?: FormData; params?: object; path?: string } = {}) => {
	const url = new URL(over.path ?? '/admin', 'http://localhost');
	return {
		url, params: over.params ?? {}, locals: { admin: over.admin === undefined ? A : over.admin },
		request: new Request(url, { method: 'POST', body: over.body ?? new FormData() }),
		cookies: { get: () => undefined, set() {}, delete() {} }, setHeaders() {}, getClientAddress: () => '127.0.0.1'
	};
};
/** Hasil tindakan, atau redirect/galat yang dilempar SvelteKit. */
const run = async (handler: Handler | undefined, e: object) => {
	try {
		return await handler!(e);
	} catch (x) {
		return x;
	}
};
const act = async (path: string, name: string, body: FormData, params = {}) => run((await route(path)).actions![name], event({ body, params }));

describe('gerbang admin', () => {
	const guarded = files.filter((f) => !['+layout.server.ts', 'masuk/+page.server.ts'].includes(f));
	it('menemukan semua rute admin', () => expect(guarded).toHaveLength(17));
	it.each(guarded)('%s menolak tanpa sesi', async (path) => {
		const module = await route(path);
		const handlers = [module.load, module.GET, ...Object.values(module.actions ?? {})].filter((h) => h !== undefined);
		expect(handlers.length).toBeGreaterThan(0);
		for (const handler of handlers)
			for (const id of ['baru', randomUUID()]) expect(await run(handler, event({ admin: null, params: { id } }))).toMatchObject({ status: 401 });
	});
	it('halaman admin tidak boleh memuat apa pun dari Google', async () => {
		const { handle } = await import('../src/hooks.server.ts');
		const csp = "script-src 'self' https://www.googletagmanager.com 'sha256-x='; connect-src 'self' https://*.google-analytics.com; object-src 'none'";
		const buka = async (id: string) => {
			const e = { ...event({ admin: null }), route: { id }, url: new URL(`https://situs.test${id}`), cookies: { get: () => undefined } };
			const r = await handle({ event: e, resolve: async () => new Response('', { headers: { 'content-security-policy': csp } }) } as never);
			return r.headers.get('content-security-policy');
		};
		expect(await buka('/admin/masuk')).toBe("script-src 'self' 'sha256-x='; connect-src 'self'; object-src 'none'");
		expect(await buka('/')).toBe(csp);
	});
	it('hook menulis lang dan dir sesuai bahasa di alamat', async () => {
		const { handle } = await import('../src/hooks.server.ts');
		const buka = async (path: string) => {
			let html = '';
			const resolve = async (_: unknown, o: { transformPageChunk: (x: { html: string; done: boolean }) => string }) =>
				new Response((html = o.transformPageChunk({ html: '<html lang="%bahasa%" dir="%arah%">', done: true })));
			await handle({ event: { ...event({ admin: null }), route: { id: '/' }, url: new URL(path, 'http://localhost') }, resolve } as never);
			return html;
		};
		expect(await buka('/')).toBe('<html lang="id" dir="ltr">');
		expect(await buka('/en/laporan')).toBe('<html lang="en-US" dir="ltr">');
		expect(await buka('/ar')).toBe('<html lang="ar" dir="rtl">');
	});
	it('hook mengarahkan ke halaman masuk, menolak sesi tak sah, dan memasang header', async () => {
		const { handle } = await import('../src/hooks.server.ts');
		const go = (id: string, token?: string, origin = 'http://localhost') => {
			const e = { route: { id }, url: new URL(id, origin), locals: {} as App.Locals, cookies: { get: () => token } };
			return run((x) => handle({ event: x, resolve: async () => new Response(String(e.locals.admin)) } as never), e) as Promise<Response & { location: string }>;
		};
		expect(await go('/admin')).toMatchObject({ status: 303, location: '/admin/masuk' });
		expect(await go('/admin/donasi/ekspor', 'token-palsu')).toMatchObject({ status: 303 });
		const login = await go('/admin/masuk');
		expect(Object.fromEntries(login.headers)).toMatchObject({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff' });
		app.getSession = async () => A;
		expect(await (await go('/admin', 'token')).text()).toBe(A);
		app.getSession = async () => { throw new Error('mati'); };
		expect(await go('/admin', 'token')).toMatchObject({ status: 503 });
		const home = await go('/', undefined, 'https://contoh.test');
		expect(await home.text()).toBe('null');
		expect(home.headers.get('strict-transport-security')).toBe('max-age=31536000');
		expect((await go('/')).headers.has('strict-transport-security')).toBe(false);
	});
});

describe('tindakan admin', () => {
	it('donasi: tambah, galat, batal, dan ekspor tanpa kontak', async () => {
		const path = 'donasi/[id]/+page.server.ts';
		const { load } = await route(path);
		const page = (await load!(event({ params: { id: 'baru' } }))) as { isNew: boolean; donation: { id: string; version: number }; openingAsOf: string };
		expect(page).toMatchObject({ isNew: true, openingAsOf: '2026-01-09', donation: { version: 0 } });
		const { id } = page.donation;
		const body = { id, version: '0', receivedOn: '2026-12-01', amount: '1.000.000', channel: 'transfer', newDonorName: '=Donatur Uji', reference: '', note: 'rahasia' };
		const params = { id: 'baru' };
		for (let i = 0; i < 2; i++) expect(await act(path, 'simpan', form(body), params)).toMatchObject({ status: 303, location: '/admin/donasi?tersimpan=1' });
		expect(await act(path, 'simpan', form({ ...body, amount: 'x' }), params)).toMatchObject({ status: 400, data: { saved: false, message: expect.any(String), errors: { amount: expect.any(String) } } });
		expect(await act(path, 'simpan', form({ ...body, id: 'x' }), params)).toMatchObject({ status: 400 });
		expect(await act(path, 'batalkan', form({ version: '1' }), { id })).toMatchObject({ status: 400, data: { errors: { voidReason: expect.any(String) } } });
		expect(await act(path, 'batalkan', form({ version: '1', voidReason: 'Uji' }), { id })).toMatchObject({ status: 303 });
		expect(await act(path, 'simpan', form({ ...body, version: '1' }), { id })).toMatchObject({ status: 409, data: { saved: false } });
		expect(await act(path, 'pulihkan', form({ version: '2' }), { id })).toMatchObject({ status: 303 });
		expect(await run(load, event({ params: { id: 'bukan-uuid' } }))).toMatchObject({ status: 404 });
		expect(await load!(event({ params: { id } }))).toMatchObject({ isNew: false, donation: { donorName: '=Donatur Uji', amount: 1_000_000, version: 3 } });

		const list = await (await route('donasi/+page.server.ts')).load!(event({ path: '/admin/donasi?bulan=2026-12&cara=aneh' }));
		expect(list).toMatchObject({ list: { total: 1, sum: 1_000_000 }, filter: { bulan: '2026-12', cara: '' } });
		const csv = (await (await route('donasi/ekspor/+server.ts')).GET!(event())) as Response;
		expect(csv.headers.get('content-disposition')).toMatch(/^attachment; filename="donasi-\d{4}-\d{2}-\d{2}\.csv"$/);
		expect(csv.headers.get('cache-control')).toBe('no-store');
		const bytes = new Uint8Array(await csv.arrayBuffer());
		expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
		const text = new TextDecoder().decode(bytes);
		expect(text).toContain(`2026-12-01,1000000,Transfer bank,'=Donatur Uji`);
		expect(text).not.toContain('rahasia');
	});
	it('donatur dan pengeluaran', async () => {
		const donor = 'donatur/[id]/+page.server.ts';
		expect(await act(donor, 'simpan', form({ name: 'Donatur Uji Dua' }), { id: 'baru' })).toMatchObject({ location: '/admin/donatur?tersimpan=1' });
		const { list } = (await (await route('donatur/+page.server.ts')).load!(event({ path: '/admin/donatur?cari=dua' }))) as { list: { rows: { id: string }[] } };
		const { id } = list.rows[0];
		expect(await act(donor, 'simpan', form({ name: 'Donatur Uji Tiga', version: '1' }), { id })).toMatchObject({ status: 303 });
		expect(await (await route(donor)).load!(event({ params: { id } }))).toMatchObject({ isNew: false, donor: { name: 'Donatur Uji Tiga' }, donations: [] });
		expect(await (await route(donor)).load!(event({ params: { id: 'baru' } }))).toMatchObject({ isNew: true });
		expect(await act(donor, 'hapus', form({ version: '1' }), { id })).toMatchObject({ status: 409 });
		expect(await act(donor, 'hapus', form({ version: '2' }), { id })).toMatchObject({ status: 303 });
		expect(await run((await route(donor)).load, event({ params: { id } }))).toMatchObject({ status: 404 });

		const expense = 'pengeluaran/[id]/+page.server.ts';
		const page = (await (await route(expense)).load!(event({ params: { id: 'baru' } }))) as { expense: { id: string }; groups: unknown[] };
		expect(page.groups).toHaveLength(6);
		const body = { id: page.expense.id, spentOn: '2026-12-02', amount: '5.000', description: 'Paku uji' };
		expect(await act(expense, 'simpan', form(body), { id: 'baru' })).toMatchObject({ location: '/admin/pengeluaran?tersimpan=1' });
		const params = { id: page.expense.id };
		expect(await act(expense, 'simpan', form({ ...body, version: '1', amount: '6.000' }), params)).toMatchObject({ status: 303 });
		expect(await act(expense, 'batalkan', form({ version: '2', voidReason: 'Uji' }), params)).toMatchObject({ status: 303 });
		expect(await act(expense, 'pulihkan', form({ version: '3' }), params)).toMatchObject({ status: 303 });
		expect(await (await route('pengeluaran/+page.server.ts')).load!(event())).toMatchObject({ list: { total: 1, sum: 6000 } });
	});
	it('kabar dan foto', async () => {
		const path = 'kabar/[id]/+page.server.ts';
		const body = { title: 'Kabar uji', date: '2026-12-01', body: 'Isi', phaseId: '' };
		const { location } = (await act(path, 'simpan', form(body), { id: 'baru' })) as { location: string };
		const id = /^\/admin\/kabar\/([0-9a-f-]{36})\?tersimpan=1$/.exec(location)![1];
		expect(await act(path, 'simpan', form({ ...body, version: '1', published: 'on' }), { id })).toMatchObject({ saved: true, errors: {} });
		const png = new Uint8Array(await sharp({ create: { width: 20, height: 20, channels: 3, background: '#888' } }).png().toBuffer());
		expect(await act(path, 'foto', form({ foto: [new File([png], 'a.png')], alt: '' }), { id })).toMatchObject({ saved: true, message: '1 foto ditambahkan.' });
		expect(await act(path, 'foto', form({ alt: '' }), { id })).toMatchObject({ status: 400, data: { errors: { foto: expect.any(String) } } });
		const load = async () => ((await (await route(path)).load!(event({ params: { id } }))) as { update: { photos: { mediaId: string; alt: string }[] } }).update.photos;
		const [{ mediaId }] = await load();
		expect(await act(path, 'ubahFoto', form({ mediaId, alt: 'Besi' }), { id })).toMatchObject({ saved: true });
		expect(await load()).toMatchObject([{ alt: 'Besi' }]);

		const preview = (await (await route('media/[id]/+server.ts')).GET!(event({ params: { id: mediaId } }))) as Response;
		expect(preview.headers.get('content-type')).toBe('image/webp');
		const { GET } = (await import('../src/routes/media/[id]/[size]/+server.ts')) as unknown as { GET: Handler };
		const open = (params: object) => run(GET, event({ params })) as Promise<Response>;
		const image = await open({ id: mediaId, size: 'kecil' });
		expect(Object.fromEntries(image.headers)).toMatchObject({ 'content-type': 'image/webp', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=3600, s-maxage=3600' });
		for (const params of [{ id: mediaId, size: 'raksasa' }, { id: "' or 1=1", size: 'besar' }, { id: randomUUID(), size: 'besar' }]) expect(await open(params)).toMatchObject({ status: 404 });

		// Kartu pratinjau: alamat dari halaman menghasilkan gambar, dan ikut hilang saat kabar ditarik.
		const publik = async (file: string) => (await import(/* @vite-ignore */ new URL(`../${file}`, root).href)) as Route;
		const { updates, card } = (await (await publik('kabar/+page.server.ts')).load!(event({ path: '/kabar' }))) as { updates: { rows: { slug: string }[] }; card: { src: string } };
		const [{ slug }] = updates.rows;
		const detail = (await (await publik('kabar/[slug]/+page.server.ts')).load!(event({ params: { slug } }))) as { card: { src: string; alt: string } };
		expect(detail.card).toEqual({ src: expect.stringMatching(new RegExp(`^/kabar/${slug}/bagikan\\.jpg\\?v=[0-9a-f]{12}$`)), alt: 'Kabar uji. Kabar, 1 Desember 2026. Isi' });
		const kartu = async () => run((await publik('kabar/[slug]/bagikan.jpg/+server.ts')).GET, event({ params: { slug }, path: detail.card.src })) as Promise<Response>;
		const daftar = await publik('bagikan/[nama].jpg/+server.ts');
		for (const r of [await kartu(), (await daftar.GET!(event({ params: { nama: 'kabar' }, path: card.src }))) as Response])
			expect([r.status, r.headers.get('content-type')]).toEqual([200, 'image/jpeg']);
		for (const nama of ['beranda', 'laporan']) expect(await daftar.GET!(event({ params: { nama }, path: `/bagikan/${nama}.jpg` }))).toMatchObject({ status: 307 });
		expect(await run(daftar.GET, event({ params: { nama: 'lain' } }))).toMatchObject({ status: 404 });
		await sql`update updates set published = false where id = ${id}`;
		expect(await kartu()).toMatchObject({ status: 404 });
		await sql`update updates set published = true where id = ${id}`;

		expect(await act(path, 'hapusFoto', form({ mediaId: 'x' }), { id })).toMatchObject({ status: 400 });
		expect(await act(path, 'hapusFoto', form({ mediaId }), { id })).toMatchObject({ saved: true });
		expect(await open({ id: mediaId, size: 'kecil' })).toMatchObject({ status: 404 });
		expect(await (await route('kabar/+page.server.ts')).load!(event())).toMatchObject({ list: { total: 1 } });
		expect(await act(path, 'hapus', form({ version: '2' }), { id })).toMatchObject({ location: '/admin/kabar?tersimpan=1' });
	});
	it('kartu di halaman tanpa [id] mengembalikan id barisnya', async () => {
		const { phases } = (await (await route('pembangunan/+page.server.ts')).load!(event())) as { phases: { id: number }[] };
		const phase = { id: String(phases[0].id), version: '1', title: 'Struktur', monthStart: '1', monthEnd: '8', status: 'berjalan', progress: '10', startedOn: '2026-06-16' };
		expect(await act('pembangunan/+page.server.ts', 'simpan', form(phase))).toMatchObject({ saved: true, id: phases[0].id });
		expect(await act('pembangunan/+page.server.ts', 'simpan', form(phase))).toMatchObject({ status: 409, data: { id: phases[0].id } });

		for (const [path, body] of [
			['rab/+page.server.ts', { code: '9', title: 'Uji', itemCode: '', itemLabel: 'A', itemAmount: '1.000' }],
			['paket/+page.server.ts', { name: 'Uji', price: '1.000' }]
		] as const) {
			expect(await act(path, 'simpan', form({ ...body, id: '' }))).toMatchObject({ saved: true, id: '' });
			const data = (await (await route(path)).load!(event())) as Record<string, { id: number }[]>;
			const id = (data.groups ?? data.packages).at(-1)!.id;
			expect(await act(path, 'simpan', form({ ...body, id: String(id), version: '9' }))).toMatchObject({ status: 409, data: { id } });
			expect(await act(path, 'hapus', form({ id: String(id), version: '1' }))).toMatchObject({ saved: true, id });
			expect(await act(path, 'hapus', form({ id: '', version: '1' }))).toMatchObject({ status: 409 });
		}
	});
	it('pengaturan: rekening berubah memberi tahu semua admin tanpa nomor lengkap', async () => {
		const path = 'pengaturan/+page.server.ts';
		const load = async () => (await (await route(path)).load!(event())) as { version: number; qrisPreview: string | null; donation: { accountVerified: boolean } };
		const body = { bank: 'Bank Uji', accountName: 'UJI', accountNumber: '1234567890', openingAmount: '62.796.802', openingAsOf: '2026-01-09', openingSource: 'Uji' };
		const saved = await act(path, 'simpan', form({ ...body, version: '1' }));
		expect(saved).toMatchObject({ saved: true, message: expect.stringContaining('belum tampil') });
		expect(mails).toEqual([[[A], A, ['nama bank', 'nama pemilik rekening', 'nomor rekening'], 'kosong', 'berakhiran 7890']]);
		app.mailer = null;
		const png = new Uint8Array(await sharp({ create: { width: 20, height: 20, channels: 3, background: '#888' } }).png().toBuffer());
		expect(await act(path, 'qris', form({ qris: new File([png], 'q.png'), version: '2', accountVerified: 'on' }))).toMatchObject({ saved: true, message: expect.stringContaining('tidak terkirim') });
		expect(await load()).toMatchObject({ version: 3, donation: { accountVerified: true }, qrisPreview: expect.stringMatching(/^\/admin\/media\/[0-9a-f-]{36}\?ukuran=besar$/) });
		expect(await act(path, 'hapusQris', form({ version: '3' }))).toMatchObject({ saved: true });
		expect(await load()).toMatchObject({ donation: { accountVerified: false }, qrisPreview: null });
		expect(await act(path, 'simpan', form({ ...body, version: '1' }))).toMatchObject({ status: 409 });
	});
	it('ringkasan, isi halaman, riwayat, dan keluar', async () => {
		expect(await (await route('+page.server.ts')).load!(event())).toMatchObject({ funds: { target: 2_380_000_000 }, todo: expect.any(Array), recent: expect.any(Array) });
		expect(await (await route('konten/+page.server.ts')).load!(event())).toMatchObject({ version: 1, content: { capacityNew: 500 } });
		expect(await act('konten/+page.server.ts', 'simpan', form({ version: '1' }))).toMatchObject({ status: 400, data: { errors: { heroTitle: 'Wajib diisi.' } } });
		expect(await (await route('riwayat/+page.server.ts')).load!(event())).toMatchObject({ list: { page: 1 } });
		expect(await act('+page.server.ts', 'keluar', form({}))).toMatchObject({ status: 303, location: '/admin/masuk' });
	});
});

describe('robots dan peta situs', () => {
	it('melarang /admin dan hanya memuat halaman publik', async () => {
		const get = async (path: string) => {
			const { GET } = (await import(/* @vite-ignore */ new URL(`../${path}/+server.ts`, root).href)) as { GET: Handler };
			return ((await GET(event())) as Response).text();
		};
		expect(await get('robots.txt')).toContain('Disallow: /admin');
		const map = await get('sitemap.xml');
		expect(map).toContain('<loc>http://localhost/laporan</loc>');
		expect(map).not.toContain('/admin');
	});
});
