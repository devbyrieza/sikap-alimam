export type KesehatanField = "rambut" | "kuku" | "telinga" | "gigi";

export interface KesehatanPenilaianConfig {
  label: string;
  options: readonly { value: string; label: string }[];
}

export const KESEHATAN_PENILAIAN: Record<KesehatanField, KesehatanPenilaianConfig> = {
  rambut: {
    label: "Rambut",
    options: [
      { value: "Rapi", label: "Rapi" },
      { value: "Kurang rapi", label: "Kurang rapi" },
    ],
  },
  kuku: {
    label: "Kuku",
    options: [
      { value: "Bersih & terpotong", label: "Bersih & terpotong" },
      { value: "Kotor & panjang", label: "Kotor & panjang" },
    ],
  },
  telinga: {
    label: "Telinga",
    options: [
      { value: "Bersih", label: "Bersih" },
      { value: "Kotor", label: "Kotor" },
    ],
  },
  gigi: {
    label: "Gigi",
    options: [
      { value: "Bersih", label: "Bersih" },
      { value: "Kotor", label: "Kotor" },
    ],
  },
};

export function getDefaultKesehatanPenilaian(field: KesehatanField): string {
  return KESEHATAN_PENILAIAN[field].options[0].value;
}

export function normalizeKesehatanPenilaian(
  field: KesehatanField,
  value?: string | null
): string {
  const options = KESEHATAN_PENILAIAN[field].options;
  if (!value) return options[0].value;
  const raw = String(value).trim();
  const exact = options.find(
    (opt) => opt.value.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact.value;
  const low = raw.toLowerCase();
  if (/(kurang|cukup|kotor|tidak|panjang|bermasalah)/.test(low)) {
    return options[1].value;
  }
  if (/(rapi|bersih|baik|terpotong|pendek|sehat)/.test(low)) {
    return options[0].value;
  }
  return options[0].value;
}
