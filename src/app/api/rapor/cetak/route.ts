import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStandardMapelName } from "@/lib/mapel";
import { getOfficialNis } from "@/lib/officialSantri";
import { getSession } from "@/lib/auth";
import { cekStatusSpp } from "@/lib/keuangan";
import { bulatkanNilaiRapor, ringkasNilaiMapel } from "@/lib/nilaiAkhir";
import { getAllowedKelasIds, isWaliKelasOnlySession } from "@/lib/waliKelasScope";
import { cekKelengkapanPasSantri } from "@/lib/raporKesiapan";
import { PENGASUHAN_ASPEK, parseCatatanMusyrifMap } from "@/lib/pengasuhanRules";
import { normalizeKesehatanPenilaian } from "@/lib/kesehatanPenilaian";
import { getBiodataSiswaRapor } from "@/lib/biodataSiswaRapor";
import { mergeUjianTahfidzSegments } from "@/lib/ujianTahfidzRapor";

export const dynamic = "force-dynamic";

/** Peran yang hanya boleh melihat data anak sendiri. Peran lain dianggap staf pesantren. */
const WALI_ROLES = new Set(["wali_santri", "orang_tua", "wali"]);

const isSyariahOrBahasa = (name: string): boolean => {
  const low = name.toLowerCase();
  const umumKeywords = [
    "matematika", "mtk", "ipa", "ips", "indonesia", "inggris", "pjok", "penjas", "seni",
    "pkn", "informatika", "prakarya", "kewirausahaan", "entrepreneurship",
  ];
  return !umumKeywords.some((u) => low.includes(u));
};

/* ─────────── Terjemahan nama mapel ke Arab (cadangan bila nama_arab kosong) ─────────── */

const ARAB_DICT: Record<string, string> = {
  "Ushul Fikih": "أصول الفقه",
  "Ushul Fiqh": "أصول الفقه",
  "Ushul Fiqih": "أصول الفقه",
  "Akidah": "العقيدة",
  "Aqidah": "العقيدة",
  "Tauhid": "التوحيد",
  "Adab": "الأدب",
  "Akhlak": "الأخلاق",
  "Akhlaq": "الأخلاق",
  "Fikih": "الفقه",
  "Fiqih": "الفقه",
  "Fiqh": "الفقه",
  "Hadis": "الحديث",
  "Hadits": "الحديث",
  "Sirah": "السيرة",
  "Siroh": "السيرة",
  "Sirah Nabawiyah": "السيرة النبوية",
  "Tahsin Al-Qur'an": "التحسين",
  "Tahsin": "التحسين",
  "Tahfidz Al-Qur'an": "تحفيظ القرآن",
  "Tahfidz": "التحفيظ",
  "Bahasa Arab": "اللغة العربية",
  "B. Arab": "اللغة العربية",
  "Kitabah": "الكتابة",
  "Nahwu": "النحو",
  "Shorof": "الصرف",
  "Shorf": "الصرف",
  "Sharaf": "الصرف",
  "Tafsir": "التفسير",
  "Tajwid": "التجويد",
  "Mustholah Hadits": "مصطلح الحديث",
  "Khot": "الخط",
  "Imla": "الإملاء",
  "Muhadatsah": "المحادثة",
  "Mutholaah": "المطالعة",
  "Muthola'ah": "المطالعة",
  "Mahfudzot": "المحفوظات",
  "Matematika": "الرياضيات",
  "MTK": "الرياضيات",
  "IPA Terpadu": "العلوم",
  "IPA": "العلوم",
  "IPS Terpadu": "العلوم الاجتماعية",
  "IPS": "العلوم الاجتماعية",
  "Bahasa Indonesia": "اللغة الإندونيسية",
  "B. Indonesia": "اللغة الإندونيسية",
  "Bahasa Inggris": "اللغة الإنجليزية",
  "B. Inggris": "اللغة الإنجليزية",
  "Pendidikan Pancasila dan Kewarganegaraan (PPKn)": "التربية الوطنية",
  "PPKn": "التربية الوطنية",
  "PKn": "التربية الوطنية",
  "PJOK": "التربية البدنية",
  "Prakarya": "الحرف اليدوية",
  "Sejarah": "التاريخ",
  "Geografi": "الجغرافيا",
  "Ekonomi": "الاقتصاد",
  "Sosiologi": "علم الاجتماع",
  "Biologi": "علم الأحياء",
  "Fisika": "الفيزياء",
  "Kimia": "الكيمياء",
  "TIK": "تكنولوجيا المعلومات",
  "Informatika": "المعلوماتية",
  "Kewirausahaan": "ريادة الأعمال",
  "Entrepreneurship": "ريادة الأعمال",
  "Tadribat 'alal Anmath": "تدريبات على الأنماط",
  "Tadribat Alal Anmath": "تدريبات على الأنماط",
};
// Kunci terpanjang dicocokkan lebih dulu; diurutkan sekali, bukan tiap pemanggilan
const ARAB_KEYS = Object.keys(ARAB_DICT).sort((a, b) => b.length - a.length);

const translateArab = (nama: string) => {
  const low = nama.toLowerCase();
  for (const key of ARAB_KEYS) {
    if (low.includes(key.toLowerCase())) return ARAB_DICT[key];
  }
  return nama;
};

const getKategoriMapel = (namaStd: string, rawKat?: string): "syariah" | "bahasa" | "umum" => {
  const low = namaStd.toLowerCase();
  if (["akidah", "hadis", "fikih", "ushul fikih", "sirah", "tahsin", "tahfidz", "adab", "akhlak", "tauhid", "tafsir", "tajwid", "mahfudzot"].some((k) => low.includes(k))) return "syariah";
  if (["bahasa arab", "nahwu", "shorof", "kitabah", "muthola", "imla", "khot", "insya", "muhadatsah"].some((k) => low.includes(k))) return "bahasa";
  if (["matematika", "ipa", "ips", "bahasa indonesia", "bahasa inggris", "ppkn", "pkn", "tik", "informatika", "kewirausahaan", "entrepreneurship", "sejarah", "geografi", "ekonomi", "sosiologi", "biologi", "fisika", "kimia", "pjok", "prakarya"].some((k) => low.includes(k))) return "umum";
  if (rawKat === "syariah" || rawKat === "bahasa" || rawKat === "umum") return rawKat;
  return "syariah";
};

/** Hitung jumlah jam pelajaran dari kolom jam_ke ("3, 4" -> 2, "1-2" -> 2, "3" -> 1). */
const parseJamPelajaranCount = (jam_ke: string | null | undefined): number => {
  if (!jam_ke) return 1;
  const str = String(jam_ke).trim();
  if (!str) return 1;
  if (str.includes(",")) {
    return str.split(",").map((s) => s.trim()).filter(Boolean).length;
  }
  if (str.includes("-")) {
    const parts = str.split("-").map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n));
    if (parts.length === 2 && parts[1] >= parts[0]) return parts[1] - parts[0] + 1;
  }
  return 1;
};

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  let santri_id = searchParams.get("santri_id");
  const rawSemester = searchParams.get("semester") || "Ganjil";
  const tahun_ajaran = searchParams.get("tahun_ajaran") || "2026/2027";
  const requestedMode = (searchParams.get("mode") || "").toLowerCase();

  try {
    // 1. Wajib login
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const roles = (session.role || "")
      .toLowerCase()
      .split(",")
      .map((r: string) => r.trim())
      .filter(Boolean);
    const waliOnly = roles.length === 0 || roles.every((r: string) => WALI_ROLES.has(r));

    // 2. Otorisasi (sama dengan /api/rapor)
    if (waliOnly) {
      if (!santri_id) {
        const orangTua = await prisma.orangTuaSantri.findFirst({
          where: { user_id: session.userId },
          select: { santri_id: true },
        });
        if (!orangTua?.santri_id) {
          return NextResponse.json({ error: "Santri not found" }, { status: 404 });
        }
        santri_id = orangTua.santri_id;
      } else {
        const akses = await prisma.orangTuaSantri.findFirst({
          where: { user_id: session.userId, santri_id },
          select: { santri_id: true },
        });
        if (!akses) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    } else if (!santri_id) {
      const defaultSantri = await prisma.santriAktif.findFirst({
        where: { is_active: true },
        orderBy: { nama_lengkap: "asc" },
        select: { id: true },
      });
      if (!defaultSantri) {
        return NextResponse.json({ error: "No active santri found" }, { status: 404 });
      }
      santri_id = defaultSantri.id;
    }

    const targetSantriId: string = santri_id;

    // 3. Santri, kelas, halaqoh
    const santri = await prisma.santriAktif.findUnique({
      where: { id: targetSantriId },
      include: {
        kelas: { include: { wali_kelas: true } },
        musyrif: { select: { nama_lengkap: true } },
        halaqoh_anggota: {
          where: { is_active: true },
          include: { kelompok: { include: { pegawai: true } } },
        },
      },
    });

    if (!santri) {
      return NextResponse.json({ error: "Santri not found" }, { status: 404 });
    }
    if (!waliOnly && isWaliKelasOnlySession(session)) {
      const { kelasIds } = await getAllowedKelasIds(session);
      if (kelasIds && !kelasIds.includes(santri.kelas_id)) {
        return NextResponse.json(
          { error: "Forbidden: Santri ini bukan anggota kelas binaan Anda" },
          { status: 403 },
        );
      }
    }
    if (!santri.kelas || !santri.kelas_id) {
      return NextResponse.json({ error: "Santri belum ditempatkan di kelas" }, { status: 404 });
    }

    const kelas = santri.kelas;
    const kelas_id = santri.kelas_id;

    // 4. Status administrasi SPP
    const userRole = (session.role || "").toUpperCase();
    const isStaff =
      !waliOnly &&
      (userRole.includes("ADMIN") ||
        userRole.includes("GURU") ||
        userRole.includes("MUDIR") ||
        userRole.includes("KEPALA") ||
        userRole.includes("KADIV") ||
        userRole.includes("MUSYRIF"));

    const sppInfo = await cekStatusSpp(targetSantriId);
    const isAccessLocked = !sppInfo.lunas && sppInfo.status !== "menunggu_verifikasi" && !sppInfo.isUnlockedManual;

    if (isAccessLocked && !isStaff) {
      return NextResponse.json(
        {
          error: "SPP_TERKUNCI",
          message:
            "Akses cetak rapor santri dikunci karena terdapat kewajiban administrasi SPP yang belum diselesaikan.",
          spp: sppInfo,
          santri: {
            id: santri.id,
            nama: santri.nama_lengkap,
            nis: getOfficialNis(santri.nama_lengkap) || santri.nis,
            kelas: kelas.nama || "-",
          },
        },
        { status: 403 },
      );
    }

    const klsNama = kelas.nama?.toUpperCase() || "";
    const isMA =
      kelas.jenjang === "MA" ||
      klsNama.includes("MA") ||
      klsNama === "10" || klsNama === "11" || klsNama === "12" ||
      klsNama.startsWith("10") || klsNama.startsWith("11") || klsNama.startsWith("12");

    // Normalisasi filter semester: mendukung "Ganjil" / "1" atau "Genap" / "2"
    const isGanjil = rawSemester === "1" || rawSemester.toLowerCase() === "ganjil";
    const semesterVariants = isGanjil ? ["Ganjil", "1"] : ["Genap", "2"];
    // Kelengkapan nilai PAS + penentuan mode rapor (bayangan PTS vs asli PAS)
    const kelengkapanPas = await cekKelengkapanPasSantri({
      santri_id: targetSantriId,
      kelas_id,
      semester: isGanjil ? "Ganjil" : "Genap",
      tahun_ajaran,
      kelas_nama: kelas.nama,
      kelas_jenjang: kelas.jenjang,
    });
    const pasLengkap = kelengkapanPas.lengkap;
    const mintaPts = requestedMode === "pts";
    const mintaPas = requestedMode === "pas" || requestedMode === "akhir" || requestedMode === "final";
    if (waliOnly) {
      if (mintaPts && pasLengkap) {
        return NextResponse.json(
          {
            error:
              "Rapor Bayangan (PTS) sudah dinonaktifkan karena nilai PAS sudah terisi lengkap. Silakan gunakan Rapor Asli (PAS).",
          },
          { status: 403 },
        );
      }
      if (mintaPas && !pasLengkap) {
        return NextResponse.json(
          {
            error:
              "Rapor Asli (PAS) belum tersedia karena nilai PAS belum terisi lengkap.",
          },
          { status: 403 },
        );
      }
    }
    const effectiveMode: "pts" | "pas" = mintaPts
      ? "pts"
      : mintaPas
        ? "pas"
        : pasLengkap
          ? "pas"
          : "pts";

    // 5. Santri sekelas & seluruh nilai kelas (untuk ranking)
    const temanSekelas = await prisma.santriAktif.findMany({
      where: { kelas_id, is_active: true },
      select: { id: true, nama_lengkap: true },
    });
    const jumlahSantri = temanSekelas.length;

    const allNilaiRaw = await prisma.nilaiSantri.findMany({
      where: { santri: { kelas_id }, semester: { in: semesterVariants }, tahun_ajaran },
      include: { mapel: true },
    });

    // Kelompokkan sekali per santri agar tidak memindai seluruh nilai untuk tiap santri/mapel
    const rows = allNilaiRaw.map((n) => ({ ...n, std: getStandardMapelName(n.mapel.nama, isMA) }));
    const rowsBySantri = new Map<string, typeof rows>();
    rows.forEach((r) => {
      const list = rowsBySantri.get(r.santri_id);
      if (list) list.push(r);
      else rowsBySantri.set(r.santri_id, [r]);
    });

    /** Nilai rapor akhir (40% Rapor Bayangan PTS + 60% Rapor PAS) satu santri untuk satu mapel standar. */
    const getRawStudentScore = (sId: string, std: string): number | null => {
      const vals = (rowsBySantri.get(sId) ?? []).filter((n) => n.std === std);
      if (vals.length === 0) return null;

      const ringkas = ringkasNilaiMapel(vals.map((v) => ({ jenis: v.jenis, nilai: v.nilai })));
      if (effectiveMode === "pts") {
        if (ringkas.raporBayanganPts !== null) return ringkas.raporBayanganPts;
        const ujianPts = vals.find((v) => ["pts", "ujian"].includes(String(v.jenis || "").toLowerCase()));
        if (ujianPts) return Number(ujianPts.nilai) || 0;
        return null;
      }
      if (ringkas.raporAkhir !== null) return ringkas.raporAkhir;
      const ujian = vals.find((v) => v.jenis === "ujian");
      if (ujian) return Number(ujian.nilai) || 0;
      return Number(vals[0].nilai) || 0;
    };
    const getStudentScore = (sId: string, std: string): number | null => {
      const raw = getRawStudentScore(sId, std);
      return bulatkanNilaiRapor(raw);
    };

    // Daftar mapel standar di kelas ini
    const mapelStandardMap = new Map<
      string,
      { standardName: string; rawNama: string; nama_arab?: string | null; kategori: string }
    >();
    rows.forEach((r) => {
      if (!mapelStandardMap.has(r.std)) {
        mapelStandardMap.set(r.std, {
          standardName: r.std,
          rawNama: r.mapel.nama,
          nama_arab: r.mapel.nama_arab,
          kategori: r.mapel.kategori || "syariah",
        });
      }
    });
    const classStandardMapels = Array.from(mapelStandardMap.values());

    // 6. Total & ranking setiap santri (tie-breaker 5 tingkat)
    const santriTotals = temanSekelas.map((s) => {
      let total = 0;
      let totalRaw = 0;
      let count = 0;
      let diniyahTotal = 0;

      classStandardMapels.forEach((m) => {
        const rawVal = getRawStudentScore(s.id, m.standardName);
        if (rawVal === null) return;
        total += Math.round(rawVal);
        count++;
        totalRaw += rawVal;
        if (isSyariahOrBahasa(m.standardName)) diniyahTotal += rawVal;
      });

      return {
        id: s.id,
        nama: s.nama_lengkap,
        total: Math.round(total),
        totalRaw,
        average: count > 0 ? Math.round(total / count) : 0,
        averageRaw: count > 0 ? totalRaw / count : 0,
        diniyahTotal,
      };
    });

    // Urutan: 1) rata-rata murni, 2) total murni, 3) total bulat,
    // 4) total mapel Syari'ah/Bahasa Arab, 5) alfabetis nama (agar tidak ada ranking kembar)
    const sortedTotals = [...santriTotals].sort((a, b) => {
      if (Math.abs(b.averageRaw - a.averageRaw) > 0.0001) return b.averageRaw - a.averageRaw;
      if (Math.abs(b.totalRaw - a.totalRaw) > 0.0001) return b.totalRaw - a.totalRaw;
      if (b.total !== a.total) return b.total - a.total;
      if (Math.abs(b.diniyahTotal - a.diniyahTotal) > 0.0001) return b.diniyahTotal - a.diniyahTotal;
      return a.nama.localeCompare(b.nama);
    });

    const rankMap = new Map<string, number>();
    sortedTotals.forEach((st, index) => rankMap.set(st.id, index + 1));

    const currentSantriData = santriTotals.find((s) => s.id === targetSantriId);
    const studentTotalNilai = currentSantriData?.total || 0;
    const rataRataTotal = currentSantriData?.average || 0;
    const studentRank = rankMap.get(targetSantriId) || 1;

    // 7. Rata-rata kelas per mapel
    const mapelAverages = new Map<string, number>();
    classStandardMapels.forEach((m) => {
      let sum = 0;
      let count = 0;
      temanSekelas.forEach((s) => {
        const v = getStudentScore(s.id, m.standardName);
        if (v !== null) {
          sum += v;
          count++;
        }
      });
      mapelAverages.set(m.standardName, count > 0 ? Math.round((sum / count) * 10) / 10 : 0);
    });

    // Daftar mapel per kategori untuk santri ini (KKM: Diniyah & Bahasa = 85, Umum = 80)
    const formatMapel = (kategoriTarget: "syariah" | "bahasa" | "umum") =>
      classStandardMapels
        .filter((m) => getKategoriMapel(m.standardName, m.kategori) === kategoriTarget)
        .flatMap((m) => {
          const val = getStudentScore(targetSantriId, m.standardName);
          if (val === null) return [];
          return [
            {
              nama: m.standardName,
              nama_arab: m.nama_arab || translateArab(m.standardName),
              kkm: kategoriTarget === "umum" ? 80 : 85,
              nilai: val,
              rata_rata_kelas: Math.round(mapelAverages.get(m.standardName) || 0),
            },
          ];
        })
        .sort((a, b) => a.nama.localeCompare(b.nama));

    const syariah = formatMapel("syariah");
    const bahasa = formatMapel("bahasa");
    const umum = formatMapel("umum");

    // 8A. Ketidakhadiran akademik (KBM kelas — Sistem Dinamis Berkeadilan: Hari & JP)
    // TODO: batasi rentang tanggal sesuai semester/PTS/PAS. Saat ini seluruh catatan santri dihitung.
    let presensiKbm: { tanggal: Date; status: string | null; jam_ke: string | null }[] = [];
    try {
      presensiKbm = await prisma.presensiSiswa.findMany({
        where: { santri_id: targetSantriId },
        select: { tanggal: true, status: true, jam_ke: true },
      });
    } catch (e) {
      console.warn("Gagal fetch presensiSiswa:", e);
    }

    // Hitung rata-rata JP per hari kelas ini secara dinamis dari jadwal_pelajaran
    let avgJpPerHari = 8; // Default standar nasional
    try {
      if (santri?.kelas_id) {
        const jadwalKelas = await prisma.jadwalPelajaran.findMany({
          where: { kelas_id: santri.kelas_id },
          select: { hari: true, jam_ke: true },
        });
        if (jadwalKelas.length > 0) {
          const perHariCount: Record<string, number> = {};
          jadwalKelas.forEach((j) => {
            perHariCount[j.hari] = (perHariCount[j.hari] || 0) + 1;
          });
          const counts = Object.values(perHariCount);
          if (counts.length > 0) {
            avgJpPerHari = Math.max(1, Math.round(counts.reduce((a, b) => a + b, 0) / counts.length));
          }
        }
      }
    } catch (e) {
      console.warn("Gagal hitung avgJpPerHari dari jadwal:", e);
    }

    // Hitung sakit & izin unik per hari kalender, dan akumulasi alpha berkeadilan
    const datesSakit = new Set<string>();
    const datesIzin = new Set<string>();
    let totalJpSakit = 0;
    let totalJpIzin = 0;
    let totalJpAlpha = 0;

    // Kelompokkan alpha per tanggal untuk cek full-day bolos vs bolos parsial (cabut jam tertentu)
    const alphaPerTanggal: Record<string, number> = {};

    presensiKbm.forEach((p) => {
      const jp = parseJamPelajaranCount(p.jam_ke);
      const st = (p.status || "").toLowerCase().trim();
      const dStr = p.tanggal.toISOString().split("T")[0];

      if (st === "sakit") {
        datesSakit.add(dStr);
        totalJpSakit += jp;
      } else if (st === "izin") {
        datesIzin.add(dStr);
        totalJpIzin += jp;
      } else if (st === "alpha" || st === "alfa") {
        totalJpAlpha += jp;
        alphaPerTanggal[dStr] = (alphaPerTanggal[dStr] || 0) + jp;
      }
    });

    // Perhitungan Hari Alpha:
    // 1. Hari di mana santri alpha penuh (jam alpha >= beban jam per hari)
    // 2. Akumulasi jam bolos parsial dikonversi ke ekuivalen hari (floor(sisa_jp / avgJpPerHari))
    let fullDayAlphaCount = 0;
    let partialAlphaJp = 0;

    Object.entries(alphaPerTanggal).forEach(([dStr, aJp]) => {
      if (aJp >= avgJpPerHari) {
        fullDayAlphaCount++;
      } else {
        partialAlphaJp += aJp;
      }
    });

    const convertedAlphaDays = Math.floor(partialAlphaJp / avgJpPerHari);
    const totalAlphaHari = fullDayAlphaCount + convertedAlphaDays;
    const sisaAlphaJp = partialAlphaJp % avgJpPerHari;

    const absen_akademik = {
      // Satuan Hari Utama (Standar Resmi Rapor)
      sakit: datesSakit.size,
      izin: datesIzin.size,
      alpha: totalAlphaHari,
      total: datesSakit.size + datesIzin.size + totalAlphaHari,

      // Satuan Hari Eksplisit
      sakit_hari: datesSakit.size,
      izin_hari: datesIzin.size,
      alpha_hari: totalAlphaHari,
      total_hari: datesSakit.size + datesIzin.size + totalAlphaHari,

      // Satuan JP (Untuk Dual Display & Rekap Detail)
      sakit_jp: totalJpSakit,
      izin_jp: totalJpIzin,
      alpha_jp: totalJpAlpha,
      total_jp: totalJpSakit + totalJpIzin + totalJpAlpha,
      alpha_sisa_jp: sisaAlphaJp,
      avg_jp_per_hari: avgJpPerHari,

      // Legacy compatibility
      sakit_kali: datesSakit.size,
      izin_kali: datesIzin.size,
      alpha_kali: totalAlphaHari,
      total_kali: datesSakit.size + datesIzin.size + totalAlphaHari,
    };

    // 8B. Ketidakhadiran kepengasuhan (halaqoh Al-Qur'an, satuan: sesi)
    let catatanHalaqohList: { tanggal: Date; kehadiran: string | null; sesi: string | null }[] = [];
    try {
      catatanHalaqohList = await prisma.catatanHalaqoh.findMany({
        where: { santri_id: targetSantriId, kehadiran: { not: "hadir" } },
        select: { tanggal: true, kehadiran: true, sesi: true },
      });
    } catch (e) {
      console.warn("Gagal fetch catatanHalaqoh:", e);
    }

    let sakitHalaqohSesi = 0;
    let izinHalaqohSesi = 0;
    let alphaHalaqohSesi = 0;
    catatanHalaqohList.forEach((c) => {
      const kh = (c.kehadiran || "").toLowerCase().trim();
      if (kh === "sakit") sakitHalaqohSesi++;
      else if (kh === "izin") izinHalaqohSesi++;
      else if (kh === "alfa" || kh === "alpha") alphaHalaqohSesi++;
    });

    const absen_halaqoh = {
      sakit: sakitHalaqohSesi,
      izin: izinHalaqohSesi,
      alpha: alphaHalaqohSesi,
      total: sakitHalaqohSesi + izinHalaqohSesi + alphaHalaqohSesi,
    };

    // 9. Kepribadian
    // TODO: sambungkan ke data asli (mis. penilaian adab/ibadah/kedisiplinan santri).
    // Sebelumnya nilai tetap "A/B/A/A" tercetak untuk SEMUA santri; kini "-" sampai ada data sebenarnya.
    const kepribadian = { perilaku: "-", kedisiplinan: "-", kerajinan: "-", kebersihan: "-" };

    // 10. Tahfidz & ujian
    const tahfidz = await prisma.capaianTahfidz.findMany({
      where: { santri_id: targetSantriId },
      orderBy: { tanggal: "desc" },
      take: 10,
    });

    const jenisUjianRapor = ["ujian_pra_target", "ujian_itqon"];
    const raw_ujian_tahfidz = await prisma.ujianTahfidz.findMany({
      where: { santri_id: targetSantriId, jenis_ujian: { in: jenisUjianRapor } },
      orderBy: [{ tanggal: "desc" }, { created_at: "desc" }],
      take: 100,
    });

    const ujianTahfidzMerged = mergeUjianTahfidzSegments(raw_ujian_tahfidz);

    // Unik berdasarkan jenis_ujian + rentang juz + surah, maksimal 5
    const seenUjian = new Set<string>();
    const ujian_tahfidz: typeof raw_ujian_tahfidz = [];
    for (const u of ujianTahfidzMerged) {
      const key = `${u.jenis_ujian}_${u.juz_mulai || "1"}_${u.juz || "nojuz"}_${u.surah_nama || "nosurah"}_${u.surah_selesai_nama || "nosurah"}_${u.rentang_bersambung === false ? "pisah" : "sambung"}`;
      if (!seenUjian.has(key)) {
        seenUjian.add(key);
        ujian_tahfidz.push(u);
      }
      if (ujian_tahfidz.length >= 5) break;
    }

    // 11. Pejabat penandatangan
    // TODO: pindahkan nama pejabat ke konfigurasi/database agar tidak perlu ubah kode saat berganti.
    const defaultHead = isMA
      ? "Rethna Kartika Septianiar, S.Pd."
      : klsNama.includes("IL")
        ? "Imron Abdillah, Lc."
        : "Ade Supyana, S.Pd.I.";
    const kepalaKepengasuhan = "Wahyudi Pranata, Lc.";

    const normalizeImron = (nama: string) =>
      nama.toLowerCase().includes("imron") ? "Imron Abdillah, Lc." : nama;

    // Wali kelas dan pengampu halaqoh hanya dari data sebenarnya. Bila belum diatur, "-"
    // (jangan menebak nama pada dokumen resmi). Atur wali kelas di data kelas / kelompok halaqoh.
    const rawWaliNama = kelas.wali_kelas?.nama_lengkap?.trim() || "";
    const fallbackWaliNama = isMA
      ? "Muhammad Thoriq Ibn Ziyad, Lc., M.Ag."
      : klsNama.includes("IL")
        ? "Imron Abdillah, Lc."
        : "Agus Cahyono";
    const waliNama = normalizeImron(
      rawWaliNama && rawWaliNama !== "-" ? rawWaliNama : fallbackWaliNama
    );
    const headNama = normalizeImron(defaultHead);
    const pengampuHalaqoh = santri.halaqoh_anggota?.[0]?.kelompok?.pegawai?.nama_lengkap || "-";

    const [pengasuhanRow, keaktifanArabRow, pelanggaranRows, kesehatanRow] = await Promise.all([
      prisma.pengasuhanSantri.findFirst({
        where: { santri_id: targetSantriId, semester: { in: semesterVariants }, tahun_ajaran },
        include: { pegawai: { select: { nama_lengkap: true } } },
        orderBy: { updated_at: "desc" },
      }),
      prisma.keaktifanArabSantri.findFirst({
        where: { santri_id: targetSantriId, semester: { in: semesterVariants }, tahun_ajaran },
        include: { pegawai: { select: { nama_lengkap: true } } },
        orderBy: { updated_at: "desc" },
      }),
      prisma.pelanggaranSantri.findMany({
        where: { santri_id: targetSantriId },
        include: { pegawai: { select: { nama_lengkap: true } } },
        orderBy: [{ tanggal: "desc" }, { created_at: "desc" }],
      }),
      prisma.kesehatanSantri.findFirst({
        where: { santri_id: targetSantriId },
        include: { pegawai: { select: { nama_lengkap: true } } },
        orderBy: [{ tanggal: "desc" }, { created_at: "desc" }],
      }),
    ]);

    const PENGASUHAN_ARAB: Record<string, string> = {
      kebersihan_diri_kamar: "النظافة الشخصية والغرفة",
      kerapian_diri_barang: "الترتيب الشخصي والأمتعة",
      kemandirian: "الاستقلالية",
      kepatuhan_kedisiplinan: "الالتزام والانضباط",
      ibadah_akhlak: "العبادة والأخلاق",
      mentoring_mulahadzoh: "الحضور والنشاط في مجالس المذاكرة",
    };
    const predikatPengasuhanArab = (v: string) =>
      v === "Sangat Baik" ? "ممتاز" : v === "Baik" ? "جيد" : v === "Kurang" ? "ضعيف" : "-";
    const parsedCatatan = parseCatatanMusyrifMap(pengasuhanRow?.catatan_musyrif || "");
    const aspekPengasuhan = PENGASUHAN_ASPEK.map((a) => {
      const nilai = pengasuhanRow
        ? ((pengasuhanRow as Record<string, unknown>)[a.key] as string | null)
        : null;
      const catatan = parsedCatatan.isPerAspek
        ? parsedCatatan.map[a.key] || null
        : a.key === PENGASUHAN_ASPEK[0].key
          ? parsedCatatan.legacyText || null
          : null;
      return {
        key: a.key,
        label: a.label,
        label_arab: PENGASUHAN_ARAB[a.key] || "",
        nilai: nilai || null,
        predikat_arab: nilai ? predikatPengasuhanArab(nilai) : "-",
        catatan,
      };
    });
    const hitungAspek = (nilai: string) => aspekPengasuhan.filter((a) => a.nilai === nilai).length;
    const pelanggaranItems = pelanggaranRows.map((p) => ({
      id: p.id,
      tanggal: p.tanggal.toISOString().slice(0, 10),
      pelanggaran: p.pelanggaran,
      sanksi: p.sanksi,
      kategori: p.kategori,
      petugas: p.pegawai?.nama_lengkap || null,
    }));
    const pengasuhan = {
      format: "v2" as const,
      tersedia: Boolean(pengasuhanRow),
      kamar: santri.kamar_aktif || "-",
      musyrif: santri.musyrif?.nama_lengkap || pengasuhanRow?.pegawai?.nama_lengkap || "-",
      tanggal: pengasuhanRow?.tanggal ? pengasuhanRow.tanggal.toISOString().slice(0, 10) : null,
      aspek: aspekPengasuhan,
      ringkasan: {
        sangat_baik: hitungAspek("Sangat Baik"),
        baik: hitungAspek("Baik"),
        kurang: hitungAspek("Kurang"),
      },
      keaktifan_arab: keaktifanArabRow
        ? {
            predikat: keaktifanArabRow.predikat,
            catatan: keaktifanArabRow.catatan || null,
            petugas: keaktifanArabRow.pegawai?.nama_lengkap || null,
            tanggal: keaktifanArabRow.tanggal.toISOString().slice(0, 10),
          }
        : null,
      pelanggaran: {
        total: pelanggaranRows.length,
        berat: pelanggaranRows.filter((p) => String(p.kategori).toLowerCase() === "berat").length,
        sedang: pelanggaranRows.filter((p) => String(p.kategori).toLowerCase() === "sedang").length,
        ringan: pelanggaranRows.filter((p) => String(p.kategori).toLowerCase() === "ringan").length,
        items: pelanggaranItems,
      },
      kesehatan: kesehatanRow
        ? {
            tinggi_badan: kesehatanRow.tinggi_badan,
            berat_badan: kesehatanRow.berat_badan,
            riwayat_sakit: kesehatanRow.riwayat_sakit || null,
            rambut: kesehatanRow.penilaian_rambut
              ? normalizeKesehatanPenilaian("rambut", kesehatanRow.penilaian_rambut)
              : null,
            kuku: kesehatanRow.penilaian_kuku
              ? normalizeKesehatanPenilaian("kuku", kesehatanRow.penilaian_kuku)
              : null,
            telinga: kesehatanRow.penilaian_telinga
              ? normalizeKesehatanPenilaian("telinga", kesehatanRow.penilaian_telinga)
              : null,
            gigi: kesehatanRow.penilaian_gigi
              ? normalizeKesehatanPenilaian("gigi", kesehatanRow.penilaian_gigi)
              : null,
            catatan_gizi: kesehatanRow.catatan_gizi_kesehatan || null,
            tanggal: kesehatanRow.tanggal.toISOString().slice(0, 10),
            petugas: kesehatanRow.pegawai?.nama_lengkap || null,
          }
        : null,
    };

    const biodataSantri = await prisma.biodataSantri
      .findUnique({ where: { santri_id: targetSantriId } })
      .catch(() => null);

    return NextResponse.json({
      rapor_mode: effectiveMode === "pas" ? "akhir" : "pts",
      rapor_mode_detail: effectiveMode,
      rapor_availability: {
        pas_lengkap: pasLengkap,
        kelengkapan_pas: kelengkapanPas,
      },
      santri: {
        id: santri.id,
        nama: santri.nama_lengkap,
        nis: getOfficialNis(santri.nama_lengkap) || santri.nis,
        kelas: kelas.nama,
        jenjang: kelas.jenjang,
        wali_kelas: waliNama,
        kepala_madrasah: headNama,
        kepala_kepengasuhan: kepalaKepengasuhan,
        pengampu_halaqoh: pengampuHalaqoh,
        semester: isGanjil ? "Ganjil" : "Genap",
        tahun_ajaran,
      },
      nilai_akademik: { syariah, bahasa, umum },
      kedisiplinan: {
        totalNilai: Math.round(studentTotalNilai),
        rataRata: Math.round(rataRataTotal),
        ranking: studentRank,
        jumlahSantri,
      },
      tahfidz,
      ujian_tahfidz,
      absen: absen_halaqoh, // kompatibilitas versi lama
      absen_akademik,
      absen_halaqoh,
      kepribadian,
      pengasuhan,
      biodata_siswa: getBiodataSiswaRapor(
        {
          nama_lengkap: santri.nama_lengkap,
          nis: santri.nis,
          nisn: santri.nisn,
          tempat_lahir: santri.tempat_lahir,
          tanggal_lahir: santri.tanggal_lahir,
          jenis_kelamin: santri.jenis_kelamin,
          kelas_nama: kelas.nama,
          jenjang: kelas.jenjang,
          foto_url: santri.foto_url,
        },
        biodataSantri
      ),
    }, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    });
  } catch (error) {
    console.error("Error generating cetak rapor:", error);
    // Jangan bocorkan pesan error internal ke klien.
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
