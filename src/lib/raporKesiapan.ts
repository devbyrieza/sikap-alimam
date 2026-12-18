import { prisma } from "@/lib/prisma";
import { getStandardMapelName } from "@/lib/mapel";

export interface KelengkapanPas {
  lengkap: boolean;
  total_mapel: number;
  lengkap_count: number;
  mapel_belum: string[];
}

export function isKelasMA(nama?: string | null, jenjang?: string | null): boolean {
  const klsNama = (nama || "").toUpperCase();
  const jenjangUpper = (jenjang || "").toUpperCase();
  return (
    jenjangUpper === "MA" ||
    jenjangUpper === "SMA IT" ||
    jenjangUpper === "SMA" ||
    klsNama.includes("MA") ||
    klsNama.includes("SMA") ||
    /^(10|11|12)(\D|$)/.test(klsNama)
  );
}

type NilaiPasRow = {
  jenis: string;
  nilai: number | string | null | undefined;
  mapel?: { nama?: string | null } | null;
  mapel_nama?: string | null;
};

const komponenPas = (jenisRaw: string): string | null => {
  const jenis = jenisRaw.toLowerCase().trim();
  if (jenis === "harian_pas") return "harian";
  if (jenis === "kompetensi_pas") return "kompetensi";
  if (jenis === "sikap_pas") return "sikap";
  if (jenis === "pas" || jenis === "ujian_akhir") return "ujian";
  return null;
};

/**
 * Menentukan apakah nilai PAS seorang santri sudah lengkap:
 * seluruh mata pelajaran aktif di kelas memiliki 4 komponen PAS
 * (harian_pas, kompetensi_pas, sikap_pas, pas/ujian_akhir).
 */
export function hitungKelengkapanPasDariRows(params: {
  mapelKelas: string[];
  nilaiRows: NilaiPasRow[];
  isMA?: boolean;
}): KelengkapanPas {
  const { mapelKelas, nilaiRows, isMA = false } = params;

  const stdFromMaster = new Set<string>();
  for (const nama of mapelKelas) {
    const std = getStandardMapelName(nama, isMA);
    if (std) stdFromMaster.add(std);
  }

  const rowsByStd = new Map<string, Set<string>>();
  for (const row of nilaiRows) {
    const namaMapel = row.mapel?.nama || row.mapel_nama || "";
    const std = getStandardMapelName(namaMapel, isMA);
    if (!std) continue;
    const komponen = komponenPas(String(row.jenis || ""));
    if (!komponen) continue;
    const set = rowsByStd.get(std) || new Set<string>();
    set.add(komponen);
    rowsByStd.set(std, set);
  }

  let targets = Array.from(stdFromMaster);
  if (targets.length === 0) {
    targets = Array.from(rowsByStd.keys());
  }

  const mapelBelum: string[] = [];
  let lengkapCount = 0;
  for (const std of targets) {
    const set = rowsByStd.get(std);
    const isLengkap =
      Boolean(set) &&
      set!.has("harian") &&
      set!.has("kompetensi") &&
      set!.has("sikap") &&
      set!.has("ujian");
    if (isLengkap) lengkapCount++;
    else mapelBelum.push(std);
  }

  const total = targets.length;
  return {
    lengkap: total > 0 && lengkapCount >= total,
    total_mapel: total,
    lengkap_count: lengkapCount,
    mapel_belum: mapelBelum,
  };
}

export async function cekKelengkapanPasSantri(params: {
  santri_id: string;
  kelas_id: string;
  semester: string;
  tahun_ajaran: string;
  kelas_nama?: string | null;
  kelas_jenjang?: string | null;
}): Promise<KelengkapanPas> {
  const { santri_id, kelas_id, semester, tahun_ajaran, kelas_nama, kelas_jenjang } = params;
  const isGanjil = semester === "1" || semester.toLowerCase() === "ganjil";
  const semesterVariants = isGanjil ? ["Ganjil", "1"] : ["Genap", "2"];
  const isMA = isKelasMA(kelas_nama, kelas_jenjang);

  const [mapelKelas, nilaiRows] = await Promise.all([
    prisma.mataPelajaran.findMany({
      where: { kelas_id, is_active: true },
      select: { nama: true },
    }),
    prisma.nilaiSantri.findMany({
      where: {
        santri_id,
        semester: { in: semesterVariants },
        tahun_ajaran,
      },
      select: {
        jenis: true,
        nilai: true,
        mapel: { select: { nama: true } },
      },
    }),
  ]);

  return hitungKelengkapanPasDariRows({
    mapelKelas: mapelKelas.map((m) => m.nama),
    nilaiRows,
    isMA,
  });
}
