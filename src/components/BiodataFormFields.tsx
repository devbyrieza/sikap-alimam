"use client";

import type { BiodataFormValues } from "@/lib/biodataSiswaRapor";

const INPUT_CLS =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#550000] focus:ring-2 focus:ring-[#550000]/15 disabled:bg-slate-50 disabled:text-slate-500";
const LABEL_CLS = "mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.06em] text-slate-500";

const STATUS_OPTIONS = [
  "Anak Kandung",
  "Anak Tiri",
  "Anak Angkat",
  "Yatim",
  "Piatu",
  "Yatim Piatu",
];

export const BIODATA_CLIENT_REQUIRED: Array<{ key: keyof BiodataFormValues; label: string }> = [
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
];

export function getMissingClientFields(value: BiodataFormValues): string[] {
  return BIODATA_CLIENT_REQUIRED.filter((field) => !String(value[field.key] || "").trim()).map(
    (field) => field.label
  );
}

export default function BiodataFormFields({
  value,
  onChange,
  disabled = false,
}: {
  value: BiodataFormValues;
  onChange: (field: keyof BiodataFormValues, value: string) => void;
  disabled?: boolean;
}) {
  const set = (field: keyof BiodataFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    onChange(field, e.target.value);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#550000] text-xs font-black text-white">1</span>
          <div>
            <h3 className="m-0 text-sm font-extrabold text-slate-900">Data Kelahiran &amp; Identitas</h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">Data pokok siswa yang tampil di lembar identitas.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLS}>Tempat Lahir <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.tempat_lahir} onChange={set("tempat_lahir")} disabled={disabled} placeholder="Contoh: Kabupaten Bogor" />
          </div>
          <div>
            <label className={LABEL_CLS}>Tanggal Lahir <span className="text-rose-600">*</span></label>
            <input type="date" className={INPUT_CLS} value={value.tanggal_lahir} onChange={set("tanggal_lahir")} disabled={disabled} />
          </div>
          <div>
            <label className={LABEL_CLS}>Agama <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.agama} onChange={set("agama")} disabled={disabled} placeholder="Islam" />
          </div>
          <div>
            <label className={LABEL_CLS}>Status dalam Keluarga <span className="text-rose-600">*</span></label>
            <select className={INPUT_CLS} value={value.status_keluarga} onChange={set("status_keluarga")} disabled={disabled}>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
              {value.status_keluarga && !STATUS_OPTIONS.includes(value.status_keluarga) ? (
                <option value={value.status_keluarga}>{value.status_keluarga}</option>
              ) : null}
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>Anak Ke <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.anak_ke} onChange={set("anak_ke")} disabled={disabled} placeholder="Contoh: 2" inputMode="numeric" />
          </div>
          <div>
            <label className={LABEL_CLS}>Sekolah Asal <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.asal_sekolah} onChange={set("asal_sekolah")} disabled={disabled} placeholder="Contoh: SD/MI ..." />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#550000] text-xs font-black text-white">2</span>
          <div>
            <h3 className="m-0 text-sm font-extrabold text-slate-900">Alamat, Kontak &amp; Penerimaan</h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">Alamat domisili siswa dan data saat diterima di pesantren.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>Alamat Siswa <span className="text-rose-600">*</span></label>
            <textarea className={`${INPUT_CLS} min-h-[84px] resize-y`} value={value.alamat} onChange={set("alamat")} disabled={disabled} placeholder="Nama jalan, RT/RW, kelurahan, kecamatan, kabupaten/kota, provinsi" />
          </div>
          <div>
            <label className={LABEL_CLS}>Nomor Telepon / HP <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.no_hp} onChange={set("no_hp")} disabled={disabled} placeholder="08xxxxxxxxxx" inputMode="tel" />
          </div>
          <div>
            <label className={LABEL_CLS}>Diterima di Kelas <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.kelas} onChange={set("kelas")} disabled={disabled} placeholder="Contoh: 7 / 11 / IL" />
          </div>
          <div>
            <label className={LABEL_CLS}>Pada Tanggal <span className="text-rose-600">*</span></label>
            <input type="date" className={INPUT_CLS} value={value.tanggal_diterima} onChange={set("tanggal_diterima")} disabled={disabled} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#550000] text-xs font-black text-white">3</span>
          <div>
            <h3 className="m-0 text-sm font-extrabold text-slate-900">Data Orang Tua</h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">Nama, alamat, dan pekerjaan ayah serta ibu kandung.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLS}>Nama Ayah <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.nama_ayah} onChange={set("nama_ayah")} disabled={disabled} placeholder="Nama lengkap ayah" />
          </div>
          <div>
            <label className={LABEL_CLS}>Nama Ibu <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.nama_ibu} onChange={set("nama_ibu")} disabled={disabled} placeholder="Nama lengkap ibu" />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>Alamat Orang Tua <span className="text-rose-600">*</span></label>
            <textarea className={`${INPUT_CLS} min-h-[84px] resize-y`} value={value.alamat_ortu} onChange={set("alamat_ortu")} disabled={disabled} placeholder="Alamat lengkap orang tua" />
          </div>
          <div>
            <label className={LABEL_CLS}>Pekerjaan Ayah <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.pekerjaan_ayah} onChange={set("pekerjaan_ayah")} disabled={disabled} placeholder="Contoh: Petani / Wiraswasta / PNS" />
          </div>
          <div>
            <label className={LABEL_CLS}>Pekerjaan Ibu <span className="text-rose-600">*</span></label>
            <input className={INPUT_CLS} value={value.pekerjaan_ibu} onChange={set("pekerjaan_ibu")} disabled={disabled} placeholder="Contoh: Ibu Rumah Tangga / Guru" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-700 text-xs font-black text-white">4</span>
          <div>
            <h3 className="m-0 text-sm font-extrabold text-slate-900">Data Wali <span className="text-[11px] font-semibold text-slate-400">(opsional)</span></h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">Kosongkan jika siswa tidak memiliki wali selain orang tua.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLS}>Nama Wali Siswa</label>
            <input className={INPUT_CLS} value={value.nama_wali} onChange={set("nama_wali")} disabled={disabled} placeholder="Nama wali" />
          </div>
          <div>
            <label className={LABEL_CLS}>Pekerjaan Wali</label>
            <input className={INPUT_CLS} value={value.pekerjaan_wali} onChange={set("pekerjaan_wali")} disabled={disabled} placeholder="Pekerjaan wali" />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>Alamat Wali Siswa</label>
            <textarea className={`${INPUT_CLS} min-h-[72px] resize-y`} value={value.alamat_wali} onChange={set("alamat_wali")} disabled={disabled} placeholder="Alamat lengkap wali" />
          </div>
        </div>
      </section>
    </div>
  );
}
