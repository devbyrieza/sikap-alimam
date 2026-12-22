"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Swal from "sweetalert2";
import {
  BookOpen,
  Loader2,
  Save,
  Users,
  Lightbulb,
  BarChart3,
  ArrowLeft,
  Trash2,
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
} from "lucide-react";

import ModuleTabs from "@/components/ModuleTabs";
import { getOfficialNis } from "@/lib/officialSantri";
import { getLaporanNilaiAccess } from "@/lib/permissions";
import { bulatkanNilaiRapor, ringkasNilaiMapel } from "@/lib/nilaiAkhir";
import { getMapelKkm } from "@/lib/kkm";

const T = {
  primary: "#550000",
  accent: "#ddc192",
  accentDark: "#b89758",
  bgSoft: "#fdf8f0",
  border: "#ebdcc3",
  headerSoft: "#fdf5f5",
  rowAlt: "#fdfcf9",
  success: "#15803d",
  successBg: "#dcfce7",
  danger: "#b91c1c",
  dangerBg: "#fee2e2",
  heroFrom: "#550000",
  heroTo: "#7a0000",
};

interface Kelas {
  id: string;
  nama: string;
  jenjang?: string;
}

interface MapelItem {
  id: string;
  nama: string;
}

interface Santri {
  id: string;
  nama_lengkap: string;
  nis?: string;
}

interface FormNilai {
  harian_pts: string;
  kompetensi_pts: string;
  sikap_pts: string;
  pts: string;
  harian_pas: string;
  kompetensi_pas: string;
  sikap_pas: string;
  pas: string;
}

const EMPTY_NILAI: FormNilai = {
  harian_pts: "",
  kompetensi_pts: "",
  sikap_pts: "",
  pts: "",
  harian_pas: "",
  kompetensi_pas: "",
  sikap_pas: "",
  pas: "",
};

const SEMESTER_LIST = ["Ganjil", "Genap"];
const TAHUN_AJARAN_LIST = ["2026/2027", "2027/2028"];

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? "-" : n.toFixed(1);

const fmtRapor = (n: number | null | undefined) => {
  const bulat = bulatkanNilaiRapor(n);
  return bulat === null ? "-" : String(bulat);
};

const toneOf = (n: number | null | undefined, kkm: number) => {
  const bulat = bulatkanNilaiRapor(n);
  if (bulat === null) return { color: "#94a3b8", bg: T.bgSoft };
  return bulat >= kkm
    ? { color: T.success, bg: T.successBg }
    : { color: T.danger, bg: T.dangerBg };
};

export default function InputNilaiPage() {
  const [step, setStep] = useState(1);
  const [jenjangFilter, setJenjangFilter] = useState("");
  const [kelas_id, setKelasId] = useState("");
  const [mapel_id, setMapelId] = useState("");
  const [namaMapelCustom, setNamaMapelCustom] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [tahun_ajaran, setTahunAjaran] = useState("2026/2027");

  const [master, setMaster] = useState<{
    kelas: Kelas[];
    mapel: Record<string, MapelItem[]>;
    asatidzmMapel: { id: string; pegawai_id: string; mapel_id: string; kelas_id: string }[];
    asatidz: { id: string; nama_lengkap: string }[];
  } | null>(null);

  const isSpecialClass = useMemo(() => {
    const selectedKelasInfo = master?.kelas.find((k) => k.id === kelas_id);
    const nama = selectedKelasInfo?.nama.toLowerCase() || "";
    return nama.includes("11 ma") || nama.includes("12 ma");
  }, [kelas_id, master]);

  const [asatidId, setAsatidId] = useState("");
  const [asatidMapelStr, setAsatidMapelStr] = useState("");
  const [isAdminSuper, setIsAdminSuper] = useState(false);
  const [canAccessLaporan, setCanAccessLaporan] = useState(false);

  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [inputData, setInputData] = useState<Record<string, FormNilai>>({});

  const [loadingKelas, setLoadingKelas] = useState(true);
  const [loadingSantri, setLoadingSantri] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  // Fetch profile & master data
  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/master").then((r) => r.json()),
      fetch("/api/pengaturan/kendali").then((r) => r.json()),
    ])
      .then(([profileRes, masterRes, settingRes]) => {
        if (settingRes?.config?.LOCK_INPUT_NILAI && !settingRes?.isAdminSuper) {
          setIsLocked(true);
        }
        const pegawaiObj = profileRes?.pegawai;
        const userObj = profileRes?.user;

        const access = getLaporanNilaiAccess({ user: userObj, pegawai: pegawaiObj });
        setCanAccessLaporan(access.canAccess);

        if (pegawaiObj?.id) setAsatidId(pegawaiObj.id);
        if (pegawaiObj?.mata_pelajaran) setAsatidMapelStr(pegawaiObj.mata_pelajaran);
        if (userObj?.role) {
          const role = (userObj.role || "").toLowerCase();
          setIsAdminSuper(
            ["admin_super", "kadiv_kurikulum", "kepala_sekolah", "mudir", "admin_rapor"].some((r) =>
              role.includes(r),
            ),
          );
        }
        if (masterRes) setMaster(masterRes);
      })
      .catch(() => {})
      .finally(() => setLoadingKelas(false));
  }, []);

  const availableJenjangs = useMemo(() => {
    const defaultJenjangs = ["MTs", "IL", "MA"];
    if (!master?.kelas) return defaultJenjangs;
    let uniqueJenjangs = Array.from(
      new Set(master.kelas.map((k) => k.jenjang).filter(Boolean)),
    ) as string[];

    if (!isAdminSuper && asatidId) {
      const allowedKelasIds =
        master?.asatidzmMapel.filter((am) => am.pegawai_id === asatidId).map((am) => am.kelas_id) || [];
      const allowedJenjangs = Array.from(
        new Set(
          master.kelas
            .filter((k) => allowedKelasIds.includes(k.id))
            .map((k) => k.jenjang)
            .filter(Boolean),
        ),
      ) as string[];

      if (asatidMapelStr) {
        const upperStr = asatidMapelStr.toUpperCase();
        if (
          upperStr.includes("[IL]") ||
          upperStr.includes("IL:") ||
          upperStr.includes("IL -") ||
          upperStr.includes("I'DAD") ||
          upperStr.includes("IDAD")
        ) {
          if (!allowedJenjangs.includes("IL")) allowedJenjangs.push("IL");
        }
        if (
          upperStr.includes("MA]") ||
          upperStr.includes("MA:") ||
          upperStr.includes("MA -") ||
          upperStr.includes("ALIYAH")
        ) {
          if (!allowedJenjangs.includes("MA")) allowedJenjangs.push("MA");
        }
        if (
          upperStr.includes("MTS]") ||
          upperStr.includes("MTS:") ||
          upperStr.includes("MTS -") ||
          upperStr.includes("TSANAWIYAH")
        ) {
          if (!allowedJenjangs.includes("MTs")) allowedJenjangs.push("MTs");
        }
      }

      if (allowedJenjangs.length > 0) uniqueJenjangs = allowedJenjangs;
    }

    const order = ["MTs", "IL", "MA"];
    return (uniqueJenjangs.length > 0 ? uniqueJenjangs : defaultJenjangs).sort(
      (a, b) => order.indexOf(a) - order.indexOf(b),
    );
  }, [master, isAdminSuper, asatidId, asatidMapelStr]);

  useEffect(() => {
    if (availableJenjangs.length === 1) setJenjangFilter(availableJenjangs[0]);
  }, [availableJenjangs]);

  const filteredKelasList = useMemo(() => {
    if (!jenjangFilter) return [];
    let list = (master?.kelas || []).filter((k) => k.jenjang === jenjangFilter);

    if (!isAdminSuper && asatidId) {
      const allowedKelasIds =
        master?.asatidzmMapel.filter((am) => am.pegawai_id === asatidId).map((am) => am.kelas_id) || [];
      const teacherClassList = list.filter((k) => allowedKelasIds.includes(k.id));
      if (teacherClassList.length > 0) list = teacherClassList;
    }

    return list;
  }, [jenjangFilter, master, isAdminSuper, asatidId]);

  useEffect(() => {
    if (filteredKelasList.length === 1) {
      setKelasId(filteredKelasList[0].id);
    } else if (kelas_id) {
      const exists = filteredKelasList.find((k) => k.id === kelas_id);
      if (!exists) setKelasId("");
    }
  }, [filteredKelasList, kelas_id]);

  const mapelList = useMemo(() => {
    let list = (kelas_id && master?.mapel?.[kelas_id]) || [];

    if (!isAdminSuper && asatidId) {
      const allowedMapelIds =
        master?.asatidzmMapel
          .filter((am) => am.pegawai_id === asatidId && am.kelas_id === kelas_id)
          .map((am) => am.mapel_id) || [];
      const teacherMapels = list.filter((m) => allowedMapelIds.includes(m.id));
      if (teacherMapels.length > 0) {
        list = teacherMapels;
      } else if (asatidMapelStr) {
        const lowerStr = asatidMapelStr.toLowerCase();
        const matched = list.filter((m) => lowerStr.includes(m.nama.toLowerCase()));
        if (matched.length > 0) list = matched;
      }
    }

    return list;
  }, [kelas_id, master, isAdminSuper, asatidId, asatidMapelStr]);

  useEffect(() => {
    if (mapelList.length === 1) {
      setMapelId(mapelList[0].id);
    } else if (mapel_id && !mapelList.some((m) => m.id === mapel_id)) {
      setMapelId("");
    }
  }, [mapelList, mapel_id]);

  const getDraftKey = useCallback(() => {
    const mId = isSpecialClass ? namaMapelCustom : mapel_id;
    return `nilai_draft_v3_${kelas_id}_${mId}_${semester}_${tahun_ajaran}`;
  }, [kelas_id, mapel_id, namaMapelCustom, isSpecialClass, semester, tahun_ajaran]);

  // Fetch santri + nilai existing (PTS & PAS) saat step 2
  const fetchStep2 = useCallback(async () => {
    if (!kelas_id || (!mapel_id && !namaMapelCustom) || !semester || !tahun_ajaran) return;
    setLoadingSantri(true);
    try {
      let urlNilai = `/api/nilai?kelas_id=${kelas_id}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahun_ajaran)}`;
      if (isSpecialClass) {
        urlNilai += `&nama_mapel_custom=${encodeURIComponent(namaMapelCustom)}`;
      } else {
        urlNilai += `&mapel_id=${mapel_id}`;
      }
      const [santriRes, nilaiRes] = await Promise.all([
        fetch(`/api/master/santri?kelas_id=${kelas_id}`),
        fetch(urlNilai),
      ]);
      const santriData = await santriRes.json();
      const nilaiData = await nilaiRes.json();

      const santri: Santri[] = santriData.santri || [];
      setSantriList(santri);

      // Ambil draft (jika ada)
      let draftData: Record<string, Partial<FormNilai>> = {};
      try {
        const draftStr = localStorage.getItem(getDraftKey());
        if (draftStr) {
          const parsed = JSON.parse(draftStr);
          if (
            parsed.kelas === kelas_id &&
            parsed.mapel === (isSpecialClass ? namaMapelCustom : mapel_id) &&
            parsed.semester === semester &&
            parsed.tahun === tahun_ajaran &&
            parsed.data
          ) {
            draftData = parsed.data;
          }
        }
      } catch {
        draftData = {};
      }

      const dbMap: Record<string, Record<string, string>> = {};
      (nilaiData.nilai || []).forEach((n: { santri: { id: string }; jenis: string; nilai: number }) => {
        if (!dbMap[n.santri.id]) dbMap[n.santri.id] = {};
        dbMap[n.santri.id][n.jenis] = String(n.nilai);
      });

      const map: Record<string, FormNilai> = {};
      santri.forEach((s) => {
        const db = dbMap[s.id] || {};
        const fromDb: FormNilai = {
          harian_pts: db["harian_pts"] ?? db["harian"] ?? "",
          kompetensi_pts: db["kompetensi_pts"] ?? db["kompetensi"] ?? "",
          sikap_pts: db["sikap_pts"] ?? db["sikap"] ?? "",
          pts: db["pts"] ?? db["ujian"] ?? "",
          harian_pas: db["harian_pas"] ?? "",
          kompetensi_pas: db["kompetensi_pas"] ?? "",
          sikap_pas: db["sikap_pas"] ?? "",
          pas: db["pas"] ?? db["ujian_akhir"] ?? "",
        };
        const draft = draftData[s.id] || {};
        const merged: FormNilai = { ...fromDb };
        for (const key of Object.keys(draft) as Array<keyof FormNilai>) {
          const val = draft[key];
          if (val !== undefined && val !== null && val !== "") merged[key] = String(val);
        }
        map[s.id] = merged;
      });
      setInputData(map);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal memuat data";
      Swal.fire({
        icon: "error",
        title: "Gagal Memuat Data",
        text: message,
        confirmButtonColor: "var(--primary)",
      });
    } finally {
      setLoadingSantri(false);
    }
  }, [kelas_id, mapel_id, namaMapelCustom, isSpecialClass, semester, tahun_ajaran, getDraftKey]);

  useEffect(() => {
    if (step === 2) fetchStep2();
  }, [step, fetchStep2]);

  // Autosave draft
  useEffect(() => {
    if (step === 2 && Object.keys(inputData).length > 0) {
      try {
        localStorage.setItem(
          getDraftKey(),
          JSON.stringify({
            kelas: kelas_id,
            mapel: isSpecialClass ? namaMapelCustom : mapel_id,
            semester,
            tahun: tahun_ajaran,
            data: inputData,
          }),
        );
      } catch {
        // abaikan quota error
      }
    }
  }, [inputData, step, kelas_id, mapel_id, namaMapelCustom, isSpecialClass, semester, tahun_ajaran, getDraftKey]);

  const handleInputChange = (santriId: string, field: keyof FormNilai, value: string) => {
    const num = value === "" ? "" : Math.min(100, Math.max(0, Number(value)));
    setInputData((prev) => ({
      ...prev,
      [santriId]: {
        ...(prev[santriId] || EMPTY_NILAI),
        [field]: String(num),
      },
    }));
  };

  const hitungRingkas = (data: FormNilai) =>
    ringkasNilaiMapel([
      { jenis: "harian_pts", nilai: data.harian_pts },
      { jenis: "kompetensi_pts", nilai: data.kompetensi_pts },
      { jenis: "sikap_pts", nilai: data.sikap_pts },
      { jenis: "pts", nilai: data.pts },
      { jenis: "harian_pas", nilai: data.harian_pas },
      { jenis: "kompetensi_pas", nilai: data.kompetensi_pas },
      { jenis: "sikap_pas", nilai: data.sikap_pas },
      { jenis: "pas", nilai: data.pas },
    ]);

  const handleDeleteMassal = async (santriId: string, santriName: string) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "Hapus Nilai?",
      text: `Yakin ingin menghapus SELURUH nilai ${santriName} untuk mapel ini di semester ${semester} tahun ${tahun_ajaran}?`,
      showCancelButton: true,
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
    });

    if (confirm.isConfirmed) {
      try {
        let urlHapus = `/api/nilai/hapus?santri_id=${santriId}&semester=${semester}&tahun_ajaran=${tahun_ajaran}`;
        if (isSpecialClass) {
          urlHapus += `&nama_mapel_custom=${encodeURIComponent(namaMapelCustom)}`;
        } else {
          urlHapus += `&mapel_id=${mapel_id}`;
        }
        const res = await fetch(urlHapus, { method: "DELETE" });
        if (res.ok) {
          Swal.fire("Terhapus!", "Nilai santri berhasil dihapus.", "success");
          fetchStep2();
        } else {
          Swal.fire("Gagal", "Gagal menghapus nilai.", "error");
        }
      } catch {
        Swal.fire("Error", "Terjadi kesalahan server.", "error");
      }
    }
  };

  const handleSimpan = async () => {
    const dataToSave = santriList
      .filter((s) => Boolean(inputData[s.id]))
      .map((s) => ({
        santri_id: s.id,
        nilai: inputData[s.id],
      }));

    if (dataToSave.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "Tidak Ada Nilai",
        text: "Isi minimal satu nilai terlebih dahulu sebelum menyimpan.",
        confirmButtonColor: "var(--primary)",
      });
      return;
    }

    const confirm = await Swal.fire({
      icon: "question",
      title: "Simpan Semua Nilai PTS & PAS?",
      html: `Menyimpan data nilai untuk <b>${dataToSave.length}</b> santri.`,
      showCancelButton: true,
      confirmButtonText: "Ya, Simpan",
      cancelButtonText: "Batal",
      confirmButtonColor: "var(--primary)",
    });

    if (!confirm.isConfirmed) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        data: dataToSave,
        kelas_id,
        semester,
        tahun_ajaran,
      };
      if (isSpecialClass) {
        payload.nama_mapel_custom = namaMapelCustom;
      } else {
        payload.mapel_id = mapel_id;
      }

      const res = await fetch("/api/nilai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan nilai");

      localStorage.removeItem(getDraftKey());

      Swal.fire({
        icon: "success",
        title: "Nilai Tersimpan!",
        html: `<b>${data.count}</b> sel nilai berhasil disimpan/diperbarui.`,
        confirmButtonColor: "var(--primary)",
      });
      fetchStep2();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan";
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: message,
        confirmButtonColor: "var(--primary)",
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedKelasNama = master?.kelas?.find((k) => k.id === kelas_id)?.nama || "";
  const selectedMapelNama = isSpecialClass
    ? namaMapelCustom
    : mapelList.find((m) => m.id === mapel_id)?.nama || "";
  const kkmMapel = getMapelKkm(selectedMapelNama);

  const inputCellStyle = (disabled: boolean) => ({
    fontSize: 15,
    padding: 10,
    textAlign: "center" as const,
    fontWeight: "bold",
    width: "100%",
    maxWidth: 82,
    margin: "0 auto",
    borderRadius: 10,
    border: `1px solid ${T.border}`,
    background: disabled ? "#f1f5f9" : T.bgSoft,
    outline: "none",
  });

  const autoCellStyle = (n: number | null | undefined, kkm: number) => {
    const tone = toneOf(n, kkm);
    return {
      display: "inline-block",
      padding: "6px 10px",
      borderRadius: 10,
      background: tone.bg,
      color: tone.color,
      fontWeight: 800,
      fontSize: 14,
      minWidth: 56,
      textAlign: "center" as const,
      border: `1px solid ${T.border}`,
    } as const;
  };

  return (
    <div className="page-container">
      {/* ── Hero Banner ── */}
      <div className="hero-banner">
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: 256,
            height: 256,
            background: "rgba(221, 193, 146, 0.15)",
            borderRadius: "50%",
            filter: "blur(40px)",
            transform: "translate(30%, -50%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: 192,
            height: 192,
            background: "rgba(221, 193, 146, 0.1)",
            borderRadius: "50%",
            filter: "blur(40px)",
            transform: "translate(-25%, 50%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 1, flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(221, 193, 146, 0.18)",
              padding: "5px 12px",
              borderRadius: 20,
              border: "1px solid rgba(221, 193, 146, 0.4)",
              width: "fit-content",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: T.accent,
                boxShadow: "0 0 6px rgba(221, 193, 146, 0.9)",
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.5px",
                color: "#fdf8f0",
                textTransform: "uppercase",
              }}
            >
              Penilaian & Evaluasi Santri
            </span>
          </div>
          <h1
            style={{
              fontSize: "clamp(20px, 4vw, 30px)",
              fontWeight: 800,
              margin: 0,
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              color: "white",
            }}
          >
            <BookOpen size={26} color={T.accent} /> Input Nilai Santri (PTS & PAS)
          </h1>
          <p style={{ marginTop: 6, color: "rgba(253, 248, 240, 0.9)", fontSize: 14, margin: "6px 0 0 0" }}>
            {step === 1
              ? "Satu lembar untuk input Nilai PTS dan PAS sekaligus, lengkap dengan kalkulasi otomatis."
              : `${selectedMapelNama} · Kelas ${selectedKelasNama} · Semester ${semester} · ${tahun_ajaran}`}
          </p>
        </div>

        {step === 2 && (
          <div style={{ position: "relative", zIndex: 1 }}>
            <button
              style={{
                background: "#ffffff",
                color: T.primary,
                padding: "10px 20px",
                borderRadius: 14,
                border: `1px solid ${T.accent}`,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                cursor: "pointer",
                fontWeight: 800,
                fontSize: 14,
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                transition: "all 0.2s",
              }}
              onClick={() => {
                setStep(1);
                setInputData({});
              }}
            >
              <ArrowLeft size={16} color={T.primary} /> Kembali
            </button>
          </div>
        )}
      </div>

      <ModuleTabs
        tabs={[
          { label: "Input Nilai", href: "/nilai", exact: true, icon: <BookOpen size={16} /> },
          ...(canAccessLaporan
            ? [{ label: "Laporan Nilai", href: "/nilai/rekap", exact: true, icon: <BarChart3 size={16} /> }]
            : []),
          { label: "Leger Mapel", href: "/nilai/leger", exact: true, icon: <FileSpreadsheet size={16} /> },
        ]}
      />

      {/* ── STEP 1: Pilih Parameter ─────────────────────────────────── */}
      {step === 1 && (
        <div
          className="w-full max-w-[680px] flex flex-col gap-5 sm:gap-6 box-border"
          style={{
            background: "white",
            borderRadius: 24,
            padding: "clamp(18px, 4vw, 32px)",
            boxShadow: "0 4px 20px rgba(85,0,0,0.03)",
            border: `1px solid ${T.border}`,
          }}
        >
          <p
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: T.primary,
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Users size={20} color={T.primary} />
            Parameter Penilaian
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Guru Pengampu</label>
              <select
                className="w-full min-w-0 box-border"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: T.bgSoft,
                  fontSize: 14,
                  outline: "none",
                  fontWeight: 600,
                }}
                value={asatidId}
                onChange={(e) => setAsatidId(e.target.value)}
                disabled={!isAdminSuper}
              >
                <option value="">-- Pilih Guru --</option>
                {master?.asatidz?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama_lengkap}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Jenjang</label>
              <select
                className="w-full min-w-0 box-border"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: T.bgSoft,
                  fontSize: 14,
                  outline: "none",
                  fontWeight: 600,
                }}
                value={jenjangFilter}
                onChange={(e) => {
                  setJenjangFilter(e.target.value);
                  setKelasId("");
                  setMapelId("");
                }}
                disabled={loadingKelas}
              >
                {availableJenjangs.length > 1 && <option value="">— Pilih Jenjang —</option>}
                {availableJenjangs.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Kelas</label>
              <select
                className="w-full min-w-0 box-border"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: !jenjangFilter ? "#f1f5f9" : T.bgSoft,
                  fontSize: 14,
                  outline: "none",
                  fontWeight: 600,
                }}
                value={kelas_id}
                onChange={(e) => {
                  setKelasId(e.target.value);
                  setMapelId("");
                }}
                disabled={loadingKelas || !jenjangFilter || filteredKelasList.length === 0}
              >
                <option value="">
                  {jenjangFilter ? "— Pilih Kelas —" : "— Pilih Jenjang Terlebih Dahulu —"}
                </option>
                {filteredKelasList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Mata Pelajaran</label>
              {isSpecialClass ? (
                <input
                  type="text"
                  placeholder="Ketik nama mata pelajaran..."
                  className="w-full min-w-0 box-border"
                  style={{
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: `1px solid ${T.border}`,
                    background: T.bgSoft,
                    fontSize: 14,
                    outline: "none",
                    fontWeight: 600,
                  }}
                  value={namaMapelCustom}
                  onChange={(e) => setNamaMapelCustom(e.target.value)}
                />
              ) : (
                <select
                  className="w-full min-w-0 box-border"
                  style={{
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: `1px solid ${T.border}`,
                    background: !kelas_id ? "#f1f5f9" : T.bgSoft,
                    fontSize: 14,
                    outline: "none",
                    fontWeight: 600,
                  }}
                  value={mapel_id}
                  onChange={(e) => setMapelId(e.target.value)}
                  disabled={!kelas_id || loadingKelas}
                >
                  <option value="">{kelas_id ? "— Pilih Mata Pelajaran —" : "— Pilih Kelas Terlebih Dahulu —"}</option>
                  {mapelList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              )}
              {kelas_id && !isSpecialClass && mapelList.length === 0 && (
                <p style={{ fontSize: 12, color: "#d97706", marginTop: 4, fontWeight: 500, margin: 0 }}>
                  Belum ada mapel untuk kelas ini. Hubungi Admin.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Semester</label>
              <select
                className="w-full min-w-0 box-border"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: T.bgSoft,
                  fontSize: 14,
                  outline: "none",
                  fontWeight: 600,
                }}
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
              <label style={{ fontSize: 13, fontWeight: 700, color: T.primary }}>Tahun Ajaran</label>
              <select
                className="w-full min-w-0 box-border"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: T.bgSoft,
                  fontSize: 14,
                  outline: "none",
                  fontWeight: 600,
                }}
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

          <div
            style={{
              background: T.bgSoft,
              borderRadius: 16,
              padding: "14px 18px",
              border: `1px solid ${T.border}`,
              fontSize: 12,
              color: "#57534e",
              lineHeight: 1.6,
            }}
          >
            <b style={{ color: T.primary }}>Rumus Penilaian:</b>
            <br />
            Rapor Bayangan PTS = 30% Nilai Harian + 20% Nilai Kompetensi + 10% Nilai Sikap + 40% Nilai PTS.
            <br />
            Rapor PAS = 30% Nilai Harian + 20% Nilai Kompetensi + 10% Nilai Sikap + 40% Nilai PAS.
            <br />
            <b style={{ color: T.primary }}>Nilai Rapor Akhir = 40% Rapor Bayangan PTS + 60% Rapor PAS.</b>
          </div>

          {(!kelas_id || (isSpecialClass ? !namaMapelCustom : !mapel_id)) && (
            <div
              style={{
                background: "#fffbeb",
                borderRadius: 16,
                padding: "16px 20px",
                border: "1.5px solid #fef08a",
                display: "flex",
                alignItems: "center",
                gap: 12,
                color: "#92400e",
              }}
            >
              <AlertCircle size={22} style={{ color: "#d97706", flexShrink: 0 }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: "#b45309" }}>
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span>
                    {!kelas_id
                      ? "Silakan pilih Kelas terlebih dahulu."
                      : "Silakan pilih Mata Pelajaran terlebih dahulu."}{" "}
                    Lembar nilai baru dapat dibuka setelah parameter terisi lengkap.
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end mt-2 w-full">
            <button
              className="w-full sm:w-auto flex items-center justify-center gap-2"
              style={{
                background:
                  !kelas_id || (isSpecialClass ? !namaMapelCustom : !mapel_id) ? "#e2e8f0" : T.primary,
                color: !kelas_id || (isSpecialClass ? !namaMapelCustom : !mapel_id) ? "#94a3b8" : "#ffffff",
                padding: "13px 26px",
                borderRadius: 14,
                fontWeight: 800,
                fontSize: 14,
                border: "none",
                cursor:
                  !kelas_id || (isSpecialClass ? !namaMapelCustom : !mapel_id) ? "not-allowed" : "pointer",
                boxShadow:
                  !kelas_id || (isSpecialClass ? !namaMapelCustom : !mapel_id)
                    ? "none"
                    : "0 4px 14px rgba(85, 0, 0, 0.25)",
                transition: "all 0.2s",
              }}
              disabled={!kelas_id || (isSpecialClass ? !namaMapelCustom.trim() : !mapel_id)}
              onClick={() => {
                if (!kelas_id || (isSpecialClass ? !namaMapelCustom.trim() : !mapel_id)) {
                  Swal.fire({
                    icon: "warning",
                    title: "Parameter Belum Lengkap",
                    text: "Silakan pilih Kelas dan Mata Pelajaran terlebih dahulu.",
                    confirmButtonColor: "var(--primary)",
                  });
                  return;
                }
                setStep(2);
              }}
            >
              <span>Lanjut ke Lembar Nilai</span>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
                <path stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Lembar Nilai PTS & PAS ────────────────────────── */}
      {step === 2 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "white",
              borderRadius: 20,
              padding: "16px 24px",
              boxShadow: "0 2px 12px rgba(85,0,0,0.03)",
              border: `1px solid ${T.border}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div
                style={{
                  background: T.headerSoft,
                  padding: "6px 14px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 800,
                  color: T.primary,
                  border: `1px solid ${T.border}`,
                }}
              >
                {selectedMapelNama}
              </div>
              <div
                style={{
                  background: T.bgSoft,
                  padding: "6px 14px",
                  borderRadius: 10,
                  fontSize: 14,
                  color: T.accentDark,
                  fontWeight: 700,
                  border: `1px solid ${T.border}`,
                }}
              >
                Kelas {selectedKelasNama}
              </div>
            </div>
            <div
              style={{
                fontSize: 12,
                color: T.primary,
                background: T.bgSoft,
                padding: "6px 14px",
                borderRadius: 99,
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontWeight: 700,
                border: `1px solid ${T.border}`,
              }}
            >
              <Lightbulb size={14} color={T.accentDark} /> Draft Autosave Aktif
            </div>
          </div>

          {isLocked && (
            <div className="bg-rose-50 border border-rose-200 px-4 py-3 rounded-2xl flex items-center gap-2.5 font-medium shadow-sm text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>
                <strong>Akses Ditutup:</strong> Penginputan nilai sudah dikunci oleh Admin Kurikulum. Hubungi
                Admin jika butuh perbaikan.
              </span>
            </div>
          )}

          {/* Legend rumus */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div style={{ background: "white", border: `1px solid ${T.border}`, borderRadius: 14, padding: "10px 14px" }}>
              <div style={{ fontWeight: 800, color: T.primary, marginBottom: 2 }}>KIRI · PTS (Rapor Bayangan)</div>
              <div style={{ color: "#64748b" }}>NH 30% · NK 20% · NS 10% · PTS 40% → R.Bygn</div>
            </div>
            <div style={{ background: "white", border: `1px solid ${T.border}`, borderRadius: 14, padding: "10px 14px" }}>
              <div style={{ fontWeight: 800, color: T.primary, marginBottom: 2 }}>KANAN · PAS (Rapor PAS)</div>
              <div style={{ color: "#64748b" }}>NH 30% · NK 20% · NS 10% · PAS 40% → Rapor PAS</div>
            </div>
            <div style={{ background: T.bgSoft, border: `1px solid ${T.border}`, borderRadius: 14, padding: "10px 14px" }}>
              <div style={{ fontWeight: 800, color: T.primary, marginBottom: 2 }}>NILAI RAPOR AKHIR</div>
              <div style={{ color: "#64748b" }}>40% Rapor Bayangan PTS + 60% Rapor PAS</div>
            </div>
          </div>

          {/* ── MOBILE CARD VIEW ── */}
          <div className="md:hidden flex flex-col gap-4">
            {loadingSantri ? (
              <div className="text-center p-8 text-slate-500 bg-white rounded-2xl border border-slate-200">
                <Loader2 className="animate-spin mx-auto mb-2 text-primary" size={24} />
                Memuat data...
              </div>
            ) : santriList.length === 0 ? (
              <div className="text-center p-8 text-slate-500 bg-white rounded-2xl border border-slate-200">
                Tidak ada santri di kelas ini
              </div>
            ) : (
              santriList.map((s) => {
                const data = inputData[s.id] || EMPTY_NILAI;
                const r = hitungRingkas(data);
                return (
                  <div
                    key={`mobile-${s.id}`}
                    className="bg-white rounded-3xl border shadow-sm overflow-hidden flex flex-col gap-4 relative p-5"
                    style={{ borderColor: isLocked ? "#e2e8f0" : T.border, opacity: isLocked ? 0.85 : 1 }}
                  >
                    <div className="border-b border-stone-100 pb-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-extrabold text-stone-900 text-base leading-snug mb-1">
                          {s.nama_lengkap}
                        </div>
                        <div className="text-xs text-stone-600 font-semibold bg-stone-50 inline-block px-2.5 py-1 rounded-md border border-stone-200">
                          NIS: {(s.nama_lengkap ? getOfficialNis(s.nama_lengkap) : null) || s.nis || "—"}
                        </div>
                      </div>
                      <div style={autoCellStyle(r.raporAkhir, kkmMapel)}>
                        <div style={{ fontSize: 9, letterSpacing: "0.05em", opacity: 0.8 }}>RAPOR</div>
                        <div style={{ fontSize: 17 }}>{fmtRapor(r.raporAkhir)}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* PTS */}
                      <div style={{ background: T.bgSoft, borderRadius: 14, padding: 10, border: `1px solid ${T.border}` }}>
                        <div style={{ fontWeight: 800, color: T.primary, fontSize: 12, marginBottom: 8 }}>PTS</div>
                        {(
                          [
                            ["harian_pts", "NH", "30%"],
                            ["kompetensi_pts", "NK", "20%"],
                            ["sikap_pts", "NS", "10%"],
                            ["pts", "PTS", "40%"],
                          ] as const
                        ).map(([field, label, weight]) => (
                          <div key={field} className="flex flex-col mb-2">
                            <label className="text-[11px] font-bold text-stone-700 mb-1 flex items-center justify-between">
                              <span>{label}</span>
                              <span className="text-[10px]" style={{ color: T.accentDark }}>
                                ({weight})
                              </span>
                            </label>
                            <input
                              disabled={isLocked}
                              type="number"
                              inputMode="decimal"
                              style={{
                                fontSize: 15,
                                fontWeight: 800,
                                padding: "8px 10px",
                                height: 40,
                                borderRadius: 10,
                                background: isLocked ? "#f1f5f9" : "white",
                                border: `1px solid ${T.border}`,
                                outline: "none",
                              }}
                              placeholder="-"
                              value={data[field]}
                              onChange={(e) => handleInputChange(s.id, field, e.target.value)}
                            />
                          </div>
                        ))}
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[11px] font-bold text-stone-600">R.Bygn</span>
                              <span style={autoCellStyle(r.raporBayanganPts, kkmMapel)}>{fmtRapor(r.raporBayanganPts)}</span>
                        </div>
                      </div>

                      {/* PAS */}
                      <div style={{ background: T.bgSoft, borderRadius: 14, padding: 10, border: `1px solid ${T.border}` }}>
                        <div style={{ fontWeight: 800, color: T.primary, fontSize: 12, marginBottom: 8 }}>PAS</div>
                        {(
                          [
                            ["harian_pas", "NH", "30%"],
                            ["kompetensi_pas", "NK", "20%"],
                            ["sikap_pas", "NS", "10%"],
                            ["pas", "PAS", "40%"],
                          ] as const
                        ).map(([field, label, weight]) => (
                          <div key={field} className="flex flex-col mb-2">
                            <label className="text-[11px] font-bold text-stone-700 mb-1 flex items-center justify-between">
                              <span>{label}</span>
                              <span className="text-[10px]" style={{ color: T.accentDark }}>
                                ({weight})
                              </span>
                            </label>
                            <input
                              disabled={isLocked}
                              type="number"
                              inputMode="decimal"
                              style={{
                                fontSize: 15,
                                fontWeight: 800,
                                padding: "8px 10px",
                                height: 40,
                                borderRadius: 10,
                                background: isLocked ? "#f1f5f9" : "white",
                                border: `1px solid ${T.border}`,
                                outline: "none",
                              }}
                              placeholder="-"
                              value={data[field]}
                              onChange={(e) => handleInputChange(s.id, field, e.target.value)}
                            />
                          </div>
                        ))}
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[11px] font-bold text-stone-600">Rapor PAS</span>
                              <span style={autoCellStyle(r.raporPas, kkmMapel)}>{fmtRapor(r.raporPas)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ── DESKTOP TABLE VIEW ── */}
          <div
            className="hidden md:block"
            style={{
              background: "white",
              borderRadius: 24,
              boxShadow: "0 4px 20px rgba(85,0,0,0.03)",
              border: `1px solid ${T.border}`,
              overflow: "hidden",
            }}
          >
            <div style={{ overflowX: "auto", position: "relative" }}>
              <div className="w-full overflow-x-auto">
                <table
                  className="platinum-table"
                  style={{ width: "100%", borderCollapse: "collapse", minWidth: 1280, fontSize: 13 }}
                >
                  <thead>
                    <tr style={{ background: T.bgSoft, borderBottom: `1px solid ${T.border}` }}>
                      <th
                        rowSpan={2}
                        className="sticky-col"
                        style={{
                          position: "sticky",
                          left: 0,
                          zIndex: 25,
                          background: T.bgSoft,
                          padding: "12px 8px",
                          textAlign: "center",
                          width: 44,
                          borderBottom: `1px solid ${T.border}`,
                          color: T.primary,
                          fontWeight: 800,
                        }}
                      >
                        No
                      </th>
                      <th
                        rowSpan={2}
                        className="sticky-col"
                        style={{
                          position: "sticky",
                          left: 44,
                          zIndex: 25,
                          background: T.bgSoft,
                          padding: "12px 14px",
                          textAlign: "left",
                          minWidth: 190,
                          borderBottom: `1px solid ${T.border}`,
                          borderRight: `1px solid ${T.border}`,
                          color: T.primary,
                          fontWeight: 800,
                        }}
                      >
                        Nama Santri
                      </th>
                      <th
                        colSpan={5}
                        style={{
                          padding: "10px 8px",
                          textAlign: "center",
                          borderBottom: `1px solid ${T.border}`,
                          borderRight: `1px solid ${T.border}`,
                          color: T.primary,
                          fontWeight: 900,
                          background: T.headerSoft,
                        }}
                      >
                        PTS · Rapor Bayangan
                      </th>
                      <th
                        colSpan={5}
                        style={{
                          padding: "10px 8px",
                          textAlign: "center",
                          borderBottom: `1px solid ${T.border}`,
                          borderRight: `1px solid ${T.border}`,
                          color: T.primary,
                          fontWeight: 900,
                          background: T.headerSoft,
                        }}
                      >
                        PAS · Rapor PAS
                      </th>
                      <th
                        rowSpan={2}
                        style={{
                          padding: "12px 10px",
                          textAlign: "center",
                          borderBottom: `1px solid ${T.border}`,
                          color: T.primary,
                          fontWeight: 900,
                          minWidth: 92,
                          background: T.bgSoft,
                        }}
                      >
                        <div>Rapor Akhir</div>
                        <div style={{ fontSize: 10, color: T.accentDark, fontWeight: 700, marginTop: 2 }}>
                          40% PTS + 60% PAS
                        </div>
                      </th>
                      {isAdminSuper && (
                        <th
                          rowSpan={2}
                          style={{
                            padding: "12px 8px",
                            textAlign: "center",
                            width: 52,
                            borderBottom: `1px solid ${T.border}`,
                            color: T.primary,
                            fontWeight: 800,
                          }}
                        >
                          Aksi
                        </th>
                      )}
                    </tr>
                    <tr style={{ background: T.bgSoft, borderBottom: `1px solid ${T.border}` }}>
                      {[
                        ["NH", "(30%)"],
                        ["NK", "(20%)"],
                        ["NS", "(10%)"],
                        ["PTS", "(40%)"],
                        ["R.Bygn", "auto"],
                      ].map(([label, sub], idx) => (
                        <th
                          key={`pts-${label}`}
                          style={{
                            padding: "10px 6px",
                            textAlign: "center",
                            width: 84,
                            borderBottom: `1px solid ${T.border}`,
                            borderRight: idx === 4 ? `1px solid ${T.border}` : undefined,
                            color: T.primary,
                            fontWeight: 800,
                          }}
                        >
                          <div>{label}</div>
                          <div style={{ fontSize: 10, color: idx === 4 ? T.success : T.accentDark, fontWeight: 700 }}>
                            {sub}
                          </div>
                        </th>
                      ))}
                      {[
                        ["NH", "(30%)"],
                        ["NK", "(20%)"],
                        ["NS", "(10%)"],
                        ["PAS", "(40%)"],
                        ["Rapor PAS", "auto"],
                      ].map(([label, sub], idx) => (
                        <th
                          key={`pas-${label}`}
                          style={{
                            padding: "10px 6px",
                            textAlign: "center",
                            width: idx === 4 ? 92 : 84,
                            borderBottom: `1px solid ${T.border}`,
                            borderRight: idx === 4 ? `1px solid ${T.border}` : undefined,
                            color: T.primary,
                            fontWeight: 800,
                          }}
                        >
                          <div>{label}</div>
                          <div style={{ fontSize: 10, color: idx === 4 ? T.success : T.accentDark, fontWeight: 700 }}>
                            {sub}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loadingSantri ? (
                      <tr>
                        <td colSpan={isAdminSuper ? 14 : 13} style={{ textAlign: "center", padding: 64, color: "#64748b" }}>
                          <Loader2 size={32} className="animate-spin" style={{ margin: "0 auto 16px", color: T.primary }} />
                          Memuat lembar nilai...
                        </td>
                      </tr>
                    ) : santriList.length === 0 ? (
                      <tr>
                        <td colSpan={isAdminSuper ? 14 : 13} style={{ textAlign: "center", padding: 64, color: "#64748b" }}>
                          Tidak ada santri di kelas ini
                        </td>
                      </tr>
                    ) : (
                      santriList.map((s, idx) => {
                        const data = inputData[s.id] || EMPTY_NILAI;
                        const r = hitungRingkas(data);
                        const bgRow = idx % 2 === 0 ? "#ffffff" : T.rowAlt;
                        const inputFieldsPts: Array<[keyof FormNilai, string]> = [
                          ["harian_pts", "NH"],
                          ["kompetensi_pts", "NK"],
                          ["sikap_pts", "NS"],
                          ["pts", "PTS"],
                        ];
                        const inputFieldsPas: Array<[keyof FormNilai, string]> = [
                          ["harian_pas", "NH"],
                          ["kompetensi_pas", "NK"],
                          ["sikap_pas", "NS"],
                          ["pas", "PAS"],
                        ];
                        return (
                          <tr key={s.id} style={{ borderBottom: "1px solid #f5ede1", background: bgRow }}>
                            <td
                              className="sticky-col"
                              style={{
                                position: "sticky",
                                left: 0,
                                zIndex: 10,
                                background: bgRow,
                                padding: "12px 8px",
                                color: T.primary,
                                fontWeight: 700,
                                textAlign: "center",
                                borderBottom: "1px solid #f5ede1",
                              }}
                            >
                              {idx + 1}
                            </td>
                            <td
                              className="sticky-col"
                              style={{
                                position: "sticky",
                                left: 44,
                                zIndex: 10,
                                background: bgRow,
                                padding: "12px 14px",
                                minWidth: 190,
                                borderBottom: "1px solid #f5ede1",
                                borderRight: `1px solid ${T.border}`,
                              }}
                            >
                              <div style={{ fontWeight: 800, color: "#1a1a1a" }} className="truncate">
                                {s.nama_lengkap}
                              </div>
                              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                                NIS: {(s.nama_lengkap ? getOfficialNis(s.nama_lengkap) : null) || s.nis || "—"}
                              </div>
                            </td>
                            {inputFieldsPts.map(([field, label]) => (
                              <td
                                key={field}
                                style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid #f5ede1" }}
                              >
                                <input
                                  disabled={isLocked}
                                  aria-label={`${label} PTS ${s.nama_lengkap}`}
                                  type="number"
                                  inputMode="decimal"
                                  style={inputCellStyle(isLocked)}
                                  placeholder="-"
                                  value={data[field]}
                                  onChange={(e) => handleInputChange(s.id, field, e.target.value)}
                                />
                              </td>
                            ))}
                            <td
                              style={{
                                padding: "10px 6px",
                                textAlign: "center",
                                borderBottom: "1px solid #f5ede1",
                                borderRight: `1px solid ${T.border}`,
                              }}
                            >
                          <span style={autoCellStyle(r.raporBayanganPts, kkmMapel)}>{fmtRapor(r.raporBayanganPts)}</span>
                            </td>
                            {inputFieldsPas.map(([field, label]) => (
                              <td
                                key={field}
                                style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid #f5ede1" }}
                              >
                                <input
                                  disabled={isLocked}
                                  aria-label={`${label} PAS ${s.nama_lengkap}`}
                                  type="number"
                                  inputMode="decimal"
                                  style={inputCellStyle(isLocked)}
                                  placeholder="-"
                                  value={data[field]}
                                  onChange={(e) => handleInputChange(s.id, field, e.target.value)}
                                />
                              </td>
                            ))}
                            <td
                              style={{
                                padding: "10px 6px",
                                textAlign: "center",
                                borderBottom: "1px solid #f5ede1",
                                borderRight: `1px solid ${T.border}`,
                              }}
                            >
                          <span style={autoCellStyle(r.raporPas, kkmMapel)}>{fmtRapor(r.raporPas)}</span>
                            </td>
                            <td style={{ padding: "10px 8px", textAlign: "center", borderBottom: "1px solid #f5ede1" }}>
                              <span style={autoCellStyle(r.raporAkhir, kkmMapel)}>{fmtRapor(r.raporAkhir)}</span>
                            </td>
                            {isAdminSuper && (
                              <td
                                style={{
                                  padding: "10px 6px",
                                  textAlign: "center",
                                  borderBottom: "1px solid #f5ede1",
                                }}
                              >
                                <button
                                  onClick={() => handleDeleteMassal(s.id, s.nama_lengkap)}
                                  title="Hapus Semua Nilai (Khusus Admin Super)"
                                  style={{
                                    background: "#fef2f2",
                                    color: "#dc2626",
                                    border: "1px solid #fecaca",
                                    borderRadius: 8,
                                    width: 32,
                                    height: 32,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    margin: "0 auto",
                                  }}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end items-stretch sm:items-center mt-4 w-full">
            <button
              type="button"
              className="w-full sm:w-auto"
              style={{
                background: "white",
                color: T.primary,
                padding: "12px 20px",
                borderRadius: 14,
                fontWeight: 700,
                border: `1px solid ${T.border}`,
                cursor: "pointer",
              }}
              onClick={() => {
                setStep(1);
                setInputData({});
              }}
            >
              Batal
            </button>
            <button
              type="button"
              className="w-full sm:w-auto flex items-center justify-center gap-2"
              style={{
                background: isLocked ? "#cbd5e1" : T.primary,
                color: "white",
                padding: "12px 26px",
                borderRadius: 14,
                fontWeight: 800,
                border: "none",
                cursor: saving || loadingSantri || isLocked ? "not-allowed" : "pointer",
                boxShadow: isLocked ? "none" : "0 4px 14px rgba(85,0,0,0.25)",
              }}
              onClick={handleSimpan}
              disabled={saving || loadingSantri || isLocked}
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  <Save size={18} color={T.accent} /> Simpan Semua Nilai
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


