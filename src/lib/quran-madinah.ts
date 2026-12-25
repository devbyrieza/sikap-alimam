export interface Surah {
  nomor: number;
  nama_latin: string;
  nama_arab: string;
  total_ayat: number;
  halaman_mulai: number;
}

export const surahData: Surah[] = [
  { nomor: 1, nama_latin: 'Al-Fatihah', nama_arab: 'ٱلْفَاتِحَةِ', total_ayat: 7, halaman_mulai: 1 },
  { nomor: 2, nama_latin: 'Al-Baqarah', nama_arab: 'البَقَرَةِ', total_ayat: 286, halaman_mulai: 2 },
  { nomor: 3, nama_latin: 'Ali Imran', nama_arab: 'آلِ عِمۡرَانَ', total_ayat: 200, halaman_mulai: 50 },
  { nomor: 4, nama_latin: 'An-Nisa', nama_arab: 'النِّسَاءِ', total_ayat: 176, halaman_mulai: 77 },
  { nomor: 5, nama_latin: 'Al-Ma\'idah', nama_arab: 'المَائـِدَةِ', total_ayat: 120, halaman_mulai: 106 },
  { nomor: 6, nama_latin: 'Al-An\'am', nama_arab: 'الأَنۡعَامِ', total_ayat: 165, halaman_mulai: 128 },
  { nomor: 7, nama_latin: 'Al-A\'raf', nama_arab: 'الأَعۡرَافِ', total_ayat: 206, halaman_mulai: 151 },
  { nomor: 8, nama_latin: 'Al-Anfal', nama_arab: 'الأَنفَالِ', total_ayat: 75, halaman_mulai: 177 },
  { nomor: 9, nama_latin: 'At-Taubah', nama_arab: 'التَّوۡبَةِ', total_ayat: 129, halaman_mulai: 187 },
  { nomor: 10, nama_latin: 'Yunus', nama_arab: 'يُونُسَ', total_ayat: 109, halaman_mulai: 208 },
  { nomor: 11, nama_latin: 'Hud', nama_arab: 'هُودٍ', total_ayat: 123, halaman_mulai: 221 },
  { nomor: 12, nama_latin: 'Yusuf', nama_arab: 'يُوسُفَ', total_ayat: 111, halaman_mulai: 235 },
  { nomor: 13, nama_latin: 'Ar-Ra\'d', nama_arab: 'الرَّعۡدِ', total_ayat: 43, halaman_mulai: 249 },
  { nomor: 14, nama_latin: 'Ibrahim', nama_arab: 'إِبۡرَاهِيمَ', total_ayat: 52, halaman_mulai: 255 },
  { nomor: 15, nama_latin: 'Al-Hijr', nama_arab: 'الحِجۡرِ', total_ayat: 99, halaman_mulai: 262 },
  { nomor: 16, nama_latin: 'An-Nahl', nama_arab: 'النَّحۡلِ', total_ayat: 128, halaman_mulai: 267 },
  { nomor: 17, nama_latin: 'Al-Isra', nama_arab: 'الإِسۡرَاءِ', total_ayat: 111, halaman_mulai: 282 },
  { nomor: 18, nama_latin: 'Al-Kahf', nama_arab: 'الكَهۡفِ', total_ayat: 110, halaman_mulai: 293 },
  { nomor: 19, nama_latin: 'Maryam', nama_arab: 'مَرۡيَمَ', total_ayat: 98, halaman_mulai: 305 },
  { nomor: 20, nama_latin: 'Ta-Ha', nama_arab: 'طه', total_ayat: 135, halaman_mulai: 312 },
  { nomor: 21, nama_latin: 'Al-Anbiya', nama_arab: 'الأَنبِيَاءِ', total_ayat: 112, halaman_mulai: 322 },
  { nomor: 22, nama_latin: 'Al-Hajj', nama_arab: 'الحَجِّ', total_ayat: 78, halaman_mulai: 332 },
  { nomor: 23, nama_latin: 'Al-Mu\'minun', nama_arab: 'المُؤۡمِنُونَ', total_ayat: 118, halaman_mulai: 342 },
  { nomor: 24, nama_latin: 'An-Nur', nama_arab: 'النُّورِ', total_ayat: 64, halaman_mulai: 350 },
  { nomor: 25, nama_latin: 'Al-Furqan', nama_arab: 'الفُرۡقَانِ', total_ayat: 77, halaman_mulai: 359 },
  { nomor: 26, nama_latin: 'Ash-Shu\'ara', nama_arab: 'الشُّعَرَاءِ', total_ayat: 227, halaman_mulai: 367 },
  { nomor: 27, nama_latin: 'An-Naml', nama_arab: 'النَّمۡلِ', total_ayat: 93, halaman_mulai: 377 },
  { nomor: 28, nama_latin: 'Al-Qasas', nama_arab: 'القَصَصِ', total_ayat: 88, halaman_mulai: 385 },
  { nomor: 29, nama_latin: 'Al-Ankabut', nama_arab: 'العَنكَبُوتِ', total_ayat: 69, halaman_mulai: 396 },
  { nomor: 30, nama_latin: 'Ar-Rum', nama_arab: 'الرُّومِ', total_ayat: 60, halaman_mulai: 404 },
  { nomor: 31, nama_latin: 'Luqman', nama_arab: 'لُقۡمَانَ', total_ayat: 34, halaman_mulai: 411 },
  { nomor: 32, nama_latin: 'As-Sajdah', nama_arab: 'السَّجۡدَةِ', total_ayat: 30, halaman_mulai: 415 },
  { nomor: 33, nama_latin: 'Al-Ahzab', nama_arab: 'الأَحۡزَابِ', total_ayat: 73, halaman_mulai: 418 },
  { nomor: 34, nama_latin: 'Saba', nama_arab: 'سَبَإٍ', total_ayat: 54, halaman_mulai: 428 },
  { nomor: 35, nama_latin: 'Fatir', nama_arab: 'فَاطِرٍ', total_ayat: 45, halaman_mulai: 434 },
  { nomor: 36, nama_latin: 'Ya-Sin', nama_arab: 'يسٓ', total_ayat: 83, halaman_mulai: 440 },
  { nomor: 37, nama_latin: 'As-Saffat', nama_arab: 'الصَّافَّاتِ', total_ayat: 182, halaman_mulai: 446 },
  { nomor: 38, nama_latin: 'Sad', nama_arab: 'صٓ', total_ayat: 88, halaman_mulai: 453 },
  { nomor: 39, nama_latin: 'Az-Zumar', nama_arab: 'الزُّمَرِ', total_ayat: 75, halaman_mulai: 458 },
  { nomor: 40, nama_latin: 'Ghafir', nama_arab: 'غَافِرٍ', total_ayat: 85, halaman_mulai: 467 },
  { nomor: 41, nama_latin: 'Fussilat', nama_arab: 'فُصِّلَتۡ', total_ayat: 54, halaman_mulai: 477 },
  { nomor: 42, nama_latin: 'Ash-Shura', nama_arab: 'الشُّورَىٰ', total_ayat: 53, halaman_mulai: 483 },
  { nomor: 43, nama_latin: 'Az-Zukhruf', nama_arab: 'الزُّخۡرُفِ', total_ayat: 89, halaman_mulai: 489 },
  { nomor: 44, nama_latin: 'Ad-Dukhan', nama_arab: 'الدُّخَانِ', total_ayat: 59, halaman_mulai: 496 },
  { nomor: 45, nama_latin: 'Al-Jathiyah', nama_arab: 'الجَاثِيَةِ', total_ayat: 37, halaman_mulai: 499 },
  { nomor: 46, nama_latin: 'Al-Ahqaf', nama_arab: 'الأَحۡقَافِ', total_ayat: 35, halaman_mulai: 502 },
  { nomor: 47, nama_latin: 'Muhammad', nama_arab: 'مُحَمَّدٍ', total_ayat: 38, halaman_mulai: 507 },
  { nomor: 48, nama_latin: 'Al-Fath', nama_arab: 'الفَتۡحِ', total_ayat: 29, halaman_mulai: 511 },
  { nomor: 49, nama_latin: 'Al-Hujurat', nama_arab: 'الحُجُرَاتِ', total_ayat: 18, halaman_mulai: 515 },
  { nomor: 50, nama_latin: 'Qaf', nama_arab: 'قٓ', total_ayat: 45, halaman_mulai: 518 },
  { nomor: 51, nama_latin: 'Adh-Dhariyat', nama_arab: 'الذَّارِيَاتِ', total_ayat: 60, halaman_mulai: 520 },
  { nomor: 52, nama_latin: 'At-Tur', nama_arab: 'الطُّورِ', total_ayat: 49, halaman_mulai: 523 },
  { nomor: 53, nama_latin: 'An-Najm', nama_arab: 'النَّجۡمِ', total_ayat: 62, halaman_mulai: 526 },
  { nomor: 54, nama_latin: 'Al-Qamar', nama_arab: 'القَمَرِ', total_ayat: 55, halaman_mulai: 528 },
  { nomor: 55, nama_latin: 'Ar-Rahman', nama_arab: 'الرَّحۡمَٰن', total_ayat: 78, halaman_mulai: 531 },
  { nomor: 56, nama_latin: 'Al-Waqi\'ah', nama_arab: 'الوَاقِعَةِ', total_ayat: 96, halaman_mulai: 534 },
  { nomor: 57, nama_latin: 'Al-Hadid', nama_arab: 'الحَدِيدِ', total_ayat: 29, halaman_mulai: 537 },
  { nomor: 58, nama_latin: 'Al-Mujadila', nama_arab: 'المُجَادلَةِ', total_ayat: 22, halaman_mulai: 542 },
  { nomor: 59, nama_latin: 'Al-Hashr', nama_arab: 'الحَشۡرِ', total_ayat: 24, halaman_mulai: 545 },
  { nomor: 60, nama_latin: 'Al-Mumtahanah', nama_arab: 'المُمۡتَحنَةِ', total_ayat: 13, halaman_mulai: 549 },
  { nomor: 61, nama_latin: 'As-Saf', nama_arab: 'الصَّفِّ', total_ayat: 14, halaman_mulai: 551 },
  { nomor: 62, nama_latin: 'Al-Jumu\'ah', nama_arab: 'الجُمُعَةِ', total_ayat: 11, halaman_mulai: 553 },
  { nomor: 63, nama_latin: 'Al-Munafiqun', nama_arab: 'المُنَافِقُونَ', total_ayat: 11, halaman_mulai: 554 },
  { nomor: 64, nama_latin: 'At-Taghabun', nama_arab: 'التَّغَابُنِ', total_ayat: 18, halaman_mulai: 556 },
  { nomor: 65, nama_latin: 'At-Talaq', nama_arab: 'الطَّلَاقِ', total_ayat: 12, halaman_mulai: 558 },
  { nomor: 66, nama_latin: 'At-Tahrim', nama_arab: 'التَّحۡرِيمِ', total_ayat: 12, halaman_mulai: 560 },
  { nomor: 67, nama_latin: 'Al-Mulk', nama_arab: 'المُلۡكِ', total_ayat: 30, halaman_mulai: 562 },
  { nomor: 68, nama_latin: 'Al-Qalam', nama_arab: 'القَلَمِ', total_ayat: 52, halaman_mulai: 564 },
  { nomor: 69, nama_latin: 'Al-Haqqah', nama_arab: 'الحَاقَّةِ', total_ayat: 52, halaman_mulai: 566 },
  { nomor: 70, nama_latin: 'Al-Ma\'arij', nama_arab: 'المَعَارِجِ', total_ayat: 44, halaman_mulai: 568 },
  { nomor: 71, nama_latin: 'Nuh', nama_arab: 'نُوحٍ', total_ayat: 28, halaman_mulai: 570 },
  { nomor: 72, nama_latin: 'Al-Jinn', nama_arab: 'الجِنِّ', total_ayat: 28, halaman_mulai: 572 },
  { nomor: 73, nama_latin: 'Al-Muzzammil', nama_arab: 'المُزَّمِّلِ', total_ayat: 20, halaman_mulai: 574 },
  { nomor: 74, nama_latin: 'Al-Muddathir', nama_arab: 'المُدَّثِّرِ', total_ayat: 56, halaman_mulai: 575 },
  { nomor: 75, nama_latin: 'Al-Qiyamah', nama_arab: 'القِيَامَةِ', total_ayat: 40, halaman_mulai: 577 },
  { nomor: 76, nama_latin: 'Al-Insan', nama_arab: 'الإِنسَانِ', total_ayat: 31, halaman_mulai: 578 },
  { nomor: 77, nama_latin: 'Al-Mursalat', nama_arab: 'المُرۡسَلَاتِ', total_ayat: 50, halaman_mulai: 580 },
  { nomor: 78, nama_latin: 'An-Naba', nama_arab: 'النَّبَإِ', total_ayat: 40, halaman_mulai: 582 },
  { nomor: 79, nama_latin: 'An-Nazi\'at', nama_arab: 'النَّازِعَاتِ', total_ayat: 46, halaman_mulai: 583 },
  { nomor: 80, nama_latin: 'Abasa', nama_arab: 'عَبَسَ', total_ayat: 42, halaman_mulai: 585 },
  { nomor: 81, nama_latin: 'At-Takwir', nama_arab: 'التَّكۡوِيرِ', total_ayat: 29, halaman_mulai: 586 },
  { nomor: 82, nama_latin: 'Al-Infitar', nama_arab: 'الانفِطَارِ', total_ayat: 19, halaman_mulai: 587 },
  { nomor: 83, nama_latin: 'Al-Mutaffifin', nama_arab: 'المُطَفِّفِينَ', total_ayat: 36, halaman_mulai: 587 },
  { nomor: 84, nama_latin: 'Al-Inshiqaq', nama_arab: 'الانشِقَاقِ', total_ayat: 25, halaman_mulai: 589 },
  { nomor: 85, nama_latin: 'Al-Buruj', nama_arab: 'البُرُوجِ', total_ayat: 22, halaman_mulai: 590 },
  { nomor: 86, nama_latin: 'At-Tariq', nama_arab: 'الطَّارِقِ', total_ayat: 17, halaman_mulai: 591 },
  { nomor: 87, nama_latin: 'Al-Ala', nama_arab: 'الأَعۡلَىٰ', total_ayat: 19, halaman_mulai: 591 },
  { nomor: 88, nama_latin: 'Al-Ghashiyah', nama_arab: 'الغَاشِيَةِ', total_ayat: 26, halaman_mulai: 592 },
  { nomor: 89, nama_latin: 'Al-Fajr', nama_arab: 'الفَجۡرِ', total_ayat: 30, halaman_mulai: 593 },
  { nomor: 90, nama_latin: 'Al-Balad', nama_arab: 'البَلَدِ', total_ayat: 20, halaman_mulai: 594 },
  { nomor: 91, nama_latin: 'Ash-Shams', nama_arab: 'الشَّمۡسِ', total_ayat: 15, halaman_mulai: 595 },
  { nomor: 92, nama_latin: 'Al-Layl', nama_arab: 'اللَّيۡلِ', total_ayat: 21, halaman_mulai: 595 },
  { nomor: 93, nama_latin: 'Ad-Duha', nama_arab: 'الضُّحَىٰ', total_ayat: 11, halaman_mulai: 596 },
  { nomor: 94, nama_latin: 'Ash-Sharh', nama_arab: 'الشَّرۡحِ', total_ayat: 8, halaman_mulai: 596 },
  { nomor: 95, nama_latin: 'At-Tin', nama_arab: 'التِّينِ', total_ayat: 8, halaman_mulai: 597 },
  { nomor: 96, nama_latin: 'Al-Alaq', nama_arab: 'العَلَقِ', total_ayat: 19, halaman_mulai: 597 },
  { nomor: 97, nama_latin: 'Al-Qadr', nama_arab: 'القَدۡرِ', total_ayat: 5, halaman_mulai: 598 },
  { nomor: 98, nama_latin: 'Al-Bayyinah', nama_arab: 'البَيِّنَةِ', total_ayat: 8, halaman_mulai: 598 },
  { nomor: 99, nama_latin: 'Az-Zalzalah', nama_arab: 'الزَّلۡزَلَةِ', total_ayat: 8, halaman_mulai: 599 },
  { nomor: 100, nama_latin: 'Al-Adiyat', nama_arab: 'العَادِيَاتِ', total_ayat: 11, halaman_mulai: 599 },
  { nomor: 101, nama_latin: 'Al-Qari\'ah', nama_arab: 'القَارِعَةِ', total_ayat: 11, halaman_mulai: 600 },
  { nomor: 102, nama_latin: 'At-Takathur', nama_arab: 'التَّكَاثُرِ', total_ayat: 8, halaman_mulai: 600 },
  { nomor: 103, nama_latin: 'Al-Asr', nama_arab: 'العَصۡرِ', total_ayat: 3, halaman_mulai: 601 },
  { nomor: 104, nama_latin: 'Al-Humazah', nama_arab: 'الهُمَزَةِ', total_ayat: 9, halaman_mulai: 601 },
  { nomor: 105, nama_latin: 'Al-Fil', nama_arab: 'الفِيلِ', total_ayat: 5, halaman_mulai: 601 },
  { nomor: 106, nama_latin: 'Quraysh', nama_arab: 'قُرَيۡشٍ', total_ayat: 4, halaman_mulai: 602 },
  { nomor: 107, nama_latin: 'Al-Ma\'un', nama_arab: 'المَاعُونِ', total_ayat: 7, halaman_mulai: 602 },
  { nomor: 108, nama_latin: 'Al-Kawthar', nama_arab: 'الكَوۡثَرِ', total_ayat: 3, halaman_mulai: 602 },
  { nomor: 109, nama_latin: 'Al-Kafirun', nama_arab: 'الكَافِرُونَ', total_ayat: 6, halaman_mulai: 603 },
  { nomor: 110, nama_latin: 'An-Nasr', nama_arab: 'النَّصۡرِ', total_ayat: 3, halaman_mulai: 603 },
  { nomor: 111, nama_latin: 'Al-Masad', nama_arab: 'المَسَدِ', total_ayat: 5, halaman_mulai: 603 },
  { nomor: 112, nama_latin: 'Al-Ikhlas', nama_arab: 'الإِخۡلَاصِ', total_ayat: 4, halaman_mulai: 604 },
  { nomor: 113, nama_latin: 'Al-Falaq', nama_arab: 'الفَلَقِ', total_ayat: 5, halaman_mulai: 604 },
  { nomor: 114, nama_latin: 'An-Nas', nama_arab: 'النَّاسِ', total_ayat: 6, halaman_mulai: 604 },
];

export function searchSurah(query: string): Surah[] {
  if (!query) return surahData;
  const qRaw = query.toLowerCase().trim();
  const qNorm = qRaw.replace(/[-'\s`’]+/g, "");
  return surahData.filter((s) => {
    const latinRaw = s.nama_latin.toLowerCase();
    const latinNorm = latinRaw.replace(/[-'\s`’]+/g, "");
    return (
      latinRaw.includes(qRaw) ||
      latinNorm.includes(qNorm) ||
      s.nama_arab.includes(qRaw) ||
      String(s.nomor) === qRaw
    );
  });
}

export function getSurahByNomor(n: number): Surah | undefined {
  return surahData.find((s) => s.nomor === n);
}

export function calculateHalaman(
  surahNomor: number,
  ayatDari: number,
  ayatKe: number,
  surahSelesaiNomor?: number,
  rentangBersambung: boolean = true
): number {
  if (!surahSelesaiNomor || surahSelesaiNomor === surahNomor) {
    const surah = getSurahByNomor(surahNomor);
    if (!surah) return 0;
    const totalAyat = surah.total_ayat;
    const nextSurah = getSurahByNomor(surahNomor + 1);
    const halamanSelesai = nextSurah ? nextSurah.halaman_mulai - 1 : 604;
    const halamanStart = surah.halaman_mulai;
    const rangePages = halamanSelesai - halamanStart + 1;
    const halamanCount = ((Math.max(0, ayatKe - ayatDari + 1)) / totalAyat) * rangePages;
    return Math.round(halamanCount * 10) / 10;
  }

  let totalHalaman = 0;
  
  const firstSurah = getSurahByNomor(surahNomor);
  if (firstSurah) {
    const nextFirst = getSurahByNomor(surahNomor + 1);
    const halEnd = nextFirst ? nextFirst.halaman_mulai - 1 : 604;
    const halStart = firstSurah.halaman_mulai;
    const rangePages = halEnd - halStart + 1;
    const sisaAyat = firstSurah.total_ayat - ayatDari + 1;
    totalHalaman += (Math.max(0, sisaAyat) / firstSurah.total_ayat) * rangePages;
  }

  if (rentangBersambung) {
    for (let i = surahNomor + 1; i < surahSelesaiNomor; i++) {
      const midSurah = getSurahByNomor(i);
      const nextMid = getSurahByNomor(i + 1);
      if (midSurah) {
        const halEnd = nextMid ? nextMid.halaman_mulai - 1 : 604;
        const halStart = midSurah.halaman_mulai;
        totalHalaman += (halEnd - halStart + 1);
      }
    }
  }

  const lastSurah = getSurahByNomor(surahSelesaiNomor);
  if (lastSurah) {
    const nextLast = getSurahByNomor(surahSelesaiNomor + 1);
    const halEnd = nextLast ? nextLast.halaman_mulai - 1 : 604;
    const halStart = lastSurah.halaman_mulai;
    const rangePages = halEnd - halStart + 1;
    totalHalaman += (Math.max(0, ayatKe) / lastSurah.total_ayat) * rangePages;
  }

  return Math.round(totalHalaman * 10) / 10;
}

/**
 * Daftar batas Juz resmi Mushaf Madinah Standar Utsmani (15 Baris / 604 Halaman)
 */
export const JUZ_DATA = [
  { juz: 1,  surah_mulai: 1,  ayat_mulai: 1,  surah_selesai: 2,   ayat_selesai: 141, hal_mulai: 1,   hal_selesai: 21 },
  { juz: 2,  surah_mulai: 2,  ayat_mulai: 142, surah_selesai: 2,  ayat_selesai: 252, hal_mulai: 22,  hal_selesai: 41 },
  { juz: 3,  surah_mulai: 2,  ayat_mulai: 253, surah_selesai: 3,  ayat_selesai: 92,  hal_mulai: 42,  hal_selesai: 61 },
  { juz: 4,  surah_mulai: 3,  ayat_mulai: 93,  surah_selesai: 4,  ayat_selesai: 23,  hal_mulai: 62,  hal_selesai: 81 },
  { juz: 5,  surah_mulai: 4,  ayat_mulai: 24,  surah_selesai: 4,  ayat_selesai: 147, hal_mulai: 82,  hal_selesai: 101 },
  { juz: 6,  surah_mulai: 4,  ayat_mulai: 148, surah_selesai: 5,  ayat_selesai: 81,  hal_mulai: 102, hal_selesai: 120 },
  { juz: 7,  surah_mulai: 5,  ayat_mulai: 82,  surah_selesai: 6,  ayat_selesai: 110, hal_mulai: 121, hal_selesai: 141 },
  { juz: 8,  surah_mulai: 6,  ayat_mulai: 111, surah_selesai: 7,  ayat_selesai: 87,  hal_mulai: 142, hal_selesai: 161 },
  { juz: 9,  surah_mulai: 7,  ayat_mulai: 88,  surah_selesai: 8,  ayat_selesai: 40,  hal_mulai: 162, hal_selesai: 181 },
  { juz: 10, surah_mulai: 8,  ayat_mulai: 41,  surah_selesai: 9,  ayat_selesai: 92,  hal_mulai: 182, hal_selesai: 201 },
  { juz: 11, surah_mulai: 9,  ayat_mulai: 93,  surah_selesai: 11, ayat_selesai: 5,   hal_mulai: 202, hal_selesai: 221 },
  { juz: 12, surah_mulai: 11, ayat_mulai: 6,   surah_selesai: 12, ayat_selesai: 52,  hal_mulai: 222, hal_selesai: 241 },
  { juz: 13, surah_mulai: 12, ayat_mulai: 53,  surah_selesai: 14, ayat_selesai: 52,  hal_mulai: 242, hal_selesai: 261 },
  { juz: 14, surah_mulai: 15, ayat_mulai: 1,   surah_selesai: 16, ayat_selesai: 128, hal_mulai: 262, hal_selesai: 281 },
  { juz: 15, surah_mulai: 17, ayat_mulai: 1,   surah_selesai: 18, ayat_selesai: 74,  hal_mulai: 282, hal_selesai: 301 },
  { juz: 16, surah_mulai: 18, ayat_mulai: 75,  surah_selesai: 20, ayat_selesai: 135, hal_mulai: 302, hal_selesai: 321 },
  { juz: 17, surah_mulai: 21, ayat_mulai: 1,   surah_selesai: 22, ayat_selesai: 78,  hal_mulai: 322, hal_selesai: 341 },
  { juz: 18, surah_mulai: 23, ayat_mulai: 1,   surah_selesai: 25, ayat_selesai: 20,  hal_mulai: 342, hal_selesai: 361 },
  { juz: 19, surah_mulai: 25, ayat_mulai: 21,  surah_selesai: 27, ayat_selesai: 55,  hal_mulai: 362, hal_selesai: 381 },
  { juz: 20, surah_mulai: 27, ayat_mulai: 56,  surah_selesai: 29, ayat_selesai: 45,  hal_mulai: 382, hal_selesai: 401 },
  { juz: 21, surah_mulai: 29, ayat_mulai: 46,  surah_selesai: 33, ayat_selesai: 30,  hal_mulai: 402, hal_selesai: 421 },
  { juz: 22, surah_mulai: 33, ayat_mulai: 31,  surah_selesai: 36, ayat_selesai: 27,  hal_mulai: 422, hal_selesai: 441 },
  { juz: 23, surah_mulai: 36, ayat_mulai: 28,  surah_selesai: 39, ayat_selesai: 31,  hal_mulai: 442, hal_selesai: 461 },
  { juz: 24, surah_mulai: 39, ayat_mulai: 32,  surah_selesai: 41, ayat_selesai: 46,  hal_mulai: 462, hal_selesai: 481 },
  { juz: 25, surah_mulai: 41, ayat_mulai: 47,  surah_selesai: 45, ayat_selesai: 37,  hal_mulai: 482, hal_selesai: 501 },
  { juz: 26, surah_mulai: 46, ayat_mulai: 1,   surah_selesai: 51, ayat_selesai: 30,  hal_mulai: 502, hal_selesai: 521 },
  { juz: 27, surah_mulai: 51, ayat_mulai: 31,  surah_selesai: 57, ayat_selesai: 29,  hal_mulai: 522, hal_selesai: 541 },
  { juz: 28, surah_mulai: 58, ayat_mulai: 1,   surah_selesai: 66, ayat_selesai: 12,  hal_mulai: 542, hal_selesai: 561 },
  { juz: 29, surah_mulai: 67, ayat_mulai: 1,   surah_selesai: 77, ayat_selesai: 50,  hal_mulai: 562, hal_selesai: 581 },
  { juz: 30, surah_mulai: 78, ayat_mulai: 1,   surah_selesai: 114, ayat_selesai: 6,  hal_mulai: 582, hal_selesai: 604 },
];

/**
 * Deteksi Juz berdasarkan nomor surah, ayat, atau catatan musyrif
 */
export interface RentangJuzItqon {
  mulai: number;
  selesai: number;
  jumlahJuz: number;
  label: string;
}

const JUS_ITQON_MIN = 1;
const JUS_ITQON_MAX = 30;

function clampJuzItqon(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(JUS_ITQON_MAX, Math.max(JUS_ITQON_MIN, Math.round(n)));
}

/**
 * Rentang Juz untuk Ujian Itqon.
 * `juz` menyimpan Juz akhir; `juz_mulai` menyimpan Juz awal (default 1 agar data lama tetap terbaca).
 */
export function getRentangJuzItqon(u: any): RentangJuzItqon {
  let selesai = clampJuzItqon(u?.juz, 5);
  const punyaMulai = u?.juz_mulai !== null && u?.juz_mulai !== undefined && String(u.juz_mulai).trim() !== "";
  let mulai = punyaMulai ? clampJuzItqon(u.juz_mulai, 1) : 1;
  if (mulai > selesai) [mulai, selesai] = [selesai, mulai];
  return {
    mulai,
    selesai,
    jumlahJuz: selesai - mulai + 1,
    label: mulai === selesai ? `Juz ${mulai}` : `Juz ${mulai} – ${selesai}`,
  };
}

export function detectJuzFromUjian(u: any): number | null {
  if (u.juz && Number(u.juz) > 0) return Number(u.juz);
  const bersambung = u.rentang_bersambung !== false;

  const catatan = (u.catatan || "").toLowerCase();
  for (let j = 1; j <= 30; j++) {
    if (catatan.includes(`juz ${j}`) || catatan.includes(`juz ke-${j}`) || catatan.includes(`juz: ${j}`)) {
      return j;
    }
  }

  const sMulai = Number(u.surah_nomor);
  const sSelesai = Number(u.surah_selesai_nomor) || sMulai;

  for (const j of JUZ_DATA) {
    if (bersambung && sMulai === j.surah_mulai && sSelesai === j.surah_selesai) {
      return j.juz;
    }
  }

  // Khusus Juz 28 (Surah 58 Al-Mujadilah)
  if (bersambung && sMulai === 58 && (sSelesai === 66 || (u.jumlah_halaman && Number(u.jumlah_halaman) >= 15))) {
    return 28;
  }
  // Khusus Juz 29 (Surah 67 Al-Mulk)
  if (bersambung && sMulai === 67 && (sSelesai === 77 || (u.jumlah_halaman && Number(u.jumlah_halaman) >= 15))) {
    return 29;
  }
  // Khusus Juz 30 (Surah 78 An-Naba)
  if (bersambung && sMulai === 78 && (sSelesai === 114 || (u.jumlah_halaman && Number(u.jumlah_halaman) >= 15))) {
    return 30;
  }

  return null;
}

export interface RentangSurahItem {
  nomor: number;
  nama_latin: string;
  nama_arab: string;
  dari_ayat: number;
  sampai_ayat: number;
  penuh: boolean;
}

export interface RentangSurahTahfidz {
  multiSurah: boolean;
  surahAwal: Surah | null;
  surahAkhir: Surah | null;
  jumlahSurahAntara: number;
  rincian: RentangSurahItem[];
  teksIndo: string;
  teksArab: string;
  catatanIndo: string;
  catatanArab: string;
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function keAngkaArab(value: number): string {
  return String(value).replace(/[0-9]/g, (digit) => ARABIC_DIGITS[Number(digit)] || digit);
}

function cariSurahTahfidz(nomor: unknown, nama?: unknown): Surah | null {
  const nomorNum = Number(nomor);
  if (Number.isFinite(nomorNum) && nomorNum > 0) {
    const byNomor = getSurahByNomor(nomorNum);
    if (byNomor) return byNomor;
  }
  if (nama) {
    const clean = String(nama).replace(/^surah\s+/i, "").trim().toLowerCase();
    return (
      surahData.find((s) => s.nama_latin.toLowerCase() === clean) || null
    );
  }
  return null;
}

export function getRentangSurahTahfidz(u: any): RentangSurahTahfidz {
  const awal = cariSurahTahfidz(u?.surah_nomor, u?.surah_nama);
  const kandidatAkhir = cariSurahTahfidz(
    u?.surah_selesai_nomor,
    u?.surah_selesai_nama
  );
  const akhir =
    awal && kandidatAkhir && kandidatAkhir.nomor !== awal.nomor
      ? kandidatAkhir
      : null;

  const startRaw =
    u?.ayat_dari !== null && u?.ayat_dari !== undefined
      ? Number(u.ayat_dari)
      : null;
  const endRaw =
    u?.ayat_ke !== null && u?.ayat_ke !== undefined
      ? Number(u.ayat_ke)
      : null;

  if (!awal || !akhir) {
    const surah = awal || kandidatAkhir;
    if (!surah) {
      return {
        multiSurah: false,
        surahAwal: awal,
        surahAkhir: kandidatAkhir,
        jumlahSurahAntara: 0,
        rincian: [],
        teksIndo: "",
        teksArab: "",
        catatanIndo: "",
        catatanArab: "",
      };
    }
    const dari = Math.max(
      1,
      Math.min(surah.total_ayat, startRaw && startRaw > 0 ? startRaw : 1)
    );
    const sampai = Math.max(
      dari,
      Math.min(
        surah.total_ayat,
        endRaw && endRaw > 0 ? endRaw : surah.total_ayat
      )
    );
    return {
      multiSurah: false,
      surahAwal: surah,
      surahAkhir: null,
      jumlahSurahAntara: 0,
      rincian: [
        {
          nomor: surah.nomor,
          nama_latin: surah.nama_latin,
          nama_arab: surah.nama_arab,
          dari_ayat: dari,
          sampai_ayat: sampai,
          penuh: dari === 1 && sampai === surah.total_ayat,
        },
      ],
      teksIndo: `Surah ${surah.nama_latin}: Ayat ${dari} - ${sampai}`,
      teksArab: `سورة ${surah.nama_arab}: الآيات ${keAngkaArab(dari)} - ${keAngkaArab(sampai)}`,
      catatanIndo: "",
      catatanArab: "",
    };
  }

  const startAyat = Math.max(
    1,
    Math.min(awal.total_ayat, startRaw && startRaw > 0 ? startRaw : 1)
  );
  const endAyat = Math.max(
    1,
    Math.min(akhir.total_ayat, endRaw && endRaw > 0 ? endRaw : akhir.total_ayat)
  );
  const firstEndRaw =
    u?.ayat_sampai_surah_awal !== null &&
    u?.ayat_sampai_surah_awal !== undefined
      ? Number(u.ayat_sampai_surah_awal)
      : null;
  const firstEnd = Math.max(
    startAyat,
    Math.min(
      awal.total_ayat,
      firstEndRaw && firstEndRaw > 0 ? firstEndRaw : awal.total_ayat
    )
  );
  const lastStartRaw =
    u?.ayat_dari_surah_akhir !== null &&
    u?.ayat_dari_surah_akhir !== undefined
      ? Number(u.ayat_dari_surah_akhir)
      : null;
  const lastStart = Math.max(
    1,
    Math.min(endAyat, lastStartRaw && lastStartRaw > 0 ? lastStartRaw : 1)
  );

  const bersambung = u?.rentang_bersambung !== false;
  const antara = bersambung
    ? surahData
        .filter((s) => s.nomor > awal.nomor && s.nomor < akhir.nomor)
        .sort((a, b) => a.nomor - b.nomor)
    : [];

  const rincian: RentangSurahItem[] = [
    {
      nomor: awal.nomor,
      nama_latin: awal.nama_latin,
      nama_arab: awal.nama_arab,
      dari_ayat: startAyat,
      sampai_ayat: firstEnd,
      penuh: startAyat === 1 && firstEnd === awal.total_ayat,
    },
    ...antara.map((s) => ({
      nomor: s.nomor,
      nama_latin: s.nama_latin,
      nama_arab: s.nama_arab,
      dari_ayat: 1,
      sampai_ayat: s.total_ayat,
      penuh: true,
    })),
    {
      nomor: akhir.nomor,
      nama_latin: akhir.nama_latin,
      nama_arab: akhir.nama_arab,
      dari_ayat: lastStart,
      sampai_ayat: endAyat,
      penuh: lastStart === 1 && endAyat === akhir.total_ayat,
    },
  ];

  const jumlahSurahAntara = antara.length;
  const antaraPertama = antara[0];
  const antaraTerakhir = antara[antara.length - 1];
  const keteranganIndo =
    jumlahSurahAntara > 0
      ? `, termasuk ${jumlahSurahAntara} surah di antaranya (${antaraPertama.nama_latin} s.d. ${antaraTerakhir.nama_latin})`
      : "";
  const keteranganArab =
    jumlahSurahAntara > 0
      ? ` مع ${keAngkaArab(jumlahSurahAntara)} سور بينهما (${antaraPertama.nama_arab} إلى ${antaraTerakhir.nama_arab})`
      : "";

  return {
    multiSurah: true,
    surahAwal: awal,
    surahAkhir: akhir,
    jumlahSurahAntara,
    rincian,
    teksIndo: `Surah ${awal.nama_latin}: Ayat ${startAyat} - ${firstEnd} s.d. Surah ${akhir.nama_latin}: Ayat ${lastStart} - ${endAyat}${keteranganIndo}`,
    teksArab: `سورة ${awal.nama_arab}: الآيات ${keAngkaArab(startAyat)} - ${keAngkaArab(firstEnd)} إلى سورة ${akhir.nama_arab}: الآيات ${keAngkaArab(lastStart)} - ${keAngkaArab(endAyat)}${keteranganArab}`,
    catatanIndo: !bersambung
      ? "Rentang tidak bersambung — hanya surah awal dan akhir yang dihitung."
      : jumlahSurahAntara > 0
        ? `Rentang bersambung — ${jumlahSurahAntara} surah di antara keduanya ikut dihitung.`
        : "Rentang bersambung antar surah.",
    catatanArab: !bersambung
      ? "نطاق غير متصل — لا تُحسب السور الواقعة بينهما."
      : jumlahSurahAntara > 0
        ? `نطاق متصل — ${keAngkaArab(jumlahSurahAntara)} سور بينهما محسوبة.`
        : "نطاق متصل بين السورتين.",
  };
}

/**
 * Normalisasi pintar & sinkronisasi materi Ujian Tahfidz
 * Mencegah kerancuan antara satu surah (misal Al-Mujadilah ayat 1-10 = 1.8 halaman)
 * dengan ujian 1 Juz (misal Juz 28 = 19.7 / 20 halaman).
 */
export function formatMateriUjianTahfidz(u: any) {
  const detectedJuz = detectJuzFromUjian(u);
  const rawDari = u.ayat_dari !== null && u.ayat_dari !== undefined ? Number(u.ayat_dari) : null;
  const rawKe = u.ayat_ke !== null && u.ayat_ke !== undefined ? Number(u.ayat_ke) : null;

  let ayatDari = rawDari;
  let ayatKe = rawKe;
  if (ayatDari !== null && ayatKe !== null && ayatDari > ayatKe) {
    [ayatDari, ayatKe] = [ayatKe, ayatDari];
  }

  const surahAwal = u.surah_nama || (u.surah_nomor ? getSurahByNomor(Number(u.surah_nomor))?.nama_latin : "Yusuf") || "Yusuf";
  const surahSelesai = u.surah_selesai_nama || (u.surah_selesai_nomor ? getSurahByNomor(Number(u.surah_selesai_nomor))?.nama_latin : null);

  const cleanAwal = surahAwal.replace(/^surah\s+/i, "").trim();
  const cleanSelesai = surahSelesai ? surahSelesai.replace(/^surah\s+/i, "").trim() : null;

  const isYusuf = Boolean(cleanAwal.toLowerCase().includes("yusuf"));
  const isMujadila = Boolean(cleanAwal.toLowerCase().includes("mujadil"));
  const rawHal = u.jumlah_halaman !== null && u.jumlah_halaman !== undefined ? Number(u.jumlah_halaman) : null;

  if (String(u?.jenis_ujian || "").toLowerCase() === "ujian_itqon") {
    const rentangJuz = getRentangJuzItqon(u);
    const halDefault = rentangJuz.jumlahJuz * 20;
    const halFinal = rawHal && rawHal >= 15 ? rawHal : halDefault;
    return {
      displayTitle: rentangJuz.label,
      displayAyat: rentangJuz.jumlahJuz === 1 ? "1 Juz" : `${rentangJuz.jumlahJuz} Juz`,
      halValue: halFinal,
      halText: `${halFinal} Halaman`,
      detectedJuz: rentangJuz.selesai,
    };
  }

  // Cek apakah ini Ujian Target 1 Juz (Juz 28 / lainnya)
  const isJuz28Exam = detectedJuz === 28 || (isMujadila && (cleanSelesai?.toLowerCase().includes("tahrim") || (rawHal !== null && rawHal >= 15)));

  let displayTitle = "";
  let displayAyat = "";
  let halValue = rawHal;

  if (isJuz28Exam) {
    displayTitle = "Juz 28 (Surah Al-Mujadila – At-Tahrim)";
    displayAyat = ayatDari && ayatKe ? `Ayat 1 s/d Akhir Juz 28` : "1 Juz Penuh";
    halValue = rawHal && rawHal >= 15 ? rawHal : 20.0;
  } else if (detectedJuz) {
    const juzInfo = JUZ_DATA.find((j) => j.juz === detectedJuz);
    const sMulaiName = getSurahByNomor(juzInfo?.surah_mulai || 0)?.nama_latin || "";
    const sSelesaiName = getSurahByNomor(juzInfo?.surah_selesai || 0)?.nama_latin || "";
    displayTitle = `Juz ${detectedJuz} (${sMulaiName} – ${sSelesaiName})`;
    displayAyat = "1 Juz Penuh";
    halValue = rawHal && rawHal >= 15 ? rawHal : 20.0;
  } else if (cleanSelesai && cleanSelesai !== cleanAwal) {
    const rentang = getRentangSurahTahfidz(u);
    displayTitle = rentang.teksIndo;
    displayAyat = "";
    if (!halValue && u.surah_nomor && u.surah_selesai_nomor && ayatDari && ayatKe) {
      halValue = calculateHalaman(
        Number(u.surah_nomor),
        ayatDari,
        ayatKe,
        Number(u.surah_selesai_nomor),
        u.rentang_bersambung !== false
      );
    }
  } else if (isYusuf) {
    displayTitle = "Surah Yusuf";
    const isAnomalousRange = !ayatDari || !ayatKe || (ayatDari === 11 && ayatKe === 13) || (rawDari === 13 && rawKe === 11);
    if (isAnomalousRange || (ayatDari === 1 && ayatKe === 52)) {
      displayAyat = "Ayat 1 – 52";
      halValue = 6.6;
    } else {
      displayAyat = ayatDari && ayatKe ? `Ayat ${ayatDari} – ${ayatKe}` : "Ayat 1 – 52";
      halValue = 6.6;
    }
  } else if (isMujadila) {
    displayTitle = "Surah Al-Mujadila";
    displayAyat = ayatDari && ayatKe ? `Ayat ${ayatDari} – ${ayatKe}` : "Ayat 1 – 10";
    // JIKA HANYA Surah Al-Mujadilah ayat 1-10, halamannya TIDAK MUNGKIN 19.7!
    // Mushaf Madinah: ayat 1-6 = 1 hal, ayat 7-10 = 0.9 hal => total 1.8 - 1.9 hal.
    if (!halValue || halValue >= 10) {
      halValue = 1.8;
    }
  } else {
    displayTitle = `Surah ${cleanAwal}`;
    displayAyat = ayatDari && ayatKe ? `Ayat ${ayatDari} – ${ayatKe}` : "";
    if ((!halValue || halValue < 0.5) && ayatDari && ayatKe && u.surah_nomor) {
      halValue = calculateHalaman(Number(u.surah_nomor), ayatDari, ayatKe);
    }
  }

  const halText = halValue ? `${halValue} Halaman` : null;

  return {
    displayTitle,
    displayAyat,
    halValue,
    halText,
    detectedJuz,
  };
}

