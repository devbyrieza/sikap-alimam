import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isWaliKelasSession } from "@/lib/waliAccess";
import { getWaliKelasScope } from "@/lib/waliKelasScope";
import { getOfficialNis } from "@/lib/officialSantri";
import { getStandardMapelName } from "@/lib/mapel";

export const dynamic = "force-dynamic";

const JENIS_PTS = ["harian_pts", "kompetensi_pts", "sikap_pts", "pts", "harian", "kompetensi", "sikap", "ujian"];
const JENIS_PAS = ["harian_pas", "kompetensi_pas", "sikap_pas", "pas", "ujian_akhir"];

const komponenPts = (jenis: string): string | null => {
  if (jenis === "harian_pts" || jenis === "harian") return "harian";
  if (jenis === "kompetensi_pts" || jenis === "kompetensi") return "kompetensi";
  if (jenis === "sikap_pts" || jenis === "sikap") return "sikap";
  if (jenis === "pts" || jenis === "ujian") return "ujian";
  return null;
};

const komponenPas = (jenis: string): string | null => {
  if (jenis === "harian_pas") return "harian";
  if (jenis === "kompetensi_pas") return "kompetensi";
  if (jenis === "sikap_pas") return "sikap";
  if (jenis === "pas" || jenis === "ujian_akhir") return "ujian";
  return null;
};

type NilaiMini = { santri_id: string; mapel_id: string; std: string; jenis: string; nilai: number };

function hitungStatusPeriode(
  santriIds: string[],
  santriNama: Record<string, string>,
  nilai: NilaiMini[],
  std: string,
  mapelIds: string[],
  periode: "pts" | "pas",
  ptsMurni: boolean = false,
) {
  const mapelSet = new Set(mapelIds);
  const jenisSet = new Set(periode === "pts" ? JENIS_PTS : JENIS_PAS);
  const komponenOf = periode === "pts" ? komponenPts : komponenPas;
  const wajib = periode === "pts" && ptsMurni ? ["ujian"] : ["harian", "kompetensi", "sikap", "ujian"];

  const perSantri = new Map<string, Set<string>>();
  for (const n of nilai) {
    if (n.std !== std && !mapelSet.has(n.mapel_id)) continue;
    if (!jenisSet.has(n.jenis)) continue;
    const komponen = komponenOf(n.jenis);
    if (!komponen) continue;
    const set = perSantri.get(n.santri_id) || new Set<string>();
    set.add(komponen);
    perSantri.set(n.santri_id, set);
  }

  let terisi = 0;
  let lengkap = 0;
  const belumLengkap: string[] = [];
  for (const id of santriIds) {
    const set = perSantri.get(id);
    const jumlah = set?.size || 0;
    if (jumlah > 0) terisi++;
    if (wajib.every((k) => set?.has(k))) lengkap++;
    else belumLengkap.push(santriNama[id] || id);
  }

  const total = santriIds.length;
  let status: "lengkap" | "sebagian" | "belum" = "belum";
  if (total > 0 && lengkap >= total) status = "lengkap";
  else if (terisi > 0) status = "sebagian";

  return { total, terisi, lengkap, belumLengkap, status };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.userId || !isWaliKelasSession(session)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Khusus Wali Kelas / Pimpinan / Kurikulum / Admin" },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(req.url);
    const kelasIdParam = searchParams.get("kelas_id");
    const semester = searchParams.get("semester") || "Ganjil";
    const tahunAjaran = searchParams.get("tahun_ajaran") || "2026/2027";
    const ptsMurni = searchParams.get("pts_murni") === "1";

    const scope = await getWaliKelasScope(session);
    const kelasList = scope.kelasList.map((k) => ({
      id: k.id,
      nama: k.nama,
      jenjang: k.jenjang,
      wali_kelas_id: k.wali_kelas_id,
      wali_kelas: k.wali_kelas?.nama_lengkap || null,
    }));

    if (kelasIdParam && !kelasList.some((k) => k.id === kelasIdParam)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Kelas ini bukan kelas binaan Anda" },
        { status: 403 },
      );
    }

    const targetKelasId = kelasIdParam || kelasList[0]?.id || "";
    if (!targetKelasId) {
      return NextResponse.json({
        success: true,
        isFullAccess: scope.isFullAccess,
        roleTitle: scope.isFullAccess ? "Akses Penuh" : "Wali Kelas",
        kelasList: [],
        selectedKelasId: "",
        kelasInfo: null,
        santriList: [],
        mapelList: [],
        nilaiRaw: [],
        guruStatus: [],
        message: scope.isFullAccess
          ? "Belum ada kelas aktif."
          : "Akun Anda belum ditautkan sebagai wali kelas pada kelas mana pun.",
      });
    }

    const kelasInfo = kelasList.find((k) => k.id === targetKelasId) || null;
    const klsNama = (kelasInfo?.nama || "").toUpperCase();
    const jenjang = (kelasInfo?.jenjang || "").toUpperCase();
    const isMA =
      jenjang === "MA" ||
      jenjang === "SMA IT" ||
      jenjang === "SMA" ||
      klsNama.includes("MA") ||
      klsNama.includes("SMA") ||
      /^(10|11|12)(\D|$)/.test(klsNama);

    const isGanjil = semester === "1" || semester.toLowerCase() === "ganjil";
    const semesterVariants = isGanjil ? ["Ganjil", "1"] : ["Genap", "2"];

    const [santriRows, mapelRows, allPegawai] = await Promise.all([
      prisma.santriAktif.findMany({
        where: { is_active: true, kelas_id: targetKelasId },
        orderBy: { nama_lengkap: "asc" },
        select: { id: true, nama_lengkap: true, nis: true },
      }),
      prisma.mataPelajaran.findMany({
        where: { kelas_id: targetKelasId, is_active: true },
        orderBy: { nama: "asc" },
        select: {
          id: true,
          nama: true,
          nama_arab: true,
          kategori: true,
          asatidz_mapel: {
            select: {
              pegawai: { select: { id: true, nama_lengkap: true } },
            },
          },
        },
      }),
      prisma.pegawai.findMany({
        where: {
          OR: [
            { mata_pelajaran: { not: null } },
            { mengajar: { some: {} } },
          ],
        },
        select: { id: true, nama_lengkap: true, mata_pelajaran: true },
      }),
    ]);

    const santriIds = santriRows.map((s) => s.id);
    const santriNama: Record<string, string> = {};
    santriRows.forEach((s) => {
      santriNama[s.id] = s.nama_lengkap;
    });

    const nilaiRows =
      santriIds.length > 0
        ? await prisma.nilaiSantri.findMany({
            where: {
              santri_id: { in: santriIds },
              semester: { in: semesterVariants },
              tahun_ajaran: tahunAjaran,
            },
            select: {
              id: true,
              santri_id: true,
              mapel_id: true,
              jenis: true,
              nilai: true,
              mapel: { select: { id: true, nama: true } },
            },
            orderBy: { created_at: "asc" },
          })
        : [];

    const nilaiMini: NilaiMini[] = nilaiRows.map((n) => ({
      santri_id: n.santri_id,
      mapel_id: n.mapel_id,
      std: getStandardMapelName(n.mapel?.nama || "", isMA),
      jenis: String(n.jenis || "").toLowerCase(),
      nilai: Number(n.nilai) || 0,
    }));

    // Kelompokkan mapel berdasarkan nama standar (menggabungkan duplikat ejaan)
    type GrupMapel = {
      std: string;
      nama: string;
      nama_arab: string | null;
      kategori: string;
      mapelIds: string[];
      guruNames: string[];
      fromMaster: boolean;
    };
    const grupMap = new Map<string, GrupMapel>();

    for (const m of mapelRows) {
      const std = getStandardMapelName(m.nama, isMA);
      if (!grupMap.has(std)) {
        grupMap.set(std, {
          std,
          nama: std,
          nama_arab: m.nama_arab || null,
          kategori: m.kategori || "umum",
          mapelIds: [],
          guruNames: [],
          fromMaster: true,
        });
      }
      const g = grupMap.get(std)!;
      if (!g.mapelIds.includes(m.id)) g.mapelIds.push(m.id);
      if (!g.nama_arab && m.nama_arab) g.nama_arab = m.nama_arab;
      for (const am of m.asatidz_mapel || []) {
        const namaGuru = am.pegawai?.nama_lengkap?.trim();
        if (namaGuru && !g.guruNames.includes(namaGuru)) g.guruNames.push(namaGuru);
      }
    }

    // Self-healing: masukkan mapel dari data nilai yang belum terdaftar di master
    for (const n of nilaiRows) {
      const std = getStandardMapelName(n.mapel?.nama || "", isMA);
      if (!std) continue;
      if (!grupMap.has(std)) {
        grupMap.set(std, {
          std,
          nama: std,
          nama_arab: null,
          kategori: "umum",
          mapelIds: [n.mapel_id],
          guruNames: [],
          fromMaster: false,
        });
      }
      const g = grupMap.get(std)!;
      if (!g.mapelIds.includes(n.mapel_id)) g.mapelIds.push(n.mapel_id);
    }

    // Fallback guru: cocokkan teks mata_pelajaran pegawai jika relasi asatidz_mapel kosong
    for (const g of grupMap.values()) {
      if (g.guruNames.length > 0) continue;
      const target = g.std.toLowerCase();
      const matched = allPegawai.filter((p) => {
        const text = (p.mata_pelajaran || "").toLowerCase();
        if (!text.trim()) return false;
        return text.includes(target) || target.split(" ").some((w) => w.length >= 4 && text.includes(w));
      });
      for (const p of matched) {
        const namaGuru = p.nama_lengkap?.trim();
        if (namaGuru && !g.guruNames.includes(namaGuru)) g.guruNames.push(namaGuru);
      }
    }

    const grupList = Array.from(grupMap.values()).sort((a, b) => a.nama.localeCompare(b.nama, "id"));

    const guruStatus = grupList.map((g) => {
      const pts = hitungStatusPeriode(santriIds, santriNama, nilaiMini, g.std, g.mapelIds, "pts", ptsMurni);
      const pas = hitungStatusPeriode(santriIds, santriNama, nilaiMini, g.std, g.mapelIds, "pas");
      return {
        mapel: g.std,
        mapel_ids: g.mapelIds,
        guru_nama: g.guruNames.length > 0 ? g.guruNames.join(", ") : "Belum ditentukan",
        pts,
        pas,
      };
    });

    const nilaiRaw = nilaiRows.map((n) => ({
      id: n.id,
      santri_id: n.santri_id,
      mapel_id: n.mapel_id,
      mapel_nama: n.mapel?.nama || "",
      std: getStandardMapelName(n.mapel?.nama || "", isMA),
      jenis: String(n.jenis || "").toLowerCase(),
      nilai: Number(n.nilai) || 0,
    }));

    const totalBelumPts = guruStatus.filter((g) => g.pts.status === "belum").length;
    const totalBelumPas = guruStatus.filter((g) => g.pas.status === "belum").length;
    const totalBelumLengkap = guruStatus.filter((g) => g.pts.status !== "lengkap" || g.pas.status !== "lengkap").length;

    return NextResponse.json({
      success: true,
      isFullAccess: scope.isFullAccess,
      roleTitle: scope.isFullAccess ? "Akses Penuh" : "Wali Kelas",
      pegawaiNama: scope.pegawaiNama,
      kelasList,
      selectedKelasId: targetKelasId,
      kelasInfo,
      semester: isGanjil ? "Ganjil" : "Genap",
      tahun_ajaran: tahunAjaran,
      santriList: santriRows.map((s) => ({
        id: s.id,
        nama: s.nama_lengkap,
        nis: getOfficialNis(s.nama_lengkap) || s.nis || null,
      })),
      mapelList: grupList.map((g) => ({
        std: g.std,
        nama: g.nama,
        nama_arab: g.nama_arab,
        kategori: g.kategori,
        mapel_ids: g.mapelIds,
        guru_nama: g.guruNames.length > 0 ? g.guruNames.join(", ") : "Belum ditentukan",
      })),
      nilaiRaw,
      guruStatus,
      ringkasanGuru: {
        totalMapel: guruStatus.length,
        belumInputPts: totalBelumPts,
        belumInputPas: totalBelumPas,
        belumLengkap: totalBelumLengkap,
      },
    });
  } catch (error) {
    console.error("GET /api/wali-kelas/hub error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat data Hub Wali Kelas" },
      { status: 500 },
    );
  }
}

