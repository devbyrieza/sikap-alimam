"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  IdCard,
  Link2,
  Loader2,
  Save,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import BiodataFormFields, { getMissingClientFields } from "@/components/BiodataFormFields";
import type { BiodataFormValues } from "@/lib/biodataSiswaRapor";

interface BiodataItem {
  id: string;
  nama_lengkap: string;
  nis: string;
  nisn: string;
  jenis_kelamin: string;
  kelas_nama: string;
  jenjang: string;
  form: BiodataFormValues;
  missingFields: string[];
  complete: boolean;
  token: string;
  updated_at: string | null;
}

export default function BiodataSantriPage() {
  const [items, setItems] = useState<BiodataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"belum" | "semua">("belum");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<BiodataFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/rapor/biodata", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat data");
      setItems(Array.isArray(json.items) ? json.items : []);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId]
  );

  const counts = useMemo(() => {
    const incomplete = items.filter((item) => !item.complete).length;
    return { total: items.length, incomplete, complete: items.length - incomplete };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "belum" && item.complete) return false;
      if (!q) return true;
      return (
        item.nama_lengkap.toLowerCase().includes(q) ||
        item.nis.toLowerCase().includes(q) ||
        item.kelas_nama.toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const selectSantri = (item: BiodataItem) => {
    setSelectedId(item.id);
    setForm({ ...item.form });
    setSaveMessage("");
    setSaveError("");
  };

  const buildShareLink = (item: BiodataItem) => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/isi-biodata/${item.id}?token=${encodeURIComponent(item.token)}`;
  };

  const copyShareLink = async (item: BiodataItem) => {
    const link = buildShareLink(item);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2200);
    } catch {
      window.prompt("Salin link formulir berikut:", link);
    }
  };

  const handleChange = (field: keyof BiodataFormValues, value: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
    setSaveMessage("");
    setSaveError("");
  };

  const handleSave = async () => {
    if (!selectedId || !form) return;
    const missing = getMissingClientFields(form);
    if (missing.length > 0) {
      setSaveError(`Masih ada data wajib yang kosong: ${missing.join(", ")}`);
      return;
    }
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      const res = await fetch("/api/rapor/biodata", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ santri_id: selectedId, ...form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan data");
      if (json.item) {
        const updated = json.item as BiodataItem;
        setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setForm({ ...updated.form });
      }
      setSaveMessage("Data berhasil disimpan dan otomatis masuk ke lembar identitas rapor.");
    } catch (err: any) {
      setSaveError(err?.message || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#550000] via-[#7a0000] to-slate-900 p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold">
                <IdCard size={13} /> Formulir Data Diri Santri
              </div>
              <h1 className="m-0 text-2xl font-black tracking-tight sm:text-3xl">
                Lengkapi Identitas Santri
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
                Isi data santri yang masih kosong. Setelah disimpan, data langsung dipakai pada lembar
                Keterangan Tentang Diri Siswa dan cetak identitas rapor.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/rapor/identitas-massal"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white no-underline transition hover:bg-white/20"
              >
                <ArrowLeft size={14} /> Cetak Identitas Massal
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Total Santri Aktif</p>
                <p className="m-0 mt-1 text-2xl font-black text-slate-900">{counts.total}</p>
              </div>
              <Users className="text-slate-300" size={28} />
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-amber-700">Belum Lengkap</p>
                <p className="m-0 mt-1 text-2xl font-black text-amber-700">{counts.incomplete}</p>
              </div>
              <AlertCircle className="text-amber-400" size={28} />
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">Sudah Lengkap</p>
                <p className="m-0 mt-1 text-2xl font-black text-emerald-700">{counts.complete}</p>
              </div>
              <CheckCircle2 className="text-emerald-400" size={28} />
            </div>
          </div>
        </div>

        {error ? (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
            <AlertCircle size={18} /> {error}
          </div>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex gap-2">
              <button
                type="button"
                onClick={() => setFilter("belum")}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  filter === "belum" ? "bg-[#550000] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Belum Lengkap ({counts.incomplete})
              </button>
              <button
                type="button"
                onClick={() => setFilter("semua")}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  filter === "semua" ? "bg-[#550000] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua ({counts.total})
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIS, atau kelas..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-800 outline-none focus:border-[#550000] focus:bg-white focus:ring-2 focus:ring-[#550000]/10"
              />
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-500">
                <Loader2 className="animate-spin text-[#550000]" size={26} />
                <p className="m-0 text-xs font-bold">Memuat data santri...</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl bg-emerald-50 p-5 text-center text-sm font-bold text-emerald-700">
                {filter === "belum" ? "Semua santri sudah lengkap." : "Tidak ada santri yang cocok."}
              </div>
            ) : (
              <div className="max-h-[62vh] space-y-2 overflow-y-auto pr-1">
                {filteredItems.map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3 transition ${
                        active ? "border-[#550000] bg-rose-50/60" : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectSantri(item)}
                        className="w-full cursor-pointer border-0 bg-transparent p-0 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="m-0 truncate text-sm font-extrabold text-slate-900">{item.nama_lengkap}</p>
                            <p className="m-0 mt-0.5 text-[11px] font-bold text-slate-500">
                              {item.nis} · {item.kelas_nama || "-"}
                            </p>
                          </div>
                          {item.complete ? (
                            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">Lengkap</span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
                              {item.missingFields.length} kosong
                            </span>
                          )}
                        </div>
                        {!item.complete ? (
                          <p className="m-0 mt-1.5 line-clamp-2 text-[10.5px] font-semibold leading-relaxed text-amber-700">
                            {item.missingFields.join(", ")}
                          </p>
                        ) : null}
                      </button>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => selectSantri(item)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#550000] px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#6b0000]"
                        >
                          <UserCheck size={12} /> Isi Data
                        </button>
                        <button
                          type="button"
                          onClick={() => copyShareLink(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-slate-600 transition hover:bg-slate-50"
                          title="Salin link formulir untuk dikirim ke santri/wali"
                        >
                          {copiedId === item.id ? <CheckCircle2 size={12} /> : <Link2 size={12} />}
                          {copiedId === item.id ? "Tersalin" : "Link"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            {!selectedItem || !form ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-slate-500">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-[#550000]">
                  <IdCard size={30} />
                </div>
                <h2 className="m-0 text-lg font-black text-slate-800">Pilih Santri</h2>
                <p className="mt-1 max-w-sm text-sm font-semibold text-slate-500">
                  Pilih nama santri di daftar sebelah untuk mulai mengisi data identitasnya, atau salin link formulir untuk diisi mandiri.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-[#550000]">Formulir Data Diri</p>
                    <h2 className="m-0 mt-1 text-xl font-black text-slate-900">{selectedItem.nama_lengkap}</h2>
                    <p className="m-0 mt-1 text-xs font-bold text-slate-500">
                      NIS {selectedItem.nis || "-"} · NISN {selectedItem.nisn || "-"} · Kelas {selectedItem.kelas_nama || "-"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyShareLink(selectedItem)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-600 transition hover:bg-slate-50"
                    >
                      {copiedId === selectedItem.id ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                      {copiedId === selectedItem.id ? "Link Tersalin" : "Salin Link Santri"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        setForm(null);
                        setSaveMessage("");
                        setSaveError("");
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-500 transition hover:bg-slate-50"
                    >
                      Tutup
                    </button>
                  </div>
                </div>

                {saveMessage ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                    <CheckCircle2 size={18} /> {saveMessage}
                  </div>
                ) : null}
                {saveError ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                    <AlertCircle size={18} /> {saveError}
                  </div>
                ) : null}

                <BiodataFormFields value={form} onChange={handleChange} disabled={saving} />

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="m-0 text-[11px] font-semibold text-slate-500">
                    Data akan otomatis dipakai pada <strong className="text-slate-700">Lembar Keterangan Tentang Diri Siswa</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#550000] px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#6b0000] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {saving ? "Menyimpan..." : "Simpan Data Diri"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
