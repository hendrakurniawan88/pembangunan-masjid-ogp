import type { Sql } from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAuth } from '../src/lib/server/auth.ts';
import { A, openDatabase } from './database.ts';

let sql: Sql;
let close: () => Promise<void>;
beforeAll(async () => void ({ sql, close } = await openDatabase()));
afterAll(() => close?.());

describe('masuk dengan kode', () => {
	const sent: { email: string; code: string }[] = [];
	const make = (admins = [A]) =>
		createAuth({ sql, secret: 'x'.repeat(40), admins, send: async (email, code) => void sent.push({ email, code }) });
	let auth: ReturnType<typeof createAuth>;
	beforeAll(() => void (auth = make()));
	const ask = async (email = A, ip = '1.1.1.1') => {
		const r = await auth.requestCode(email, ip);
		if ('error' in r) throw new Error(r.error);
		return { id: r.id, code: sent.at(-1)?.code ?? '' };
	};
	const wrong = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

	beforeEach(async () => {
		sent.length = 0;
		await sql`delete from login_codes`;
	});

	it('kode benar membuka sesi, hanya sekali', async () => {
		const { id, code } = await ask('  Admin.Satu@Contoh.test ');
		expect(code).toMatch(/^\d{6}$/);
		const token = await auth.verifyCode(id, `${code.slice(0, 3)} ${code.slice(3)}`);
		expect(await auth.getSession(token!)).toBe(A);
		expect(await auth.verifyCode(id, code)).toBeNull();
		await auth.logout(token!);
		expect(await auth.getSession(token!)).toBeNull();
	});
	it('kode yang sama dikirim bersamaan hanya menghasilkan satu sesi', async () => {
		const { id, code } = await ask();
		const r = await Promise.all(Array.from({ length: 5 }, () => auth.verifyCode(id, code)));
		expect(r.filter(Boolean)).toHaveLength(1);
	});
	it('email tak terdaftar: jawaban sama, tidak ada email terkirim, email tidak disimpan', async () => {
		const r = await auth.requestCode('orang@lain.com', '2.2.2.2');
		expect(r).toHaveProperty('id');
		expect(sent).toHaveLength(0);
		expect((await sql`select email from login_codes`)[0].email).toBeNull();
	});
	it('mengunci setelah 5 tebakan salah, juga bila tebakan paralel', async () => {
		const { id, code } = await ask();
		await Promise.all(Array.from({ length: 12 }, () => auth.verifyCode(id, wrong(code))));
		expect((await sql`select attempts from login_codes where id = ${id}`)[0].attempts).toBe(5);
		expect(await auth.verifyCode(id, code)).toBeNull();
	});
	it('menolak kode kedaluwarsa, kode dari browser lain, dan masukan aneh', async () => {
		const a = await ask();
		await sql`update login_codes set expires_at = now() - interval '1 second' where id = ${a.id}`;
		expect(await auth.verifyCode(a.id, a.code)).toBeNull();
		const other = await auth.requestCode('orang@lain.com', '3.3.3.3');
		expect(await auth.verifyCode((other as { id: string }).id, a.code)).toBeNull();
		expect(await auth.verifyCode('bukan-uuid', a.code)).toBeNull();
		expect(await auth.verifyCode(a.id, 'abc')).toBeNull();
	});
	it('membatasi permintaan: jeda 60 detik, 5 per jam, dan antrean paralel', async () => {
		const r = await Promise.all(Array.from({ length: 6 }, () => auth.requestCode(A, '4.4.4.4')));
		expect(r.filter((x) => 'id' in x)).toHaveLength(1);
		for (let i = 0; i < 4; i++) {
			await sql`update login_codes set created_at = created_at - interval '2 minutes'`;
			expect(await auth.requestCode(A, '4.4.4.4')).toHaveProperty('id');
		}
		await sql`update login_codes set created_at = created_at - interval '2 minutes'`;
		expect(await auth.requestCode(A, '4.4.4.4')).toEqual({ error: 'terlalu-sering' });
		// Orang lain yang menghabiskan batasnya tidak mengunci admin di alamat IP lain.
		expect(await auth.requestCode(A, '5.5.5.5')).toHaveProperty('id');
	});
	it('membatasi satu email dari semua alamat IP: 30 per hari', async () => {
		const r = [];
		for (let i = 0; i < 32; i++) r.push(await auth.requestCode(A, `7.7.7.${i}`));
		expect(r.filter((x) => 'id' in x)).toHaveLength(30);
	});
	it('membatasi satu alamat IP yang mencoba banyak email', async () => {
		const r = [];
		for (let i = 0; i < 22; i++) r.push(await auth.requestCode(`x${i}@y.com`, '6.6.6.6'));
		expect(r.filter((x) => 'id' in x)).toHaveLength(20);
	});
	it('admin yang dicabut dan sesi kedaluwarsa langsung kehilangan akses', async () => {
		const { id, code } = await ask();
		const token = (await auth.verifyCode(id, code))!;
		expect(await make([]).getSession(token)).toBeNull();
		await sql`update sessions set expires_at = now() - interval '1 second'`;
		expect(await auth.getSession(token)).toBeNull();
	});
});
