export const BOBOT_NILAI_PAS = {
  harian: 0.3,
  kompetensi: 0.2,
  sikap: 0.1,
  ujian: 0.4,
} as const;

/** Bobot nilai rapor akhir semester: 40% Rapor Bayangan PTS + 60% Rapor PAS. */
export const BOBOT_RAPOR_AKHIR = {
  pts: 0.4,
  pas: 0.6,
} as const;

export type KomponenNilai = {
  harian?: number | string | null;
  kompetensi?: number | string | null;
  sikap?: number | string | null;
  ujian?: number | string | null;
};

const toNum = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Nilai rapor satu periode = 30% Harian + 20% Kompetensi + 10% Sikap + 40% Ujian (PTS/PAS). */
export function hitungNilaiAkhirPAS(nilai: KomponenNilai): number {
  return (
    BOBOT_NILAI_PAS.harian * toNum(nilai.harian) +
    BOBOT_NILAI_PAS.kompetensi * toNum(nilai.kompetensi) +
    BOBOT_NILAI_PAS.sikap * toNum(nilai.sikap) +
    BOBOT_NILAI_PAS.ujian * toNum(nilai.ujian)
  );
}

/** Rapor Bayangan PTS = 30% NH + 20% NK + 10% NS + 40% PTS. */
export function hitungNilaiRaporBayanganPTS(nilai: KomponenNilai): number {
  return hitungNilaiAkhirPAS(nilai);
}

/** Rapor PAS = 30% NH + 20% NK + 10% NS + 40% PAS. */
export function hitungNilaiRaporPAS(nilai: KomponenNilai): number {
  return hitungNilaiAkhirPAS(nilai);
}

/** Nilai rapor akhir = 40% Rapor Bayangan PTS + 60% Rapor PAS. */
export function hitungNilaiRaporAkhir(
  nilaiRaporPts: number | null,
  nilaiRaporPas: number | null,
): number | null {
  if (nilaiRaporPts !== null && nilaiRaporPas !== null) {
    return BOBOT_RAPOR_AKHIR.pts * nilaiRaporPts + BOBOT_RAPOR_AKHIR.pas * nilaiRaporPas;
  }
  return nilaiRaporPas ?? nilaiRaporPts ?? null;
}

/** Kedua periode (PTS & PAS) memakai komposisi bobot yang sama. */
export function hitungNilaiAkhirPeriode(_periode: string, nilai: KomponenNilai): number {
  return hitungNilaiAkhirPAS(nilai);
}

export function bulatkanNilai(nilai: number | null, digit = 1): number | null {
  if (nilai === null) return null;
  const factor = 10 ** digit;
  return Math.round(nilai * factor) / factor;
}

/** Pembulatan nilai rapor akhir/bayangan ke bilangan bulat (koma 5 ke atas dibulatkan ke atas). */
export function bulatkanNilaiRapor(nilai: number | null | undefined): number | null {
  if (nilai === null || nilai === undefined) return null;
  const num = Number(nilai);
  if (!Number.isFinite(num)) return null;
  return Math.round(num + 1e-9);
}

export type BarisNilai = {
  jenis: string;
  nilai: number | string | null | undefined;
};

export interface KomponenPeriode {
  harian: number | null;
  kompetensi: number | null;
  sikap: number | null;
  ujian: number | null;
  ada: boolean;
  rapor: number | null;
}

export interface RingkasanNilaiMapel {
  pts: KomponenPeriode;
  pas: KomponenPeriode;
  raporBayanganPts: number | null;
  raporPas: number | null;
  raporAkhir: number | null;
  hasAny: boolean;
}

const komponenKosong = (): KomponenPeriode => ({
  harian: null,
  kompetensi: null,
  sikap: null,
  ujian: null,
  ada: false,
  rapor: null,
});

/**
 * Ringkas seluruh baris nilai untuk satu santri pada satu mapel.
 * Mendukung format baru (harian_pts, harian_pas, dst.) dan data lama tanpa akhiran.
 */
export function ringkasNilaiMapel(rows: BarisNilai[]): RingkasanNilaiMapel {
  const normalized = (rows || [])
    .map((r) => ({
      jenis: String(r.jenis || "").toLowerCase().trim(),
      nilai: Number(r.nilai),
    }))
    .filter((r) => r.jenis !== "" && Number.isFinite(r.nilai));

  const get = (jenis: string): number | null => {
    const found = normalized.find((r) => r.jenis === jenis);
    return found ? found.nilai : null;
  };

  const pts: KomponenPeriode = {
    harian: get("harian_pts") ?? get("harian"),
    kompetensi: get("kompetensi_pts") ?? get("kompetensi"),
    sikap: get("sikap_pts") ?? get("sikap"),
    ujian: get("pts") ?? get("ujian"),
    ada: false,
    rapor: null,
  };
  pts.ada = [pts.harian, pts.kompetensi, pts.sikap, pts.ujian].some((v) => v !== null);
  pts.rapor = pts.ada ? hitungNilaiRaporBayanganPTS(pts) : null;

  const pas: KomponenPeriode = {
    harian: get("harian_pas"),
    kompetensi: get("kompetensi_pas"),
    sikap: get("sikap_pas"),
    ujian: get("pas") ?? get("ujian_akhir"),
    ada: false,
    rapor: null,
  };
  pas.ada = [pas.harian, pas.kompetensi, pas.sikap, pas.ujian].some((v) => v !== null);
  pas.rapor = pas.ada ? hitungNilaiRaporPAS(pas) : null;

  const raporAkhir = hitungNilaiRaporAkhir(pts.rapor, pas.rapor);

  return {
    pts,
    pas,
    raporBayanganPts: pts.rapor,
    raporPas: pas.rapor,
    raporAkhir,
    hasAny: pts.ada || pas.ada,
  };
}

export type RingkasanNilaiMapelKosong = RingkasanNilaiMapel;

export function ringkasanNilaiKosong(): RingkasanNilaiMapel {
  return {
    pts: komponenKosong(),
    pas: komponenKosong(),
    raporBayanganPts: null,
    raporPas: null,
    raporAkhir: null,
    hasAny: false,
  };
}

