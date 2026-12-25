import type { BiodataSantriOverride, BiodataFormValues, SantriBiodataSource } from "@/lib/biodataSiswaRapor";
import {
  BIODATA_REQUIRED_FIELDS,
  getBiodataFormValues,
  getBiodataSiswaRapor,
  getMissingBiodataFields,
  normalizePekerjaanIbu,
} from "@/lib/biodataSiswaRapor";
import { createBiodataToken } from "@/lib/biodataToken";
import { getJenjangFromKelas } from "@/lib/kelas";
import { getOfficialNis } from "@/lib/officialSantri";

export interface SantriBiodataRecordInput {
  id: string;
  nama_lengkap: string;
  nis: string | null;
  nisn: string | null;
  jenis_kelamin: string | null;
  foto_url?: string | null;
  kelas?: { nama: string; jenjang: string | null } | null;
  biodata?: (BiodataSantriOverride & { updated_at?: Date | null }) | null;
}

export function getBiodataSource(santri: SantriBiodataRecordInput): SantriBiodataSource {
  const nis = santri.nis || getOfficialNis(santri.nama_lengkap) || "";
  return {
    nama_lengkap: santri.nama_lengkap,
    nis,
    nisn: santri.nisn,
    jenis_kelamin: santri.jenis_kelamin,
    kelas_nama: santri.kelas?.nama || "",
    jenjang: santri.kelas ? getJenjangFromKelas(santri.kelas.nama, santri.kelas.jenjang) : null,
    foto_url: santri.foto_url,
  };
}

export function buildBiodataItem(santri: SantriBiodataRecordInput) {
  const source = getBiodataSource(santri);
  const override = santri.biodata || null;
  const form = getBiodataFormValues(source, override);
  const biodata = getBiodataSiswaRapor(source, override);
  const missingFields = getMissingBiodataFields(form);
  return {
    id: santri.id,
    nama_lengkap: santri.nama_lengkap,
    nis: source.nis || "",
    nisn: santri.nisn || "",
    jenis_kelamin: santri.jenis_kelamin || "",
    kelas_nama: santri.kelas?.nama || "",
    jenjang: source.jenjang || "",
    form,
    biodata,
    missingFields,
    complete: missingFields.length === 0,
    token: createBiodataToken(santri.id),
    updated_at: santri.biodata?.updated_at ? santri.biodata.updated_at.toISOString() : null,
  };
}

const FORM_KEYS: Array<keyof BiodataFormValues> = [
  "tempat_lahir",
  "tanggal_lahir",
  "agama",
  "status_keluarga",
  "anak_ke",
  "alamat",
  "no_hp",
  "asal_sekolah",
  "kelas",
  "tanggal_diterima",
  "nama_ayah",
  "nama_ibu",
  "alamat_ortu",
  "pekerjaan_ayah",
  "pekerjaan_ibu",
  "nama_wali",
  "alamat_wali",
  "pekerjaan_wali",
];

export function parseDateInput(value: unknown): Date | null {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (
    date.getUTCFullYear() !== Number(match[1]) ||
    date.getUTCMonth() + 1 !== Number(match[2]) ||
    date.getUTCDate() !== Number(match[3])
  ) {
    return null;
  }
  return date;
}

export function parseBiodataPayload(body: Record<string, unknown>): {
  values: BiodataFormValues;
  errors: string[];
} {
  const values = {} as BiodataFormValues;
  for (const key of FORM_KEYS) {
    values[key] = typeof body[key] === "string" ? String(body[key]).trim() : "";
  }

  const errors: string[] = [];
  const missing = BIODATA_REQUIRED_FIELDS.filter((field) => !values[field.key]);
  if (missing.length > 0) {
    errors.push(`Wajib diisi: ${missing.map((field) => field.label).join(", ")}`);
  }
  if (values.tanggal_lahir && !parseDateInput(values.tanggal_lahir)) {
    errors.push("Format Tanggal Lahir tidak valid");
  }
  if (values.tanggal_diterima && !parseDateInput(values.tanggal_diterima)) {
    errors.push("Format Tanggal Diterima tidak valid");
  }

  return { values, errors };
}

export function toPrismaBiodataData(values: BiodataFormValues) {
  const optionalText = (value: string) => value.trim() || null;
  return {
    tempat_lahir: optionalText(values.tempat_lahir),
    tanggal_lahir: parseDateInput(values.tanggal_lahir),
    agama: optionalText(values.agama),
    status_keluarga: optionalText(values.status_keluarga),
    anak_ke: optionalText(values.anak_ke),
    alamat: optionalText(values.alamat),
    no_hp: optionalText(values.no_hp),
    asal_sekolah: optionalText(values.asal_sekolah),
    kelas_diterima: optionalText(values.kelas),
    tanggal_diterima: parseDateInput(values.tanggal_diterima),
    nama_ayah: optionalText(values.nama_ayah),
    nama_ibu: optionalText(values.nama_ibu),
    alamat_ortu: optionalText(values.alamat_ortu),
    pekerjaan_ayah: optionalText(values.pekerjaan_ayah),
    pekerjaan_ibu: optionalText(normalizePekerjaanIbu(values.pekerjaan_ibu)),
    nama_wali: optionalText(values.nama_wali),
    alamat_wali: optionalText(values.alamat_wali),
    pekerjaan_wali: optionalText(values.pekerjaan_wali),
  };
}
