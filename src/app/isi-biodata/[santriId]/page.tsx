"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import BiodataFormFields, { getMissingClientFields } from "@/components/BiodataFormFields";
import type { BiodataFormValues } from "@/lib/biodataSiswaRapor";

interface SantriInfo {
  id: string;
  nama_lengkap: string;
  nis: string;
  nisn: string;
  jenis_kelamin: string;
  kelas_nama: string;
  jenjang: string;
}

export default function IsiBiodataSantriPage() {
  const params = useParams();
  const santriId = Array.isArray(params?.santriId) ? params.santriId[0] : String(params?.santriId || "");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [santri, setSantri] = useState<SantriInfo | null>(null);
  const [form, setForm] = useState<BiodataFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [missingFields, setMissingFields] = useState<string[]>([]);

  useEffect(() => {
    const urlToken = new URLSearchParams(window.location.search).get("token") || "";
    setToken(urlToken);
    if (!santriId || !urlToken) {
      setError("Link formulir tidak lengkap. Silakan minta link terbaru kepada admin pesantren.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/isi-biodata?santri_id=${encodeURIComponent(santriId)}&token=${encodeURIComponent(urlToken)}`,
          { cache: "no-store", signal: controller.signal }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Gagal memuat formulir");
        setSantri(json.santri);
        setForm(json.form);
        setMissingFields(Array.isArray(json.missingFields) ? json.missingFields : []);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setError(err?.message || "Gagal memuat formulir");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [santriId]);

  const readonlyRows = useMemo(
    () => [
      { label: "Nama", value: santri?.nama_lengkap || "-" },
      { label: "Nomor Induk / NISN", value: [santri?.nis, santri?.nisn].filter(Boolean).join(" / ") || "-" },
      { label: "Kelas", value: santri?.kelas_nama || "-" },
      { label: "Jenis Kelamin", value: santri?.jenis_kelamin || "-" },
    ],
    [santri]
  );

  const handleChange = (field: keyof BiodataFormValues, value: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
    setSaved(false);
    setSaveError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !santriId || !token) return;
    const missing = getMissingClientFields(form);
    if (missing.length > 0) {
      setSaveError(`Masih ada data wajib yang kosong: ${missing.join(", ")}`);
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch(
        `/api/isi-biodata?santri_id=${encodeURIComponent(santriId)}&token=${encodeURIComponent(token)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan data");
      setSaved(true);
      setMissingFields(Array.isArray(json.missingFields) ? json.missingFields : []);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setSaveError(err?.message || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="animate-spin text-[#550000]" size={30} />
          <p className="m-0 text-sm font-bold">Memuat formulir data diri...</p>
        </div>
      </div>
    );
  }

  if (error || !santri || !form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-7 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle size={28} />
          </div>
          <h1 className="m-0 text-lg font-black text-slate-900">Formulir Tidak Tersedia</h1>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600">
            {error || "Link tidak valid."}
          </p>
        </div>
      </div>
    );
  }

  if (saved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={34} />
          </div>
          <h1 className="m-0 text-xl font-black text-slate-900">Data Berhasil Disimpan</h1>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600">
            Terima kasih, <strong>{santri.nama_lengkap}</strong>. Data yang Anda isi sudah tersimpan dan
            otomatis masuk ke lembar <strong>Keterangan Tentang Diri Siswa</strong> pada rapor.
          </p>
          <button
            type="button"
            onClick={() => setSaved(false)}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#550000] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#6b0000]"
          >
            Perbaiki / Lihat Isian
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-3xl bg-gradient-to-br from-[#550000] via-[#7a0000] to-slate-900 p-6 text-white shadow-xl sm:p-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Logo Al-Imam" className="h-12 w-12 object-contain" />
            <div>
              <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-white/70">Pesantren Al-Imam Al-Islami</p>
              <h1 className="m-0 text-xl font-black sm:text-2xl">Formulir Data Diri Santri</h1>
            </div>
          </div>
          <p className="mt-3 text-sm font-medium leading-relaxed text-white/85">
            Mohon lengkapi data berikut dengan benar. Data akan langsung dipakai pada lembar identitas rapor.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
            {readonlyRows.map((row) => (
              <div key={row.label}>
                <p className="m-0 text-[10px] font-extrabold uppercase tracking-wide text-slate-400">{row.label}</p>
                <p className="m-0 mt-0.5 break-words text-sm font-extrabold text-slate-800">{row.value}</p>
              </div>
            ))}
          </div>

          {missingFields.length > 0 ? (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>Data yang masih kosong: {missingFields.join(", ")}</span>
            </div>
          ) : null}

          {saveError ? (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <BiodataFormFields value={form} onChange={handleChange} disabled={saving} />

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="m-0 text-[11px] font-semibold text-slate-500">
                Tanda <span className="text-rose-600">*</span> wajib diisi. Data wali boleh dikosongkan.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#550000] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#6b0000] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {saving ? "Menyimpan..." : "Simpan Data Diri"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
