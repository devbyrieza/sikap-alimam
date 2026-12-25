"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowLeft, Search, CalendarDays, Award, CheckCircle2, AlertCircle,
  Save, Star, ShieldCheck, Clock, ChevronDown, Target, BookOpen, FileText, Check, AlertTriangle, Trash2, Pencil } from "lucide-react";
import Link from "next/link";
import { calculateHalaman, detectJuzFromUjian, formatMateriUjianTahfidz, getRentangJuzItqon, getRentangSurahTahfidz } from "@/lib/quran-madinah";

const JENIS_UJIAN_OPT = [
  { val: "ujian_pekanan", label: "Ujian Pekanan", target: "2 Halaman",             icon: <Clock size={18} />,       color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  { val: "ujian_bulanan", label: "Ujian Bulanan", target: "10 Halaman",            icon: <CalendarDays size={18} />, color: "#0284c7", bg: "#eff6ff", border: "#bfdbfe" },
  { val: "ujian_pra_target", label: "Ujian Pra-Target", target: "Setengah Target", icon: <Target size={18} />, color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
  { val: "ujian_target",  label: "Ujian Target",  target: "Full Target Kelas",     icon: <Award size={18} />,        color: "#7c3aed", bg: "#f5f3ff", border: "#ede9fe" },
  { val: "ujian_itqon",   label: "Ujian Itqon",   target: "per 5 Juz (Bonus +10)", icon: <Star size={18} />,         color: "#0891b2", bg: "#ecfeff", border: "#a5f3fc" },
];

const ITQON_PRESETS = [
  { mulai: 1, selesai: 5 },
  { mulai: 6, selesai: 10 },
  { mulai: 11, selesai: 15 },
  { mulai: 16, selesai: 20 },
  { mulai: 21, selesai: 25 },
  { mulai: 26, selesai: 30 },
];
const ITQON_ALL_JUST = Array.from({ length: 30 }, (_, i) => i + 1);

const OPSI_NILAI = [100, 98, 95, 90, 85, 80, 75, 70, 65, 60] as const;

function getPredikat(nilai: number) {
  if (nilai >= 98) return { label: "Sangat Baik", bg: "#ecfdf5", color: "#059669", border: "#a7f3d0" };
  if (nilai >= 90) return { label: "Baik",        bg: "#eff6ff", color: "#0284c7", border: "#bfdbfe" };
  if (nilai >= 85) return { label: "Cukup",       bg: "#fffbeb", color: "#d97706", border: "#fde68a" };
  if (nilai >= 75) return { label: "Kurang",      bg: "#fff7ed", color: "#ea580c", border: "#ffedd5" };
  return                  { label: "Sangat Kurang", bg: "#fef2f2", color: "#dc2626", border: "#fecaca" };
}

function NumericScoreSelector({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const predikat = getPredikat(value);
  return (
    <div style={{ background: "white", borderRadius: 18, padding: "20px 22px", border: "1.5px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
        <span style={{ background: predikat.bg, color: predikat.color, border: `1px solid ${predikat.border}`, padding: "3px 10px", borderRadius: 9, fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
          {predikat.label} {value >= 85 ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
        </span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {OPSI_NILAI.map(num => {
          const isSelected = value === num;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              style={{
                width: 42, height: 42, borderRadius: 12, border: isSelected ? "none" : "1.5px solid #e2e8f0",
                background: isSelected ? "#550000" : "#f8fafc", color: isSelected ? "white" : "#475569",
                fontSize: 14, fontWeight: 800, cursor: "pointer",
                boxShadow: isSelected ? "0 4px 12px rgba(85,0,0,0.3)" : "none",
                transition: "all 0.15s" }}
            >
              {num}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 14, paddingTop: 12, borderTop: "1px solid #f1f5f9" }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>Atau isi nilai bebas (0–100)</span>
        <input
          type="number"
          min={0}
          max={100}
          step={1}
          inputMode="numeric"
          aria-label={`${label} manual`}
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") { onChange(0); return; }
            const n = Number(raw);
            if (Number.isNaN(n)) return;
            onChange(Math.max(0, Math.min(100, Math.round(n))));
          }}
          style={{ height: 40, width: 96, borderRadius: 10, border: "1.5px solid #cbd5e1", background: "white", textAlign: "center", fontWeight: 800, fontSize: 15, color: "#1e293b", outline: "none" }}
        />
      </div>
    </div>
  );
}

const OPSI_SIKAP = [
  { value: 100, label: "Sangat Baik" },
  { value: 90, label: "Baik" },
  { value: 80, label: "Cukup" },
  { value: 70, label: "Kurang" },
  { value: 60, label: "Sangat Kurang" },
];

function TextScoreSelector({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const predikat = getPredikat(value);
  return (
    <div style={{ background: "white", borderRadius: 18, padding: "20px 22px", border: "1.5px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
        <span style={{ background: predikat.bg, color: predikat.color, border: `1px solid ${predikat.border}`, padding: "3px 10px", borderRadius: 9, fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
          {predikat.label} {value >= 85 ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
        </span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {OPSI_SIKAP.map(item => {
          const isSelected = value === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onChange(item.value)}
              style={{
                padding: "8px 14px", borderRadius: 12, border: isSelected ? "none" : "1.5px solid #e2e8f0",
                background: isSelected ? "#550000" : "#f8fafc", color: isSelected ? "white" : "#475569",
                fontSize: 13, fontWeight: 700, cursor: "pointer",
                boxShadow: isSelected ? "0 4px 12px rgba(85,0,0,0.3)" : "none",
                transition: "all 0.15s" }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Santri {
  id: string;
  nama_lengkap: string;
  nis?: string;
  kelas?: { nama: string };
  pengampu_id?: string;
}

interface Surah {
  nomor: number;
  nama_latin: string;
  nama_arab: string;
  total_ayat: number;
}

function SurahPicker({ surahList, selected, onSelect, label = "Pilih Surah" }: { surahList: Surah[]; selected: Surah | null; onSelect: (s: Surah) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = surahList.filter(s => {
    if (query === "") return true;
    const qRaw = query.toLowerCase().trim();
    const qNorm = qRaw.replace(/[-'\s`’]+/g, "");

    const latinRaw = s.nama_latin.toLowerCase();
    const latinNorm = latinRaw.replace(/[-'\s`’]+/g, "");

    return (
      latinRaw.includes(qRaw) ||
      latinNorm.includes(qNorm) ||
      s.nama_arab.includes(qRaw) ||
      String(s.nomor) === qRaw
    );
  }).slice(0, 20);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>{label}</label>
      <div
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "11px 14px", borderRadius: 13, border: "1.5px solid #e2e8f0",
          background: "#fdf8f0", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#1e293b" }}
      >
        {selected ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 800, color: "#550000" }}>{selected.nomor}. {selected.nama_latin}</span>
            <span style={{ fontSize: 15, color: "#64748b", fontFamily: "serif" }}>{selected.nama_arab}</span>
          </div>
        ) : (
          <span style={{ color: "#94a3b8" }}>Cari surah...</span>
        )}
        <ChevronDown size={16} color="#94a3b8" />
      </div>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 50,
          background: "white", borderRadius: 16, border: "1.5px solid #e2e8f0",
          boxShadow: "0 12px 36px rgba(0,0,0,0.12)", overflow: "hidden" }}>
          <div style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ position: "relative" }}>
              <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Ketik nama surah atau nomor..."
                style={{ width: "100%", padding: "8px 12px 8px 32px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 13, outline: "none" }}
              />
            </div>
          </div>
          <div className="custom-scrollbar" style={{ maxHeight: 240, overflowY: "auto" }}>
            {filtered.map(s => (
              <div
                key={s.nomor}
                onClick={() => { onSelect(s); setOpen(false); setQuery(""); }}
                style={{ padding: "10px 16px", borderBottom: "1px solid #f8fafc", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", transition: "background 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.background = "#fdf8f0")}
                onMouseLeave={e => (e.currentTarget.style.background = "white")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 28, height: 28, background: "#fff5f5", color: "#550000", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>
                    {s.nomor}
                  </span>
                  <div>
                    <div style={{ fontWeight: 800, color: "#1e293b", fontSize: 13 }}>{s.nama_latin}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{s.total_ayat} ayat</div>
                  </div>
                </div>
                <div style={{ fontSize: 16, color: "#475569", fontFamily: "serif" }}>{s.nama_arab}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface UjianRecord {
  id: string;
  santri_id?: string;
  tanggal: string;
  jenis_ujian: string;
  juz?: number;
  juz_mulai?: number;
  surah_nomor?: number;
  surah_nama?: string;
  surah_selesai_nomor?: number;
  surah_selesai_nama?: string;
  ayat_dari?: number;
  ayat_ke?: number;
  rentang_bersambung?: boolean;
  jumlah_halaman?: number;
  nilai_bacaan: number;
  nilai_kelancaran?: number;
  nilai_sikap: number;
  nilai_akhir: number;
  is_lulus: boolean;
  catatan?: string;
  santri: { nama_lengkap: string; nis?: string };
  pegawai: { nama_lengkap: string };
}

function notifyRaporRefresh() {
  try {
    localStorage.setItem("sikap-halaqoh-update", String(Date.now()));
  } catch {}
}

export default function UjianTahfidzPage() {
  const [allSantri, setAllSantri] = useState<Santri[]>([]);
  const [history, setHistory] = useState<UjianRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSantriId, setSelectedSantriId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [jenisUjian, setJenisUjian] = useState("ujian_pekanan");
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().split("T")[0]);
  const [juz, setJuz] = useState(5);
  const [juzMulai, setJuzMulai] = useState(1);
  const [itqonMode, setItqonMode] = useState<"per5" | "custom">("per5");
  const [surahList, setSurahList] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [selectedSurahAkhir, setSelectedSurahAkhir] = useState<Surah | null>(null);
  const [ayatDari, setAyatDari] = useState(1);
  const [ayatKe, setAyatKe] = useState(10);
  const [rentangBersambung, setRentangBersambung] = useState(true);
  const [jumlahHalaman, setJumlahHalaman] = useState(2);
  const [nilaiBacaan, setNilaiBacaan] = useState(90);
  const [nilaiKelancaran, setNilaiKelancaran] = useState(90);
  const [nilaiSikap, setNilaiSikap] = useState(90);
  const [isLulus, setIsLulus] = useState(true);
  const [catatan, setCatatan] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyJenis, setHistoryJenis] = useState("all");
  const [historyPenguji, setHistoryPenguji] = useState("all");
  const [historyDari, setHistoryDari] = useState("");
  const [historySampai, setHistorySampai] = useState("");
  const [historyUrut, setHistoryUrut] = useState<"desc" | "asc">("desc");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [kRes, uRes, qRes] = await Promise.all([
        fetch("/api/halaqoh/kelompok"),
        fetch("/api/halaqoh/ujian", { cache: "no-store" }),
        fetch("/api/quran/surah"),
      ]);
      const kData = await kRes.json();
      const uData = await uRes.json();
      const qData = await qRes.json();
      const uniqueSantri = new Map<string, any>();
      if (Array.isArray(kData)) {
        kData.forEach((k: any) => {
          k.anggota?.forEach((a: any) => {
            if (a.santri) uniqueSantri.set(a.santri.id, { ...a.santri, pengampu_id: k.pegawai_id });
          });
        });
      }
      setAllSantri(Array.from(uniqueSantri.values()));
      setHistory(Array.isArray(uData) ? uData : uData.ujian || []);
      setSurahList(Array.isArray(qData) ? qData : qData.surah || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!selectedSurah) return;
    const d = Math.max(1, ayatDari || 1);
    const bedaSurah = Boolean(selectedSurahAkhir && selectedSurahAkhir.nomor !== selectedSurah.nomor);
    const k = bedaSurah ? Math.max(1, ayatKe || 1) : Math.max(d, ayatKe || d);
    const akhirNomor = selectedSurahAkhir ? selectedSurahAkhir.nomor : undefined;
    const calc = calculateHalaman(selectedSurah.nomor, d, k, akhirNomor, rentangBersambung);
    if (calc > 0) setJumlahHalaman(calc);
  }, [selectedSurah, selectedSurahAkhir, ayatDari, ayatKe, rentangBersambung]);

  useEffect(() => {
    if (!selectedSurah) return;
    const d = Math.max(1, ayatDari || 1);
    const end = selectedSurahAkhir || selectedSurah;
    const beda = end.nomor !== selectedSurah.nomor;
    if (d > selectedSurah.total_ayat) setAyatDari(selectedSurah.total_ayat);
    const maxEnd = beda ? end.total_ayat : selectedSurah.total_ayat;
    if ((ayatKe || 1) > maxEnd) setAyatKe(maxEnd);
    if (!beda && (ayatKe || 1) < d) setAyatKe(d);
  }, [selectedSurah, selectedSurahAkhir]);

  const selectedSantri = allSantri.find(s => s.id === selectedSantriId);
  const surahTerakhir = selectedSurahAkhir || selectedSurah;
  const bedaSurah = Boolean(selectedSurah && surahTerakhir && surahTerakhir.nomor !== selectedSurah.nomor);
  const maxAyatKe = bedaSurah && surahTerakhir ? surahTerakhir.total_ayat : selectedSurah?.total_ayat || 0;
  const rentangPreview = selectedSurah
    ? getRentangSurahTahfidz({
        surah_nomor: selectedSurah.nomor,
        surah_nama: selectedSurah.nama_latin,
        surah_selesai_nomor: surahTerakhir?.nomor,
        surah_selesai_nama: surahTerakhir?.nama_latin,
        ayat_dari: ayatDari,
        ayat_ke: ayatKe,
        rentang_bersambung: rentangBersambung,
      })
    : null;
  const filteredSantri = allSantri.filter(s =>
    searchQuery === "" ||
    s.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.nis || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pengujiOptions = Array.from(
    new Set(history.map((h) => h.pegawai?.nama_lengkap).filter(Boolean) as string[])
  ).sort((a, b) => a.localeCompare(b, "id"));

  const toLocalYmd = (value: string) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const filteredHistory = history
    .filter((row) => {
      const q = historySearch.trim().toLowerCase();
      const info = JENIS_UJIAN_OPT.find((j) => j.val === row.jenis_ujian);
      const searchMatch = !q || [
        row.santri?.nama_lengkap,
        row.santri?.nis,
        row.surah_nama,
        row.surah_selesai_nama,
        row.catatan,
        row.pegawai?.nama_lengkap,
        info?.label,
      ].some((v) => String(v || "").toLowerCase().includes(q));
      const jenisMatch = historyJenis === "all" || row.jenis_ujian === historyJenis;
      const pengujiMatch = historyPenguji === "all" || row.pegawai?.nama_lengkap === historyPenguji;
      const rowDate = toLocalYmd(row.tanggal);
      const dariMatch = !historyDari || (!!rowDate && rowDate >= historyDari);
      const sampaiMatch = !historySampai || (!!rowDate && rowDate <= historySampai);
      return searchMatch && jenisMatch && pengujiMatch && dariMatch && sampaiMatch;
    })
    .sort((a, b) => {
      const diff = new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
      return historyUrut === "asc" ? diff : -diff;
    });

  const hasHistoryFilter =
    historySearch.trim() !== "" ||
    historyJenis !== "all" ||
    historyPenguji !== "all" ||
    historyDari !== "" ||
    historySampai !== "" ||
    historyUrut !== "desc";

  const resetHistoryFilters = () => {
    setHistorySearch("");
    setHistoryJenis("all");
    setHistoryPenguji("all");
    setHistoryDari("");
    setHistorySampai("");
    setHistoryUrut("desc");
  };

  const baseNilai = Math.round((Number(nilaiBacaan || 0) + Number(nilaiKelancaran || 0) + Number(nilaiSikap || 0)) / 3);
  const finalNilai = (jenisUjian === "ujian_itqon" && isLulus) ? Math.min(100, baseNilai + 10) : baseNilai;

  const handleSave = async () => {
    if (!selectedSantriId) { setError("Pilih santri terlebih dahulu"); return; }
    setSaving(true);
    setError(null);
    try {
      const selectedSantriData = allSantri.find(s => s.id === selectedSantriId);
      const pengampuId = selectedSantriData?.pengampu_id;

      const bedaSurahSimpan = Boolean(selectedSurah && selectedSurahAkhir && selectedSurahAkhir.nomor !== selectedSurah.nomor);
      const finalAyatDari = ayatDari || 1;
      const finalAyatKe = bedaSurahSimpan ? (ayatKe || 1) : Math.max(finalAyatDari, ayatKe || finalAyatDari);

      const body = {
        santri_id: selectedSantriId,
        pegawai_id: pengampuId || undefined,
        tanggal,
        jenis_ujian: jenisUjian,
        juz: jenisUjian === "ujian_itqon" 
          ? juz 
          : detectJuzFromUjian({
              surah_nomor: selectedSurah?.nomor,
              surah_selesai_nomor: selectedSurahAkhir?.nomor,
              catatan,
              jumlah_halaman: jumlahHalaman
            }) || undefined,
        juz_mulai: jenisUjian === "ujian_itqon" ? juzMulai : undefined,
        surah_nomor: selectedSurah?.nomor,
        surah_nama: selectedSurah?.nama_latin,
        surah_selesai_nomor: selectedSurahAkhir?.nomor,
        surah_selesai_nama: selectedSurahAkhir?.nama_latin,
        ayat_dari: finalAyatDari,
        ayat_ke: finalAyatKe,
        rentang_bersambung: rentangBersambung,
        jumlah_halaman: jumlahHalaman,
        nilai_bacaan: nilaiBacaan,
        nilai_kelancaran: nilaiKelancaran,
        nilai_sikap: nilaiSikap,
        nilai_akhir: finalNilai,
        is_lulus: isLulus,
        catatan: catatan || undefined };

      const res = await fetch("/api/halaqoh/ujian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body) });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan ujian");
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
      setSelectedSantriId("");
      setCatatan("");
      await fetchData();
      notifyRaporRefresh();
    } catch (e: any) {
      setError(e.message || "Terjadi kesalahan");
    } finally {
      setSaving(false);
    }
  };

  const handleEditRow = (row: UjianRecord) => {
    const sId = row.santri_id || allSantri.find(s => s.nama_lengkap === row.santri?.nama_lengkap)?.id;
    if (sId) setSelectedSantriId(sId);
    if (row.jenis_ujian) setJenisUjian(row.jenis_ujian as any);
    if (row.nilai_bacaan) setNilaiBacaan(row.nilai_bacaan);
    if (row.nilai_kelancaran) setNilaiKelancaran(row.nilai_kelancaran);
    if (row.nilai_sikap) setNilaiSikap(row.nilai_sikap);
    if (row.catatan) setCatatan(row.catatan || "");
    if (row.juz) setJuz(row.juz);
    if (row.jumlah_halaman) setJumlahHalaman(row.jumlah_halaman);
    setRentangBersambung(row.rentang_bersambung !== false);

    if (row.surah_nomor) {
      const sFound = surahList.find(s => s.nomor === row.surah_nomor);
      if (sFound) {
        setSelectedSurah(sFound);
        const endFound = row.surah_selesai_nomor
          ? surahList.find(s => s.nomor === row.surah_selesai_nomor)
          : null;
        setSelectedSurahAkhir(endFound || sFound);
      }
    }
    if (row.ayat_dari) setAyatDari(row.ayat_dari);
    if (row.ayat_ke) setAyatKe(row.ayat_ke);
    if (row.jenis_ujian === "ujian_itqon") {
      const selesai = Math.min(30, Math.max(1, Number(row.juz) || 5));
      let mulai = row.juz_mulai !== undefined && row.juz_mulai !== null
        ? Number(row.juz_mulai)
        : 1;
      mulai = Math.min(30, Math.max(1, Number.isFinite(mulai) ? mulai : 1));
      if (mulai > selesai) mulai = selesai;
      setJuzMulai(mulai);
      setJuz(selesai);
      const preset = ITQON_PRESETS.some(p => p.mulai === mulai && p.selesai === selesai);
      setItqonMode(preset ? "per5" : "custom");
    }

    window.scrollTo({ top: 320, behavior: "smooth" });
  };

  const handleDeleteRow = async (row: UjianRecord) => {
    if (deletingId) return;
    const nama = row.santri?.nama_lengkap || "santri";
    const materi = row.jenis_ujian === "ujian_itqon" ? getRentangJuzItqon(row).label : row.surah_nama || "-";
    if (!window.confirm(`Hapus riwayat ujian ${nama} (${materi})? Data yang sudah dihapus tidak dapat dikembalikan.`)) return;

    setDeletingId(row.id);
    setHistoryNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/halaqoh/ujian?id=${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal menghapus riwayat ujian");
      setHistory((prev) => prev.filter((item) => item.id !== row.id));
      notifyRaporRefresh();
      setHistoryNotice(`Riwayat ujian ${nama} berhasil dihapus.`);
      setTimeout(() => setHistoryNotice(null), 4000);
    } catch (e: any) {
      setError(e.message || "Gagal menghapus riwayat ujian");
    } finally {
      setDeletingId(null);
    }
  };

  const formatTanggal = (s: string) =>
    new Date(s).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const inputStyle: React.CSSProperties = {
    width: "100%", borderRadius: 13, border: "1.5px solid #e2e8f0",
    padding: "11px 14px", fontSize: 14, fontWeight: 600, outline: "none",
    background: "#fdf8f0", color: "#1e293b", transition: "border-color 0.2s" };

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 12, fontWeight: 800, color: "#475569",
    textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 };

  const filterInputStyle: React.CSSProperties = {
    width: "100%", borderRadius: 10, border: "1.5px solid #e2e8f0",
    padding: "9px 12px", fontSize: 12, fontWeight: 700, outline: "none",
    background: "#f8fafc", color: "#1e293b", minHeight: 38, boxSizing: "border-box" };

  const filterLabelStyle: React.CSSProperties = {
    display: "block", fontSize: 10, fontWeight: 800, color: "#64748b",
    textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5 };

  return (
    <div className="page-container">
      {/* ── BACK BUTTON ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Link
          href="/halaqoh"
          style={{
            width: 40, height: 40, background: "white", border: "1.5px solid #e2e8f0",
            borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center",
            color: "#475569", textDecoration: "none", boxShadow: "0 2px 6px rgba(0,0,0,0.04)" }}
        >
          <ArrowLeft size={18} />
        </Link>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#64748b" }}>Kembali ke Halaqoh</span>
      </div>

      {/* ── HERO BANNER ── */}
      <div className="hero-banner">
        <div style={{ position: "absolute", top: 0, right: 0, width: 256, height: 256, background: "rgba(221, 193, 146, 0.15)", borderRadius: "50%", filter: "blur(40px)", transform: "translate(30%, -50%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, width: 192, height: 192, background: "rgba(221, 193, 146, 0.1)", borderRadius: "50%", filter: "blur(40px)", transform: "translate(-25%, 50%)", pointerEvents: "none" }} />

        <div style={{ position: "relative", zIndex: 1, flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(221, 193, 146, 0.18)", padding: "5px 12px", borderRadius: 20, border: "1px solid rgba(221, 193, 146, 0.4)", width: "fit-content", marginBottom: 8 }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#ddc192", boxShadow: "0 0 6px rgba(221, 193, 146, 0.9)" }} />
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.5px", color: "#fdf8f0", textTransform: "uppercase" }}>Pengujian Tahfidz Santri</span>
          </div>
          <h1 style={{ fontSize: "clamp(20px, 4vw, 30px)", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, color: "white" }}>
            <Award size={26} color="#ddc192" /> Ujian Tahfidz &amp; Itqon
          </h1>
          <p style={{ marginTop: "6px", color: "rgba(253, 248, 240, 0.9)", fontSize: 14, margin: "6px 0 0" }}>
            Penilaian Ujian Pekanan, Bulanan, Target, &amp; Ujian Itqon (Bonus +10)
          </p>
        </div>

        <div style={{ position: "relative", zIndex: 1, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <Link
            href="/halaqoh/monitoring"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "#22c55e",
              color: "white",
              padding: "10px 18px",
              borderRadius: 14,
              fontSize: 13,
              fontWeight: 800,
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(34,197,94,0.35)",
              whiteSpace: "nowrap"
            }}
          >
            <Target size={16} /> Pantau Monitoring Nilai
          </Link>
        </div>
      </div>

      {/* ── MAIN FORM CARD ── */}
      <div style={{ background: "white", borderRadius: 24, padding: "28px 32px", border: "1.5px solid #ebdcc3", boxShadow: "0 4px 20px rgba(85,0,0,0.03)", display: "flex", flexDirection: "column", gap: 24 }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#550000", display: "flex", alignItems: "center", gap: 10 }}>
            <Award size={22} color="#550000" /> Form Penginputan Ujian
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#f8fafc", padding: "6px 14px", borderRadius: 12, border: "1.5px solid #e2e8f0" }}>
            <label style={{ fontSize: 12, fontWeight: 800, color: "#475569", margin: 0 }}>TANGGAL UJIAN:</label>
            <input 
              type="date" 
              value={tanggal} 
              onChange={e => setTanggal(e.target.value)} 
              style={{ border: "none", background: "transparent", fontSize: 14, fontWeight: 800, color: "#1e293b", outline: "none", cursor: "pointer" }} 
            />
          </div>
        </div>

        {/* STEP 1: Jenis Ujian */}
        <div>
          <label style={{ ...labelStyle, fontSize: 13, color: "#1e293b", marginBottom: 12 }}>
            <span style={{ background: "#550000", color: "white", width: 20, height: 20, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, marginRight: 8 }}>1</span>
            PILIH JENIS UJIAN
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            {JENIS_UJIAN_OPT.map(j => {
              const isSelected = jenisUjian === j.val;
              return (
                <div
                  key={j.val}
                  onClick={() => setJenisUjian(j.val)}
                  style={{
                    padding: "16px 18px", borderRadius: 16, cursor: "pointer",
                    border: isSelected ? `2px solid ${j.color}` : "1.5px solid #e2e8f0",
                    background: isSelected ? j.bg : "#f8fafc",
                    boxShadow: isSelected ? "0 4px 12px rgba(0,0,0,0.06)" : "none",
                    transition: "all 0.15s" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 800, fontSize: 14, color: isSelected ? j.color : "#334155", marginBottom: 4 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: "white", display: "flex", alignItems: "center", justifyContent: "center", color: j.color, border: `1px solid ${j.border}`, flexShrink: 0 }}>
                      {j.icon}
                    </div>
                    {j.label}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Cakupan: {j.target}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 2: Pilih Santri */}
        <div>
          <label style={{ ...labelStyle, fontSize: 13, color: "#1e293b", marginBottom: 12 }}>
            <span style={{ background: "#550000", color: "white", width: 20, height: 20, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, marginRight: 8 }}>2</span>
            PILIH SANTRI
          </label>

          {selectedSantri ? (
            <div style={{ background: "#fff5f5", border: "1.5px solid #fecaca", borderRadius: 16, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontWeight: 900, color: "#550000", fontSize: 15 }}>{selectedSantri.nama_lengkap}</div>
                <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600, marginTop: 2 }}>
                  NIS: {selectedSantri.nis || "—"} · Kelas: {selectedSantri.kelas?.nama || "—"}
                </div>
              </div>
              <button
                onClick={() => setSelectedSantriId("")}
                style={{ background: "white", border: "1.5px solid #fecaca", borderRadius: 10, padding: "8px 16px", color: "#dc2626", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
              >
                Ganti Santri
              </button>
            </div>
          ) : (
            <div>
              <div style={{ position: "relative", marginBottom: 8 }}>
                <Search size={16} color="#94a3b8" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Ketik nama atau NIS santri..."
                  style={{ ...inputStyle, paddingLeft: 40 }}
                  onFocus={e => (e.currentTarget.style.borderColor = "#550000")}
                  onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")}
                />
              </div>
              <div className="custom-scrollbar" style={{ maxHeight: 200, overflowY: "auto", border: "1.5px solid #e2e8f0", borderRadius: 16, background: "white" }}>
                {filteredSantri.slice(0, 20).map(s => (
                  <div
                    key={s.id}
                    onClick={() => setSelectedSantriId(s.id)}
                    style={{ padding: "12px 18px", borderBottom: "1px solid #f1f5f9", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#fdf8f0")}
                    onMouseLeave={e => (e.currentTarget.style.background = "white")}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: "#1e293b", fontSize: 13 }}>{s.nama_lengkap}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>NIS: {s.nis || "—"} · {s.kelas?.nama}</div>
                    </div>
                    <CheckCircle2 size={16} color="#550000" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* STEP 3: Detail Ujian & Nilai (Hanya muncul jika santri sudah dipilih) */}
        {selectedSantri && (
          <>
            {/* Details */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>

              {jenisUjian === "ujian_itqon" ? (
                <>
                  <div>
                    <label style={labelStyle}>Rentang Juz Ujian Itqon</label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setItqonMode("per5");
                          if (!ITQON_PRESETS.some(p => p.mulai === juzMulai && p.selesai === juz)) {
                            setJuzMulai(1);
                            setJuz(5);
                          }
                        }}
                        style={{
                          padding: "9px 14px",
                          borderRadius: 10,
                          border: itqonMode === "per5" ? "1.5px solid transparent" : "1.5px solid #e2e8f0",
                          background: itqonMode === "per5" ? "#550000" : "white",
                          color: itqonMode === "per5" ? "white" : "#475569",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Per 5 Juz
                      </button>
                      <button
                        type="button"
                        onClick={() => setItqonMode("custom")}
                        style={{
                          padding: "9px 14px",
                          borderRadius: 10,
                          border: itqonMode === "custom" ? "1.5px solid transparent" : "1.5px solid #e2e8f0",
                          background: itqonMode === "custom" ? "#550000" : "white",
                          color: itqonMode === "custom" ? "white" : "#475569",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Rentang Kustom
                      </button>
                    </div>
                    <div style={{ marginTop: 6, fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                      {itqonMode === "per5" ? "Default: kelipatan 5 Juz" : `Juz ${juzMulai} sampai Juz ${juz}`}
                    </div>
                  </div>
                  {itqonMode === "per5" ? (
                    <div>
                      <label style={labelStyle}>Pilihan Per 5 Juz</label>
                      <select
                        value={`${juzMulai}-${juz}`}
                        onChange={e => {
                          const [mulai, selesai] = e.target.value.split("-").map(Number);
                          setJuzMulai(mulai);
                          setJuz(selesai);
                        }}
                        style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
                        onFocus={e => (e.currentTarget.style.borderColor = "#550000")} onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")}
                      >
                        {ITQON_PRESETS.map(p => (
                          <option key={`${p.mulai}-${p.selesai}`} value={`${p.mulai}-${p.selesai}`}>
                            Juz {p.mulai} – Juz {p.selesai}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label style={labelStyle}>Dari Juz (1–30)</label>
                        <select
                          value={juzMulai}
                          onChange={e => {
                            const n = Number(e.target.value);
                            setJuzMulai(n);
                            if (juz < n) setJuz(n);
                          }}
                          style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
                          onFocus={e => (e.currentTarget.style.borderColor = "#550000")} onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")}
                        >
                          {ITQON_ALL_JUST.map(n => (
                            <option key={n} value={n}>Juz {n}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Sampai Juz (1–30)</label>
                        <select
                          value={juz}
                          onChange={e => {
                            const n = Number(e.target.value);
                            setJuz(n);
                            if (juzMulai > n) setJuzMulai(n);
                          }}
                          style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
                          onFocus={e => (e.currentTarget.style.borderColor = "#550000")} onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")}
                        >
                          {ITQON_ALL_JUST.map(n => (
                            <option key={n} value={n}>Juz {n}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 140px), 1fr))", gap: 16 }}>
                  <SurahPicker surahList={surahList} selected={selectedSurah} onSelect={(s) => { setSelectedSurah(s); setSelectedSurahAkhir(s); }} label="Dari Surah" />
                  <SurahPicker surahList={surahList} selected={selectedSurahAkhir} onSelect={setSelectedSurahAkhir} label="Sampai Surah" />
                </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Jumlah Halaman (Standar Madinah)</label>
                    <input type="text" inputMode="numeric" pattern="[0-9]*" value={jumlahHalaman || ""} onChange={e => setJumlahHalaman(Number(e.target.value) || 0)} style={inputStyle}
                      onFocus={e => (e.currentTarget.style.borderColor = "#550000")} onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")} />
                  </div>
                </>
              )}
            </div>

            {selectedSurah && bedaSurah && jenisUjian !== "ujian_itqon" && (
              <div style={{ background: rentangBersambung ? "#fff7ed" : "#f0fdf4", border: `1.5px solid ${rentangBersambung ? "#fed7aa" : "#bbf7d0"}`, borderRadius: 16, padding: "14px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#550000", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
                    Mode Rentang Surah
                  </div>
                  <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.5 }}>
                    {rentangBersambung
                      ? "Surah di antara surah awal dan akhir ikut dihitung (rentang bersambung)."
                      : "Hanya surah awal dan surah akhir yang dihitung; surah di antaranya dilewati."}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label="Mode rentang surah">
                  <button
                    type="button"
                    aria-pressed={rentangBersambung}
                    onClick={() => setRentangBersambung(true)}
                    style={{ padding: "9px 14px", borderRadius: 10, border: rentangBersambung ? "1.5px solid transparent" : "1.5px solid #cbd5e1", background: rentangBersambung ? "#550000" : "white", color: rentangBersambung ? "white" : "#475569", fontSize: 12, fontWeight: 800, cursor: "pointer" }}
                  >
                    Bersambung
                  </button>
                  <button
                    type="button"
                    aria-pressed={!rentangBersambung}
                    onClick={() => setRentangBersambung(false)}
                    style={{ padding: "9px 14px", borderRadius: 10, border: !rentangBersambung ? "1.5px solid transparent" : "1.5px solid #cbd5e1", background: !rentangBersambung ? "#550000" : "white", color: !rentangBersambung ? "white" : "#475569", fontSize: 12, fontWeight: 800, cursor: "pointer" }}
                  >
                    Tidak Bersambung
                  </button>
                </div>
              </div>
            )}

            {/* Ayat Dari & Sampai */}
            {selectedSurah && jenisUjian !== "ujian_itqon" && (
              bedaSurah && surahTerakhir ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 14 }}>
                  <div style={{ background: "#f8fafc", borderRadius: 16, padding: 18, border: "1.5px solid #e2e8f0" }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: "#550000", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 12 }}>
                      Surah Pertama · {selectedSurah.nomor}. {selectedSurah.nama_latin}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 110px), 1fr))", gap: 10 }}>
                      <div>
                        <label style={labelStyle}>Dari Ayat</label>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button type="button" onClick={() => setAyatDari(prev => Math.max(1, (prev || 1) - 1))} style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>-</button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={ayatDari === 0 ? "" : ayatDari}
                            onChange={e => {
                              const val = e.target.value;
                              if (val === "") setAyatDari(0);
                              else {
                                const n = parseInt(val);
                                if (!isNaN(n)) setAyatDari(n);
                              }
                            }}
                            onBlur={() => {
                              let d = ayatDari;
                              if (!d || d < 1) d = 1;
                              else if (d > selectedSurah.total_ayat) d = selectedSurah.total_ayat;
                              setAyatDari(d);
                            }}
                            style={{ ...inputStyle, background: "white", textAlign: "center", fontWeight: 800, fontSize: 15 }}
                            onFocus={e => (e.currentTarget.style.borderColor = "#550000")}
                          />
                          <button type="button" onClick={() => setAyatDari(prev => Math.min(selectedSurah.total_ayat, (prev || 0) + 1))} style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>+</button>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Sampai Ayat</label>
                        <input type="text" readOnly value={selectedSurah.total_ayat} style={{ ...inputStyle, background: "#f1f5f9", textAlign: "center", fontWeight: 800, fontSize: 15, color: "#64748b" }} />
                        <div style={{ fontSize: 10, color: "#64748b", marginTop: 4, fontWeight: 700 }}>Akhir surah</div>
                      </div>
                    </div>
                  </div>
                  <div style={{ background: "#f8fafc", borderRadius: 16, padding: 18, border: "1.5px solid #e2e8f0" }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: "#550000", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 12 }}>
                      Surah Terakhir · {surahTerakhir.nomor}. {surahTerakhir.nama_latin}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 110px), 1fr))", gap: 10 }}>
                      <div>
                        <label style={labelStyle}>Dari Ayat</label>
                        <input type="text" readOnly value={1} style={{ ...inputStyle, background: "#f1f5f9", textAlign: "center", fontWeight: 800, fontSize: 15, color: "#64748b" }} />
                        <div style={{ fontSize: 10, color: "#64748b", marginTop: 4, fontWeight: 700 }}>Awal surah</div>
                      </div>
                      <div>
                        <label style={labelStyle}>Sampai Ayat (Maks: {surahTerakhir.total_ayat})</label>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button type="button" onClick={() => setAyatKe(prev => Math.max(1, (prev || 1) - 1))} style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>-</button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={ayatKe === 0 ? "" : ayatKe}
                            onChange={e => {
                              const val = e.target.value;
                              if (val === "") setAyatKe(0);
                              else {
                                const n = parseInt(val);
                                if (!isNaN(n)) setAyatKe(n);
                              }
                            }}
                            onBlur={() => {
                              let k = ayatKe;
                              if (!k || k < 1) k = 1;
                              else if (k > surahTerakhir.total_ayat) k = surahTerakhir.total_ayat;
                              setAyatKe(k);
                            }}
                            style={{ ...inputStyle, background: "white", textAlign: "center", fontWeight: 800, fontSize: 15 }}
                            onFocus={e => (e.currentTarget.style.borderColor = "#550000")}
                          />
                          <button type="button" onClick={() => setAyatKe(prev => Math.min(surahTerakhir.total_ayat, (prev || 0) + 1))} style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
<div style={{ background: "#f8fafc", borderRadius: 16, padding: 18, border: "1.5px solid #e2e8f0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 140px), 1fr))", gap: 14 }}>
                {/* Dari Ayat */}
                <div>
                  <label style={labelStyle}>Dari Ayat</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setAyatDari(prev => Math.max(1, (prev || 1) - 1))}
                      style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                    >-</button>
                    <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={ayatDari === 0 ? "" : ayatDari}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === "") setAyatDari(0);
                        else {
                          const n = parseInt(val);
                          if (!isNaN(n)) setAyatDari(n);
                        }
                      }}
                      onBlur={() => {
                        let d = ayatDari;
                        if (!d || d < 1) d = 1;
                        else if (selectedSurah && d > selectedSurah.total_ayat) d = selectedSurah.total_ayat;
                        setAyatDari(d);
                        if (ayatKe < d) setAyatKe(d);
                      }}
                      style={{ ...inputStyle, background: "white", textAlign: "center", fontWeight: 800, fontSize: 15 }}
                      onFocus={e => (e.currentTarget.style.borderColor = "#550000")}
                    />
                    <button
                      type="button"
                      onClick={() => setAyatDari(prev => Math.min(selectedSurah.total_ayat, (prev || 0) + 1))}
                      style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                    >+</button>
                  </div>
                </div>

                {/* Sampai Ayat */}
                <div>
                  <label style={labelStyle}>Sampai Ayat (Maks: {selectedSurah.total_ayat})</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setAyatKe(prev => Math.max(ayatDari || 1, (prev || 1) - 1))}
                      style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                    >-</button>
                    <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={ayatKe === 0 ? "" : ayatKe}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === "") setAyatKe(0);
                        else {
                          const n = parseInt(val);
                          if (!isNaN(n)) setAyatKe(n);
                        }
                      }}
                      onBlur={() => {
                        if (!ayatKe || ayatKe < (ayatDari || 1)) setAyatKe(ayatDari || 1);
                        else if (ayatKe > selectedSurah.total_ayat) setAyatKe(selectedSurah.total_ayat);
                      }}
                      style={{ ...inputStyle, background: "white", textAlign: "center", fontWeight: 800, fontSize: 15 }}
                      onFocus={e => (e.currentTarget.style.borderColor = "#550000")}
                    />
                    <button
                      type="button"
                      onClick={() => setAyatKe(prev => Math.min(selectedSurah.total_ayat, (prev || 0) + 1))}
                      style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e2e8f0", background: "white", color: "#550000", fontWeight: 900, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                    >+</button>
                  </div>
                </div>
              </div>
              )
            )}

            {/* Info rentang surah bersambung */}
            {selectedSurah && jenisUjian !== "ujian_itqon" && bedaSurah && rentangPreview?.multiSurah && (
              <div style={{ background: "#eff6ff", border: "1.5px solid #bfdbfe", borderRadius: 14, padding: "12px 14px", fontSize: 12, color: "#1e3a8a", lineHeight: 1.5 }}>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>{rentangBersambung ? "Rentang Surah Bersambung" : "Rentang Surah Tidak Bersambung"}</div>
                <div>{rentangPreview.catatanIndo}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {rentangPreview.rincian.map((item, idx) => {
                    const tampilRentang = !item.penuh || idx === 0 || idx === rentangPreview.rincian.length - 1;
                    return (
                      <span
                        key={`${item.nomor}-${idx}`}
                        style={{ background: "white", border: "1px solid #bfdbfe", borderRadius: 8, padding: "3px 8px", fontSize: 11, fontWeight: 700, color: "#1e3a8a" }}
                      >
                        {item.nama_latin}{tampilRentang ? ` (${item.dari_ayat}–${item.sampai_ayat})` : ""}
                      </span>
                    );
                  })}
                </div>
                <div style={{ marginTop: 6, fontWeight: 800 }}>Total: {jumlahHalaman} Halaman</div>
              </div>
            )}

            {/* Score Selectors */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
              <NumericScoreSelector label="Nilai Kelancaran" value={nilaiKelancaran} onChange={setNilaiKelancaran} />
              <NumericScoreSelector label="Nilai Fashohah (Tajwid/Bacaan)" value={nilaiBacaan} onChange={setNilaiBacaan} />
              <TextScoreSelector label="Nilai Adab & Sikap" value={nilaiSikap} onChange={setNilaiSikap} />
            </div>

            {/* Calculation Summary Box */}
            <div style={{ background: "#fff5f5", borderRadius: 18, padding: "20px 24px", border: "1.5px solid #fecaca" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#550000", textTransform: "uppercase", letterSpacing: "0.04em" }}>Kalkulasi Nilai Ujian:</span>
                <span style={{ fontSize: 32, fontWeight: 900, color: "#550000" }}>{finalNilai}</span>
              </div>
              <div style={{ fontSize: 13, color: "#475569", background: "white", padding: "10px 14px", borderRadius: 10, border: "1px solid #ebdcc3", fontWeight: 600 }}>
                (Kelancaran: <strong>{nilaiKelancaran}</strong> + Fashohah: <strong>{nilaiBacaan}</strong> + Adab: <strong>{nilaiSikap}</strong>) ÷ 3 = <strong style={{ color: "#550000" }}>{finalNilai}</strong>
              </div>
            </div>

            {/* Catatan */}
            <div>
              <label style={labelStyle}>Catatan Penguji (Opsional)</label>
              <input type="text" value={catatan} onChange={e => setCatatan(e.target.value)} placeholder="Catatan evaluasi kelancaran hafalan..." style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = "#550000")} onBlur={e => (e.currentTarget.style.borderColor = "#e2e8f0")} />
            </div>

            {error && (
              <div style={{ background: "#fef2f2", color: "#dc2626", padding: "12px 18px", borderRadius: 12, border: "1px solid #fecaca", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}
            {saved && (
              <div style={{ background: "#ecfdf5", color: "#059669", padding: "12px 18px", borderRadius: 12, border: "1px solid #a7f3d0", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 size={16} /> Data ujian berhasil disimpan!
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={handleSave}
              disabled={saving || !selectedSantriId}
              style={{
                background: saving || !selectedSantriId ? "#cbd5e1" : "#550000",
                color: "white", padding: "14px 28px", borderRadius: 16,
                border: "none", fontWeight: 800, fontSize: 15, cursor: saving || !selectedSantriId ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                boxShadow: saving || !selectedSantriId ? "none" : "0 4px 14px rgba(85,0,0,0.3)",
                transition: "all 0.2s" }}
            >
              <Save size={18} /> {saving ? "Menyimpan..." : "Simpan Nilai Ujian"}
            </button>
          </>
        )}
      </div>

      {/* ── HISTORY TABLE ── */}
      <div style={{ background: "white", borderRadius: 20, border: "1.5px solid #e2e8f0", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", overflow: "hidden" }}>
        <div style={{ padding: "16px 24px", borderBottom: "1.5px solid #f1f5f9" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ fontWeight: 800, color: "#1e293b", fontSize: 15, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Award size={18} color="#550000" /> Riwayat Ujian Tahfidz
              <span style={{ background: "#f1f5f9", color: "#475569", padding: "3px 9px", borderRadius: 99, fontSize: 10.5, fontWeight: 800 }}>
                {history.length === 0
                  ? "0 data"
                  : filteredHistory.length === history.length
                    ? `${history.length} data`
                    : `${filteredHistory.length} / ${history.length} data`}
              </span>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={resetHistoryFilters}
                disabled={!hasHistoryFilter}
                style={{
                  background: hasHistoryFilter ? "#fff5f5" : "#f8fafc",
                  border: `1.5px solid ${hasHistoryFilter ? "#fecaca" : "#e2e8f0"}`,
                  color: hasHistoryFilter ? "#dc2626" : "#94a3b8",
                  padding: "7px 12px",
                  borderRadius: 9,
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: hasHistoryFilter ? "pointer" : "not-allowed",
                }}
              >
                Reset Filter
              </button>
            )}
          </div>

          {history.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14, alignItems: "flex-end" }}>
              <div style={{ flex: "2 1 240px", minWidth: 210 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-search">Cari Nama / NIS / Materi / Penguji</label>
                <div style={{ position: "relative" }}>
                  <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    id="filter-history-search"
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Ketik nama, NIS, surah, penguji..."
                    style={{ ...filterInputStyle, paddingLeft: 34 }}
                  />
                </div>
              </div>
              <div style={{ flex: "1 1 150px", minWidth: 140 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-jenis">Jenis Ujian</label>
                <select
                  id="filter-history-jenis"
                  value={historyJenis}
                  onChange={(e) => setHistoryJenis(e.target.value)}
                  style={{ ...filterInputStyle, appearance: "none", cursor: "pointer" }}
                >
                  <option value="all">Semua Jenis</option>
                  {JENIS_UJIAN_OPT.map((j) => (
                    <option key={j.val} value={j.val}>{j.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ flex: "1 1 170px", minWidth: 155 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-penguji">Penguji</label>
                <select
                  id="filter-history-penguji"
                  value={historyPenguji}
                  onChange={(e) => setHistoryPenguji(e.target.value)}
                  style={{ ...filterInputStyle, appearance: "none", cursor: "pointer" }}
                >
                  <option value="all">Semua Penguji</option>
                  {pengujiOptions.map((nama) => (
                    <option key={nama} value={nama}>{nama}</option>
                  ))}
                </select>
              </div>
              <div style={{ flex: "1 1 145px", minWidth: 135 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-dari">Dari Tanggal</label>
                <input
                  id="filter-history-dari"
                  type="date"
                  value={historyDari}
                  onChange={(e) => setHistoryDari(e.target.value)}
                  style={filterInputStyle}
                />
              </div>
              <div style={{ flex: "1 1 145px", minWidth: 135 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-sampai">Sampai Tanggal</label>
                <input
                  id="filter-history-sampai"
                  type="date"
                  value={historySampai}
                  onChange={(e) => setHistorySampai(e.target.value)}
                  style={filterInputStyle}
                />
              </div>
              <div style={{ flex: "1 1 125px", minWidth: 120 }}>
                <label style={filterLabelStyle} htmlFor="filter-history-urut">Urutkan</label>
                <select
                  id="filter-history-urut"
                  value={historyUrut}
                  onChange={(e) => setHistoryUrut(e.target.value as "desc" | "asc")}
                  style={{ ...filterInputStyle, appearance: "none", cursor: "pointer" }}
                >
                  <option value="desc">Terbaru</option>
                  <option value="asc">Terlama</option>
                </select>
              </div>
            </div>
          )}

          {historyNotice && (
            <div style={{ marginTop: 12, background: "#ecfdf5", color: "#059669", padding: "9px 14px", borderRadius: 10, border: "1px solid #a7f3d0", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={15} /> {historyNotice}
            </div>
          )}
          {error && !selectedSantri && (
            <div style={{ marginTop: 12, background: "#fef2f2", color: "#dc2626", padding: "9px 14px", borderRadius: 10, border: "1px solid #fecaca", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}
        </div>

        {history.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>Belum ada riwayat ujian</div>
        ) : filteredHistory.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>Tidak ada riwayat ujian yang sesuai filter/pencarian.</div>
        ) : (
          <div className="custom-scrollbar" style={{ overflowX: "auto" }}>
            <div className="w-full overflow-x-auto">
<table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 850 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  {["Tanggal", "Santri", "Jenis Ujian", "Materi", "Nilai Akhir", "Penguji", "Aksi"].map((h, i) => (
                    <th key={i} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((row, i) => {
                  const info = JENIS_UJIAN_OPT.find(j => j.val === row.jenis_ujian) || JENIS_UJIAN_OPT[0];
                  const materiInfo = formatMateriUjianTahfidz(row);
                  return (
                    <tr key={row.id} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                      <td style={{ padding: "12px 16px", color: "#64748b", fontWeight: 600, whiteSpace: "nowrap" }}>{formatTanggal(row.tanggal)}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 800, color: "#1e293b", whiteSpace: "nowrap" }}>{row.santri?.nama_lengkap}</td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <span style={{ padding: "3px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700, border: `1px solid ${info.border}`, background: info.bg, color: info.color }}>
                          {info.label}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "#475569" }}>
                        {row.jenis_ujian === "ujian_itqon" ? getRentangJuzItqon(row).label : materiInfo.displayTitle || row.surah_nama || "—"}
                      </td>
                      <td style={{ padding: "12px 16px", fontWeight: 900, color: "#059669", fontSize: 14 }}>{row.nilai_akhir}</td>
                      <td style={{ padding: "12px 16px", color: "#64748b", fontSize: 12, whiteSpace: "nowrap" }}>{row.pegawai?.nama_lengkap}</td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleEditRow(row)}
                            style={{
                              background: "#fff5f5", border: "1px solid #fecaca", color: "#550000",
                              padding: "4px 12px", borderRadius: 8, fontWeight: 800, fontSize: 11,
                              cursor: "pointer", transition: "all 0.15s",
                              display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            <Pencil size={12} /> Edit Ujian
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row)}
                            disabled={deletingId === row.id}
                            title="Hapus riwayat ujian"
                            style={{
                              background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626",
                              padding: "4px 10px", borderRadius: 8, fontWeight: 800, fontSize: 11,
                              cursor: deletingId === row.id ? "wait" : "pointer",
                              opacity: deletingId === row.id ? 0.6 : 1,
                              display: "inline-flex", alignItems: "center", gap: 4,
                              transition: "all 0.15s" }}
                          >
                            <Trash2 size={12} /> {deletingId === row.id ? "Menghapus..." : "Hapus"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
</div>
          </div>
        )}
      </div>
    </div>
  );
}
