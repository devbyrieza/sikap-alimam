export const BOBOT_NILAI_PAS = {
  harian: 0.3,
  kompetensi: 0.2,
  sikap: 0.1,
  ujian: 0.4,
} as const;

export type KomponenNilai = {
  harian?: number | string | null;
  kompetensi?: number | string | null;
  sikap?: number | string | null;
  ujian?: number | string | null;
};

/** Nilai akhir PAS = 30% Harian + 20% Kompetensi + 10% Sikap + 40% PAS. */
export function hitungNilaiAkhirPAS(nilai: KomponenNilai): number {
  return (
    BOBOT_NILAI_PAS.harian * (Number(nilai.harian) || 0) +
    BOBOT_NILAI_PAS.kompetensi * (Number(nilai.kompetensi) || 0) +
    BOBOT_NILAI_PAS.sikap * (Number(nilai.sikap) || 0) +
    BOBOT_NILAI_PAS.ujian * (Number(nilai.ujian) || 0)
  );
}

/** PTS tetap memakai nilai ujian murni; PAS memakai nilai berbobot. */
export function hitungNilaiAkhirPeriode(periode: string, nilai: KomponenNilai): number {
  if (String(periode).toUpperCase() === "PTS") {
    return Number(nilai.ujian) || 0;
  }
  return hitungNilaiAkhirPAS(nilai);
}
