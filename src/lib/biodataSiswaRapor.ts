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

interface SantriBiodataSource {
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
}

const recordsByNis = new Map(
  (biodataSantri as Array<Record<string, string>>).map((item) => [String(item.nis || ""), item])
);

function cleanValue(value: unknown): string {
  const text = String(value ?? "").trim();
  return text ? text : "-";
}

function formatTanggal(value: string | Date | null | undefined): string {
  if (!value) return "-";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const day = String(value.getDate()).padStart(2, "0");
    const month = String(value.getMonth() + 1).padStart(2, "0");
    return `${day}-${month}-${value.getFullYear()}`;
  }
  const raw = String(value).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  return cleanValue(raw);
}

export function getBiodataSiswaRapor(santri: SantriBiodataSource): BiodataSiswaRapor {
  const nis = String(santri.nis || "").trim();
  const nama = santri.nama_lengkap || santri.nama || "";
  const rec = recordsByNis.get(nis);

  if (rec) {
    const tempat = String(rec.tempat_lahir || "").trim();
    const tanggal = String(rec.tanggal_lahir || "").trim();
    const ttl = [tempat, tanggal].filter(Boolean).join(", ");
    return {
      nama: cleanValue(rec.nama || nama),
      nomor_induk_nisn: [rec.nis, rec.nisn].filter(Boolean).join(" / ") || "-",
      tempat_tanggal_lahir: ttl || "-",
      jenis_kelamin: cleanValue(rec.jenis_kelamin),
      agama: cleanValue(rec.agama || "Islam"),
      status_keluarga: cleanValue(rec.status_keluarga || "Anak Kandung"),
      anak_ke: cleanValue(rec.anak_ke),
      alamat: cleanValue(rec.alamat),
      no_hp: cleanValue(rec.no_hp),
      asal_sekolah: cleanValue(rec.asal_sekolah),
      kelas: cleanValue(rec.kelas),
      tanggal_diterima: cleanValue(rec.tanggal_diterima),
      nama_ayah: cleanValue(rec.nama_ayah),
      nama_ibu: cleanValue(rec.nama_ibu),
      alamat_ortu: cleanValue(rec.alamat_ortu || rec.alamat),
      pekerjaan_ayah: cleanValue(rec.pekerjaan_ayah),
      pekerjaan_ibu: cleanValue(rec.pekerjaan_ibu),
      nama_wali: cleanValue(rec.nama_wali),
      alamat_wali: cleanValue(rec.alamat_wali),
      pekerjaan_wali: cleanValue(rec.pekerjaan_wali),
      foto: String(rec.foto || "").trim(),
    };
  }

  const kelasRaw = santri.kelas_nama || santri.kelas || "";
  const kelas = kelasRaw.replace(/\s*(MTs|MA|SMP|SMA|SD|TK)\b/gi, "").trim() || kelasRaw;
  const jenisKelaminRaw = String(santri.jenis_kelamin || "").trim();
  const jenisKelamin = /^p/i.test(jenisKelaminRaw) ? "P" : /^l/i.test(jenisKelaminRaw) ? "L" : cleanValue(jenisKelaminRaw);
  const tempat = String(santri.tempat_lahir || "").trim();
  const tanggal = formatTanggal(santri.tanggal_lahir);
  const tanggalBersih = tanggal === "-" ? "" : tanggal;
  const ttl = [tempat, tanggalBersih].filter(Boolean).join(", ");
  return {
    nama: cleanValue(nama),
    nomor_induk_nisn: [cleanValue(nis), cleanValue(santri.nisn)].join(" / "),
    tempat_tanggal_lahir: ttl || "-",
    jenis_kelamin: jenisKelamin,
    agama: "Islam",
    status_keluarga: "Anak Kandung",
    anak_ke: "-",
    alamat: "-",
    no_hp: "-",
    asal_sekolah: "-",
    kelas: cleanValue(kelas),
    tanggal_diterima: "-",
    nama_ayah: "-",
    nama_ibu: "-",
    alamat_ortu: "-",
    pekerjaan_ayah: "-",
    pekerjaan_ibu: "-",
    nama_wali: "-",
    alamat_wali: "-",
    pekerjaan_wali: "-",
    foto: "",
  };
}
