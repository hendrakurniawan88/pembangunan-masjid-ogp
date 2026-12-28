/** Kontrak data antara server, halaman warga, dan halaman admin. Tanggal selalu 'YYYY-MM-DD'; uang selalu rupiah bulat. */

export type Channel = 'transfer' | 'qris' | 'kitabisa' | 'tunai' | 'lainnya';
export type PhaseStatus = 'rencana' | 'berjalan' | 'selesai';

export interface Quote { text: string; source: string }
export interface TitledText { title: string; body: string }
export interface Faq { q: string; a: string }

/** settings.key = 'konten' */
export interface SiteContent {
	/** Pita pengumuman di atas halaman; kosong = tidak tampil. */
	notice: string;
	heroTitle: string;
	heroLead: string;
	/** Paragraf dipisah baris kosong. */
	need: string;
	capacityNow: number;
	capacityNew: number;
	families: number;
	verse: Quote;
	hadithBuild: Quote;
	hadithTrust: Quote;
	goals: TitledText[];
	groundbreakingPlan: string;
	/** '' selama admin belum mengonfirmasi bahwa peletakan batu pertama sudah terjadi. */
	groundbreakingActual: string;
	profile: string;
	legal: string[];
	activities: string[];
	reporting: string[];
	faq: Faq[];
	address: string;
	mapsUrl: string;
	/** Laporan daring milik panitia yang disebut di proposal; boleh kosong. */
	reportUrl: string;
}

export interface KitabisaLink { label: string; url: string; active: boolean }
export interface Contact { name: string; role: string; phone: string }
export interface OpeningBalance { amount: number; asOf: string; source: string }

/** settings.key = 'donasi' */
export interface DonationSettings {
	bank: string;
	accountName: string;
	accountNumber: string;
	/** Bendahara sudah mencocokkan nomor dan QRIS dengan buku rekening. Tanpa ini keduanya tidak tampil di halaman warga. */
	accountVerified: boolean;
	qrisMediaId: string | null;
	kitabisa: KitabisaLink[];
	contacts: Contact[];
	confirmMessage: string;
	opening: OpeningBalance;
}

export interface Picture { src: string; srcSmall: string; width: number; height: number; alt: string }

/** Gambar pratinjau 1200 x 630 saat halaman dibagikan. */
export interface ShareCard { src: string; alt: string }

/** Rekening di sini sudah disaring: accountNumber '' dan qris null bila belum diverifikasi. */
export interface PublicDonation {
	bank: string;
	accountName: string;
	accountNumber: string;
	qris: Picture | null;
	kitabisa: { label: string; url: string }[];
	contacts: Contact[];
	confirmMessage: string;
}

export interface Phase {
	id: number;
	title: string;
	monthStart: number;
	monthEnd: number;
	items: string[];
	goal: string;
	status: PhaseStatus;
	/** 0-100, diisi admin. */
	progress: number;
	startedOn: string;
	finishedOn: string;
	note: string;
}

export interface BudgetItem { code: string; label: string; amount: number }
export interface BudgetGroup { id: number; code: string; title: string; note: string; items: BudgetItem[]; total: number; /** Pengeluaran tercatat untuk kelompok ini. */ spent: number }
export interface DonationPackage { id: number; name: string; price: number; /** '' atau misalnya 'm²' */ unit: string; description: string }

export interface FundSummary {
	target: number;
	opening: { amount: number; asOf: string };
	/** Jumlah donasi tercatat sesudah saldo awal, tanpa yang dibatalkan. */
	donated: number;
	donationCount: number;
	/** opening.amount + donated */
	collected: number;
	spent: number;
	/** collected - spent */
	balance: number;
	/** max(0, target - collected) */
	shortfall: number;
	/** 0-100, dibulatkan ke bawah satu desimal. */
	percent: number;
	/** Tanggal donasi terbaru, atau opening.asOf bila belum ada. Selalu pakai ini di samping `collected`; pengeluaran tidak memajukannya. */
	collectedAsOf: string;
	/** Tanggal transaksi terbaru (masuk atau keluar), atau opening.asOf bila belum ada transaksi. */
	asOf: string;
	/** Urut dari bulan terbaru. month = 'YYYY-MM'. */
	monthly: { month: string; in: number; out: number }[];
	byChannel: { channel: Channel; amount: number; count: number }[];
}

/** Baris buku kas untuk warga. Tidak pernah memuat kontak, id donatur, atau catatan internal. */
export interface LedgerRow {
	kind: 'masuk' | 'keluar';
	date: string;
	amount: number;
	/** Nama donatur yang mengizinkan, 'Hamba Allah', atau uraian pengeluaran. */
	label: string;
	/** Cara donasi dan paket, atau kelompok RAB. */
	detail: string;
}

export interface UpdateSummary { slug: string; title: string; excerpt: string; date: string; phase: string; photo: Picture | null }
export interface UpdateDetail { slug: string; title: string; body: string; excerpt: string; date: string; phase: string; photos: Picture[] }

export interface PublicSite {
	content: SiteContent;
	donation: PublicDonation;
	phases: Phase[];
	budget: BudgetGroup[];
	packages: DonationPackage[];
	/** null bila database tidak terbaca: halaman tetap tampil tanpa angka. */
	funds: FundSummary | null;
	latest: LedgerRow[];
	updates: UpdateSummary[];
}

/* ---------- Admin ---------- */

export interface Donation {
	id: string;
	receivedOn: string;
	amount: number;
	channel: Channel;
	donorId: string | null;
	donorName: string;
	/** Sembunyikan nama untuk donasi ini walau donatur sudah mengizinkan. */
	hideName: boolean;
	packageId: number | null;
	packageName: string;
	reference: string;
	note: string;
	voidedAt: string | null;
	voidReason: string;
	version: number;
	updatedBy: string;
	updatedAt: string;
}

export interface Donor {
	id: string;
	name: string;
	/** Nama yang boleh tampil di halaman warga; kosong = pakai name. */
	publicName: string;
	consentPublic: boolean;
	/** Tanggal dan cara izin diberikan, misalnya "WA 3 Jan 2027". */
	consentNote: string;
	phone: string;
	email: string;
	address: string;
	note: string;
	version: number;
	donationCount: number;
	donationTotal: number;
}

export interface Expense {
	id: string;
	spentOn: string;
	amount: number;
	/** Tampil di halaman warga. */
	description: string;
	budgetGroupId: number | null;
	budgetGroupTitle: string;
	/** Internal. */
	vendor: string;
	reference: string;
	note: string;
	voidedAt: string | null;
	voidReason: string;
	version: number;
	updatedBy: string;
	updatedAt: string;
}

export interface UpdatePhoto { mediaId: string; alt: string; previewUrl: string; width: number; height: number }
export interface ProjectUpdate {
	id: string;
	slug: string;
	title: string;
	body: string;
	date: string;
	phaseId: number | null;
	published: boolean;
	photos: UpdatePhoto[];
	version: number;
	updatedBy: string;
	updatedAt: string;
}

export type Versioned<T> = T & { version: number };
export interface PackageAdmin extends DonationPackage { active: boolean; version: number }
export interface HistoryRow { id: string; at: string; email: string; action: string; label: string; before: unknown; after: unknown }
export interface Paged<T> { rows: T[]; page: number; pages: number; total: number }
/** Ringkasan untuk daftar yang sedang disaring. */
export interface PagedMoney<T> extends Paged<T> { sum: number }

/** Bentuk hasil semua form action admin (lihat docs/spec.md). */
export interface ActionResult { saved: boolean; message: string; errors: Record<string, string> }
