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

export function normalizePekerjaanIbu(value: unknown): string {
  const raw = text(value);
  if (!raw) return "";
  const lower = raw.toLowerCase().replace(/\s+/g, " ");
  if (
    lower === "tidak bekerja" ||
    lower === "lainnya" ||
    lower === "mengurus rumah tangga" ||
    lower === "ibu rumah tangga" ||
    lower.includes("tidak bekerja") ||
    lower.includes("rumah tangga") ||
    lower.startsWith("lainnya")
  ) {
    return "Ibu Rumah Tangga";
  }
  return raw;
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

  return {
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
    pekerjaan_ibu: normalizePekerjaanIbu(firstNonEmpty(db.pekerjaan_ibu, rec.pekerjaan_ibu)),
    nama_wali: firstNonEmpty(db.nama_wali, rec.nama_wali),
    alamat_wali: firstNonEmpty(db.alamat_wali, rec.alamat_wali),
    pekerjaan_wali: firstNonEmpty(db.pekerjaan_wali, rec.pekerjaan_wali),
  };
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
    nama: cleanValue(nama),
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
