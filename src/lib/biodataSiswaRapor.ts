import biodataSantri from "@/data/biodataSantriAlimam.json";

export interface BiodataSiswaRapor {
  nama: string;
  nomor_induk_nisn: string;
  tempat_tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  status_keluarga: string;
  anak_ke: string;
  alamat: string;
  no_hp: string;
  asal_sekolah: string;
  kelas: string;
  tanggal_diterima: string;
  nama_ayah: string;
  nama_ibu: string;
  alamat_ortu: string;
  pekerjaan_ayah: string;
  pekerjaan_ibu: string;
  nama_wali: string;
  alamat_wali: string;
  pekerjaan_wali: string;
  foto: string;
}

export interface BiodataSantriOverride {
  tempat_lahir?: string | null;
  tanggal_lahir?: string | Date | null;
  agama?: string | null;
  status_keluarga?: string | null;
  anak_ke?: string | null;
  alamat?: string | null;
  no_hp?: string | null;
  asal_sekolah?: string | null;
  kelas_diterima?: string | null;
  tanggal_diterima?: string | Date | null;
  nama_ayah?: string | null;
  nama_ibu?: string | null;
  alamat_ortu?: string | null;
  pekerjaan_ayah?: string | null;
  pekerjaan_ibu?: string | null;
  nama_wali?: string | null;
  alamat_wali?: string | null;
  pekerjaan_wali?: string | null;
}

export interface BiodataFormValues {
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: string;
  status_keluarga: string;
  anak_ke: string;
  alamat: string;
  no_hp: string;
  asal_sekolah: string;
  kelas: string;
  tanggal_diterima: string;
  nama_ayah: string;
  nama_ibu: string;
  alamat_ortu: string;
  pekerjaan_ayah: string;
  pekerjaan_ibu: string;
  nama_wali: string;
  alamat_wali: string;
  pekerjaan_wali: string;
}

export const BIODATA_REQUIRED_FIELDS = [
  { key: "tempat_lahir", label: "Tempat Lahir" },
  { key: "tanggal_lahir", label: "Tanggal Lahir" },
  { key: "agama", label: "Agama" },
  { key: "status_keluarga", label: "Status dalam Keluarga" },
  { key: "anak_ke", label: "Anak Ke" },
  { key: "alamat", label: "Alamat Siswa" },
  { key: "no_hp", label: "Nomor Telepon / HP" },
  { key: "asal_sekolah", label: "Sekolah Asal" },
  { key: "kelas", label: "Diterima di Kelas" },
  { key: "tanggal_diterima", label: "Tanggal Diterima" },
  { key: "nama_ayah", label: "Nama Ayah" },
  { key: "nama_ibu", label: "Nama Ibu" },
  { key: "alamat_ortu", label: "Alamat Orang Tua" },
  { key: "pekerjaan_ayah", label: "Pekerjaan Ayah" },
  { key: "pekerjaan_ibu", label: "Pekerjaan Ibu" },
] as const satisfies ReadonlyArray<{ key: keyof BiodataFormValues; label: string }>;

export interface SantriBiodataSource {
  nama_lengkap?: string | null;
  nama?: string | null;
  nis?: string | null;
  nisn?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | Date | null;
  jenis_kelamin?: string | null;
  kelas_nama?: string | null;
  kelas?: string | null;
  jenjang?: string | null;
  foto_url?: string | null;
}

const recordsByNis = new Map(
  (biodataSantri as Array<Record<string, string>>).map((item) => [String(item.nis || ""), item])
);

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    const s = text(value);
    if (s) return s;
  }
  return "";
}

function cleanValue(value: unknown): string {
  const s = text(value);
  return s ? s : "-";
}

const KATA_KECIL_TEKS = new Set([
  "dan",
  "di",
  "ke",
  "dari",
  "yang",
  "untuk",
  "pada",
  "dengan",
  "atau",
  "serta",
  "sebagai",
]);

const KATA_KECIL_NAMA = new Set(["bin", "binti", "van", "der", "de"]);

const ACRONYMS: Record<string, string> = {
  sd: "SD",
  sdn: "SDN",
  sdit: "SDIT",
  mi: "MI",
  min: "MIN",
  mts: "MTs",
  mtsn: "MTsN",
  smp: "SMP",
  smpn: "SMPN",
  smpit: "SMPIT",
  sma: "SMA",
  sman: "SMAN",
  smk: "SMK",
  smkn: "SMKN",
  ma: "MA",
  man: "MAN",
  makn: "MAKN",
  tk: "TK",
  paud: "PAUD",
  ra: "RA",
  tp: "TP",
  tpq: "TPQ",
  tpa: "TPA",
  pkbm: "PKBM",
  pkpps: "PKPPS",
  mta: "MTA",
  ntt: "NTT",
  ntb: "NTB",
  dki: "DKI",
  diy: "DIY",
  pns: "PNS",
  asn: "ASN",
  bumn: "BUMN",
  bumd: "BUMD",
  tni: "TNI",
  polri: "Polri",
  rt: "RT",
  rw: "RW",
  km: "KM",
};

const PLACE_COMPOUND_RULES: Array<[RegExp, string]> = [
  [/\b(jakarta)(timur|barat|pusat|selatan|utara)\b/gi, "$1 $2"],
  [/\b(jawa)(barat|tengah|timur)\b/gi, "$1 $2"],
  [/\b(sumatera|kalimantan|sulawesi)(barat|tengah|timur|selatan|utara|tenggara)\b/gi, "$1 $2"],
  [/\b(nusa)\s*(tenggara)(timur|barat)\b/gi, "$1 $2 $3"],
  [/\b(kepulauan)?(bangka)(belitung)\b/gi, "Kepulauan Bangka Belitung"],
  [/\b(kabupaten|kecamatan|kelurahan|kota|desa)([a-z]{3,})\b/gi, "$1 $2"],
  [/\b(pasar)([a-z]{3,})\b/gi, "$1 $2"],
];

const ANGKA_ANAK_KE: Record<string, number> = {
  pertama: 1,
  satu: 1,
  kedua: 2,
  dua: 2,
  ketiga: 3,
  tiga: 3,
  keempat: 4,
  empat: 4,
  kelima: 5,
  lima: 5,
  keenam: 6,
  enam: 6,
  ketujuh: 7,
  tujuh: 7,
  kedelapan: 8,
  delapan: 8,
  kesembilan: 9,
  sembilan: 9,
  kesepuluh: 10,
  sepuluh: 10,
};

function cleanFreeText(value: unknown): string {
  return text(value)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function smartTitleCase(input: string, mode: "name" | "text" = "text"): string {
  const src = input;
  if (!src) return "";
  let result = "";
  let lastIndex = 0;
  const re = /[A-Za-zÀ-ÿ]+(?:['’][A-Za-zÀ-ÿ]+)*/g;
  let match: RegExpExecArray | null = re.exec(src);
  while (match !== null) {
    const token = match[0];
    const idx = match.index;
    result += src.slice(lastIndex, idx);
    const lower = token.toLowerCase();
    const prev = src.slice(0, idx);
    const afterSeparator = !/[A-Za-z0-9]/.test(prev) || /[(,/:.-]\s*$/.test(prev);
    let converted: string;
    if (ACRONYMS[lower]) {
      converted = ACRONYMS[lower];
    } else if (mode === "name" && token.length <= 2 && /^[A-Z]+$/.test(token)) {
      converted = token;
    } else if (mode === "text" && token.length > 1 && /^[IVXLCDM]+$/.test(token)) {
      converted = token;
    } else if (
      !afterSeparator &&
      ((mode === "name" && KATA_KECIL_NAMA.has(lower)) ||
        (mode === "text" && KATA_KECIL_TEKS.has(lower)))
    ) {
      converted = lower;
    } else {
      converted = lower.charAt(0).toUpperCase() + lower.slice(1);
    }
    result += converted;
    lastIndex = idx + token.length;
    match = re.exec(src);
  }
  result += src.slice(lastIndex);
  return result;
}

function normalizePlaceName(value: unknown): string {
  let s = cleanFreeText(value);
  if (!s) return "";
  for (const [pattern, replacement] of PLACE_COMPOUND_RULES) {
    s = s.replace(pattern, replacement);
  }
  s = s
    .replace(/\bkab\b\.?\s*/gi, "Kabupaten ")
    .replace(/\bkec\b\.?\s*/gi, "Kecamatan ")
    .replace(/\bkel\b\.?\s*/gi, "Kelurahan ")
    .replace(/\bprov\b\.?\s*/gi, "Provinsi ");
  return smartTitleCase(s.replace(/\s+/g, " ").trim(), "text");
}

function normalizeAddress(value: unknown): string {
  let s = text(value);
  if (!s) return "";
  s = s
    .replace(/[\r\n]+/g, ", ")
    .replace(/;/g, ",")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');

  s = s.replace(
    /\b(kabupaten|kecamatan|kelurahan|kota|desa|dusun|provinsi|kode\s+pos)\s*:\s*/gi,
    "$1 "
  );

  for (const [pattern, replacement] of PLACE_COMPOUND_RULES) {
    s = s.replace(pattern, replacement);
  }

  s = s
    .replace(/\bjln\b\.?\s*/gi, "Jalan ")
    .replace(/\bjl\b\.?\s*/gi, "Jalan ")
    .replace(/\bgg\b\.?\s*/gi, "Gang ")
    .replace(/\bkab\b\.?\s*/gi, "Kabupaten ")
    .replace(/\bkec\b\.?\s*/gi, "Kecamatan ")
    .replace(/\bkel\b\.?\s*/gi, "Kelurahan ")
    .replace(/\bkp\b\.?\s*/gi, "Kampung ")
    .replace(/\bds\b\.?\s*/gi, "Desa ")
    .replace(/\bperum\b\.?\s*/gi, "Perumahan ")
    .replace(/\bperm\b\.?\s*/gi, "Perumahan ")
    .replace(/\bprov\b\.?\s*/gi, "Provinsi ")
    .replace(/\bkm\b\.?\s*/gi, "KM ")
    .replace(/\bnomer\b\s*/gi, "Nomor ")
    .replace(/\bno\b\.?\s*(?=\d)/gi, "No. ");

  s = s.replace(
    /\bpos\b\.?\s*(?=\d)/gi,
    (match: string, offset: number, whole: string) => {
      void match;
      const before = whole.slice(0, offset).trimEnd().toLowerCase();
      return before.endsWith("kode") ? "Pos " : "Kode Pos ";
    }
  );

  s = s.replace(
    /\b(kabupaten|kecamatan|kelurahan|kota|desa|dusun|provinsi)\s*\.\s*/gi,
    "$1 "
  );

  s = s.replace(
    /\s*-\s*(?=(jawa\b|banten\b|dki\b|diy\b|ntt\b|ntb\b|nusa\b|sumatera\b|kalimantan\b|sulawesi\b|papua\b))/gi,
    ", "
  );
  s = s.replace(/\s*-\s*/g, "-");

  s = s.replace(/\brt\b\.?/gi, "RT").replace(/\brw\b\.?/gi, "RW");
  const padRtRw = (n: string) => (n.length < 3 ? n.padStart(3, "0") : n);
  s = s.replace(
    /\bRT\s*[/-]\s*RW\s*[/-]?\s*(\d{1,4})\s*[/-]\s*(\d{1,4})/gi,
    (_match: string, a: string, b: string) => `RT ${padRtRw(a)}/RW ${padRtRw(b)}`
  );
  s = s.replace(
    /\bRT\s*[/.,:]?\s*(\d{1,4})\s*[/,.-]\s*RW\s*[/.,:]?\s*(\d{1,4})/gi,
    (_match: string, a: string, b: string) => `RT ${padRtRw(a)}/RW ${padRtRw(b)}`
  );
  s = s.replace(
    /\bRW\s*[/.,:]?\s*(\d{1,4})\s*[/,.-]\s*RT\s*[/.,:]?\s*(\d{1,4})/gi,
    (_match: string, a: string, b: string) => `RT ${padRtRw(b)}/RW ${padRtRw(a)}`
  );
  s = s.replace(
    /\bRT\s*[/.,:]?\s*(\d{1,4})\s*\/\s*(\d{1,4})/gi,
    (_match: string, a: string, b: string) => `RT ${padRtRw(a)}/RW ${padRtRw(b)}`
  );
  s = s.replace(/\bRT\s*[/.,:]?\s*(\d{1,4})/gi, (_match: string, a: string) => `RT ${padRtRw(a)}`);
  s = s.replace(/\bRW\s*[/.,:]?\s*(\d{1,4})/gi, (_match: string, a: string) => `RW ${padRtRw(a)}`);
  s = s.replace(
    /\bRT\s+(\d{1,4})\s*,?\s*RW\s+(\d{1,4})\b/gi,
    (_match: string, a: string, b: string) => `RT ${padRtRw(a)}/RW ${padRtRw(b)}`
  );

  s = s.replace(
    /([A-Za-z0-9])\s+(?=(kecamatan|kabupaten|provinsi|kelurahan|desa|dusun|kode\s+pos|rt)\b)/gi,
    "$1, "
  );
  s = s.replace(
    /([A-Za-z0-9])\s+(?=(?:jawa\s+(?:barat|tengah|timur)|nusa\s+tenggara\s+(?:timur|barat)|dki\s+jakarta|di\s+yogyakarta|sumatera\s+(?:utara|barat|selatan|tengah|timur)|kalimantan\s+(?:barat|tengah|selatan|timur|utara)|sulawesi\s+(?:barat|tengah|selatan|tenggara|timur|utara)|kepulauan\s+bangka\s+belitung)\b)/gi,
    (match: string, prevChar: string, offset: number, whole: string) => {
      const before = whole.slice(0, offset + 1).toLowerCase();
      if (before.endsWith("provinsi") || before.endsWith("prov")) return match;
      return `${prevChar}, `;
    }
  );

  s = s.replace(/\s+/g, " ");
  s = s.replace(/\s*,\s*/g, ", ");
  s = s.replace(/\s*\/\s*/g, "/");
  s = s.replace(/\s*&\s*/g, " & ");
  s = s.replace(/\s*\.\s*/g, ". ");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/^[,\-\s]+/, "").replace(/[,\-\s]+$/, "");
  s = s.replace(/(?:,\s*){2,}/g, ", ");

  return smartTitleCase(s, "text");
}

function normalizeAsalSekolah(value: unknown): string {
  let s = cleanFreeText(value);
  if (!s) return "";
  s = s.replace(/\s*-\s*/g, "-");
  s = s.replace(/\bpondok\s+pesantren\b/gi, "Pondok Pesantren");
  s = s.replace(/\s*,\s*/g, ", ");
  s = s.replace(/\s+/g, " ").trim();
  return smartTitleCase(s, "text");
}

function normalizePersonName(value: unknown): string {
  const s = cleanFreeText(value);
  if (!s) return "";
  return smartTitleCase(s, "name");
}

function normalizeAnakKe(value: unknown): string {
  const raw = cleanFreeText(value);
  if (!raw) return "";
  const digits = raw.match(/\d+/);
  if (digits) return String(Number.parseInt(digits[0], 10));
  const word = raw
    .toLowerCase()
    .replace(/^(anak\s+)?ke[-\s]*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (ANGKA_ANAK_KE[word]) return String(ANGKA_ANAK_KE[word]);
  return smartTitleCase(raw, "text");
}

function normalizeKelas(value: unknown): string {
  const s = cleanFreeText(value);
  if (!s) return "";
  return /^[a-z]+$/i.test(s) ? s.toUpperCase() : s;
}

function normalizeNoHp(value: unknown): string {
  const raw = cleanFreeText(value);
  if (!raw) return "";
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+62")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("8")) digits = `0${digits}`;
  return digits;
}

export function normalizePekerjaanAyah(value: unknown): string {
  const raw = cleanFreeText(value);
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (
    lower === "tidak bekerja" ||
    lower === "belum bekerja" ||
    lower === "tidak/belum bekerja" ||
    lower === "lainnya" ||
    lower.includes("tidak bekerja") ||
    lower.includes("belum bekerja") ||
    lower.startsWith("lainnya") ||
    lower.startsWith("lain-lain")
  ) {
    return "Buruh";
  }
  return smartTitleCase(raw.replace(/\s*\/\s*/g, "/"), "text");
}

export function normalizePekerjaanIbu(value: unknown): string {
  const raw = cleanFreeText(value);
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (
    lower === "tidak bekerja" ||
    lower === "belum bekerja" ||
    lower === "lainnya" ||
    lower === "mengurus rumah tangga" ||
    lower === "ibu rumah tangga" ||
    lower.includes("tidak bekerja") ||
    lower.includes("belum bekerja") ||
    lower.includes("rumah tangga") ||
    lower.startsWith("lainnya")
  ) {
    return "Ibu Rumah Tangga";
  }
  return smartTitleCase(raw.replace(/\s*\/\s*/g, "/"), "text");
}

function normalizePekerjaanWali(value: unknown): string {
  const raw = cleanFreeText(value);
  if (!raw) return "";
  return smartTitleCase(raw.replace(/\s*\/\s*/g, "/"), "text");
}

export function normalizeBiodataFormValues(values: BiodataFormValues): BiodataFormValues {
  return {
    ...values,
    tempat_lahir: normalizePlaceName(values.tempat_lahir),
    agama: smartTitleCase(cleanFreeText(values.agama), "text"),
    status_keluarga: smartTitleCase(cleanFreeText(values.status_keluarga), "text"),
    anak_ke: normalizeAnakKe(values.anak_ke),
    alamat: normalizeAddress(values.alamat),
    no_hp: normalizeNoHp(values.no_hp),
    asal_sekolah: normalizeAsalSekolah(values.asal_sekolah),
    kelas: normalizeKelas(values.kelas),
    nama_ayah: normalizePersonName(values.nama_ayah),
    nama_ibu: normalizePersonName(values.nama_ibu),
    alamat_ortu: normalizeAddress(values.alamat_ortu),
    pekerjaan_ayah: normalizePekerjaanAyah(values.pekerjaan_ayah),
    pekerjaan_ibu: normalizePekerjaanIbu(values.pekerjaan_ibu),
    nama_wali: normalizePersonName(values.nama_wali),
    alamat_wali: normalizeAddress(values.alamat_wali),
    pekerjaan_wali: normalizePekerjaanWali(values.pekerjaan_wali),
  };
}

function toIsoDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const yyyy = value.getUTCFullYear();
    const mm = String(value.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(value.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  const raw = text(value);
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return "";
}

function pickDate(...values: unknown[]): string {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const iso = toIsoDate(value);
    if (iso) return iso;
  }
  return "";
}

function formatTanggal(value: unknown): string {
  const iso = toIsoDate(value);
  if (iso) {
    const [yyyy, mm, dd] = iso.split("-");
    return `${dd}-${mm}-${yyyy}`;
  }
  return cleanValue(value);
}

export function getBiodataFormValues(
  santri: SantriBiodataSource,
  override?: BiodataSantriOverride | null
): BiodataFormValues {
  const nis = firstNonEmpty(santri.nis);
  const rec = recordsByNis.get(nis) || {};
  const db = override || {};

  const kelasFallbackRaw = firstNonEmpty(santri.kelas_nama, santri.kelas);
  const kelasFallback = kelasFallbackRaw.replace(/\s*(MTs|MA|SMP|SMA|SD|TK)\b/gi, "").trim() || kelasFallbackRaw;

  return normalizeBiodataFormValues({
    tempat_lahir: firstNonEmpty(db.tempat_lahir, rec.tempat_lahir, santri.tempat_lahir),
    tanggal_lahir: pickDate(db.tanggal_lahir, rec.tanggal_lahir, santri.tanggal_lahir),
    agama: firstNonEmpty(db.agama, rec.agama, "Islam"),
    status_keluarga: firstNonEmpty(db.status_keluarga, rec.status_keluarga, "Anak Kandung"),
    anak_ke: firstNonEmpty(db.anak_ke, rec.anak_ke),
    alamat: firstNonEmpty(db.alamat, rec.alamat),
    no_hp: firstNonEmpty(db.no_hp, rec.no_hp),
    asal_sekolah: firstNonEmpty(db.asal_sekolah, rec.asal_sekolah),
    kelas: firstNonEmpty(db.kelas_diterima, rec.kelas, kelasFallback),
    tanggal_diterima: pickDate(db.tanggal_diterima, rec.tanggal_diterima),
    nama_ayah: firstNonEmpty(db.nama_ayah, rec.nama_ayah),
    nama_ibu: firstNonEmpty(db.nama_ibu, rec.nama_ibu),
    alamat_ortu: firstNonEmpty(db.alamat_ortu, rec.alamat_ortu, rec.alamat),
    pekerjaan_ayah: firstNonEmpty(db.pekerjaan_ayah, rec.pekerjaan_ayah),
    pekerjaan_ibu: firstNonEmpty(db.pekerjaan_ibu, rec.pekerjaan_ibu),
    nama_wali: firstNonEmpty(db.nama_wali, rec.nama_wali),
    alamat_wali: firstNonEmpty(db.alamat_wali, rec.alamat_wali),
    pekerjaan_wali: firstNonEmpty(db.pekerjaan_wali, rec.pekerjaan_wali),
  });
}

export function getMissingBiodataFields(values: BiodataFormValues): string[] {
  const missing: string[] = [];
  for (const field of BIODATA_REQUIRED_FIELDS) {
    if (!text(values[field.key])) missing.push(field.label);
  }
  return missing;
}

export function getBiodataSiswaRapor(
  santri: SantriBiodataSource,
  override?: BiodataSantriOverride | null
): BiodataSiswaRapor {
  const values = getBiodataFormValues(santri, override);
  const nis = firstNonEmpty(santri.nis);
  const rec = recordsByNis.get(nis);
  const nama = firstNonEmpty(rec?.nama, santri.nama_lengkap, santri.nama);
  const nomorInduk = firstNonEmpty(rec?.nis, santri.nis);
  const nisn = firstNonEmpty(rec?.nisn, santri.nisn);
  const jenisKelaminRaw = firstNonEmpty(rec?.jenis_kelamin, santri.jenis_kelamin);
  const jenisKelamin = /^p/i.test(jenisKelaminRaw)
    ? "P"
    : /^l/i.test(jenisKelaminRaw)
      ? "L"
      : cleanValue(jenisKelaminRaw);
  const ttl = [values.tempat_lahir, values.tanggal_lahir ? formatTanggal(values.tanggal_lahir) : ""]
    .filter(Boolean)
    .join(", ");

  return {
    nama: cleanValue(normalizePersonName(nama)),
    nomor_induk_nisn: [nomorInduk, nisn].filter(Boolean).join(" / ") || "-",
    tempat_tanggal_lahir: ttl || "-",
    jenis_kelamin: jenisKelamin,
    agama: cleanValue(values.agama || "Islam"),
    status_keluarga: cleanValue(values.status_keluarga || "Anak Kandung"),
    anak_ke: cleanValue(values.anak_ke),
    alamat: cleanValue(values.alamat),
    no_hp: cleanValue(values.no_hp),
    asal_sekolah: cleanValue(values.asal_sekolah),
    kelas: cleanValue(values.kelas),
    tanggal_diterima: cleanValue(values.tanggal_diterima ? formatTanggal(values.tanggal_diterima) : ""),
    nama_ayah: cleanValue(values.nama_ayah),
    nama_ibu: cleanValue(values.nama_ibu),
    alamat_ortu: cleanValue(values.alamat_ortu || values.alamat),
    pekerjaan_ayah: cleanValue(values.pekerjaan_ayah),
    pekerjaan_ibu: cleanValue(values.pekerjaan_ibu),
    nama_wali: cleanValue(values.nama_wali),
    alamat_wali: cleanValue(values.alamat_wali),
    pekerjaan_wali: cleanValue(values.pekerjaan_wali),
    foto: String(rec?.foto || santri.foto_url || "").trim(),
  };
}
