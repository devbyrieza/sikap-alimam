"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ModuleTabs from "@/components/ModuleTabs";
import {
  Users,
  FileText,
  BarChart3,
  Printer,
  Loader2,
  Search,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  ClipboardCheck,
  BookOpen,
  ChevronRight,
  Lightbulb,
  ShieldAlert,
  UserCheck,
  Filter,
} from "lucide-react";
import { bulatkanNilaiRapor, ringkasNilaiMapel, type RingkasanNilaiMapel } from "@/lib/nilaiAkhir";
import { getMapelKkm } from "@/lib/kkm";

const T = {
  primary: "#7f0b23",
  darker: "#5d0719",
  accent: "#ddc192",
  accentDark: "#b89758",
  bgSoft: "#fdf8f0",
  border: "#ebdcc3",
  headerSoft: "#fdf5f5",
  rowAlt: "#fdfcf9",
  gradient: "bg-gradient-to-br from-[#5d0719] via-[#7f0b23] to-[#991b1b]",
};

interface KelasHub {
  id: string;
  nama: string;
  jenjang?: string | null;
  wali_kelas?: string | null;
}

interface SantriHub {
  id: string;
  nama: string;
  nis: string | null;
}

interface MapelHub {
  std: string;
  nama: string;
  nama_arab?: string | null;
  kategori: string;
  mapel_ids: string[];
  guru_nama: string;
}

interface NilaiRaw {
  id: string;
  santri_id: string;
  mapel_id: string;
  mapel_nama: string;
  std: string;
  jenis: string;
  nilai: number;
}

interface StatusPeriode {
  total: number;
  terisi: number;
  lengkap: number;
  belumLengkap: string[];
  status: "lengkap" | "sebagian" | "belum";
}

interface GuruStatus {
  mapel: string;
  mapel_ids: string[];
  guru_nama: string;
  pts: StatusPeriode;
  pas: StatusPeriode;
}

interface HubResponse {
  success: boolean;
  error?: string;
  message?: string;
  isFullAccess: boolean;
  roleTitle: string;
  pegawaiNama?: string | null;
  kelasList: KelasHub[];
  selectedKelasId: string;
  kelasInfo: KelasHub | null;
  santriList: SantriHub[];
  mapelList: MapelHub[];
  nilaiRaw: NilaiRaw[];
  guruStatus: GuruStatus[];
  ringkasanGuru?: {
    totalMapel: number;
    belumInputPts: number;
    belumInputPas: number;
    belumLengkap: number;
  };
}

const SEMESTER_LIST = ["Ganjil", "Genap"];
const TAHUN_AJARAN_LIST = ["2026/2027", "2027/2028"];

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? "-" : n.toFixed(1);

const fmtRapor = (n: number | null | undefined) => {
  const bulat = bulatkanNilaiRapor(n);
  return bulat === null ? "-" : String(bulat);
};

const toneByScore = (n: number | null | undefined, kkm = 80) => {
  const bulat = bulatkanNilaiRapor(n);
  if (bulat === null) return { color: "#94a3b8", bg: T.bgSoft };
  return bulat >= kkm
    ? { color: "#15803d", bg: "#dcfce7" }
    : { color: "#b91c1c", bg: "#fee2e2" };
};

const StatusBadge = ({
  status,
  terisi,
  total,
}: {
  status: "lengkap" | "sebagian" | "belum";
  terisi: number;
  total: number;
}) => {
  if (status === "lengkap") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">
        <CheckCircle2 size={12} /> Lengkap ({total}/{total})
      </span>
    );
  }
  if (status === "sebagian") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">
        <AlertCircle size={12} /> Sebagian ({terisi}/{total})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">
      <AlertCircle size={12} /> Belum Input
    </span>
  );
};

const AutoValue = ({
  value,
  kkm = 80,
}: {
  value: number | null | undefined;
  kkm?: number;
}) => {
  const tone = toneByScore(value, kkm);
  return (
    <span
      className="inline-block min-w-[52px] rounded-lg px-2 py-1 text-[13px] font-black text-center"
      style={{ background: tone.bg, color: tone.color, border: `1px solid ${T.border}` }}
    >
      {fmtRapor(value)}
    </span>
  );
};

export default function WaliKelasHubPage() {
  const [kelasId, setKelasId] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [santriId, setSantriId] = useState("");
  const [mapelStd, setMapelStd] = useState("");
  const [searchSantri, setSearchSantri] = useState("");

  const [data, setData] = useState<HubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        semester,
        tahun_ajaran: tahunAjaran,
        ...(kelasId ? { kelas_id: kelasId } : {}),
      });
      const res = await fetch(`/api/wali-kelas/hub?${qs.toString()}`, { cache: "no-store" });
      const json = (await res.json()) as HubResponse;
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat data Hub Wali Kelas");
      }
      setData(json);
      if (!kelasId && json.selectedKelasId) {
        setKelasId(json.selectedKelasId);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat data Hub Wali Kelas");
    } finally {
      setLoading(false);
    }
  }, [kelasId, semester, tahunAjaran]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const santriList = data?.santriList || [];
  const mapelList = data?.mapelList || [];
  const nilaiRaw = data?.nilaiRaw || [];
  const guruStatus = data?.guruStatus || [];
  const kelasList = data?.kelasList || [];

  // Cache ringkasan nilai per (santri, mapel standar)
  const ringkasanMap = useMemo(() => {
    const grouped = new Map<string, Record<string, NilaiRaw[]>>();
    for (const row of nilaiRaw) {
      if (!grouped.has(row.santri_id)) grouped.set(row.santri_id, {});
      const byMapel = grouped.get(row.santri_id)!;
      if (!byMapel[row.std]) byMapel[row.std] = [];
      byMapel[row.std].push(row);
    }
    const cache = new Map<string, RingkasanNilaiMapel>();
    for (const s of santriList) {
      const byMapel = grouped.get(s.id) || {};
      for (const m of mapelList) {
        const rows = byMapel[m.std] || [];
        cache.set(`${s.id}__${m.std}`, ringkasNilaiMapel(rows));
      }
    }
    return cache;
  }, [nilaiRaw, santriList, mapelList]);

  const getRingkasan = useCallback(
    (santri: string, std: string): RingkasanNilaiMapel | undefined =>
      ringkasanMap.get(`${santri}__${std}`),
    [ringkasanMap],
  );

  const filteredSantriOptions = useMemo(() => {
    const q = searchSantri.trim().toLowerCase();
    if (!q) return santriList;
    return santriList.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) || (s.nis && s.nis.toLowerCase().includes(q)),
    );
  }, [santriList, searchSantri]);

  const selectedSantri = santriList.find((s) => s.id === santriId) || null;
  const selectedMapel = mapelList.find((m) => m.std === mapelStd) || null;
  const selectedKelas = kelasList.find((k) => k.id === kelasId) || data?.kelasInfo || null;

  const tampilMapel = useMemo(() => {
    if (!mapelStd) return mapelList;
    return mapelList.filter((m) => m.std === mapelStd);
  }, [mapelList, mapelStd]);

  const ringkasanGuru = data?.ringkasanGuru || {
    totalMapel: guruStatus.length,
    belumInputPts: guruStatus.filter((g) => g.pts.status === "belum").length,
    belumInputPas: guruStatus.filter((g) => g.pas.status === "belum").length,
    belumLengkap: guruStatus.filter((g) => g.pts.status !== "lengkap" || g.pas.status !== "lengkap")
      .length,
  };

  const resetPilihan = () => {
    setSantriId("");
    setMapelStd("");
  };

  const raporUrl = (id: string, mode?: "pts" | "pas") =>
    `/rapor/print/${id}?semester=${encodeURIComponent(semester)}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}${mode ? `&mode=${mode}` : ""}`;

  const renderTabelSantri = () => {
    if (!selectedSantri) return null;
    const totalMapel = tampilMapel.length;
    const mapelTerisi = tampilMapel.filter((m) => {
      const r = getRingkasan(selectedSantri.id, m.std);
      return r?.hasAny;
    });
    const avgAkhir =
      mapelTerisi.length > 0
        ? mapelTerisi.reduce((acc, m) => acc + (getRingkasan(selectedSantri.id, m.std)?.raporAkhir || 0), 0) /
          mapelTerisi.length
        : null;

    return (
      <div className="rounded-3xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: T.border }}>
        <div
          className="p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: T.border, background: T.bgSoft }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0"
              style={{ background: T.headerSoft, color: T.primary, border: `1px solid ${T.border}` }}
            >
              {selectedSantri.nama.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-900 truncate m-0">
                {selectedSantri.nama}
              </h2>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                NIS: {selectedSantri.nis || "-"} · {selectedMapel ? `Mapel ${selectedMapel.nama}` : "Seluruh Mata Pelajaran"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold"
              style={{ background: "white", color: T.primary, border: `1px solid ${T.border}` }}
            >
              Rata-rata Rapor: {fmt(avgAkhir)}
            </span>
            <a
              href={raporUrl(selectedSantri.id, "pts")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-extrabold shadow-sm"
              style={{ background: "white", color: T.primary, border: `1px solid ${T.border}` }}
              title="Cetak Rapor Bayangan (PTS)"
            >
              <Printer size={13} /> Rapor Bayangan (PTS)
            </a>
            <a
              href={raporUrl(selectedSantri.id, "pas")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-extrabold text-white shadow-sm"
              style={{ background: T.primary }}
              title="Cetak Rapor Asli (PAS)"
            >
              <Printer size={13} /> Rapor Asli (PAS)
            </a>
          </div>
        </div>

        {tampilMapel.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Belum ada data mata pelajaran.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse" style={{ minWidth: 1080 }}>
              <thead>
                <tr style={{ background: T.bgSoft, color: T.primary }}>
                  <th rowSpan={2} className="px-3 py-2 text-left font-extrabold border-b" style={{ borderColor: T.border, minWidth: 130 }}>
                    Mapel
                  </th>
                  <th colSpan={5} className="px-2 py-2 text-center font-black border-b border-x" style={{ borderColor: T.border, background: T.headerSoft }}>
                    PTS · Rapor Bayangan
                  </th>
                  <th colSpan={5} className="px-2 py-2 text-center font-black border-b border-x" style={{ borderColor: T.border, background: T.headerSoft }}>
                    PAS · Rapor PAS
                  </th>
                  <th rowSpan={2} className="px-2 py-2 text-center font-black border-b" style={{ borderColor: T.border, minWidth: 78 }}>
                    Rapor Akhir
                    <div className="text-[9px] font-bold" style={{ color: T.accentDark }}>40% PTS + 60% PAS</div>
                  </th>
                </tr>
                <tr style={{ background: T.bgSoft, color: T.primary }}>
                  {["NH", "NK", "NS", "PTS", "R.Bygn", "NH", "NK", "NS", "PAS", "Rapor PAS"].map((h, i) => (
                    <th
                      key={h}
                      className="px-2 py-1.5 text-center font-extrabold border-b"
                      style={{
                        borderColor: T.border,
                        width: 62,
                        borderRight: i === 4 || i === 9 ? `1px solid ${T.border}` : undefined,
                        color: i === 4 || i === 9 ? "#15803d" : T.primary,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tampilMapel.map((m, idx) => {
                  const r = getRingkasan(selectedSantri.id, m.std);
                  const bg = idx % 2 === 0 ? "#ffffff" : T.rowAlt;
                  const cell = "px-2 py-2 text-center border-b border-slate-100";
                  return (
                    <tr key={m.std} style={{ background: bg }}>
                      <td className="px-3 py-2 font-extrabold text-slate-800 border-b border-slate-100">
                        <div>{m.nama}</div>
                        <div className="text-[10px] font-semibold text-slate-400">{m.guru_nama}</div>
                      </td>
                      <td className={cell}>{fmt(r?.pts.harian)}</td>
                      <td className={cell}>{fmt(r?.pts.kompetensi)}</td>
                      <td className={cell}>{fmt(r?.pts.sikap)}</td>
                      <td className={cell}>{fmt(r?.pts.ujian)}</td>
                      <td className={cell} style={{ borderRight: `1px solid ${T.border}` }}>
                        <AutoValue value={r?.raporBayanganPts} kkm={getMapelKkm(m.nama)} />
                      </td>
                      <td className={cell}>{fmt(r?.pas.harian)}</td>
                      <td className={cell}>{fmt(r?.pas.kompetensi)}</td>
                      <td className={cell}>{fmt(r?.pas.sikap)}</td>
                      <td className={cell}>{fmt(r?.pas.ujian)}</td>
                      <td className={cell} style={{ borderRight: `1px solid ${T.border}` }}>
                        <AutoValue value={r?.raporPas} kkm={getMapelKkm(m.nama)} />
                      </td>
                      <td className={cell}>
                        <AutoValue value={r?.raporAkhir} kkm={getMapelKkm(m.nama)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 py-3 text-[11px] text-slate-500 border-t" style={{ borderColor: T.border }}>
          Menampilkan {totalMapel} mata pelajaran. Pilih mapel tertentu pada filter untuk menyaring tampilan.
        </div>
      </div>
    );
  };

  const renderLegerMapel = () => {
    if (!selectedMapel) return null;
    return (
      <div className="rounded-3xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: T.border }}>
        <div
          className="p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: T.border, background: T.bgSoft }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: T.headerSoft, color: T.primary, border: `1px solid ${T.border}` }}
            >
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 m-0">{selectedMapel.nama}</h2>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Guru Pengampu: {selectedMapel.guru_nama} · Seluruh Santri ({santriList.length})
              </p>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse" style={{ minWidth: 1080 }}>
            <thead>
              <tr style={{ background: T.bgSoft, color: T.primary }}>
                <th rowSpan={2} className="px-3 py-2 text-left font-extrabold border-b" style={{ borderColor: T.border, minWidth: 170 }}>
                  Nama Santri
                </th>
                <th colSpan={5} className="px-2 py-2 text-center font-black border-b border-x" style={{ borderColor: T.border, background: T.headerSoft }}>
                  PTS · Rapor Bayangan
                </th>
                <th colSpan={5} className="px-2 py-2 text-center font-black border-b border-x" style={{ borderColor: T.border, background: T.headerSoft }}>
                  PAS · Rapor PAS
                </th>
                <th rowSpan={2} className="px-2 py-2 text-center font-black border-b" style={{ borderColor: T.border, minWidth: 78 }}>
                  Rapor Akhir
                </th>
              </tr>
              <tr style={{ background: T.bgSoft, color: T.primary }}>
                {["NH", "NK", "NS", "PTS", "R.Bygn", "NH", "NK", "NS", "PAS", "Rapor PAS"].map((h, i) => (
                  <th
                    key={h}
                    className="px-2 py-1.5 text-center font-extrabold border-b"
                    style={{
                      borderColor: T.border,
                      width: 62,
                      borderRight: i === 4 || i === 9 ? `1px solid ${T.border}` : undefined,
                      color: i === 4 || i === 9 ? "#15803d" : T.primary,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {santriList.map((s, idx) => {
                const r = getRingkasan(s.id, selectedMapel.std);
                const bg = idx % 2 === 0 ? "#ffffff" : T.rowAlt;
                const cell = "px-2 py-2 text-center border-b border-slate-100";
                return (
                  <tr key={s.id} style={{ background: bg }}>
                    <td className="px-3 py-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSantriId(s.id)}
                        className="font-extrabold text-left hover:underline"
                        style={{ color: T.primary }}
                        title="Lihat seluruh nilai santri ini"
                      >
                        {s.nama}
                      </button>
                      <div className="text-[10px] text-slate-400 font-semibold">NIS: {s.nis || "-"}</div>
                    </td>
                    <td className={cell}>{fmt(r?.pts.harian)}</td>
                    <td className={cell}>{fmt(r?.pts.kompetensi)}</td>
                    <td className={cell}>{fmt(r?.pts.sikap)}</td>
                    <td className={cell}>{fmt(r?.pts.ujian)}</td>
                    <td className={cell} style={{ borderRight: `1px solid ${T.border}` }}>
                      <AutoValue value={r?.raporBayanganPts} kkm={getMapelKkm(selectedMapel.nama)} />
                    </td>
                    <td className={cell}>{fmt(r?.pas.harian)}</td>
                    <td className={cell}>{fmt(r?.pas.kompetensi)}</td>
                    <td className={cell}>{fmt(r?.pas.sikap)}</td>
                    <td className={cell}>{fmt(r?.pas.ujian)}</td>
                    <td className={cell} style={{ borderRight: `1px solid ${T.border}` }}>
                      <AutoValue value={r?.raporPas} kkm={getMapelKkm(selectedMapel.nama)} />
                    </td>
                    <td className={cell}>
                      <AutoValue value={r?.raporAkhir} kkm={getMapelKkm(selectedMapel.nama)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="p-3 sm:p-5 md:p-6 lg:p-7 max-w-7xl mx-auto flex flex-col gap-5 pb-20 w-full">
      {/* HERO */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${T.gradient} rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-white shadow-lg`}>
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black m-0 flex items-center gap-3">
            <Users size={28} /> Hub Wali Kelas
          </h1>
          <p className="m-0 mt-1.5 opacity-90 text-xs sm:text-sm">
            {selectedKelas
              ? `Pantau nilai PTS & PAS, kesiapan input nilai guru, dan cetak rapor · ${selectedKelas.nama}`
              : "Pantau nilai PTS & PAS, kesiapan input nilai guru, dan cetak rapor"}
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-extrabold">
              {data?.isFullAccess ? <ShieldAlert size={12} /> : <UserCheck size={12} />}
              {data?.isFullAccess ? "Akses Penuh Semua Kelas" : "Hanya Kelas Binaan"}
            </span>
            {!data?.isFullAccess && data?.pegawaiNama && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-extrabold">
                Wali Kelas: {data.pegawaiNama}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/wali-kelas/sikap"
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2.5 text-[11px] font-extrabold text-white transition-colors"
          >
            <ClipboardCheck size={15} /> Input Sikap & Ekskul
          </Link>
          <Link
            href="/wali-kelas/rapor"
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2.5 text-[11px] font-extrabold text-white transition-colors"
          >
            <FileText size={15} /> Cetak Rapor
          </Link>
        </div>
      </div>

      <ModuleTabs
        tabs={[
          { label: "Nilai & Pantau Guru", href: "/wali-kelas", exact: true, icon: <BarChart3 size={16} /> },
          { label: "Sikap & Ekskul", href: "/wali-kelas/sikap", exact: true, icon: <ClipboardCheck size={16} /> },
          { label: "Cetak Rapor", href: "/wali-kelas/rapor", exact: true, icon: <FileText size={16} /> },
          { label: "Rekap Nilai", href: "/nilai/rekap", exact: true, icon: <BarChart3 size={16} /> },
        ]}
      />

      {error && (
        <div className="rounded-2xl border px-4 py-3 text-xs font-bold flex items-center gap-2 bg-rose-50 border-rose-200 text-rose-800">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-3xl border bg-white p-12 flex items-center justify-center gap-2 text-sm text-slate-500" style={{ borderColor: T.border }}>
          <Loader2 size={20} className="animate-spin" /> Memuat Hub Wali Kelas...
        </div>
      ) : !data ? null : kelasList.length === 0 ? (
        <div className="rounded-3xl border bg-white p-10 text-center" style={{ borderColor: T.border }}>
          <ShieldAlert size={40} className="mx-auto mb-3 text-rose-500" />
          <h3 className="font-black text-slate-800 m-0 mb-1">Belum Ada Kelas Binaan</h3>
          <p className="text-xs text-slate-500 m-0">
            {data.message || "Akun Anda belum ditautkan sebagai wali kelas pada kelas mana pun. Hubungi Admin/Kurikulum."}
          </p>
        </div>
      ) : (
        <>
          {/* FILTER */}
          <div className="rounded-3xl border bg-white p-4 sm:p-5 shadow-sm" style={{ borderColor: T.border }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Kelas
                </label>
                <select
                  value={kelasId}
                  onChange={(e) => {
                    setKelasId(e.target.value);
                    resetPilihan();
                  }}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                  style={{ borderColor: T.border, background: T.bgSoft }}
                >
                  {kelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Santri
                </label>
                <div className="flex gap-1.5">
                  <div className="relative w-1/3 min-w-[70px]">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchSantri}
                      onChange={(e) => setSearchSantri(e.target.value)}
                      placeholder="Cari"
                      className="w-full rounded-xl border pl-7 pr-2 py-2.5 text-xs font-semibold text-slate-800 outline-none"
                      style={{ borderColor: T.border, background: T.bgSoft }}
                    />
                  </div>
                  <select
                    value={santriId}
                    onChange={(e) => setSantriId(e.target.value)}
                    className="w-2/3 rounded-xl border px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                    style={{ borderColor: T.border, background: T.bgSoft }}
                  >
                    <option value="">Semua Santri</option>
                    {filteredSantriOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Mata Pelajaran
                </label>
                <select
                  value={mapelStd}
                  onChange={(e) => setMapelStd(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                  style={{ borderColor: T.border, background: T.bgSoft }}
                >
                  <option value="">Semua Mapel</option>
                  {mapelList.map((m) => (
                    <option key={m.std} value={m.std}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                  style={{ borderColor: T.border, background: T.bgSoft }}
                >
                  {SEMESTER_LIST.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Tahun Ajaran
                </label>
                <select
                  value={tahunAjaran}
                  onChange={(e) => setTahunAjaran(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                  style={{ borderColor: T.border, background: T.bgSoft }}
                >
                  {TAHUN_AJARAN_LIST.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="mt-3 rounded-xl px-3.5 py-2.5 text-[11px] font-semibold flex items-start gap-2"
              style={{ background: T.bgSoft, border: `1px solid ${T.border}`, color: "#57534e" }}
            >
              <Lightbulb size={14} style={{ color: T.accentDark, flexShrink: 0, marginTop: 1 }} />
              <span>
                Pilih <b>santri saja</b> → tampil seluruh mapel & seluruh nilainya. Pilih <b>santri + mapel</b> → tampil
                rincian nilai mapel tersebut untuk santri itu. Pilih <b>mapel saja</b> → tampil nilai mapel itu untuk
                seluruh santri di kelas.
              </span>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={resetPilihan}
                className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                style={{ color: T.primary }}
              >
                <Filter size={12} /> Reset pilihan santri & mapel
              </button>
            </div>
          </div>

          {/* SUMMARY KARTU GURU */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: T.border }}>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <BookOpen size={14} style={{ color: T.primary }} /> Total Mapel
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900">{ringkasanGuru.totalMapel}</div>
              <div className="text-[11px] text-slate-400 font-semibold">di kelas {selectedKelas?.nama || "-"}</div>
            </div>
            <div className="rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: T.border }}>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <AlertCircle size={14} className="text-rose-600" /> Belum Input PTS
              </div>
              <div className="mt-1 text-2xl font-black text-rose-700">{ringkasanGuru.belumInputPts}</div>
              <div className="text-[11px] text-slate-400 font-semibold">guru mapel belum mengisi PTS</div>
            </div>
            <div className="rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: T.border }}>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <AlertCircle size={14} className="text-amber-600" /> Belum Input PAS
              </div>
              <div className="mt-1 text-2xl font-black text-amber-700">{ringkasanGuru.belumInputPas}</div>
              <div className="text-[11px] text-slate-400 font-semibold">guru mapel belum mengisi PAS</div>
            </div>
            <div className="rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: T.border }}>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <ClipboardList size={14} style={{ color: T.primary }} /> Belum Lengkap
              </div>
              <div className="mt-1 text-2xl font-black" style={{ color: T.primary }}>{ringkasanGuru.belumLengkap}</div>
              <div className="text-[11px] text-slate-400 font-semibold">mapel dengan PTS/PAS belum lengkap</div>
            </div>
          </div>

          {/* TAMPILAN UTAMA */}
          {loading ? (
            <div className="rounded-3xl border bg-white p-10 flex items-center justify-center gap-2 text-xs text-slate-500" style={{ borderColor: T.border }}>
              <Loader2 size={18} className="animate-spin" /> Memuat data nilai...
            </div>
          ) : santriId ? (
            renderTabelSantri()
          ) : mapelStd ? (
            renderLegerMapel()
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div
                className="lg:col-span-1 rounded-3xl border p-5 flex flex-col items-start gap-2"
                style={{ borderColor: T.border, background: T.bgSoft }}
              >
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center"
                  style={{ background: "white", color: T.primary, border: `1px solid ${T.border}` }}
                >
                  <Filter size={18} />
                </div>
                <h3 className="font-black text-slate-900 m-0 text-sm">Pilih Tampilan Nilai</h3>
                <p className="text-[11px] text-slate-600 leading-relaxed m-0">
                  Pilih <b>santri</b> untuk melihat seluruh nilainya, atau pilih <b>mapel</b> untuk melihat nilai mapel
                  tersebut pada seluruh santri. Atau klik nama santri pada daftar di samping.
                </p>
              </div>
              <div className="lg:col-span-2 rounded-3xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: T.border }}>
                <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: T.border }}>
                  <h3 className="text-sm font-black text-slate-900 m-0">Daftar Santri Kelas {selectedKelas?.nama || "-"}</h3>
                  <span className="rounded-lg px-2 py-1 text-[11px] font-extrabold" style={{ background: T.bgSoft, color: T.primary }}>
                    {santriList.length} Santri
                  </span>
                </div>
                <div className="max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left">Santri</th>
                        <th className="px-3 py-2 text-center">Rapor Akhir</th>
                        <th className="px-3 py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {santriList.map((s) => {
                        const mapelTerisi = mapelList
                          .map((m) => getRingkasan(s.id, m.std))
                          .filter((r) => r?.hasAny && r.raporAkhir !== null);
                        const avg =
                          mapelTerisi.length > 0
                            ? mapelTerisi.reduce((acc, r) => acc + (r?.raporAkhir || 0), 0) / mapelTerisi.length
                            : null;
                        return (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <div className="font-extrabold text-slate-800">{s.nama}</div>
                              <div className="text-[10px] text-slate-400 font-semibold">NIS: {s.nis || "-"}</div>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <AutoValue value={avg} />
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSantriId(s.id)}
                                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold"
                                  style={{ background: T.headerSoft, color: T.primary, border: `1px solid ${T.border}` }}
                                >
                                  Lihat Nilai <ChevronRight size={12} />
                                </button>
                                <a
                                  href={raporUrl(s.id, "pts")}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center rounded-lg px-2 py-1.5 text-[10px] font-extrabold"
                                  style={{ background: T.headerSoft, color: T.primary, border: `1px solid ${T.border}` }}
                                  title="Rapor Bayangan (PTS)"
                                >
                                  PTS
                                </a>
                                <a
                                  href={raporUrl(s.id, "pas")}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center rounded-lg px-2 py-1.5 text-[10px] font-extrabold"
                                  style={{ background: T.primary, color: "white" }}
                                  title="Rapor Asli (PAS)"
                                >
                                  PAS
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* KESIAPAN INPUT NILAI GURU */}
          <div className="rounded-3xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: T.border }}>
            <div
              className="p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={{ borderColor: T.border, background: T.bgSoft }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ background: "white", color: T.primary, border: `1px solid ${T.border}` }}
                >
                  <ClipboardList size={18} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 m-0">
                    Kesiapan Input Nilai Guru Mapel
                  </h3>
                  <p className="text-[11px] text-slate-500 m-0 mt-0.5">
                    Cek guru mapel mana saja yang sudah / belum menginput nilai PTS dan PAS.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                Semester {semester} · {tahunAjaran}
              </span>
            </div>

            {guruStatus.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Belum ada mata pelajaran di kelas ini.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs" style={{ minWidth: 820 }}>
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5 text-center w-10">No</th>
                      <th className="px-3 py-2.5 text-left">Mapel</th>
                      <th className="px-3 py-2.5 text-left">Guru Pengampu</th>
                      <th className="px-3 py-2.5 text-center">Status PTS</th>
                      <th className="px-3 py-2.5 text-center">Status PAS</th>
                      <th className="px-3 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {guruStatus.map((g, idx) => (
                      <tr key={g.mapel} className="hover:bg-slate-50/70 align-top">
                        <td className="px-3 py-3 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-3 font-extrabold text-slate-800">{g.mapel}</td>
                        <td className="px-3 py-3 font-semibold text-slate-600">{g.guru_nama}</td>
                        <td className="px-3 py-3 text-center">
                          <StatusBadge status={g.pts.status} terisi={g.pts.terisi} total={g.pts.total} />
                          {g.pts.belumLengkap.length > 0 && (
                            <div className="mt-1 text-[10px] text-slate-400 max-w-[180px] mx-auto truncate" title={g.pts.belumLengkap.join(", ")}>
                              Belum lengkap: {g.pts.belumLengkap.join(", ")}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusBadge status={g.pas.status} terisi={g.pas.terisi} total={g.pas.total} />
                          {g.pas.belumLengkap.length > 0 && (
                            <div className="mt-1 text-[10px] text-slate-400 max-w-[180px] mx-auto truncate" title={g.pas.belumLengkap.join(", ")}>
                              Belum lengkap: {g.pas.belumLengkap.join(", ")}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSantriId("");
                              setMapelStd(g.mapel);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold"
                            style={{ background: T.headerSoft, color: T.primary, border: `1px solid ${T.border}` }}
                          >
                            Lihat Nilai <ChevronRight size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1 px-1">
            <span><b>Rapor Bayangan PTS</b> = 30% NH (Harian) + 20% NK (Kompetensi) + 10% NS (Sikap) + 40% PTS</span>
            <span><b>Rapor PAS</b> = 30% NH (Harian) + 20% NK (Kompetensi) + 10% NS (Sikap) + 40% PAS</span>
            <span><b>Rapor Akhir</b> = 40% Rapor Bayangan PTS + 60% Rapor PAS</span>
          </div>
        </>
      )}
    </div>
  );
}


