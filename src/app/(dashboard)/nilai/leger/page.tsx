"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  Search,
  ShieldAlert,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import ModuleTabs from "@/components/ModuleTabs";
import { getOfficialNis } from "@/lib/officialSantri";
import { getStandardMapelName } from "@/lib/mapel";
import { sortKelas } from "@/lib/kelas";
import { bulatkanNilaiRapor, ringkasNilaiMapel } from "@/lib/nilaiAkhir";
import { getMapelKkm } from "@/lib/kkm";

interface Kelas {
  id: string;
  nama: string;
  jenjang?: string | null;
}

interface MapelItem {
  id: string;
  nama: string;
}

interface Santri {
  id: string;
  nama_lengkap: string;
  nis?: string | null;
}

interface NilaiEntry {
  id: string;
  santri: { id: string; nama_lengkap: string; nis?: string | null };
  mapel: { id: string; nama: string };
  nilai: number;
  jenis: string;
  semester: string;
  tahun_ajaran: string;
}

interface MasterData {
  kelas: Kelas[];
  mapel: Record<string, MapelItem[]>;
  asatidzmMapel: { id: string; pegawai_id: string; mapel_id: string; kelas_id: string }[];
}

interface ProfileData {
  user?: { id?: string; role?: string | null; nama?: string | null };
  pegawai?: { id?: string; nama_lengkap?: string; mata_pelajaran?: string | null };
}

const SEMESTER_LIST = ["Ganjil", "Genap"];
const TAHUN_AJARAN_LIST = ["2026/2027", "2027/2028"];
const PRIVILEGED_ROLES = [
  "admin_super",
  "super_admin",
  "mudir",
  "kepala_sekolah",
  "kadiv_kurikulum",
  "kepala_kurikulum",
  "admin_rapor",
];

type Tier = "atas" | "pas" | "bawah" | "kosong";

const TIER_STYLE: Record<Tier, { color: string; bg: string; border: string; label: string }> = {
  atas: { color: "#15803d", bg: "#dcfce7", border: "#86efac", label: "Di Atas KKM" },
  pas: { color: "#b45309", bg: "#fef3c7", border: "#fcd34d", label: "Pas KKM" },
  bawah: { color: "#b91c1c", bg: "#fee2e2", border: "#fca5a5", label: "Di Bawah KKM" },
  kosong: { color: "#64748b", bg: "#f8fafc", border: "#e2e8f0", label: "Belum Ada Nilai" },
};

const fmtKomponen = (n: number | null | undefined) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "-";
  const num = Number(n);
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
};

const fmtRapor = (n: number | null | undefined) => {
  const bulat = bulatkanNilaiRapor(n);
  return bulat === null ? "-" : String(bulat);
};

const tierOf = (n: number | null | undefined, kkm: number): Tier => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "kosong";
  const num = Number(n);
  if (num > kkm) return "atas";
  if (Math.abs(num - kkm) < 0.01) return "pas";
  return "bawah";
};

const ScoreCell = ({
  value,
  kkm,
  rounded = false,
}: {
  value: number | null | undefined;
  kkm: number;
  rounded?: boolean;
}) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return <span style={{ color: "#cbd5e1", fontSize: 12 }}>—</span>;
  }
  const num = rounded ? bulatkanNilaiRapor(value) : Number(value);
  if (num === null) return <span style={{ color: "#cbd5e1", fontSize: 12 }}>—</span>;
  const tier = tierOf(num, kkm);
  const style = TIER_STYLE[tier];
  return (
    <span
      style={{
        display: "inline-block",
        minWidth: 42,
        padding: "4px 8px",
        borderRadius: 8,
        fontWeight: 800,
        fontSize: 12,
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      {rounded ? fmtRapor(num) : fmtKomponen(num)}
    </span>
  );
};

const StatusBadge = ({ value, kkm }: { value: number | null | undefined; kkm: number }) => {
  const tier = tierOf(value, kkm);
  const style = TIER_STYLE[tier];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "4px 9px",
        borderRadius: 999,
        fontWeight: 800,
        fontSize: 11,
        whiteSpace: "nowrap",
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      {style.label}
    </span>
  );
};

export default function LegerNilaiMapelPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [master, setMaster] = useState<MasterData | null>(null);
  const [waliKelasIds, setWaliKelasIds] = useState<Set<string>>(new Set());
  const [loadingMaster, setLoadingMaster] = useState(true);
  const [masterError, setMasterError] = useState<string | null>(null);

  const [kelasId, setKelasId] = useState("");
  const [mapelStd, setMapelStd] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rank" | "nama" | "nis">("rank");

  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [nilaiData, setNilaiData] = useState<NilaiEntry[]>([]);
  const [loadingSantri, setLoadingSantri] = useState(false);
  const [loadingNilai, setLoadingNilai] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingMaster(true);
    setMasterError(null);
    Promise.all([
      fetch("/api/profile").then((r) => r.json()).catch(() => ({})),
      fetch("/api/master").then((r) => r.json()).catch(() => ({})),
    ])
      .then(async ([profileRes, masterRes]) => {
        if (cancelled) return;
        const p = (profileRes || {}) as ProfileData;
        const m = (masterRes || {}) as MasterData;
        if (!Array.isArray(m.kelas)) {
          setMasterError("Gagal memuat data master kelas dan mata pelajaran.");
          return;
        }
        setProfile(p);
        setMaster(m);
        const roleStr = (p.user?.role || "").toLowerCase();
        const isPrivileged = PRIVILEGED_ROLES.some((r) => roleStr.includes(r));
        if (!isPrivileged && roleStr.includes("wali_kelas")) {
          try {
            const res = await fetch("/api/wali-kelas/kelas");
            if (res.ok) {
              const json = await res.json();
              if (!cancelled && Array.isArray(json.kelas)) {
                setWaliKelasIds(new Set(json.kelas.map((k: { id: string }) => k.id)));
              }
            }
          } catch {
            // abaikan
          }
        }
      })
      .catch(() => {
        if (!cancelled) setMasterError("Gagal memuat data master kelas dan mata pelajaran.");
      })
      .finally(() => {
        if (!cancelled) setLoadingMaster(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roleStr = (profile?.user?.role || "").toLowerCase();
  const isPrivileged = PRIVILEGED_ROLES.some((r) => roleStr.includes(r));
  const pegawaiId = profile?.pegawai?.id || "";
  const pegawaiMapelStr = (profile?.pegawai?.mata_pelajaran || "").toLowerCase();

  const filteredKelasList = useMemo(() => {
    const all = sortKelas(master?.kelas || []);
    if (isPrivileged || !pegawaiId) return all;
    const allowed = new Set<string>();
    for (const am of master?.asatidzmMapel || []) {
      if (am.pegawai_id === pegawaiId) allowed.add(am.kelas_id);
    }
    for (const id of waliKelasIds) allowed.add(id);
    if (allowed.size === 0) return all;
    return all.filter((k) => allowed.has(k.id));
  }, [master, isPrivileged, pegawaiId, waliKelasIds]);

  useEffect(() => {
    if (filteredKelasList.length > 0 && !filteredKelasList.some((k) => k.id === kelasId)) {
      setKelasId(filteredKelasList[0].id);
    } else if (filteredKelasList.length === 0) {
      setKelasId("");
    }
  }, [filteredKelasList, kelasId]);

  const isAllowedMapel = useCallback(
    (m: MapelItem) => {
      if (isPrivileged || !pegawaiId) return true;
      const assigned = (master?.asatidzmMapel || []).filter(
        (am) => am.pegawai_id === pegawaiId && am.kelas_id === kelasId,
      );
      if (assigned.length > 0) return assigned.some((am) => am.mapel_id === m.id);
      if (pegawaiMapelStr) {
        const low = m.nama.toLowerCase();
        return (
          pegawaiMapelStr.includes(low) ||
          low.split(" ").some((w) => w.length >= 4 && pegawaiMapelStr.includes(w))
        );
      }
      return true;
    },
    [isPrivileged, pegawaiId, master, kelasId, pegawaiMapelStr],
  );

  const displayMapelList = useMemo(() => {
    const seen = new Map<string, MapelItem>();
    for (const m of master?.mapel?.[kelasId] || []) {
      if (!isAllowedMapel(m)) continue;
      const std = getStandardMapelName(m.nama);
      if (!seen.has(std)) seen.set(std, { id: m.id, nama: std });
    }
    for (const n of nilaiData) {
      if (!n.mapel?.nama) continue;
      if (!isAllowedMapel({ id: n.mapel.id, nama: n.mapel.nama })) continue;
      const std = getStandardMapelName(n.mapel.nama);
      if (!seen.has(std)) seen.set(std, { id: n.mapel.id, nama: std });
    }
    return Array.from(seen.values()).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [master, kelasId, nilaiData, isAllowedMapel]);

  useEffect(() => {
    if (displayMapelList.length === 0) {
      if (mapelStd) setMapelStd("");
      return;
    }
    if (!displayMapelList.some((m) => m.nama === mapelStd)) {
      setMapelStd(displayMapelList[0].nama);
    }
  }, [displayMapelList, mapelStd]);

  useEffect(() => {
    if (!kelasId) {
      setSantriList([]);
      return;
    }
    let cancelled = false;
    setLoadingSantri(true);
    fetch(`/api/master/santri?kelas_id=${encodeURIComponent(kelasId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setSantriList(d.santri || d.data || []);
      })
      .catch(() => {
        if (!cancelled) setSantriList([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSantri(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kelasId]);

  useEffect(() => {
    if (!kelasId) {
      setNilaiData([]);
      return;
    }
    let cancelled = false;
    setLoadingNilai(true);
    setError(null);
    fetch(
      `/api/nilai?kelas_id=${encodeURIComponent(kelasId)}&semester=${encodeURIComponent(
        semester,
      )}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`,
    )
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setNilaiData(d.nilai || []);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Gagal memuat data nilai kelas.");
          setNilaiData([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingNilai(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kelasId, semester, tahunAjaran]);

  const selectedKelas = useMemo(
    () => filteredKelasList.find((k) => k.id === kelasId) || null,
    [filteredKelasList, kelasId],
  );
  const selectedMapel = useMemo(
    () => displayMapelList.find((m) => m.nama === mapelStd) || null,
    [displayMapelList, mapelStd],
  );
  const kkm = useMemo(
    () => (selectedMapel ? getMapelKkm(selectedMapel.nama) : 85),
    [selectedMapel],
  );

  const allSantri = useMemo(() => {
    const map = new Map<string, Santri>();
    for (const s of santriList) map.set(s.id, s);
    for (const n of nilaiData) {
      if (n.santri && !map.has(n.santri.id)) {
        map.set(n.santri.id, {
          id: n.santri.id,
          nama_lengkap: n.santri.nama_lengkap,
          nis: n.santri.nis,
        });
      }
    }
    return Array.from(map.values());
  }, [santriList, nilaiData]);

  const rows = useMemo(() => {
    if (!selectedMapel) return [];
    const targetStd = selectedMapel.nama;
    const grouped = new Map<string, NilaiEntry[]>();
    for (const n of nilaiData) {
      if (getStandardMapelName(n.mapel?.nama || "") !== targetStd) continue;
      const list = grouped.get(n.santri.id) || [];
      list.push(n);
      grouped.set(n.santri.id, list);
    }

    const base = allSantri.map((s) => {
      const vals = grouped.get(s.id) || [];
      const ringkas =
        vals.length > 0
          ? ringkasNilaiMapel(vals.map((v) => ({ jenis: v.jenis, nilai: v.nilai })))
          : null;
      const raporBayangan = ringkas ? bulatkanNilaiRapor(ringkas.raporBayanganPts) : null;
      const raporPas = ringkas ? bulatkanNilaiRapor(ringkas.raporPas) : null;
      const raporAkhir = ringkas ? bulatkanNilaiRapor(ringkas.raporAkhir) : null;
      return {
        id: s.id,
        nama: s.nama_lengkap,
        nis: getOfficialNis(s.nama_lengkap) || s.nis || "-",
        pts: ringkas?.pts ?? null,
        pas: ringkas?.pas ?? null,
        raporBayangan,
        raporPas,
        raporAkhir,
        rawAkhir: ringkas?.raporAkhir ?? null,
        rank: null as number | null,
      };
    });

    const withNilai = base
      .filter((r) => r.raporAkhir !== null)
      .sort(
        (a, b) =>
          (b.raporAkhir ?? 0) - (a.raporAkhir ?? 0) ||
          (b.rawAkhir ?? 0) - (a.rawAkhir ?? 0) ||
          a.nama.localeCompare(b.nama, "id"),
      );

    let lastScore: number | null = null;
    let lastRank = 0;
    withNilai.forEach((r, idx) => {
      if (r.raporAkhir !== lastScore) {
        lastScore = r.raporAkhir;
        lastRank = idx + 1;
      }
      r.rank = lastRank;
    });

    const tanpaNilai = base
      .filter((r) => r.raporAkhir === null)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));

    return [...withNilai, ...tanpaNilai];
  }, [allSantri, nilaiData, selectedMapel]);

  const visibleRows = useMemo(() => {
    let list = rows;
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.nama.toLowerCase().includes(q) || String(r.nis).toLowerCase().includes(q),
      );
    }
    if (sortBy === "nama") {
      return [...list].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
    }
    if (sortBy === "nis") {
      return [...list].sort((a, b) =>
        String(a.nis).localeCompare(String(b.nis), "id", { numeric: true }),
      );
    }
    return [...list].sort(
      (a, b) => (a.rank ?? 9999) - (b.rank ?? 9999) || a.nama.localeCompare(b.nama, "id"),
    );
  }, [rows, search, sortBy]);

  const summary = useMemo(() => {
    const bernilai = rows.filter((r) => r.raporAkhir !== null);
    const atas = bernilai.filter((r) => tierOf(r.raporAkhir, kkm) === "atas").length;
    const pas = bernilai.filter((r) => tierOf(r.raporAkhir, kkm) === "pas").length;
    const bawah = bernilai.filter((r) => tierOf(r.raporAkhir, kkm) === "bawah").length;
    const avg =
      bernilai.length > 0
        ? bernilai.reduce((acc, r) => acc + (r.raporAkhir || 0), 0) / bernilai.length
        : null;
    const highest = bernilai.length > 0 ? Math.max(...bernilai.map((r) => r.raporAkhir || 0)) : null;
    const lowest = bernilai.length > 0 ? Math.min(...bernilai.map((r) => r.raporAkhir || 0)) : null;
    const pasBawah = rows.filter(
      (r) =>
        r.pas?.ujian !== null &&
        r.pas?.ujian !== undefined &&
        Number(r.pas.ujian) < kkm,
    ).length;
    return {
      total: rows.length,
      sudahNilai: bernilai.length,
      atas,
      pas,
      bawah,
      pasBawah,
      kosong: rows.length - bernilai.length,
      avg,
      highest,
      lowest,
    };
  }, [rows, kkm]);

  const handleDownload = async () => {
    if (!selectedMapel || !selectedKelas) return;
    const XLSX = await import("xlsx");
    const title = `LEGER NILAI ${selectedMapel.nama.toUpperCase()} - KELAS ${selectedKelas.nama.toUpperCase()}`;
    const info = `Semester ${semester} · Tahun Ajaran ${tahunAjaran} · KKM ${kkm} (${
      kkm === 85 ? "Diniyah" : "Umum"
    })`;
    const header = [
      "Peringkat",
      "NIS",
      "Nama Santri",
      "NH PTS",
      "NK PTS",
      "NS PTS",
      "PTS",
      "Rapor Bayangan",
      "NH PAS",
      "NK PAS",
      "NS PAS",
      "PAS",
      "Rapor PAS",
      "Rapor Akhir",
      "KKM",
      "Status",
    ];
    const dataRows = rows.map((r) => [
      r.rank ?? "-",
      r.nis,
      r.nama,
      r.pts?.harian ?? "",
      r.pts?.kompetensi ?? "",
      r.pts?.sikap ?? "",
      r.pts?.ujian ?? "",
      r.raporBayangan ?? "",
      r.pas?.harian ?? "",
      r.pas?.kompetensi ?? "",
      r.pas?.sikap ?? "",
      r.pas?.ujian ?? "",
      r.raporPas ?? "",
      r.raporAkhir ?? "",
      kkm,
      TIER_STYLE[tierOf(r.raporAkhir, kkm)].label,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([[title], [info], [], header, ...dataRows]);
    ws["!cols"] = [
      { wch: 10 },
      { wch: 14 },
      { wch: 28 },
      { wch: 9 },
      { wch: 9 },
      { wch: 9 },
      { wch: 9 },
      { wch: 14 },
      { wch: 9 },
      { wch: 9 },
      { wch: 9 },
      { wch: 9 },
      { wch: 11 },
      { wch: 12 },
      { wch: 7 },
      { wch: 16 },
    ];

    const summaryRows = [
      ["RINGKASAN LEGER NILAI"],
      ["Mapel", selectedMapel.nama],
      ["Kelas", selectedKelas.nama],
      ["Semester", semester],
      ["Tahun Ajaran", tahunAjaran],
      ["KKM", kkm],
      [],
      ["Total Santri", summary.total],
      ["Sudah Ada Nilai", summary.sudahNilai],
      ["Di Atas KKM", summary.atas],
      ["Pas KKM", summary.pas],
      ["Di Bawah KKM", summary.bawah],
      ["PAS di Bawah KKM", summary.pasBawah],
      ["Belum Ada Nilai", summary.kosong],
      ["Rata-rata", summary.avg !== null ? Number(summary.avg.toFixed(1)) : ""],
      ["Nilai Tertinggi", summary.highest ?? ""],
      ["Nilai Terendah", summary.lowest ?? ""],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary["!cols"] = [{ wch: 22 }, { wch: 26 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leger Nilai");
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");
    const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_");
    XLSX.writeFile(
      wb,
      `Leger_Nilai_${safe(selectedMapel.nama)}_${safe(selectedKelas.nama)}_${safe(semester)}_${safe(
        tahunAjaran,
      )}.xlsx`,
    );
  };

  const loadingData = loadingSantri || loadingNilai;

  return (
    <div className="page-container">
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 24,
          padding: "clamp(18px, 4vw, 28px)",
          background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)",
          color: "white",
          boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
        }}
      >
        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.25)",
              padding: "5px 12px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            <FileSpreadsheet size={13} /> Leger Nilai Mapel
          </div>
          <h1 style={{ margin: "10px 0 0", fontSize: "clamp(20px, 4vw, 30px)", fontWeight: 900 }}>
            Nilai Lengkap per Mata Pelajaran
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.9, lineHeight: 1.5 }}>
            Lihat seluruh nilai santri di satu mapel, urutan peringkat dari tertinggi sampai
            terendah, status KKM berwarna, dan unduh sebagai file Excel.
          </p>
        </div>
      </div>

      <ModuleTabs
        tabs={[
          { label: "Input Nilai", href: "/nilai", exact: true, icon: <BookOpen size={16} /> },
          { label: "Laporan Nilai", href: "/nilai/rekap", exact: true, icon: <BarChart3 size={16} /> },
          {
            label: "Leger Mapel",
            href: "/nilai/leger",
            exact: true,
            icon: <FileSpreadsheet size={16} />,
          },
        ]}
      />

      {loadingMaster ? (
        <div
          style={{
            background: "white",
            borderRadius: 20,
            border: "1px solid var(--border)",
            padding: 48,
            textAlign: "center",
            color: "var(--text-muted)",
          }}
        >
          <Loader2 size={30} className="animate-spin" style={{ margin: "0 auto 12px" }} />
          Memuat data kelas dan mata pelajaran...
        </div>
      ) : masterError ? (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            borderRadius: 20,
            padding: "18px 22px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          <AlertCircle size={18} /> {masterError}
        </div>
      ) : (
        <>
          <div
            style={{
              background: "white",
              borderRadius: 20,
              padding: "clamp(16px, 3.5vw, 24px)",
              border: "1px solid var(--border)",
              boxShadow: "0 2px 12px rgba(0,0,0,0.03)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 800, color: "var(--primary)" }}>
                Filter Leger Nilai
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "var(--primary-surface)",
                  color: "var(--primary)",
                  padding: "4px 12px",
                  borderRadius: 999,
                  border: "1px solid var(--border)",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {isPrivileged ? <ShieldAlert size={14} /> : <UserCheck size={14} />}
                {isPrivileged ? "Akses Semua Kelas" : "Sesuai Kelas/Mapel Anda"}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1.5 min-w-0">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Kelas
                </label>
                <select
                  value={kelasId}
                  onChange={(e) => setKelasId(e.target.value)}
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--primary-surface)",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                    width: "100%",
                  }}
                >
                  <option value="">— Pilih Kelas —</option>
                  {filteredKelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Mata Pelajaran
                </label>
                <select
                  value={mapelStd}
                  onChange={(e) => setMapelStd(e.target.value)}
                  disabled={!kelasId}
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--primary-surface)",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                    width: "100%",
                  }}
                >
                  <option value="">— Pilih Mapel —</option>
                  {displayMapelList.map((m) => (
                    <option key={m.id} value={m.nama}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--primary-surface)",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                    width: "100%",
                  }}
                >
                  {SEMESTER_LIST.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Tahun Ajaran
                </label>
                <select
                  value={tahunAjaran}
                  onChange={(e) => setTahunAjaran(e.target.value)}
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--primary-surface)",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                    width: "100%",
                  }}
                >
                  {TAHUN_AJARAN_LIST.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Cari Santri
                </label>
                <div style={{ position: "relative" }}>
                  <Search
                    size={15}
                    style={{
                      position: "absolute",
                      left: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--text-muted)",
                    }}
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nama atau NIS santri"
                    style={{
                      width: "100%",
                      padding: "11px 14px 11px 36px",
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "var(--primary-surface)",
                      fontSize: 14,
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
                  Urutkan Tampilan
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "rank" | "nama" | "nis")}
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--primary-surface)",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                  }}
                >
                  <option value="rank">Peringkat (Tertinggi → Terendah)</option>
                  <option value="nama">Nama Santri (A-Z)</option>
                  <option value="nis">NIS</option>
                </select>
              </div>
            </div>
          </div>

          {!selectedKelas || !selectedMapel ? (
            <div
              style={{
                background: "white",
                borderRadius: 20,
                border: "1px dashed var(--border)",
                padding: 48,
                textAlign: "center",
                color: "var(--text-muted)",
              }}
            >
              <Filter size={38} style={{ margin: "0 auto 10px", opacity: 0.4 }} />
              <p style={{ margin: 0, fontWeight: 700, color: "var(--text-main)" }}>
                Pilih kelas dan mata pelajaran untuk melihat leger nilai.
              </p>
            </div>
          ) : (
            <>
              <div
                style={{
                  background: "white",
                  borderRadius: 20,
                  border: "1px solid var(--border)",
                  padding: "16px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: "var(--primary)" }}>
                    {selectedMapel.nama} · Kelas {selectedKelas.nama}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                    Semester {semester} · Tahun Ajaran {tahunAjaran} · KKM {kkm} (
                    {kkm === 85 ? "Diniyah" : "Umum"})
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                    PAS di bawah KKM:{" "}
                    <b style={{ color: summary.pasBawah > 0 ? "#b91c1c" : "#15803d" }}>
                      {summary.pasBawah} santri
                    </b>{" "}
                    · Rapor akhir di bawah KKM:{" "}
                    <b style={{ color: summary.bawah > 0 ? "#b91c1c" : "#15803d" }}>
                      {summary.bawah} santri
                    </b>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <Link
                    href="/nilai/rekap"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "9px 14px",
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      color: "var(--primary)",
                      textDecoration: "none",
                      fontSize: 12,
                      fontWeight: 800,
                      background: "white",
                    }}
                  >
                    <ArrowLeft size={14} /> Kembali ke Rekap
                  </Link>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={rows.length === 0 || loadingData}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "10px 16px",
                      borderRadius: 10,
                      border: "none",
                      background:
                        rows.length === 0 || loadingData ? "#cbd5e1" : "var(--primary)",
                      color: "white",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: rows.length === 0 || loadingData ? "not-allowed" : "pointer",
                      boxShadow: "0 3px 10px rgba(0,0,0,0.12)",
                    }}
                  >
                    <Download size={15} /> Unduh Excel (.xlsx)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div
                  style={{
                    background: "white",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                    Total Santri
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "var(--text-main)" }}>
                    {summary.total}
                  </div>
                </div>
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>
                    Di Atas KKM
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#15803d" }}>
                    {summary.atas}
                  </div>
                </div>
                <div
                  style={{
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#92400e", fontWeight: 700 }}>
                    Pas KKM
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#b45309" }}>
                    {summary.pas}
                  </div>
                </div>
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#991b1b", fontWeight: 700 }}>
                    Di Bawah KKM
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#b91c1c" }}>
                    {summary.bawah}
                  </div>
                </div>
                <div
                  style={{
                    background: "white",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                    Belum Ada Nilai
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "var(--text-main)" }}>
                    {summary.kosong}
                  </div>
                </div>
                <div
                  style={{
                    background: "white",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                    Rata-rata
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "var(--primary)" }}>
                    {summary.avg !== null ? summary.avg.toFixed(1) : "-"}
                  </div>
                </div>
                <div
                  style={{
                    background: "white",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                    Tertinggi / Terendah
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "var(--text-main)" }}>
                    {summary.highest ?? "-"} / {summary.lowest ?? "-"}
                  </div>
                </div>
              </div>

              {error && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#991b1b",
                    borderRadius: 14,
                    padding: "12px 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <div
                style={{
                  background: "white",
                  borderRadius: 20,
                  border: "1px solid var(--border)",
                  overflow: "hidden",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.03)",
                }}
              >
                <div
                  className="sm:hidden"
                  style={{
                    background: "#fffbeb",
                    borderBottom: "1px solid #fde68a",
                    color: "#92400e",
                    padding: "10px 14px",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Geser tabel ke kanan untuk melihat seluruh komponen nilai.
                </div>

                {loadingData ? (
                  <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
                    <Loader2
                      size={30}
                      className="animate-spin"
                      style={{ margin: "0 auto 10px", color: "var(--primary)" }}
                    />
                    Memuat nilai santri...
                  </div>
                ) : rows.length === 0 ? (
                  <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
                    <Users size={36} style={{ margin: "0 auto 10px", opacity: 0.35 }} />
                    <p style={{ margin: 0, fontWeight: 700, color: "var(--text-main)" }}>
                      Belum ada data santri/nilai untuk mapel ini.
                    </p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        minWidth: 1420,
                        borderCollapse: "collapse",
                        fontSize: 12,
                      }}
                    >
                      <thead>
                        <tr style={{ background: "var(--primary-surface)", color: "var(--primary)" }}>
                          <th rowSpan={2} style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>
                            Peringkat
                          </th>
                          <th rowSpan={2} style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>
                            NIS
                          </th>
                          <th
                            rowSpan={2}
                            style={{
                              padding: "10px 12px",
                              textAlign: "left",
                              borderBottom: "1px solid var(--border)",
                              minWidth: 170,
                            }}
                          >
                            Nama Santri
                          </th>
                          <th
                            colSpan={5}
                            style={{
                              padding: "10px 8px",
                              textAlign: "center",
                              borderBottom: "1px solid var(--border)",
                              borderLeft: "1px solid var(--border)",
                              fontWeight: 900,
                            }}
                          >
                            PTS · Rapor Bayangan
                          </th>
                          <th
                            colSpan={5}
                            style={{
                              padding: "10px 8px",
                              textAlign: "center",
                              borderBottom: "1px solid var(--border)",
                              borderLeft: "1px solid var(--border)",
                              fontWeight: 900,
                            }}
                          >
                            PAS · Rapor PAS
                          </th>
                          <th
                            rowSpan={2}
                            style={{
                              padding: "10px 8px",
                              textAlign: "center",
                              borderBottom: "1px solid var(--border)",
                              borderLeft: "1px solid var(--border)",
                            }}
                          >
                            Rapor Akhir
                          </th>
                          <th rowSpan={2} style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>
                            KKM
                          </th>
                          <th rowSpan={2} style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>
                            Status
                          </th>
                        </tr>
                        <tr style={{ background: "var(--primary-surface)", color: "var(--primary)" }}>
                          {["NH", "NK", "NS", "PTS", "R.Bygn", "NH", "NK", "NS", "PAS", "Rapor PAS"].map(
                            (label, idx) => (
                              <th
                                key={`${label}-${idx}`}
                                style={{
                                  padding: "8px 6px",
                                  textAlign: "center",
                                  borderBottom: "1px solid var(--border)",
                                  borderLeft: idx === 0 || idx === 5 ? "1px solid var(--border)" : undefined,
                                  fontWeight: 800,
                                  fontSize: 11,
                                }}
                              >
                                {label}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.length === 0 ? (
                          <tr>
                            <td colSpan={16} style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
                              Tidak ada santri yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((r, idx) => {
                            const bg = idx % 2 === 0 ? "#ffffff" : "var(--primary-surface)";
                            const rankBg =
                              r.rank === 1
                                ? "#fef08a"
                                : r.rank === 2
                                  ? "#e2e8f0"
                                  : r.rank === 3
                                    ? "#fed7aa"
                                    : "var(--primary-surface)";
                            return (
                              <tr key={r.id} style={{ background: bg }}>
                                <td style={{ padding: "10px 8px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  {r.rank !== null ? (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 4,
                                        minWidth: 38,
                                        padding: "4px 8px",
                                        borderRadius: 999,
                                        background: rankBg,
                                        border: "1px solid var(--border)",
                                        fontWeight: 900,
                                        color: "var(--primary)",
                                      }}
                                    >
                                      {r.rank === 1 ? <Trophy size={12} /> : r.rank <= 3 ? <Award size={12} /> : null}
                                      #{r.rank}
                                    </span>
                                  ) : (
                                    <span style={{ color: "#94a3b8" }}>—</span>
                                  )}
                                </td>
                                <td style={{ padding: "10px 8px", textAlign: "center", color: "var(--text-muted)", borderBottom: "1px solid var(--border-light)" }}>
                                  {r.nis}
                                </td>
                                <td style={{ padding: "10px 12px", fontWeight: 800, color: "var(--text-main)", borderBottom: "1px solid var(--border-light)" }}>
                                  {r.nama}
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)", borderLeft: "1px solid var(--border)" }}>
                                  <ScoreCell value={r.pts?.harian} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pts?.kompetensi} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pts?.sikap} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pts?.ujian} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.raporBayangan} kkm={kkm} rounded />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)", borderLeft: "1px solid var(--border)" }}>
                                  <ScoreCell value={r.pas?.harian} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pas?.kompetensi} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pas?.sikap} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.pas?.ujian} kkm={kkm} />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <ScoreCell value={r.raporPas} kkm={kkm} rounded />
                                </td>
                                <td style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--border-light)", borderLeft: "1px solid var(--border)" }}>
                                  <ScoreCell value={r.raporAkhir} kkm={kkm} rounded />
                                </td>
                                <td style={{ padding: "10px 8px", textAlign: "center", fontWeight: 800, color: "var(--primary)", borderBottom: "1px solid var(--border-light)" }}>
                                  {kkm}
                                </td>
                                <td style={{ padding: "10px 8px", textAlign: "center", borderBottom: "1px solid var(--border-light)" }}>
                                  <StatusBadge value={r.raporAkhir} kkm={kkm} />
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
