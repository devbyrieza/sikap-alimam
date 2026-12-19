export const PENGASUHAN_SKALA = ["Sangat Baik", "Baik", "Kurang"] as const;
export type PengasuhanSkala = (typeof PENGASUHAN_SKALA)[number];

export const PENGASUHAN_ASPEK = [
  {
    key: "kebersihan_diri_kamar",
    label: "Kebersihan diri & kamar",
  },
  {
    key: "kerapian_diri_barang",
    label: "Kerapian diri & barang pribadi",
  },
  {
    key: "kemandirian",
    label: "Kemandirian",
  },
  {
    key: "kepatuhan_kedisiplinan",
    label: "Kepatuhan & kedisiplinan",
  },
  {
    key: "ibadah_akhlak",
    label: "Penerapan ibadah & akhlak dalam keseharian",
  },
  {
    key: "mentoring_mulahadzoh",
    label: "Kehadiran & keaktifan pada kegiatan Mentoring & Mulahadzoh",
  },
] as const;

export type PengasuhanAspekKey = (typeof PENGASUHAN_ASPEK)[number]["key"];

export type PengasuhanCatatanMap = Record<PengasuhanAspekKey, string>;

export const CATATAN_MUSYRIF_PREFIXES = [
  "Selalu terlihat ",
  "Terkadang ",
  "Sering terlihat tidak ",
] as const;

export function isValidPengasuhanSkala(val: unknown): val is PengasuhanSkala {
  return typeof val === "string" && (PENGASUHAN_SKALA as readonly string[]).includes(val);
}

/** Bersihkan awalan ganda seperti "Selalu terlihat Selalu terlihat ..." */
export function normalizeCatatanMusyrif(raw: string): string {
  let text = String(raw || "").trim();
  for (let i = 0; i < 5; i++) {
    const matched = CATATAN_MUSYRIF_PREFIXES.find((p) => text.startsWith(p));
    if (!matched) break;
    const rest = text.slice(matched.length).trimStart();
    const hasAnotherPrefix = CATATAN_MUSYRIF_PREFIXES.some((p) => rest.startsWith(p));
    if (!hasAnotherPrefix) break;
    text = rest;
  }
  return text;
}

export function validateCatatanMusyrif(catatan: string): {
  valid: boolean;
  error?: string;
  normalized?: string;
} {
  const trimmed = normalizeCatatanMusyrif(catatan || "");
  if (!trimmed) {
    return { valid: false, error: "Catatan tambahan musyrif/pengasuh wajib diisi." };
  }

  const matchedPrefix = CATATAN_MUSYRIF_PREFIXES.find((p) => trimmed.startsWith(p));
  if (!matchedPrefix) {
    return {
      valid: false,
      error:
        'Catatan wajib diawali salah satu dari: "Selalu terlihat ...", "Terkadang ...", atau "Sering terlihat tidak ...".',
    };
  }

  const rest = trimmed.slice(matchedPrefix.length).trim();
  if (!rest) {
    return { valid: false, error: "Lanjutan catatan setelah kata awalan tidak boleh kosong." };
  }

  return { valid: true, normalized: `${matchedPrefix}${rest}` };
}

export function parseCatatanMusyrifMap(
  raw: string | Record<string, string> | null | undefined
): { isPerAspek: boolean; map: Partial<PengasuhanCatatanMap>; legacyText?: string } {
  if (!raw) return { isPerAspek: true, map: {} };
  if (typeof raw === "object") {
    const map: Partial<PengasuhanCatatanMap> = {};
    for (const aspek of PENGASUHAN_ASPEK) {
      if (typeof raw[aspek.key] === "string") map[aspek.key] = normalizeCatatanMusyrif(raw[aspek.key]);
    }
    return { isPerAspek: true, map };
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const map: Partial<PengasuhanCatatanMap> = {};
        for (const aspek of PENGASUHAN_ASPEK) {
          if (typeof parsed[aspek.key] === "string") map[aspek.key] = normalizeCatatanMusyrif(parsed[aspek.key]);
        }
        return { isPerAspek: true, map };
      }
    } catch {
      // fall through as legacy text
    }
  }
  return { isPerAspek: false, map: {}, legacyText: normalizeCatatanMusyrif(trimmed) };
}

export function validateCatatanMusyrifMap(input: unknown): {
  valid: boolean;
  error?: string;
  normalizedJson?: string;
} {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed.startsWith("{")) {
      return validateCatatanMusyrif(trimmed).valid
        ? { valid: true, normalizedJson: validateCatatanMusyrif(trimmed).normalized }
        : validateCatatanMusyrif(trimmed);
    }
    try {
      input = JSON.parse(trimmed);
    } catch {
      return { valid: false, error: "Format catatan musyrif tidak valid." };
    }
  }

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, error: "Catatan tambahan musyrif untuk 6 poin aspek wajib diisi." };
  }

  const obj = input as Record<string, unknown>;
  const normalizedMap: Record<string, string> = {};

  for (const aspek of PENGASUHAN_ASPEK) {
    const val = typeof obj[aspek.key] === "string" ? (obj[aspek.key] as string) : "";
    const check = validateCatatanMusyrif(val);
    if (!check.valid || !check.normalized) {
      return {
        valid: false,
        error: `Catatan pada poin "${aspek.label}": ${check.error}`,
      };
    }
    normalizedMap[aspek.key] = check.normalized;
  }

  return { valid: true, normalizedJson: JSON.stringify(normalizedMap) };
}
