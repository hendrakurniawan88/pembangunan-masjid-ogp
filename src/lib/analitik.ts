/** Google Analytics lewat Firebase: apa yang dibaca warga, tanpa nama, nomor telepon, atau nomor rekening. */

/** Hanya situs asli yang dihitung; komputer sendiri dan pratinjau Vercel tidak mengotori laporan. */
const HOST = 'pembangunan.masjidogp.or.id';

/** Bukan rahasia: konfigurasi web Firebase memang dikirim ke setiap browser. */
const firebaseConfig = {
	apiKey: 'AIzaSyDCueENouy2yBboBw33W3PMlJRmcsSSIeE',
	authDomain: 'pembangunan-masjid-ogp.firebaseapp.com',
	projectId: 'pembangunan-masjid-ogp',
	storageBucket: 'pembangunan-masjid-ogp.firebasestorage.app',
	messagingSenderId: '917021108336',
	appId: '1:917021108336:web:a46c6811f988fd5aa32cb5',
	measurementId: 'G-CNW1LS37PS'
};

/** Jenis pada `data-lacak` yang punya nama acara sendiri; selain ini menjadi `select_content`. */
const ACARA: Record<string, string> = {
	bagian: 'section_view',
	ajakan: 'donation_cta',
	donasi: 'donation_intent',
	bagikan: 'share'
};

type Isi = Record<string, string>;
type Pengirim = (nama: string, isi: Isi) => void;

/** Panitia tidak dihitung, dan data admin tidak boleh sampai ke Google. */
export const dihitung = (url: { hostname: string; pathname: string }) =>
	url.hostname === HOST && url.pathname !== '/admin' && !url.pathname.startsWith('/admin/');

export function acara(jenis: string, konten: string): [string, Isi] {
	// GA memotong nilai di atas 100 karakter.
	return [ACARA[jenis] ?? 'select_content', { content_type: jenis, content_id: konten.trim().slice(0, 100) }];
}

async function muat(): Promise<Pengirim | null> {
	const [{ initializeApp }, ga] = await Promise.all([import('firebase/app'), import('firebase/analytics')]);
	if (!(await ga.isSupported())) return null;
	ga.setConsent({ analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
	const analytics = ga.initializeAnalytics(initializeApp(firebaseConfig), {
		config: { allow_google_signals: false, allow_ad_personalization_signals: false }
	});
	return (nama, isi) => ga.logEvent(analytics, nama, isi);
}

let pengirim: Promise<Pengirim | null> | undefined;
const mulai = () => (pengirim ??= muat().catch(() => null));

/** Tidak pernah melempar galat: pemblokir iklan atau jaringan putus tidak boleh mengganggu halaman. */
export async function kirim(nama: string, isi: Isi) {
	if (!dihitung(location)) return;
	(await mulai())?.(nama, isi);
}

/**
 * Halaman pertama dikirim GA sendiri saat dimuat, dan `send_page_view: false` diabaikannya (diuji 29 Desember 2026);
 * perpindahan di dalam situs tidak. Jadi dari sini hanya perpindahan yang dikirim, supaya tidak ada yang terhitung dua kali.
 */
export async function bukaHalaman(judul: string) {
	if (!dihitung(location)) return;
	if (pengirim) await kirim('page_view', { page_title: judul, page_location: location.href });
	else await mulai();
}

export const catat = (jenis: string, konten: string) => kirim(...acara(jenis, konten));
