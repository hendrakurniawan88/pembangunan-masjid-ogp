/** Semua masukan formulir admin dibaca di sini. Kunci `errors` adalah nama kolom di formulir. */
import { hariIni, tanggal } from './format.ts';
import type {
	BudgetItem,
	Channel,
	Contact,
	DonationSettings,
	Donor,
	KitabisaLink,
	OpeningBalance,
	Phase,
	PhaseStatus,
	SiteContent,
	TitledText
} from './types.ts';

export type Errors = Record<string, string>;
export type Result<T> = { ok: true; value: T } | { ok: false; errors: Errors };

export const MAX_MONEY = 999_999_999_999;
export const CHANNELS: Channel[] = ['transfer', 'qris', 'kitabisa', 'tunai', 'lainnya'];
const STATUSES: PhaseStatus[] = ['rencana', 'berjalan', 'selesai'];
/** Menangkap salah ketik tahun; masjid diresmikan 4 Januari 2015. */
const EARLIEST = '2015-01-01';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const isUuid = (v: string) => UUID.test(v);

export function isDate(v: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
	const d = new Date(`${v}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

/** Teks dari luar: akhir baris diseragamkan; karakter kendali (termasuk NUL yang ditolak PostgreSQL) dibuang. */
export const clean = (v: unknown) =>
	typeof v === 'string'
		? v
				.replace(/\r\n?/g, '\n')
				.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
				.trim()
		: '';

/** "1.500.000" atau "Rp1.500.000" -> 1500000; NaN bila tidak dikenali. "1.5" ditolak, bukan dibaca 15. */
export function parseMoney(text: string): number {
	const s = clean(text).replace(/^rp\.?/i, '').replace(/\s/g, '');
	if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) return NaN;
	const n = Number(s.replaceAll('.', ''));
	return n <= MAX_MONEY ? n : NaN;
}

/** Hanya https, tanpa nama pengguna atau port. '' bila tidak sah, sehingga `javascript:` tidak pernah lolos. */
export function httpsUrl(text: string): string {
	try {
		const u = new URL(text);
		return u.protocol === 'https:' && !u.username && !u.password && !u.port ? u.href : '';
	} catch {
		return '';
	}
}
export function kitabisaUrl(text: string): string {
	const url = httpsUrl(text);
	const host = url && new URL(url).hostname;
	return host === 'kitabisa.com' || host.endsWith('.kitabisa.com') ? url : '';
}

/** "+62 812 3456 7890" -> "0812-3456-7890"; '' bila tidak sah. */
export function phone(text: string): string {
	const d = text.replace(/[\s().-]/g, '').replace(/^\+?62/, '0');
	return /^0\d{8,13}$/.test(d) ? d.replace(/(\d{4})(?=\d)/g, '$1-') : '';
}

export function slug(title: string): string {
	return (
		title
			.normalize('NFKD')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.slice(0, 60)
			.replace(/^-+|-+$/g, '') || 'kabar'
	);
}

const MONEY_HINT = 'Tulis angka rupiah, misalnya 1.500.000.';

function reader(form: FormData) {
	const errors: Errors = {};
	const raw = (name: string) => clean(form.get(name));
	const all = (name: string) => form.getAll(name).map(clean);
	const text = (name: string, max: number, required = true) => {
		const v = raw(name);
		if (required && !v) errors[name] = 'Wajib diisi.';
		else if (v.length > max) errors[name] = `Maksimal ${max} huruf, sekarang ${v.length}.`;
		return v;
	};
	return {
		errors,
		raw,
		all,
		text,
		/** Teks satu baris. */
		line: (name: string, max: number, required = true) => text(name, max, required).replace(/\s+/g, ' '),
		checked: (name: string) => raw(name) === 'on',
		/** Tanggal kejadian: tidak boleh di masa depan. */
		date(name: string, today: string, required = true) {
			const v = raw(name);
			if (!v) {
				if (required) errors[name] = 'Pilih tanggal.';
			} else if (!isDate(v)) errors[name] = 'Tanggal tidak dikenali.';
			else if (v > today) errors[name] = `Tanggal tidak boleh setelah hari ini (${tanggal(today)}).`;
			else if (v < EARLIEST) errors[name] = 'Periksa lagi tahunnya.';
			return v;
		},
		money(name: string, min = 1) {
			const n = parseMoney(raw(name));
			if (Number.isNaN(n)) errors[name] = raw(name) ? `${MONEY_HINT} Paling besar 999.999.999.999.` : 'Isi jumlah rupiah.';
			else if (n < min) errors[name] = 'Jumlah harus lebih dari nol.';
			return n;
		},
		int(name: string, min: number, max: number) {
			const v = raw(name);
			const n = /^\d{1,9}$/.test(v) ? Number(v) : NaN;
			if (!(n >= min && n <= max)) errors[name] = `Isi angka bulat ${min} sampai ${max}.`;
			return n;
		},
		/** Pilihan dari daftar yang boleh kosong. */
		optionalId(name: string) {
			const v = raw(name);
			if (!v) return null;
			if (!/^\d{1,9}$/.test(v)) errors[name] = 'Pilihan tidak dikenali.';
			return Number(v);
		},
		/** Satu butir per baris. */
		lines(name: string, maxItems: number, maxLength: number) {
			const list = raw(name).split('\n').map((s) => s.trim()).filter(Boolean);
			if (list.length > maxItems) errors[name] = `Maksimal ${maxItems} baris, sekarang ${list.length}.`;
			else if (list.some((s) => s.length > maxLength)) errors[name] = `Setiap baris maksimal ${maxLength} huruf.`;
			return list;
		},
		/** Baris berulang dari kolom paralel. Baris yang seluruh kolomnya kosong dilewati; `no` adalah nomor baris di formulir. */
		rows(names: string[], max: number) {
			const columns = names.map(all);
			const list: { no: number; cells: string[] }[] = [];
			for (let i = 0; i < Math.max(...columns.map((c) => c.length)); i++) {
				const cells = columns.map((c) => c[i] ?? '');
				if (cells.some(Boolean)) list.push({ no: i + 1, cells });
			}
			if (list.length > max) errors[names[0]] = `Maksimal ${max} baris.`;
			return list;
		},
		/** Menandai baris berulang yang salah; kesalahan pertama pada kolom itu yang ditampilkan. */
		rowError(name: string, no: number, message: string) {
			errors[name] ??= `Baris ${no}: ${message}`;
		},
		result: <T>(value: T): Result<T> => (Object.keys(errors).length ? { ok: false, errors } : { ok: true, value })
	};
}
type Reader = ReturnType<typeof reader>;

export const parseVersion = (form: FormData) => {
	const v = clean(form.get('version'));
	return /^\d{1,9}$/.test(v) ? Number(v) : 0;
};

/* ---------- Uang ---------- */

export interface DonationInput {
	receivedOn: string;
	amount: number;
	channel: Channel;
	donorId: string | null;
	/** Terisi = donatur baru dibuat bersama donasi ini. */
	newDonorName: string;
	packageId: number | null;
	reference: string;
	note: string;
	hideName: boolean;
}

export function parseDonation(form: FormData, today = hariIni()): Result<DonationInput> {
	const f = reader(form);
	const value: DonationInput = {
		receivedOn: f.date('receivedOn', today),
		amount: f.money('amount'),
		channel: f.raw('channel') as Channel,
		donorId: f.raw('donorId') || null,
		newDonorName: f.line('newDonorName', 120, false),
		packageId: f.optionalId('packageId'),
		reference: f.line('reference', 120, false),
		note: f.text('note', 1000, false),
		hideName: f.checked('hideName')
	};
	if (!CHANNELS.includes(value.channel)) f.errors.channel = 'Pilih cara donasi.';
	if (value.donorId && !isUuid(value.donorId)) f.errors.donorId = 'Pilihan donatur tidak dikenali.';
	else if (value.donorId && value.newDonorName)
		f.errors.newDonorName = 'Pilih donatur dari daftar atau tulis nama baru, jangan keduanya.';
	return f.result(value);
}

export interface ExpenseInput {
	spentOn: string;
	amount: number;
	description: string;
	budgetGroupId: number | null;
	vendor: string;
	reference: string;
	note: string;
}

export function parseExpense(form: FormData, today = hariIni()): Result<ExpenseInput> {
	const f = reader(form);
	return f.result({
		spentOn: f.date('spentOn', today),
		amount: f.money('amount'),
		description: f.line('description', 200),
		budgetGroupId: f.optionalId('budgetGroupId'),
		vendor: f.line('vendor', 120, false),
		reference: f.line('reference', 120, false),
		note: f.text('note', 1000, false)
	});
}

export function parseVoid(form: FormData): Result<string> {
	const f = reader(form);
	const reason = f.line('voidReason', 300);
	if (!reason) f.errors.voidReason = 'Tulis alasan pembatalan.';
	return f.result(reason);
}

export type DonorInput = Omit<Donor, 'id' | 'version' | 'donationCount' | 'donationTotal'>;

export function parseDonor(form: FormData): Result<DonorInput> {
	const f = reader(form);
	const value: DonorInput = {
		name: f.line('name', 120),
		publicName: f.line('publicName', 120, false),
		consentPublic: f.checked('consentPublic'),
		consentNote: f.line('consentNote', 200, false),
		phone: f.line('phone', 30, false),
		email: f.line('email', 254, false),
		address: f.text('address', 300, false),
		note: f.text('note', 1000, false)
	};
	if (value.consentPublic && !value.consentNote)
		f.errors.consentNote = 'Tulis kapan dan bagaimana izin diberikan, misalnya “WA 3 Januari 2027”.';
	if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) f.errors.email = 'Alamat email belum lengkap.';
	if (value.phone && !/^[+\d][\d\s().-]{5,}$/.test(value.phone)) f.errors.phone = 'Nomor telepon hanya berisi angka.';
	return f.result(value);
}

/* ---------- Pembangunan ---------- */

export type PhaseInput = Omit<Phase, 'id'>;

export function parsePhase(form: FormData, today = hariIni()): Result<PhaseInput> {
	const f = reader(form);
	const e = f.errors;
	const status = f.raw('status') as PhaseStatus;
	const fixed = { rencana: 0, berjalan: null, selesai: 100 }[status];
	const value: PhaseInput = {
		title: f.line('title', 80),
		monthStart: f.int('monthStart', 1, 120),
		monthEnd: f.int('monthEnd', 1, 120),
		items: f.lines('items', 20, 200),
		goal: f.line('goal', 200, false),
		status,
		// Kosong berarti mengikuti status; hanya "Sedang berjalan" yang wajib diisi sendiri.
		progress: fixed != null && !f.raw('progress') ? fixed : f.int('progress', 0, 100),
		startedOn: f.date('startedOn', today, false),
		finishedOn: f.date('finishedOn', today, false),
		note: f.text('note', 500, false)
	};
	if (!e.monthStart && !e.monthEnd && value.monthEnd < value.monthStart)
		e.monthEnd = 'Bulan selesai tidak boleh sebelum bulan mulai.';
	if (!STATUSES.includes(status)) e.status = 'Pilih status.';
	if (status === 'rencana') {
		if (value.progress !== 0) e.progress ??= 'Selama status masih Rencana, progres harus 0.';
		if (value.startedOn) e.startedOn ??= 'Kosongkan tanggal mulai, atau ubah status menjadi Sedang berjalan.';
		if (value.finishedOn) e.finishedOn ??= 'Kosongkan tanggal selesai selama status masih Rencana.';
	} else if (!value.startedOn) e.startedOn = 'Isi tanggal mulai.';
	if (status === 'berjalan') {
		if (value.progress > 99) e.progress ??= 'Progres 100 hanya untuk status Selesai.';
		if (value.finishedOn) e.finishedOn ??= 'Kosongkan tanggal selesai, atau ubah status menjadi Selesai.';
	}
	if (status === 'selesai') {
		if (value.progress !== 100) e.progress ??= 'Status Selesai berarti progres 100.';
		if (!value.finishedOn) e.finishedOn = 'Isi tanggal selesai.';
		else if (value.startedOn && value.finishedOn < value.startedOn)
			e.finishedOn ??= 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
	}
	return f.result(value);
}

export interface BudgetInput {
	code: string;
	title: string;
	note: string;
	items: BudgetItem[];
}

export function parseBudget(form: FormData): Result<BudgetInput> {
	const f = reader(form);
	const items = f.rows(['itemLabel', 'itemCode', 'itemAmount'], 60).map(({ no, cells: [label, code, amountText] }) => {
		const amount = parseMoney(amountText);
		if (!label || label.length > 200) f.rowError('itemLabel', no, 'isi nama pekerjaan, maksimal 200 huruf.');
		if (code.length > 10) f.rowError('itemCode', no, 'kode maksimal 10 huruf.');
		if (!(amount > 0)) f.rowError('itemAmount', no, MONEY_HINT);
		return { code, label, amount };
	});
	if (!items.length) f.errors.itemLabel = 'Isi minimal satu pekerjaan.';
	return f.result({ code: f.line('code', 10), title: f.line('title', 120), note: f.line('note', 300, false), items });
}

export interface PackageInput {
	name: string;
	price: number;
	unit: string;
	description: string;
	active: boolean;
}

export function parsePackage(form: FormData): Result<PackageInput> {
	const f = reader(form);
	return f.result({
		name: f.line('name', 80),
		price: f.money('price'),
		unit: f.line('unit', 20, false),
		description: f.line('description', 300, false),
		active: f.checked('active')
	});
}

export interface UpdateInput {
	title: string;
	date: string;
	phaseId: number | null;
	body: string;
	published: boolean;
}

export function parseUpdate(form: FormData, today = hariIni()): Result<UpdateInput> {
	const f = reader(form);
	return f.result({
		title: f.line('title', 120),
		date: f.date('date', today),
		phaseId: f.optionalId('phaseId'),
		body: f.text('body', 10_000),
		published: f.checked('published')
	});
}

export function parseAlt(form: FormData): Result<string> {
	const f = reader(form);
	return f.result(f.line('alt', 200, false));
}

/* ---------- Isi halaman dan pengaturan ---------- */

const link = (f: Reader, name: string) => {
	const v = f.raw(name);
	const url = httpsUrl(v);
	if (v && (!url || url.length > 500)) f.errors[name] = 'Tautan harus lengkap dan diawali https://.';
	return url;
};

export function parseContent(form: FormData): Result<SiteContent> {
	const f = reader(form);
	const quote = (name: string) => ({ text: f.text(`${name}Text`, 600), source: f.line(`${name}Source`, 200) });
	const pairs = (a: string, b: string, max: number, hint: string) =>
		f.rows([a, b], max).map(({ no, cells: [first, second] }) => {
			if (!first || first.length > 200) f.rowError(a, no, `isi ${hint}, maksimal 200 huruf.`);
			if (!second || second.length > 1500) f.rowError(b, no, 'isi penjelasan, maksimal 1.500 huruf.');
			return [first, second] as const;
		});
	const goals: TitledText[] = pairs('goalTitle', 'goalBody', 12, 'judul tujuan').map(([title, body]) => ({ title, body }));
	return f.result({
		notice: f.line('notice', 200, false),
		heroTitle: f.line('heroTitle', 120),
		heroLead: f.text('heroLead', 400),
		need: f.text('need', 5000),
		capacityNow: f.int('capacityNow', 1, 100_000),
		capacityNew: f.int('capacityNew', 1, 100_000),
		families: f.int('families', 1, 100_000),
		verse: quote('verse'),
		hadithBuild: quote('hadithBuild'),
		hadithTrust: quote('hadithTrust'),
		goals,
		groundbreakingPlan: f.line('groundbreakingPlan', 120, false),
		groundbreakingActual: f.line('groundbreakingActual', 120, false),
		profile: f.text('profile', 5000),
		legal: f.lines('legal', 30, 300),
		activities: f.lines('activities', 30, 300),
		reporting: f.lines('reporting', 30, 300),
		faq: pairs('faqQ', 'faqA', 30, 'pertanyaan').map(([q, a]) => ({ q, a })),
		address: f.line('address', 300),
		mapsUrl: link(f, 'mapsUrl'),
		reportUrl: link(f, 'reportUrl')
	});
}

export type DonationSettingsInput = Omit<DonationSettings, 'qrisMediaId'>;

export function parseDonationSettings(form: FormData, today = hariIni()): Result<DonationSettingsInput> {
	const f = reader(form);
	const accountNumber = f.raw('accountNumber').replace(/[\s.-]/g, '');
	if (accountNumber && !/^\d{6,20}$/.test(accountNumber))
		f.errors.accountNumber = 'Nomor rekening hanya angka, 6 sampai 20 digit.';

	// 'tidak' terkirim juga dari baris kosong, jadi kolom aktif tidak ikut menentukan baris kosong.
	const active = f.all('kitabisaActive');
	const kitabisa: KitabisaLink[] = f.rows(['kitabisaLabel', 'kitabisaUrl'], 10).map(({ no, cells: [label, address] }) => {
		const url = kitabisaUrl(address);
		if (!label || label.length > 80) f.rowError('kitabisaLabel', no, 'isi nama galang dana, maksimal 80 huruf.');
		if (!url || url.length > 300) f.rowError('kitabisaUrl', no, 'tautan harus diawali https://kitabisa.com/.');
		return { label, url, active: active[no - 1] === 'ya' };
	});
	const contacts: Contact[] = f
		.rows(['contactName', 'contactRole', 'contactPhone'], 10)
		.map(({ no, cells: [name, role, number] }) => {
			const value = phone(number);
			if (!name || name.length > 80) f.rowError('contactName', no, 'isi nama, maksimal 80 huruf.');
			if (role.length > 80) f.rowError('contactRole', no, 'tugas maksimal 80 huruf.');
			if (!value) f.rowError('contactPhone', no, 'tulis nomor dengan awalan 0, misalnya 0812 3456 7890.');
			return { name, role, phone: value };
		});
	const opening: OpeningBalance = {
		amount: f.money('openingAmount', 0),
		asOf: f.date('openingAsOf', today),
		source: f.line('openingSource', 200)
	};
	return f.result({
		bank: f.line('bank', 80),
		accountName: f.line('accountName', 80),
		accountNumber,
		accountVerified: f.checked('accountVerified'),
		kitabisa,
		contacts,
		confirmMessage: f.text('confirmMessage', 300, false),
		opening
	});
}

/* ---------- Saringan daftar ---------- */

export const pageParam = (url: URL) => {
	const v = url.searchParams.get('hal') ?? '';
	return /^[1-9]\d{0,6}$/.test(v) ? Number(v) : 1;
};
/** Nilai saringan yang tidak dikenali dianggap tidak menyaring. */
export function filterParams(url: URL) {
	const get = (name: string) => clean(url.searchParams.get(name));
	const month = get('bulan');
	return {
		cari: get('cari').slice(0, 100),
		bulan: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : '',
		cara: (CHANNELS as string[]).includes(get('cara')) ? get('cara') : '',
		kelompok: /^\d{1,9}$/.test(get('kelompok')) ? get('kelompok') : '',
		status: get('status') === 'batal' ? 'batal' : ''
	};
}
