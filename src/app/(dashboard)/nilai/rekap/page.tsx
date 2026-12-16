"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Loader2, ArrowLeft, BookOpen, BarChart3, ShieldAlert, Lock, UserCheck, Printer } from "lucide-react";
import ModuleTabs from "@/components/ModuleTabs";
import { getStandardMapelName } from "@/lib/mapel";
import { getOfficialNis } from "@/lib/officialSantri";
import { getLaporanNilaiAccess, LaporanNilaiAccess } from "@/lib/permissions";
import { getJenjangFromKelas } from "@/lib/kelas";
import { hitungNilaiAkhirPAS } from "@/lib/nilaiAkhir";

interface Kelas {
  id: string;
  nama: string;
  jenjang?: string | null;
}

interface MapelItem {
  id: string;
  nama: string;
}

interface NilaiEntry {
  id: string;
  santri: { id: string; nama_lengkap: string; nis?: string };
  mapel: { id: string; nama: string };
  nilai: number;
  jenis: string;
  semester: string;
  tahun_ajaran: string;
}

const SEMESTER_LIST = ["Ganjil", "Genap"];
const TAHUN_AJARAN_LIST = ["2026/2027", "2027/2028"];

export default function RekapNilaiPage() {
  const [jenjangFilter, setJenjangFilter] = useState("");
  const [kelas_id, setKelasId] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [tahun_ajaran, setTahunAjaran] = useState("2026/2027");

  const [authLoading, setAuthLoading] = useState(true);
  const [accessInfo, setAccessInfo] = useState<LaporanNilaiAccess | null>(null);

  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [mapelList, setMapelList] = useState<MapelItem[]>([]);
  const [nilaiData, setNilaiData] = useState<NilaiEntry[]>([]);

  const [loadingKelas, setLoadingKelas] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: "asc" | "desc" } | null>(null);

  // Fetch profil & kelas (dengan filter hak akses)
  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/master/kelas").then((r) => r.json()),
    ])
      .then(([profileRes, kelasRes]) => {
        const access = getLaporanNilaiAccess({
          user: profileRes?.user,
          pegawai: profileRes?.pegawai,
        });
        setAccessInfo(access);
        setKelasList(kelasRes?.kelas || []);
      })
      .catch(() => {})
      .finally(() => {
        setAuthLoading(false);
        setLoadingKelas(false);
      });
  }, []);

  // Filter kelas berdasarkan jenjang yang diizinkan untuk pengguna ini
  const filteredKelasList = useMemo(() => {
    if (!accessInfo || accessInfo.allowedJenjang === "ALL") {
      return kelasList;
    }
    return kelasList.filter((k) => {
      const j = getJenjangFromKelas(k.nama, k.jenjang);
      return accessInfo.allowedJenjang.includes(j);
    });
  }, [kelasList, accessInfo]);

  // Otomatis pilih kelas pertama yang tersedia
  useEffect(() => {
    if (filteredKelasList.length > 0) {
      const exists = filteredKelasList.some((k) => k.id === kelas_id);
      if (!exists) {
        setKelasId(filteredKelasList[0].id);
      }
    } else {
      setKelasId("");
    }
  }, [filteredKelasList, kelas_id]);

  // Fetch mapel saat kelas berubah
  useEffect(() => {
    if (!kelas_id) {
      setMapelList([]);
      return;
    }
    fetch(`/api/master/mapel?kelas_id=${kelas_id}&all=true`)
      .then((r) => r.json())
      .then((d) => setMapelList(d.mapel || []))
      .catch(() => {});
  }, [kelas_id]);

  // Fetch nilai rekap (hanya jika pengguna memiliki hak akses)
  const fetchRekap = useCallback(async () => {
    if (!accessInfo?.canAccess || !kelas_id || !semester || !tahun_ajaran) return;
    setLoadingData(true);
    try {
      const res = await fetch(
        `/api/nilai?kelas_id=${kelas_id}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahun_ajaran)}`
      );
      const data = await res.json();
      setNilaiData(data.nilai || []);
    } catch {
      console.error("Gagal fetch rekap nilai");
    } finally {
      setLoadingData(false);
    }
  }, [accessInfo?.canAccess, kelas_id, semester, tahun_ajaran]);

  useEffect(() => {
    fetchRekap();
  }, [fetchRekap]);

  // Deduplikasi mapelList agar kolom tidak double (misal Akidah & Aqidah, Fikih & Fiqih, Shorf & Shorof)
  const displayMapelList = useMemo(() => {
    const seen = new Map<string, MapelItem>();
    for (const m of mapelList) {
      const standardName = getStandardMapelName(m.nama);
      if (!seen.has(standardName)) {
        seen.set(standardName, { ...m, nama: standardName });
      }
    }
    // Self-healing: jika ada mapel dari data nilai yang belum ada di master mapel, sertakan juga agar seluruh mata pelajaran kelas tampil
    for (const n of nilaiData) {
      if (n.mapel?.nama) {
        const standardName = getStandardMapelName(n.mapel.nama);
        if (!seen.has(standardName)) {
          seen.set(standardName, { id: n.mapel.id, nama: standardName });
        }
      }
    }
    return Array.from(seen.values());
  }, [mapelList, nilaiData]);

  // Kalkulasi data tabel
  // Santri unik
  const santriMap = new Map<string, { id: string; nama_lengkap: string; nis?: string }>();
  nilaiData.forEach((n) => {
    const officialNis = (n.santri.nama_lengkap ? getOfficialNis(n.santri.nama_lengkap) : null) || n.santri.nis;
    santriMap.set(n.santri.id, { ...n.santri, nis: officialNis });
  });
  const santriList = Array.from(santriMap.values()).sort((a, b) =>
    a.nama_lengkap.localeCompare(b.nama_lengkap)
  );

  // Kalkulasi Nilai Akhir per santri per mapel
  const getAvg = (santri_id: string, mapelOrId: MapelItem | string): number | null => {
    let standardTarget = "";
    let mId = "";
    if (typeof mapelOrId === "string") {
      mId = mapelOrId;
      const found = displayMapelList.find((m) => m.id === mapelOrId) || mapelList.find((m) => m.id === mapelOrId);
      if (found) standardTarget = getStandardMapelName(found.nama);
    } else {
      mId = mapelOrId.id;
      standardTarget = getStandardMapelName(mapelOrId.nama);
    }
    const vals = nilaiData.filter(
      (n) => n.santri.id === santri_id && (
        n.mapel.id === mId ||
        (standardTarget ? getStandardMapelName(n.mapel.nama) === standardTarget : false)
      )
    );
    if (vals.length === 0) return null;

    // Helper untuk mengambil nilai tertentu
    const getVal = (jenis: string) => {
      const entry = vals.find(v => v.jenis === jenis);
      return entry ? Number(entry.nilai) : 0;
    };

    // Helper untuk mengecek apakah periode memiliki setidaknya 1 nilai
    const hasPeriode = (suffix: string, ujianKey: string) => {
      return vals.some(v => v.jenis === `harian${suffix}` || v.jenis === `kompetensi${suffix}` || v.jenis === `sikap${suffix}` || v.jenis === ujianKey);
    };

    const calcFormula = (suffix: string, ujianKey: string) => {
      if (suffix === "_pas") {
        return hitungNilaiAkhirPAS({
          harian: getVal("harian_pas"),
          kompetensi: getVal("kompetensi_pas"),
          sikap: getVal("sikap_pas"),
          ujian: getVal(ujianKey),
        });
      }
      // PTS tetap memakai nilai ujian murni.
      return getVal(ujianKey);
    };

    // Jika PAS ada, gunakan PAS berbobot. Jika tidak, gunakan PTS murni.
    if (hasPeriode("_pas", "pas")) {
      return Math.round(calcFormula("_pas", "pas"));
    } else if (hasPeriode("_pts", "pts")) {
      return Math.round(calcFormula("_pts", "pts"));
    }

    // MURNI UJIAN MODE (Fallback)
    if (vals.some(v => v.jenis === "ujian")) {
       return Math.round(getVal("ujian"));
    }

    return null;
  };

  // Nilai murni (presisi desimal tanpa pembulatan) untuk keperluan tie-breaker
  const getRawAvg = (santri_id: string, mapelOrId: MapelItem | string): number | null => {
    let standardTarget = "";
    let mId = "";
    if (typeof mapelOrId === "string") {
      mId = mapelOrId;
      const found = displayMapelList.find((m) => m.id === mapelOrId) || mapelList.find((m) => m.id === mapelOrId);
      if (found) standardTarget = getStandardMapelName(found.nama);
    } else {
      mId = mapelOrId.id;
      standardTarget = getStandardMapelName(mapelOrId.nama);
    }
    const vals = nilaiData.filter(
      (n) => n.santri.id === santri_id && (
        n.mapel.id === mId ||
        (standardTarget ? getStandardMapelName(n.mapel.nama) === standardTarget : false)
      )
    );
    if (vals.length === 0) return null;

    const getVal = (jenis: string) => {
      const entry = vals.find(v => v.jenis === jenis);
      return entry ? Number(entry.nilai) : 0;
    };

    const hasPeriode = (suffix: string, ujianKey: string) => {
      return vals.some(v => v.jenis === `harian${suffix}` || v.jenis === `kompetensi${suffix}` || v.jenis === `sikap${suffix}` || v.jenis === ujianKey);
    };

    if (hasPeriode("_pas", "pas")) {
      return hitungNilaiAkhirPAS({
        harian: getVal("harian_pas"),
        kompetensi: getVal("kompetensi_pas"),
        sikap: getVal("sikap_pas"),
        ujian: getVal("pas"),
      });
    } else if (hasPeriode("_pts", "pts")) {
      return getVal("pts");
    }

    if (vals.some(v => v.jenis === "ujian")) {
      return getVal("ujian");
    }

    return Number(vals[0].nilai);
  };

  const isSyariahOrBahasaMapel = (namaMapel: string): boolean => {
    const low = namaMapel.toLowerCase();
    const umumKeywords = ["matematika", "mtk", "ipa", "ips", "indonesia", "inggris", "pjok", "penjas", "seni", "pkn", "informatika", "prakarya", "kewirausahaan", "entrepreneurship"];
    return !umumKeywords.some(u => low.includes(u));
  };

  // --- RANKING LOGIC (DENGAN MULTI-TIER TIE BREAKER) ---
  const rankMap = new Map<string, { total: number; average: number; rank: number }>();
  if (santriList.length > 0 && displayMapelList.length > 0) {
    const santriTotals = santriList.map(santri => {
       let total = 0;
       let totalRaw = 0;
       let count = 0;
       let diniyahTotal = 0;

       displayMapelList.forEach(m => {
          const val = getAvg(santri.id, m);
          const rawVal = getRawAvg(santri.id, m);
          if (val !== null) {
            total += val;
            count++;
          }
          if (rawVal !== null) {
            totalRaw += rawVal;
            if (isSyariahOrBahasaMapel(m.nama)) {
              diniyahTotal += rawVal;
            }
          }
       });

       const average = count > 0 ? Math.round(total / count) : 0;
       const averageRaw = count > 0 ? (totalRaw / count) : 0;

       return {
         id: santri.id,
         nama: santri.nama_lengkap,
         total: Math.round(total),
         totalRaw,
         average,
         averageRaw,
         diniyahTotal
       };
    });
    
    // Sort descending dengan aturan tie-breaker:
    // 1. Rata-rata nilai (presisi desimal murni)
    // 2. Total jumlah nilai murni (sebelum pembulatan)
    // 3. Total nilai bulat
    // 4. Keunggulan total nilai mata pelajaran Syari'ah / Diniyah & Bahasa Arab
    // 5. Alfabetis nama santri (sehingga ranking tidak ada yang kembar)
    const rankedSantri = [...santriTotals].sort((a, b) => {
      if (Math.abs(b.averageRaw - a.averageRaw) > 0.0001) {
        return b.averageRaw - a.averageRaw;
      }
      if (Math.abs(b.totalRaw - a.totalRaw) > 0.0001) {
        return b.totalRaw - a.totalRaw;
      }
      if (b.total !== a.total) {
        return b.total - a.total;
      }
      if (Math.abs(b.diniyahTotal - a.diniyahTotal) > 0.0001) {
        return b.diniyahTotal - a.diniyahTotal;
      }
      return a.nama.localeCompare(b.nama);
    });

    rankedSantri.forEach((s, index) => {
      rankMap.set(s.id, {
        total: s.total,
        average: s.average,
        rank: index + 1
      });
    });
  }
  // ---------------------

  
  const requestSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const sortedSantriList = useMemo(() => {
    let sortableItems = [...santriList];
    if (searchQuery) {
      sortableItems = sortableItems.filter(s => s.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let valA: any = 0;
        let valB: any = 0;
        if (sortConfig.key === 'nama') {
          valA = a.nama_lengkap.toLowerCase();
          valB = b.nama_lengkap.toLowerCase();
        } else if (sortConfig.key === 'nis') {
          valA = a.nis || "";
          valB = b.nis || "";
        } else if (sortConfig.key === 'total') {
          valA = rankMap.get(a.id)?.total || 0;
          valB = rankMap.get(b.id)?.total || 0;
        } else if (sortConfig.key === 'rata-rata') {
          valA = rankMap.get(a.id)?.average || 0;
          valB = rankMap.get(b.id)?.average || 0;
        } else if (sortConfig.key === 'peringkat') {
          valA = rankMap.get(a.id)?.rank || 9999;
          valB = rankMap.get(b.id)?.rank || 9999;
        } else {
          const avgA = getAvg(a.id, sortConfig.key);
          const avgB = getAvg(b.id, sortConfig.key);
          valA = avgA !== undefined && avgA !== null ? avgA : -1;
          valB = avgB !== undefined && avgB !== null ? avgB : -1;
        }
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [santriList, rankMap, sortConfig, searchQuery]);

  if (authLoading) {
    return (
      <div className="page-container" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <div style={{ textAlign: "center", color: "#550000" }}>
          <Loader2 className="animate-spin" size={38} style={{ margin: "0 auto 12px auto" }} />
          <p style={{ fontWeight: 800, fontSize: "14px", color: "#550000" }}>Memverifikasi hak akses rapor & rekap nilai...</p>
        </div>
      </div>
    );
  }

  if (!accessInfo?.canAccess) {
    return (
      <div className="page-container" style={{ maxWidth: 680, margin: "40px auto", padding: "0 20px" }}>
        <div style={{
          background: "white",
          borderRadius: "24px",
          padding: "clamp(24px, 5vw, 40px)",
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(85,0,0,0.06)",
          border: "1px solid #ebdcc3"
        }}>
          <div style={{
            width: 72,
            height: 72,
            borderRadius: "24px",
            background: "#fff1f2",
            color: "#be123c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px auto",
            boxShadow: "0 4px 14px rgba(190, 18, 60, 0.15)"
          }}>
            <ShieldAlert size={36} />
          </div>
          <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#550000", margin: "0 0 12px 0" }}>
            Akses Terbatas: Laporan Nilai Santri
          </h2>
          <p style={{ fontSize: "14px", color: "#64748b", lineHeight: 1.6, margin: "0 0 20px 0" }}>
            Mohon maaf, halaman <strong>Laporan & Rekapitulasi Nilai</strong> hanya dapat diakses secara resmi oleh:
          </p>
          <div style={{
            background: "#fdf8f0",
            borderRadius: "16px",
            padding: "16px 20px",
            border: "1px solid #ddc192",
            textAlign: "left",
            fontSize: "13px",
            color: "#451a03",
            marginBottom: "28px"
          }}>
            <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "6px" }}>
              <li><strong>Admin Super / Mudir / Pimpinan Pesantren</strong></li>
              <li><strong>Kepala Kurikulum:</strong> Ustadz Imron Abdillah, S.Pd.</li>
              <li><strong>Wali Kelas MTs:</strong> Ustadz Agus Cahyono (Kelas 7, 8, 9 MTs)</li>
              <li><strong>Wali Kelas IL:</strong> Ustadz Imron Abdillah, S.Pd. (Kelas I&apos;dad Lughowi)</li>
              <li><strong>Wali Kelas MA:</strong> Ustadz Muhammad Thoriq Ibn Ziyad, Lc., M.Ag. (Kelas 10, 11, 12 MA)</li>
            </ul>
          </div>
          <Link
            href="/nilai"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "linear-gradient(135deg, #550000 0%, #7a0000 100%)",
              color: "white",
              padding: "12px 28px",
              borderRadius: "14px",
              fontWeight: 800,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 6px 16px rgba(85,0,0,0.25)"
            }}
          >
            <ArrowLeft size={16} /> Kembali ke Halaman Input Nilai
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <style>{`
        .platinum-table tr {
          transition: background 0.2s;
        }
        .platinum-table tr:hover {
          background-color: #fdf8f0 !important;
        }
        .platinum-table tr:hover td.sticky-col {
          background-color: #fdf8f0 !important;
        }
      `}</style>

      {/* ── Al-Imam Platinum Hero Banner ── */}
      <div className="hero-banner">
        {/* Decorative Elements */}
        <div style={{ position:"absolute", top:0, right:0, width:256, height:256, background:"rgba(221, 193, 146, 0.15)", borderRadius:"50%", filter:"blur(40px)", transform:"translate(30%, -50%)", pointerEvents:"none" }}></div>
        <div style={{ position:"absolute", bottom:0, left:0, width:192, height:192, background:"rgba(221, 193, 146, 0.1)", borderRadius:"50%", filter:"blur(40px)", transform:"translate(-25%, 50%)", pointerEvents:"none" }}></div>

        <div style={{ position: "relative", zIndex: 1, flex: 1, minWidth: 0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, background:"rgba(221, 193, 146, 0.18)", padding:"5px 12px", borderRadius:20, border:"1px solid rgba(221, 193, 146, 0.4)", width:"fit-content", marginBottom:8 }}>
            <div style={{ width:7, height:7, borderRadius:"50%", background:"#ddc192", boxShadow:"0 0 6px rgba(221, 193, 146, 0.9)" }}></div>
            <span style={{ fontSize:11, fontWeight:800, letterSpacing:"0.5px", color:"#fdf8f0", textTransform:"uppercase" }}>Laporan & Rekapitulasi</span>
          </div>
          <h1 style={{ fontSize: "clamp(20px, 4vw, 30px)", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px", color: "white" }}>
            <BarChart3 size={26} color="#ddc192" /> Rekap Nilai Santri
          </h1>
          <p style={{ marginTop: "6px", color: "rgba(253, 248, 240, 0.9)", fontSize: "14px", margin: "6px 0 0 0" }}>
            Ringkasan capaian nilai seluruh mata pelajaran per kelas
          </p>
        </div>
      </div>
      
      <ModuleTabs
        tabs={[
          { label: "Input Nilai", href: "/nilai", exact: true, icon: <BookOpen size={16} /> },
          { label: "Laporan Nilai", href: "/nilai/rekap", exact: true, icon: <BarChart3 size={16} /> },
        ]}
      />

      {/* Filter */}
      <div
        className="w-full flex flex-col gap-4 box-border"
        style={{
          background: "white",
          borderRadius: "20px",
          padding: "clamp(16px, 3.5vw, 24px)",
          boxShadow: "0 2px 12px rgba(85,0,0,0.03)",
          border: "1px solid #ebdcc3" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ fontSize: "15px", fontWeight: "800", color: "#550000" }}>Filter Rekap Nilai</div>
          {accessInfo && (
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#fdf8f0",
              color: "#550000",
              padding: "4px 12px",
              borderRadius: 20,
              border: "1px solid #ddc192",
              fontSize: "12px",
              fontWeight: 700
            }}>
              <UserCheck size={14} color="#550000" />
              <span>Hak Akses: {accessInfo.userTitle}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full items-end">
          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <label style={{ fontSize: "13px", fontWeight: "700", color: "#550000" }}>Kelas</label>
            <select
              className="w-full min-w-0 box-border"
              style={{ padding: "11px 14px", borderRadius: "12px", border: "1px solid #ebdcc3", background: "#fdf8f0", fontSize: "14px", outline: "none", fontWeight: 600 }}
              value={kelas_id}
              onChange={(e) => setKelasId(e.target.value)}
              disabled={loadingKelas}
            >
              <option value="">— Pilih Kelas —</option>
              {filteredKelasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <label style={{ fontSize: "13px", fontWeight: "700", color: "#550000" }}>Semester</label>
            <select
              className="w-full min-w-0 box-border"
              style={{ padding: "11px 14px", borderRadius: "12px", border: "1px solid #ebdcc3", background: "#fdf8f0", fontSize: "14px", outline: "none", fontWeight: 600 }}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              {SEMESTER_LIST.map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <label style={{ fontSize: "13px", fontWeight: "700", color: "#550000" }}>Tahun Ajaran</label>
            <select
              className="w-full min-w-0 box-border"
              style={{ padding: "11px 14px", borderRadius: "12px", border: "1px solid #ebdcc3", background: "#fdf8f0", fontSize: "14px", outline: "none", fontWeight: 600 }}
              value={tahun_ajaran}
              onChange={(e) => setTahunAjaran(e.target.value)}
            >
              {TAHUN_AJARAN_LIST.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {kelas_id && mapelList.length === 0 && !loadingData && (
        <div style={{ background: "#fdf8f0", borderRadius: "20px", border: "1px solid #ebdcc3", textAlign: "center", padding: "20px 24px" }}>
          <p style={{ color: "#b89758", fontWeight: "700", fontSize: "14px", margin: 0 }}>
            Belum ada mata pelajaran untuk kelas ini.
          </p>
        </div>
      )}

      {kelas_id && (
        <div style={{ background: "white", borderRadius: "20px", boxShadow: "0 4px 16px rgba(85,0,0,0.03)", border: "1px solid #ebdcc3", overflow: "hidden" }}>
          {loadingData ? (
            <div style={{ textAlign: "center", padding: "48px", color: "#64748b" }}>
              <Loader2 size={32} className="animate-spin" style={{ margin: "0 auto 12px", color: "#550000" }} />
              Memuat rekap nilai...
            </div>
          ) : (
            <>
              <div style={{ padding: "18px 24px", borderBottom: "1px solid #f5ede1", background: "#fdfcf9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontSize: "15px", fontWeight: "800", color: "#550000", marginBottom: "2px" }}>
                    Rekap Nilai · {kelasList.find((k) => k.id === kelas_id)?.nama} · Semester {semester} · {tahun_ajaran}
                  </div>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                    Nilai ditampilkan sebagai nilai akhir. <span style={{ color: "#b91c1c", fontWeight: "bold" }}>Merah</span> = nilai &lt;75
                  </p>
                </div>
              </div>

              <div className="sm:hidden text-xs text-amber-900 bg-amber-50/95 border-b border-amber-200/80 px-4 py-2.5 flex items-center gap-2 font-medium">
                <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
                <span><strong>Nama santri di kiri.</strong> Geser tabel ke kanan untuk melihat seluruh mata pelajaran.</span>
              </div>

              <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <div className="w-full overflow-x-auto">
<table className="platinum-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px", minWidth: "max-content" }}>
                  <thead>
                    <tr style={{ background: "#fdf8f0" }}>
                      <th className="sticky-col" style={{ position: "sticky", left: 0, zIndex: 20, background: "#fdf8f0", width: 40, textAlign: "center", borderBottom: "1px solid #ebdcc3", padding: "14px 16px", color: "#550000", fontWeight: 800 }}>#</th>
                      <th className="sticky-col" style={{ position: "sticky", left: 40, zIndex: 20, background: "#fdf8f0", minWidth: 170, maxWidth: 220, borderBottom: "1px solid #ebdcc3", borderRight: "1px solid #ebdcc3", padding: "14px 18px", textAlign: "left", color: "#550000", fontWeight: 800, cursor: "pointer" }} onClick={() => requestSort("nama")}>Nama Santri {sortConfig?.key === "nama" ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}</th>
                      <th style={{ width: 90, borderBottom: "1px solid #ebdcc3", padding: "14px 16px", textAlign: "left", color: "#550000", fontWeight: 800, cursor: "pointer" }} onClick={() => requestSort("nis")}>NIS {sortConfig?.key === "nis" ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}</th>
                      {displayMapelList.map((m) => (
                          <th key={m.id} style={{ textAlign: "center", minWidth: 120, borderBottom: "1px solid #ebdcc3", padding: "14px", color: "#550000", fontWeight: 800 }} title={m.nama}>
                            {m.nama.length > 25 ? m.nama.substring(0, 25) + "…" : m.nama}
                          </th>
                        ))}
                        <th style={{ textAlign: "center", minWidth: 90, borderBottom: "1px solid #ebdcc3", padding: "14px 16px", color: "#1a1a1a", fontWeight: 800, cursor: "pointer" }} onClick={() => requestSort("total")}>Total Nilai {sortConfig?.key === "total" ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}</th>
                        <th style={{ textAlign: "center", minWidth: 90, borderBottom: "1px solid #ebdcc3", padding: "14px 16px", color: "#1a1a1a", fontWeight: 800, cursor: "pointer" }} onClick={() => requestSort("rata-rata")}>Rata-rata {sortConfig?.key === "rata-rata" ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}</th>
                        <th style={{ textAlign: "center", minWidth: 90, borderBottom: "1px solid #ebdcc3", padding: "14px 16px", color: "#1a1a1a", fontWeight: 800, cursor: "pointer" }} onClick={() => requestSort("peringkat")}>Peringkat {sortConfig?.key === "peringkat" ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}</th>
                        <th style={{ textAlign: "center", minWidth: 180, borderBottom: "1px solid #ebdcc3", padding: "14px 16px", color: "#1a1a1a", fontWeight: 800 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSantriList.length === 0 ? (
                      <tr>
                        <td colSpan={7 + displayMapelList.length} style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                          Belum ada data nilai untuk filter ini
                        </td>
                      </tr>
                    ) : (
                      sortedSantriList.map((santri, i) => {
                        const bgRow = i % 2 === 0 ? "#ffffff" : "#fdfcf9";
                        return (
                          <tr key={santri.id} style={{ background: bgRow }}>
                            <td className="sticky-col" style={{ position: "sticky", left: 0, zIndex: 10, background: bgRow, color: "#550000", fontWeight: "700", textAlign: "center", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>{i + 1}</td>
                            <td className="sticky-col" style={{ position: "sticky", left: 40, zIndex: 10, background: bgRow, fontWeight: "800", borderRight: "1px solid #ebdcc3", borderBottom: "1px solid #f5ede1", padding: "14px 18px" }}>
                              <div className="truncate" style={{ color: "#1a1a1a" }}>{santri.nama_lengkap}</div>
                            </td>
                            <td style={{ color: "#64748b", fontSize: "12px", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>{(santri.nama_lengkap ? getOfficialNis(santri.nama_lengkap) : null) || santri.nis || "—"}</td>
                            {displayMapelList.map((m) => {
                              const avg = getAvg(santri.id, m);
                              const isBawah = avg !== null && avg < 75;
                              return (
                                <td key={m.id} style={{ textAlign: "center", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>
                                  {avg !== null ? (
                                    <span style={{ fontWeight: "800", color: isBawah ? "#b91c1c" : "#1a1a1a", background: isBawah ? "#fee2e2" : "#fdf8f0", padding: "4px 8px", borderRadius: "8px", border: "1px solid #ebdcc3", fontSize: "13px" }}>
                                      {avg}
                                    </span>
                                  ) : (
                                    <span style={{ color: "#cbd5e1", fontSize: "12px" }}>—</span>
                                  )}
                                </td>
                                );
                              })}
                              <td style={{ textAlign: "center", fontWeight: "800", color: "#1a1a1a", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>
                                {rankMap.get(santri.id)?.total || 0}
                              </td>
                              <td style={{ textAlign: "center", fontWeight: "800", color: "#0ea5e9", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>
                                {rankMap.get(santri.id)?.average || 0}
                              </td>
                              <td style={{ textAlign: "center", fontWeight: "900", color: "#550000", borderBottom: "1px solid #f5ede1", padding: "14px 16px" }}>
                                <div style={{ display: "inline-block", background: rankMap.get(santri.id)?.rank === 1 ? "#fef08a" : rankMap.get(santri.id)?.rank === 2 ? "#e2e8f0" : rankMap.get(santri.id)?.rank === 3 ? "#fed7aa" : "#fdf8f0", padding: "4px 12px", borderRadius: "100px", border: "1px solid #ebdcc3" }}>
                                  #{rankMap.get(santri.id)?.rank || "-"}
                                </div>
                              </td>
                              <td style={{ textAlign: "center", borderBottom: "1px solid #f5ede1", padding: "10px 12px" }}>
                                <div style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
                                  <a 
                                    href={`/rapor/print/${santri.id}?semester=${semester}&tahun_ajaran=${tahun_ajaran}`} 
                                    target="_blank" 
                                    title="Cetak Rapor Resmi Format Standar Internasional A4 (210 x 297 mm)" 
                                    style={{ 
                                      display: "inline-flex", 
                                      alignItems: "center", 
                                      gap: "6px", 
                                      padding: "6px 14px", 
                                      background: "#550000", 
                                      color: "white", 
                                      borderRadius: "8px", 
                                      fontSize: "12px", 
                                      fontWeight: "bold", 
                                      textDecoration: "none", 
                                      whiteSpace: "nowrap",
                                      boxShadow: "0 2px 4px rgba(85, 0, 0, 0.2)" 
                                    }}
                                   rel="noopener noreferrer">
                                    <Printer size={13} /> Cetak Rapor (A4)
                                  </a>
                                </div>
                              </td>
                            </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
</div>
              </div>
            </>
          )}
        </div>
      )}

      {!kelas_id && (
        <div style={{ background: "white", borderRadius: "20px", textAlign: "center", padding: "48px 24px", color: "#64748b", border: "1px dashed #ebdcc3" }}>
          <BookOpen size={40} color="#ddc192" style={{ margin: "0 auto 12px", display: "block" }} />
          <p style={{ fontWeight: "700", margin: 0, color: "#1a1a1a" }}>Pilih kelas untuk melihat rekap nilai</p>
        </div>
      )}
    </div>
  );
}
