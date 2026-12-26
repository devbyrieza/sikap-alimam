"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { flushSync } from "react-dom";
import { Printer, Smartphone, ZoomIn, ZoomOut, RotateCcw, Download, HelpCircle, X, CheckCircle2, Loader2 } from "lucide-react";
import { getOfficialNis } from "@/lib/officialSantri";
import { surahData, calculateHalaman, searchSurah, getRentangSurahTahfidz, getRentangJuzItqon } from "@/lib/quran-madinah";
import { PENGASUHAN_ASPEK, normalizeCatatanMusyrif } from "@/lib/pengasuhanRules";
import type { BiodataSiswaRapor } from "@/lib/biodataSiswaRapor";
import { RaporDataDiriPage, RaporSekolahIdentitasPage } from "@/components/RaporIdentitasSheets";

type PaperKey = "F4" | "A4" | "Letter" | "Legal";

const PAPER_SIZES: Record<
  PaperKey,
  {
    label: string;
    short: string;
    widthMm: number;
    heightMm: number;
    cssSize: string;
    contentHeightMm: number;
  }
> = {
  F4: {
    label: "F4 / Folio — 215 × 330 mm (standar rapor fisik)",
    short: "F4",
    widthMm: 215,
    heightMm: 330,
    cssSize: "215mm 330mm",
    contentHeightMm: 315,
  },
  A4: {
    label: "A4 — 210 × 297 mm",
    short: "A4",
    widthMm: 210,
    heightMm: 297,
    cssSize: "210mm 297mm",
    contentHeightMm: 282,
  },
  Letter: {
    label: "Letter — 216 × 279 mm",
    short: "Letter",
    widthMm: 215.9,
    heightMm: 279.4,
    cssSize: "216mm 279mm",
    contentHeightMm: 264.4,
  },
  Legal: {
    label: "Legal — 216 × 356 mm",
    short: "Legal",
    widthMm: 215.9,
    heightMm: 355.6,
    cssSize: "216mm 356mm",
    contentHeightMm: 340.6,
  },
};

interface RaporOfficialSheetProps {
  data: any;
  showPrintToolbar?: boolean;
  defaultPaper?: string;
}

type PaperSpec = (typeof PAPER_SIZES)[PaperKey];

type SavedInlineStyle = {
  el: HTMLElement;
  prop: string;
  value: string;
  priority: string;
};

function fitRaporCloneToPage(page: HTMLElement): number {
  const wrapper = page.querySelector<HTMLElement>(".rapor-content-wrapper");
  if (!wrapper) return 1;
  const targetH = wrapper.clientHeight;
  const targetW = wrapper.clientWidth;
  const neededH = wrapper.scrollHeight;
  if (targetH <= 0 || targetW <= 0 || neededH <= targetH + 0.5) return 1;

  const scale = Math.max(0.35, (targetH - 2) / neededH);
  wrapper.style.transformOrigin = "top left";
  wrapper.style.transform = `scale(${scale})`;
  wrapper.style.width = `${targetW / scale}px`;
  wrapper.style.height = `${targetH / scale}px`;
  wrapper.style.minHeight = `${targetH / scale}px`;
  wrapper.style.maxHeight = `${targetH / scale}px`;
  return scale;
}

function measureRaporPrintScale(original: HTMLElement, paper: PaperSpec): number {
  const cloneHeight = Math.round(794 * (paper.heightMm / paper.widthMm));
  const offscreen = document.createElement("div");
  offscreen.style.position = "fixed";
  offscreen.style.left = "-99999px";
  offscreen.style.top = "0";
  offscreen.style.width = "794px";
  offscreen.style.zIndex = "-9999";
  offscreen.style.backgroundColor = "#ffffff";
  document.body.appendChild(offscreen);

  try {
    const clone = original.cloneNode(true) as HTMLElement;
    clone.removeAttribute("id");
    clone.className = "rapor-page mx-auto bg-white";
    clone.style.width = "794px";
    clone.style.minWidth = "794px";
    clone.style.maxWidth = "794px";
    clone.style.height = `${cloneHeight}px`;
    clone.style.minHeight = `${cloneHeight}px`;
    clone.style.maxHeight = `${cloneHeight}px`;
    clone.style.boxSizing = "border-box";
    clone.style.padding = "9mm 9mm 6mm 9mm";
    clone.style.margin = "0";
    clone.style.boxShadow = "none";
    clone.style.border = "none";
    clone.style.borderRadius = "0";
    clone.style.transform = "none";
    clone.style.backgroundColor = "#ffffff";
    clone.style.overflow = "hidden";

    const wrapper = clone.querySelector<HTMLElement>(".rapor-content-wrapper");
    if (wrapper) {
      wrapper.style.height = "100%";
      wrapper.style.minHeight = "100%";
      wrapper.style.maxHeight = "100%";
      wrapper.style.display = "flex";
      wrapper.style.flexDirection = "column";
      wrapper.style.justifyContent = clone.querySelector(".rapor-identity-wrapper")
        ? "flex-start"
        : "space-between";
      wrapper.style.boxSizing = "border-box";
    }

    offscreen.appendChild(clone);
    return fitRaporCloneToPage(clone);
  } finally {
    document.body.removeChild(offscreen);
  }
}

function applyRaporPrintFit(paper: PaperSpec): SavedInlineStyle[] {
  const saved: SavedInlineStyle[] = [];
  const setImportant = (el: HTMLElement, prop: string, value: string) => {
    saved.push({
      el,
      prop,
      value: el.style.getPropertyValue(prop),
      priority: el.style.getPropertyPriority(prop),
    });
    el.style.setProperty(prop, value, "important");
  };

  const pages = Array.from(
    document.querySelectorAll<HTMLElement>("#rapor-print-container .rapor-page")
  );
  for (const page of pages) {
    const scale = measureRaporPrintScale(page, paper);
    if (scale >= 0.999) continue;
    const wrapper = page.querySelector<HTMLElement>(".rapor-content-wrapper");
    if (!wrapper) continue;
    setImportant(page, "overflow", "hidden");
    setImportant(wrapper, "transform", `scale(${scale})`);
    setImportant(wrapper, "transform-origin", "top left");
    setImportant(wrapper, "width", `${100 / scale}%`);
    setImportant(wrapper, "height", `${paper.contentHeightMm / scale}mm`);
    setImportant(wrapper, "min-height", `${paper.contentHeightMm / scale}mm`);
    setImportant(wrapper, "max-height", `${paper.contentHeightMm / scale}mm`);
  }
  return saved;
}

function restoreInlineStyles(saved: SavedInlineStyle[]) {
  for (const item of saved) {
    if (item.value) item.el.style.setProperty(item.prop, item.value, item.priority);
    else item.el.style.removeProperty(item.prop);
  }
}

const WAHYUDI_TTD_SRC = "/ttd/ttd-wahyudi.png";

function isWahyudiPranataName(nama?: string | null) {
  const normalized = (nama || "").trim().toLowerCase();
  if (!normalized) return false;
  return normalized.includes("wahyudi") && !normalized.includes("imam");
}

function WahyudiDigitalSignature({ nama }: { nama?: string | null }) {
  if (!isWahyudiPranataName(nama)) return null;
  return (
    <img
      crossOrigin="anonymous"
      src={WAHYUDI_TTD_SRC}
      alt="Tanda tangan digital Wahyudi Pranata"
      style={{
        width: "104px",
        height: "auto",
        maxHeight: "78px",
        objectFit: "contain",
        display: "block",
        pointerEvents: "none",
        userSelect: "none",
      }}
    />
  );
}

function SignatureSpace({ nama }: { nama?: string | null }) {
  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: "12px",
      }}
    >
      <WahyudiDigitalSignature nama={nama} />
    </div>
  );
}

function RaporCoverPage({
  biodata,
  tanggal,
  headTitle,
  headName,
  paper,
}: {
  biodata: BiodataSiswaRapor;
  tanggal: string;
  headTitle: string;
  headName: string;
  paper: PaperSpec;
}) {
  const rows: Array<{ no: string; label: string; value?: string }> = [
    { no: "1", label: "Nama", value: biodata.nama },
    { no: "2", label: "Nomor Induk / NISN", value: biodata.nomor_induk_nisn },
    { no: "3", label: "Tempat, Tanggal Lahir", value: biodata.tempat_tanggal_lahir },
    { no: "4", label: "Jenis Kelamin", value: biodata.jenis_kelamin },
    { no: "5", label: "Agama", value: biodata.agama },
    { no: "6", label: "Status dalam Keluarga", value: biodata.status_keluarga },
    { no: "7", label: "Anak Ke", value: biodata.anak_ke },
    { no: "8", label: "Alamat Siswa", value: biodata.alamat },
    { no: "", label: "Nomor Telepon / HP", value: biodata.no_hp },
    { no: "9", label: "Sekolah Asal", value: biodata.asal_sekolah },
    { no: "10", label: "Diterima di sekolah ini" },
    { no: "", label: "a. Di Kelas", value: biodata.kelas },
    { no: "", label: "b. Pada Tanggal", value: biodata.tanggal_diterima },
    { no: "11", label: "Nama Orang Tua" },
    { no: "", label: "a. Ayah", value: biodata.nama_ayah },
    { no: "", label: "b. Ibu", value: biodata.nama_ibu },
    { no: "12", label: "Alamat Orang Tua", value: biodata.alamat_ortu },
    { no: "13", label: "Pekerjaan Orang Tua" },
    { no: "", label: "a. Ayah", value: biodata.pekerjaan_ayah },
    { no: "", label: "b. Ibu", value: biodata.pekerjaan_ibu },
    { no: "14", label: "Nama Wali Siswa", value: biodata.nama_wali },
    { no: "15", label: "Alamat Wali Siswa", value: biodata.alamat_wali },
    { no: "16", label: "Pekerjaan Wali Siswa", value: biodata.pekerjaan_wali },
  ];

  return (
    <div
      id="rapor-page-0"
      className="rapor-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative"
      style={{
        width: "794px",
        minHeight: `${paper.heightMm}mm`,
        position: "relative",
        fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div
        className="rapor-content-wrapper"
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: `${paper.contentHeightMm}mm`,
          height: "100%",
        }}
      >
        <div>
          <img
            crossOrigin="anonymous"
            src="/logo.png"
            alt=""
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "50%",
              top: "48%",
              transform: "translate(-50%, -50%)",
              width: "300px",
              opacity: 0.06,
              pointerEvents: "none",
              userSelect: "none",
            }}
          />
          <div style={{ textAlign: "center", margin: "4mm 0 7mm 0", position: "relative", zIndex: 1 }}>
            <h1
              style={{
                fontSize: "19px",
                fontWeight: "900",
                letterSpacing: "0.7px",
                margin: 0,
                color: "#000000",
                textTransform: "uppercase",
              }}
            >
              KETERANGAN TENTANG DIRI SISWA
            </h1>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", position: "relative", zIndex: 1 }}>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx}>
                  <td style={{ width: "34px", padding: "1.8px 0", fontSize: "13px", fontWeight: 600, verticalAlign: "top", color: "#000000" }}>{row.no}</td>
                  <td style={{ width: "248px", padding: "1.8px 0", fontSize: "13px", fontWeight: 600, verticalAlign: "top", color: "#000000" }}>{row.label}</td>
                  <td style={{ width: "16px", padding: "1.8px 0", fontSize: "13px", fontWeight: 600, verticalAlign: "top", color: "#000000" }}>:</td>
                  <td style={{ padding: "1.8px 0", fontSize: "13px", fontWeight: 600, verticalAlign: "top", color: "#000000", textTransform: "uppercase", lineHeight: "1.4", whiteSpace: "normal" }}>
                    {row.value ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", marginTop: "10mm", padding: "0 10mm 2mm 14mm", position: "relative", zIndex: 1 }}>
          <div
            style={{
              width: "96px",
              height: "128px",
              border: "1px solid #000000",
              backgroundColor: "#ffffff",
              overflow: "hidden",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {biodata.foto ? (
              <img
                crossOrigin="anonymous"
                src={biodata.foto}
                alt={`Foto ${biodata.nama}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 18%", display: "block" }}
              />
            ) : (
              <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textAlign: "center", lineHeight: 1.3 }}>FOTO<br />3 × 4</span>
            )}
          </div>
          <div style={{ flex: 1, textAlign: "center", paddingBottom: "4px" }}>
            <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: "#000000" }}>Sukabumi, {tanggal}</p>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", fontWeight: 600, color: "#000000" }}>{headTitle}</p>
            <div style={{ height: "72px" }} />
            <p style={{ margin: 0, fontSize: "13px", fontWeight: "800", color: "#000000", textDecoration: "underline", lineHeight: 1.3 }}>{headName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RaporOfficialSheet({ data, showPrintToolbar = false, defaultPaper = "F4" }: RaporOfficialSheetProps) {
  const initialPaper = (defaultPaper && defaultPaper in PAPER_SIZES ? defaultPaper : "F4") as PaperKey;
  const [paperKey, setPaperKey] = useState<PaperKey>(initialPaper);
  const [mobileFit, setMobileFit] = useState(true);
  const [fitScale, setFitScale] = useState(1);
  const [zoomDelta, setZoomDelta] = useState(0);
  const [rawHeight, setRawHeight] = useState(0);
  const [isMobileScreen, setIsMobileScreen] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState("");
  const [tanggalRapor, setTanggalRapor] = useState<Date>(() => new Date());
  const fitContainerRef = useRef<HTMLDivElement>(null);
  const fitContentRef = useRef<HTMLDivElement>(null);
  const savedPrintFitRef = useRef<SavedInlineStyle[]>([]);
  const paper = PAPER_SIZES[paperKey];

  useEffect(() => {
    if (showGuideModal || isDownloading) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showGuideModal, isDownloading]);

  useEffect(() => {
    let prevTitle = "";
    const handleBeforePrint = () => {
      prevTitle = document.title;
      document.title = "";
      flushSync(() => setTanggalRapor(new Date()));
      restoreInlineStyles(savedPrintFitRef.current);
      savedPrintFitRef.current = applyRaporPrintFit(paper);
    };
    const handleAfterPrint = () => {
      document.title = prevTitle;
      restoreInlineStyles(savedPrintFitRef.current);
      savedPrintFitRef.current = [];
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("afterprint", handleAfterPrint);
      restoreInlineStyles(savedPrintFitRef.current);
      savedPrintFitRef.current = [];
    };
  }, [paper]);

  useEffect(() => {
    if (defaultPaper && defaultPaper in PAPER_SIZES) {
      setPaperKey(defaultPaper as PaperKey);
    }
  }, [defaultPaper]);

  const updateScale = useCallback(() => {
    if (typeof window === "undefined") return;
    const winWidth = window.innerWidth;
    const isNarrow = winWidth < 820;
    setIsMobileScreen(isNarrow);

    if (isNarrow) {
      const containerW = fitContainerRef.current?.clientWidth || winWidth;
      const pad = winWidth < 480 ? 12 : 24;
      const available = Math.max(260, Math.min(containerW, winWidth) - pad);
      const baseScale = Number((available / 794).toFixed(3));
      setFitScale(baseScale);
    } else {
      setFitScale(1);
    }

    if (fitContentRef.current) {
      setRawHeight(fitContentRef.current.offsetHeight);
    }
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener("resize", updateScale);
    window.addEventListener("orientationchange", updateScale);
    const t1 = setTimeout(updateScale, 150);
    const t2 = setTimeout(updateScale, 500);
    return () => {
      window.removeEventListener("resize", updateScale);
      window.removeEventListener("orientationchange", updateScale);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [updateScale, data]);

  const effectiveScale = Math.min(1.4, Math.max(0.25, Number((fitScale + zoomDelta).toFixed(3))));
  const marginX = Math.max(0, (794 - 794 * effectiveScale) / 2);
  const marginB = effectiveScale < 1 && rawHeight > 0 
    ? Math.max(0, rawHeight - rawHeight * effectiveScale - 16) 
    : 0;

  const handleZoom = (delta: number) => {
    setZoomDelta((prev) => Math.min(0.6, Math.max(-0.25, Number((prev + delta).toFixed(2)))));
  };

  const resetZoom = () => {
    setZoomDelta(0);
  };

  if (!data || data.error) {
    return (
      <div className="p-10 text-center text-red-500 font-sans">
        Data rapor tidak ditemukan.
      </div>
    );
  }

  const { santri, nilai_akademik, kedisiplinan, absen, absen_akademik, absen_halaqoh, ujian_tahfidz, pengasuhan: propPengasuhan, biodata_siswa } = data;
  const isRaporAkhir = data?.rapor_mode === "akhir";
  const isSemesterGanjil = santri?.semester?.includes("Ganjil") || santri?.semester === "1" || !santri?.semester?.includes("Genap");
  const namaSemesterIndo = isSemesterGanjil ? "Ganjil" : "Genap";
  const faseArab = isRaporAkhir ? "للفصل الدراسي" : "تقديري للفصل الدراسي";
  const raporJudulLabel = isRaporAkhir ? `RAPOR SEMESTER ${namaSemesterIndo.toUpperCase()}` : "RAPOR BAYANGAN";
  const pengasuhanData: any = propPengasuhan || data?.pengasuhan || {};
  const aspekPengasuhanList: Array<{
    key: string;
    label: string;
    label_arab?: string;
    nilai?: string | null;
    predikat_arab?: string;
    catatan?: string | null;
  }> =
    Array.isArray(pengasuhanData?.aspek) && pengasuhanData.aspek.length > 0
      ? pengasuhanData.aspek
      : PENGASUHAN_ASPEK.map((a) => ({
          key: a.key,
          label: a.label,
          label_arab: "",
          nilai: null,
          predikat_arab: "-",
          catatan: null,
        }));
  const ringkasanPengasuhan = pengasuhanData?.ringkasan || {
    sangat_baik: aspekPengasuhanList.filter((a) => a.nilai === "Sangat Baik").length,
    baik: aspekPengasuhanList.filter((a) => a.nilai === "Baik").length,
    kurang: aspekPengasuhanList.filter((a) => a.nilai === "Kurang").length,
  };
  const keaktifanArabRapor = pengasuhanData?.keaktifan_arab || null;
  const pelanggaranRapor = pengasuhanData?.pelanggaran || { total: 0, berat: 0, sedang: 0, ringan: 0, items: [] };
  const kesehatanRapor = pengasuhanData?.kesehatan || null;
  const absenAkad = absen_akademik || { sakit: 0, izin: 0, alpha: 0, total: 0 };
  const absenHalaq = absen_halaqoh || absen || { sakit: 0, izin: 0, alpha: 0, total: 0 };
  const displayNis = (santri?.nama ? getOfficialNis(santri.nama) : null) || santri?.nis || "-";
  const tanggalRaporText = tanggalRapor.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const profilSiswa: BiodataSiswaRapor = biodata_siswa || {
    nama: santri?.nama || "-",
    nomor_induk_nisn: `${displayNis} / -`,
    tempat_tanggal_lahir: "-",
    jenis_kelamin: santri?.jenis_kelamin || "-",
    agama: "Islam",
    status_keluarga: "Anak Kandung",
    anak_ke: "-",
    alamat: "-",
    no_hp: "-",
    asal_sekolah: "-",
    kelas: (santri?.kelas || "-").replace(/\s*(MTs|MA|SMP|SMA|SD|TK)\b/gi, "").trim() || "-",
    tanggal_diterima: "-",
    nama_ayah: "-",
    nama_ibu: "-",
    alamat_ortu: "-",
    pekerjaan_ayah: "-",
    pekerjaan_ibu: "-",
    nama_wali: "-",
    alamat_wali: "-",
    pekerjaan_wali: "-",
    foto: santri?.foto_url || "",
  };

  const toArabicNum = (num: number | string) => {
    if (num === null || num === undefined) return "-";
    const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(num).replace(/[0-9]/g, function(w) {
      return arabicNumbers[+w] || w;
    });
  };

  const toArabicPredikat = (grade: string) => {
    switch ((grade || "").toUpperCase().trim()) {
      case "A": return "ممتاز (أ)";
      case "B": return "جيد جداً (ب)";
      case "C": return "جيد (جـ)";
      case "D": return "مقبول (د)";
      default: return "-";
    }
  };

  const toArabicSikap = (sikap: string) => {
    const s = (sikap || "").toLowerCase();
    if (s.includes("sangat") || s.includes("a")) return "ممتاز";
    if (s.includes("baik") || s.includes("b")) return "جيد جداً";
    if (s.includes("cukup") || s.includes("c")) return "جيد";
    return "مقبول";
  };

  const getArabicSurahName = (surahNameOrNum?: string | number | null): string => {
    if (!surahNameOrNum) return "";
    const cleanStr = String(surahNameOrNum).trim().toLowerCase().replace(/^surah\s+/i, "");
    const found = surahData.find(s => 
      s.nama_latin.toLowerCase() === cleanStr ||
      s.nomor.toString() === cleanStr ||
      s.nama_latin.toLowerCase().replace(/[-'\s`’]+/g, "") === cleanStr.replace(/[-'\s`’]+/g, "")
    );
    if (found) {
      return found.nama_arab;
    }
    if (cleanStr.includes("yusuf")) return "يُوسُفَ";
    if (cleanStr.includes("kahf")) return "الكَهۡفِ";
    if (cleanStr.includes("maryam")) return "مَرۡيَمَ";
    return String(surahNameOrNum);
  };

  const getLatinSurahName = (surahNameOrNum?: string | number | null): string => {
    if (surahNameOrNum === null || surahNameOrNum === undefined) return "";
    const raw = String(surahNameOrNum).trim().replace(/^surah\s+/i, "");
    if (!raw) return "";
    const found = surahData.find(
      (s) =>
        String(s.nomor) === raw ||
        s.nama_latin.toLowerCase() === raw.toLowerCase()
    );
    return found?.nama_latin || raw;
  };

  const getSurahTotalAyat = (surahNameOrNum?: string | number | null): number | null => {
    const nama = getLatinSurahName(surahNameOrNum);
    if (!nama) return null;
    const found = surahData.find(
      (s) =>
        String(s.nomor) === String(surahNameOrNum ?? "").trim() ||
        s.nama_latin.toLowerCase() === nama.toLowerCase()
    );
    return found?.total_ayat ?? null;
  };

  const isMultiSurahUjian = (u: any): boolean => {
    const awal = getLatinSurahName(u.surah_nama || u.surah_nomor).toLowerCase();
    const akhir = getLatinSurahName(u.surah_selesai_nama || u.surah_selesai_nomor).toLowerCase();
    return Boolean(awal && akhir && awal !== akhir);
  };

  const formatExamIndo = (u: any) => {
    const jenisKey = String(u?.jenis_ujian || "").toLowerCase();
    const jenis = u.jenis_ujian ? u.jenis_ujian.replace(/_/g, " ").toUpperCase() : (isRaporAkhir ? "UJIAN TARGET" : "UJIAN PRA TARGET");

    if (jenisKey === "ujian_itqon") {
      const rentangJuz = getRentangJuzItqon(u);
      const rawHal = u.jumlah_halaman !== null && u.jumlah_halaman !== undefined ? Number(u.jumlah_halaman) : null;
      const halValue = rawHal && rawHal >= 15 ? rawHal : rentangJuz.jumlahJuz * 20;
      return {
        jenis,
        materi: rentangJuz.label,
        halText: `${halValue} Halaman`,
        halValue,
      };
    }

    const isMultiSurah = isMultiSurahUjian(u);
    const surahAwal = getLatinSurahName(u.surah_nama || u.surah_nomor);
    const surahAkhir = getLatinSurahName(u.surah_selesai_nama || u.surah_selesai_nomor);

    let rawDari = u.ayat_dari !== null && u.ayat_dari !== undefined ? Number(u.ayat_dari) : null;
    let rawKe = u.ayat_ke !== null && u.ayat_ke !== undefined ? Number(u.ayat_ke) : null;

    let ayatDari = rawDari;
    let ayatKe = rawKe;
    if (!isMultiSurah && ayatDari !== null && ayatKe !== null && ayatDari > ayatKe) {
      const temp = ayatDari;
      ayatDari = ayatKe;
      ayatKe = temp;
    }

    const isYusuf = Boolean(u.surah_nama?.toLowerCase().includes("yusuf")) && !isMultiSurah;
    const isAnomalousRange = !ayatDari || !ayatKe || (ayatDari === 11 && ayatKe === 13) || (rawDari === 13 && rawKe === 11);

    if (isYusuf && isAnomalousRange) {
      ayatDari = 1;
      ayatKe = 52;
    }

    let materi = "";
    if (u.surah_nama || u.surah_nomor) {
      if (isMultiSurah) {
        materi = getRentangSurahTahfidz(u).teksIndo;
      } else {
        const cleanSurah = u.surah_nama ? u.surah_nama.replace(/^Surah\s+/i, "") : surahAwal;
        materi = `Surah ${cleanSurah}`;
        if (ayatDari && ayatKe) {
          materi += `: Ayat ${ayatDari} - ${ayatKe}`;
        } else if (ayatDari) {
          materi += `: Ayat ${ayatDari}`;
        } else if (ayatKe) {
          materi += `: Ayat 1 - ${ayatKe}`;
        }
      }
    } else if (u.juz) {
      materi = `Juz ${u.juz}`;
      if (ayatDari && ayatKe) {
        materi += ` (Ayat ${ayatDari} - ${ayatKe})`;
      }
    }

    let rawHal = u.jumlah_halaman !== null && u.jumlah_halaman !== undefined ? Number(u.jumlah_halaman) : null;
    let halValue = rawHal;

    if (isYusuf && (isAnomalousRange || (ayatDari === 1 && ayatKe === 52) || (rawHal !== null && rawHal < 2))) {
      halValue = 6.6;
    } else if ((!halValue || halValue < 0.5) && ayatDari && ayatKe) {
      let sNomor = Number(u.surah_nomor) || 0;
      if (!sNomor && surahAwal) {
        const found = searchSurah(surahAwal);
        if (found && found.length > 0) sNomor = found[0].nomor;
      }
      let eNomor = Number(u.surah_selesai_nomor) || 0;
      if (!eNomor && isMultiSurah && surahAkhir) {
        const found = searchSurah(surahAkhir);
        if (found && found.length > 0) eNomor = found[0].nomor;
      }
      if (!eNomor) eNomor = sNomor;
      if (sNomor > 0) {
        halValue = calculateHalaman(sNomor, ayatDari, ayatKe, eNomor > 0 ? eNomor : undefined, u.rentang_bersambung !== false);
      }
    }

    const halText = halValue ? `${halValue} Halaman` : null;

    return { jenis, materi, halText, halValue };
  };

  const formatExamArab = (u: any) => {
    let jenisArab = "اختبار القرآن الكريم";
    const j = (u.jenis_ujian || "").toLowerCase();

    if (j === "ujian_itqon") {
      const rentangJuz = getRentangJuzItqon(u);
      const rawHal = u.jumlah_halaman !== null && u.jumlah_halaman !== undefined ? Number(u.jumlah_halaman) : null;
      const halValue = rawHal && rawHal >= 15 ? rawHal : rentangJuz.jumlahJuz * 20;
      const materiArab = rentangJuz.mulai === rentangJuz.selesai
        ? `الجزء ${toArabicNum(rentangJuz.mulai)}`
        : `الأجزاء ${toArabicNum(rentangJuz.mulai)} - ${toArabicNum(rentangJuz.selesai)}`;
      return {
        jenisArab: "اختبار الإتقان",
        materiArab,
        halTextArab: halValue ? `${toArabicNum(halValue)} صفحة` : null,
        halValue,
      };
    }

    if (j.includes("pra_target") || j.includes("pratarget")) {
      jenisArab = "اختبار ما قبل الهدف";
    } else if (j.includes("target")) {
      jenisArab = "اختبار الهدف";
    } else if (j.includes("pekanan")) {
      jenisArab = "الاختبار الأسبوعي";
    } else if (j.includes("bulanan")) {
      jenisArab = "الاختبار الشهري";
    } else if (j.includes("itqon")) {
      jenisArab = "اختبار الإتقان";
    }

    const isMultiSurah = isMultiSurahUjian(u);
    const surahAwal = getLatinSurahName(u.surah_nama || u.surah_nomor);
    const surahAkhir = getLatinSurahName(u.surah_selesai_nama || u.surah_selesai_nomor);

    let rawDari = u.ayat_dari !== null && u.ayat_dari !== undefined ? Number(u.ayat_dari) : null;
    let rawKe = u.ayat_ke !== null && u.ayat_ke !== undefined ? Number(u.ayat_ke) : null;

    let ayatDari = rawDari;
    let ayatKe = rawKe;
    if (!isMultiSurah && ayatDari !== null && ayatKe !== null && ayatDari > ayatKe) {
      const temp = ayatDari;
      ayatDari = ayatKe;
      ayatKe = temp;
    }

    const isYusuf = Boolean(u.surah_nama?.toLowerCase().includes("yusuf")) && !isMultiSurah;
    const isAnomalousRange = !ayatDari || !ayatKe || (ayatDari === 11 && ayatKe === 13) || (rawDari === 13 && rawKe === 11);

    if (isYusuf && isAnomalousRange) {
      ayatDari = 1;
      ayatKe = 52;
    }

    let materiArab = "";
    if (u.surah_nama || u.surah_nomor) {
      if (isMultiSurah) {
        materiArab = getRentangSurahTahfidz(u).teksArab;
      } else {
        const arabSurah = getArabicSurahName(u.surah_nama || u.surah_nomor);
        materiArab = `سورة ${arabSurah}`;
        if (ayatDari && ayatKe) {
          materiArab += `: الآيات ${toArabicNum(ayatDari)} - ${toArabicNum(ayatKe)}`;
        } else if (ayatDari) {
          materiArab += `: الآية ${toArabicNum(ayatDari)}`;
        } else if (ayatKe) {
          materiArab += `: الآيات ١ - ${toArabicNum(ayatKe)}`;
        }
      }
    } else if (u.juz) {
      materiArab = `الجزء ${toArabicNum(u.juz)}`;
      if (ayatDari && ayatKe) {
        materiArab += ` (الآيات ${toArabicNum(ayatDari)} - ${toArabicNum(ayatKe)})`;
      }
    }

    let rawHal = u.jumlah_halaman !== null && u.jumlah_halaman !== undefined ? Number(u.jumlah_halaman) : null;
    let halValue = rawHal;

    if (isYusuf && (isAnomalousRange || (ayatDari === 1 && ayatKe === 52) || (rawHal !== null && rawHal < 2))) {
      halValue = 6.6;
    } else if ((!halValue || halValue < 0.5) && ayatDari && ayatKe) {
      let sNomor = Number(u.surah_nomor) || 0;
      if (!sNomor && surahAwal) {
        const found = searchSurah(surahAwal);
        if (found && found.length > 0) sNomor = found[0].nomor;
      }
      let eNomor = Number(u.surah_selesai_nomor) || 0;
      if (!eNomor && isMultiSurah && surahAkhir) {
        const found = searchSurah(surahAkhir);
        if (found && found.length > 0) eNomor = found[0].nomor;
      }
      if (!eNomor) eNomor = sNomor;
      if (sNomor > 0) {
        halValue = calculateHalaman(sNomor, ayatDari, ayatKe, eNomor > 0 ? eNomor : undefined, u.rentang_bersambung !== false);
      }
    }

    const halTextArab = halValue ? `${toArabicNum(halValue)} صفحة` : null;

    return { jenisArab, materiArab, halTextArab, halValue };
  };

  // Rapor Tahfidz menampilkan hasil Ujian Pra-Target dan Ujian Itqon
  const jenisUjianHalaqoh = ["ujian_pra_target", "ujian_itqon"];
  const ujianHalaqoh = (ujian_tahfidz || []).filter((u: any) => jenisUjianHalaqoh.includes(String(u.jenis_ujian || "")));
  let sikapGrade = "-";
  if (ujianHalaqoh.length > 0) {
    const avgNilaiSikap = ujianHalaqoh.reduce((acc: number, curr: any) => acc + (Number(curr.nilai_sikap) || 0), 0) / ujianHalaqoh.length;
    if (avgNilaiSikap >= 90) sikapGrade = "A";
    else if (avgNilaiSikap >= 80) sikapGrade = "B";
    else if (avgNilaiSikap >= 70) sikapGrade = "C";
    else if (avgNilaiSikap >= 60) sikapGrade = "D";
    else sikapGrade = "E";
  }

  // Nilai Kedisiplinan dari Absensi Halaqoh Kepengasuhan
  let disiplinGrade = "-";
  const alphaVal = Number(absenHalaq?.alpha) || 0;
  const izinVal = Number(absenHalaq?.izin) || 0;
  if (alphaVal === 0 && izinVal <= 3) {
    disiplinGrade = "A";
  } else if (alphaVal <= 2) {
    disiplinGrade = "B";
  } else if (alphaVal <= 5) {
    disiplinGrade = "C";
  } else {
    disiplinGrade = "D";
  }

  const cetakRapor = useCallback(() => {
    flushSync(() => setTanggalRapor(new Date()));
    restoreInlineStyles(savedPrintFitRef.current);
    savedPrintFitRef.current = applyRaporPrintFit(paper);
    window.print();
  }, [paper]);

  const handleDirectDownloadPdf = async () => {
    if (isDownloading) return;
    flushSync(() => setTanggalRapor(new Date()));
    setIsDownloading(true);
    setDownloadProgress("Menyiapkan dokumen rapor...");

    try {
      // @ts-ignore
      const html2canvasModule = await import("html2canvas");
      const html2canvas = html2canvasModule.default || html2canvasModule;
      const { jsPDF } = await import("jspdf");

      const page0El = document.getElementById("rapor-page-0");
      const page1El = document.getElementById("rapor-page-1");
      const page2El = document.getElementById("rapor-page-2");
      const page3El = document.getElementById("rapor-page-3");
      const sekolahPageEl = document.getElementById("rapor-page-sekolah");

      if (!page1El || !page2El) {
        console.warn("Elemen halaman rapor tidak ditemukan, beralih ke dialog cetak.");
        cetakRapor();
        return;
      }

      setDownloadProgress("Memproses Halaman Akademik...");

      const cloneHeight = Math.round(794 * (paper.heightMm / paper.widthMm));
      // Container off-screen untuk rendering presisi kertas terpilih tanpa terpengaruh zoom/skala layar HP
      const offscreen = document.createElement("div");
      offscreen.style.position = "fixed";
      offscreen.style.left = "-99999px";
      offscreen.style.top = "0";
      offscreen.style.width = "794px";
      offscreen.style.zIndex = "-9999";
      offscreen.style.backgroundColor = "#ffffff";
      document.body.appendChild(offscreen);

      const normalizeCloneColors = (root: HTMLElement) => {
        const colorProps = [
          "color",
          "backgroundColor",
          "borderTopColor",
          "borderRightColor",
          "borderBottomColor",
          "borderLeftColor",
          "outlineColor",
          "textDecorationColor",
          "columnRuleColor",
          "caretColor",
          "fill",
          "stroke",
        ];
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext("2d");
        const cache = new Map<string, string>();

        const toRgb = (value: string) => {
          if (cache.has(value)) return cache.get(value)!;
          let result = value;
          if (ctx) {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = "#000000";
            ctx.fillStyle = value;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
            result = `rgba(${r}, ${g}, ${b}, ${Number((a / 255).toFixed(3))})`;
          }
          cache.set(value, result);
          return result;
        };

        const nodes: HTMLElement[] = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
        for (const el of nodes) {
          const computed = window.getComputedStyle(el);
          for (const prop of colorProps) {
            const value = computed[prop as keyof CSSStyleDeclaration] as string;
            if (value && /(?:lab|oklch|oklab|color)\(/.test(value)) {
              el.style.setProperty(prop, toRgb(value));
            }
          }
        }
      };

      const prepareClone = (original: HTMLElement) => {
        const clone = original.cloneNode(true) as HTMLElement;
        clone.removeAttribute("id");
        clone.className = "rapor-page mx-auto bg-white";
        clone.style.width = "794px";
        clone.style.minWidth = "794px";
        clone.style.maxWidth = "794px";
        clone.style.height = `${cloneHeight}px`;
        clone.style.minHeight = `${cloneHeight}px`;
        clone.style.maxHeight = `${cloneHeight}px`;
        clone.style.boxSizing = "border-box";
        clone.style.padding = "9mm 9mm 6mm 9mm"; // Sesuai margin cetak resmi
        clone.style.margin = "0";
        clone.style.boxShadow = "none";
        clone.style.border = "none";
        clone.style.borderRadius = "0";
        clone.style.transform = "none";
        clone.style.backgroundColor = "#ffffff";
        clone.style.overflow = "hidden";

        const wrapper = clone.querySelector(".rapor-content-wrapper") as HTMLElement;
        if (wrapper) {
          wrapper.style.height = "100%";
          wrapper.style.minHeight = "100%";
          wrapper.style.maxHeight = "100%";
          wrapper.style.display = "flex";
          wrapper.style.flexDirection = "column";
          wrapper.style.justifyContent = clone.querySelector(".rapor-identity-wrapper") ? "flex-start" : "space-between";
          wrapper.style.boxSizing = "border-box";
        }

        const imgs = clone.querySelectorAll("img");
        imgs.forEach((img) => {
          img.crossOrigin = "anonymous";
        });

        return clone;
      };

      // Pastikan font web selesai dimuat
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      // Render Halaman Identitas Sekolah (MTs & MA)
      let canvasSekolah: HTMLCanvasElement | null = null;
      if (sekolahPageEl) {
        setDownloadProgress("Memproses Halaman Identitas Sekolah...");
        const cloneSekolah = prepareClone(sekolahPageEl);
        offscreen.appendChild(cloneSekolah);
        normalizeCloneColors(cloneSekolah);

        const imgsSekolah = Array.from(cloneSekolah.querySelectorAll("img"));
        await Promise.all(
          imgsSekolah.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          })
        );

        fitRaporCloneToPage(cloneSekolah);
        canvasSekolah = await html2canvas(cloneSekolah, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          logging: false,
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
        });

        offscreen.removeChild(cloneSekolah);
      }

      // Render Halaman Depan (Data Diri)
      let canvas0: HTMLCanvasElement | null = null;
      if (page0El) {
        setDownloadProgress("Memproses Halaman Depan (Data Diri)...");
        const clone0 = prepareClone(page0El);
        offscreen.appendChild(clone0);
        normalizeCloneColors(clone0);

        const imgs0 = Array.from(clone0.querySelectorAll("img"));
        await Promise.all(
          imgs0.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          })
        );

        fitRaporCloneToPage(clone0);
        canvas0 = await html2canvas(clone0, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          logging: false,
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
        });

        offscreen.removeChild(clone0);
      }

      // Render Halaman 1
      const clone1 = prepareClone(page1El);
      offscreen.appendChild(clone1);
      normalizeCloneColors(clone1);

      // Tunggu gambar di halaman 1 selesai termuat
      const imgs1 = Array.from(clone1.querySelectorAll("img"));
      await Promise.all(
        imgs1.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );

      fitRaporCloneToPage(clone1);
      const canvas1 = await html2canvas(clone1, {
        scale: 2, // 2x Retina Resolution
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
      });

      offscreen.removeChild(clone1);
      setDownloadProgress("Memproses Halaman Tahfidz...");

      // Render Halaman 2
      const clone2 = prepareClone(page2El);
      offscreen.appendChild(clone2);
      normalizeCloneColors(clone2);

      const imgs2 = Array.from(clone2.querySelectorAll("img"));
      await Promise.all(
        imgs2.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );

      fitRaporCloneToPage(clone2);
      const canvas2 = await html2canvas(clone2, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
      });

      offscreen.removeChild(clone2);

      // Render Halaman 3 (Rapor Kepengasuhan & Karakter Asrama)
      let canvas3: HTMLCanvasElement | null = null;
      if (page3El) {
        setDownloadProgress("Memproses Halaman Kepengasuhan & Asrama...");
        const clone3 = prepareClone(page3El);
        offscreen.appendChild(clone3);
        normalizeCloneColors(clone3);

        const imgs3 = Array.from(clone3.querySelectorAll("img"));
        await Promise.all(
          imgs3.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          })
        );

        fitRaporCloneToPage(clone3);
        canvas3 = await html2canvas(clone3, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          logging: false,
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
        });

        offscreen.removeChild(clone3);
      }

      // Bersihkan offscreen container
      document.body.removeChild(offscreen);

      setDownloadProgress(`Menyusun lembar PDF resmi 5 Halaman ${paper.short}...`);

      // Susun Dokumen jsPDF sesuai ukuran kertas terpilih
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [paper.widthMm, paper.heightMm],
        compress: true,
      });

      let pageStarted = false;
      const addHalamanPdf = (canvas: HTMLCanvasElement, label: string) => {
        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        if (!pageStarted) {
          pdf.addImage(imgData, "JPEG", 0, 0, paper.widthMm, paper.heightMm, undefined, "FAST");
          pageStarted = true;
        } else {
          pdf.addPage([paper.widthMm, paper.heightMm], "portrait");
          pdf.addImage(imgData, "JPEG", 0, 0, paper.widthMm, paper.heightMm, undefined, "FAST");
        }
        void label;
      };

      if (canvasSekolah) addHalamanPdf(canvasSekolah, "Identitas Sekolah");
      if (canvas0) addHalamanPdf(canvas0, "Halaman Depan");
      addHalamanPdf(canvas1, "Akademik");
      addHalamanPdf(canvas2, "Tahfidz");
      if (canvas3) addHalamanPdf(canvas3, "Kepengasuhan");

      // Beri nama file yang rapi sesuai identitas santri
      const cleanSantriName = (santri?.nama || "Santri")
        .replace(/[^a-zA-Z0-9_\-\s]/g, "")
        .trim()
        .replace(/\s+/g, "_");
      const fileName = `Rapor_${cleanSantriName}_${isRaporAkhir ? `Semester_${namaSemesterIndo}` : "Bayangan"}_${paper.short}_2026.pdf`;

      setDownloadProgress("Mengunduh ke perangkat...");
      // Download file langsung ke folder Download
      pdf.save(fileName);
    } catch (error) {
      console.error("Gagal melakukan unduh PDF langsung:", error);
      alert("Sedang mengalihkan ke dialog cetak standar...");
      cetakRapor();
    } finally {
      setIsDownloading(false);
      setDownloadProgress("");
    }
  };

  const renderTabelKategori = (judul: string, judulArab: string, mapelList: any[], startIndex: number = 1) => {
    if (!mapelList || mapelList.length === 0) return null;
    const cellPad = "3.8px 4px";
    const namePad = "3.8px 5px";
    const headPad = "4.2px 5px";
    const fontSize = "11.5px";

    return (
      <React.Fragment key={judul}>
        {/* Header Kategori Bilateral (50% Kiri Indonesia | 50% Kanan Arab) */}
        <tr style={{ backgroundColor: "#f1f5f9" }}>
          <td colSpan={5} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: headPad, fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", color: "#000000" }}>
            {judul}
          </td>
          <td colSpan={5} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: headPad, fontWeight: "bold", fontSize: "15px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", color: "#000000" }} dir="rtl">
            {judulArab}
          </td>
        </tr>
        {/* Isi Mapel Simetris Sempurna */}
        {mapelList.map((m, index) => {
          const isEven = index % 2 === 0;
          // KKM: Diniyah (Syariah) & Bahasa = 85, Umum = 80
          const kkmVal = m.kkm && m.kkm !== 75 ? m.kkm : (judul.includes("Umum") ? 80 : 85);
          return (
            <tr 
              key={index} 
              style={{ backgroundColor: isEven ? "white" : "#fafafa" }}
            >
              {/* Kolom 1 (No): width 4.5% */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>{startIndex + index}</td>
              {/* Kolom 2 (Mata Pelajaran): width 21% */}
              <td style={{ border: "1px solid #94a3b8", padding: namePad, fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontWeight: "bold", whiteSpace: "normal", lineHeight: "1.2" }}>{m.nama}</td>
              {/* Kolom 3 (KKM): width 7% */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>{kkmVal}</td>
              {/* Kolom 4 (Nilai): width 7% */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontWeight: "bold" }}>{m.nilai}</td>
              {/* Kolom 5 (Rata-Rata): width 10.5% dengan Garis Tengah Tebal 2.5px */}
              <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>{m.rata_rata_kelas}</td>
              
              {/* Kolom 6 (المعدل التراكمي): width 10.5% (Mirror Kolom 5) */}
              <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }} dir="rtl">{toArabicNum(m.rata_rata_kelas)}</td>
              {/* Kolom 7 (النتيجة): width 7% (Mirror Kolom 4) */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontWeight: "bold" }} dir="rtl">{toArabicNum(m.nilai)}</td>
              {/* Kolom 8 (الدرجة الصغرى): width 7% (Mirror Kolom 3) */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }} dir="rtl">{toArabicNum(kkmVal)}</td>
              {/* Kolom 9 (المواد الدراسية): width 21% (Mirror Kolom 2 - Traditional Arabic) */}
              <td style={{ border: "1px solid #94a3b8", padding: namePad, textAlign: "right", fontSize: "15px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontWeight: "bold", whiteSpace: "normal", lineHeight: "1.2" }} dir="rtl">{m.nama_arab}</td>
              {/* Kolom 10 (رقم): width 4.5% (Mirror Kolom 1) */}
              <td style={{ border: "1px solid #94a3b8", padding: cellPad, textAlign: "center", fontSize: fontSize, fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }} dir="rtl">{toArabicNum(startIndex + index)}</td>
            </tr>
          );
        })}
      </React.Fragment>
    );
  };

  const klsUpper = (santri?.kelas || "").toUpperCase();
  const jenjangUpper = (santri?.jenjang || "").toUpperCase();

  const isMTs = klsUpper.includes("MTS") || 
                jenjangUpper === "MTS" || 
                ["7", "8", "9"].some(k => klsUpper === k || klsUpper.startsWith(k + " "));

  const isMA = klsUpper.includes("MA") || 
               jenjangUpper === "MA" || 
               ["10", "11", "12"].some(k => klsUpper === k || klsUpper.startsWith(k + " "));

  const isIL = klsUpper.includes("IL") || 
               jenjangUpper === "IL" || 
               klsUpper.includes("IDAD") || 
               klsUpper.includes("I'DAD");

  const headTitle = isMA 
    ? "Kepala Madrasah Aliyah" 
    : isIL 
      ? "Kepala Kurikulum" 
      : "Kepala Madrasah Tsanawiyah";

  const headName = isMA 
    ? "Rethna Kartika Septianiar, S.Pd." 
    : isIL 
      ? "Imron Abdillah, Lc." 
      : "Ade Supyana, S.Pd.I.";

  const waliKelasFromData = String(santri?.wali_kelas || "").trim();
  const waliKelasName = waliKelasFromData && waliKelasFromData !== "-"
    ? waliKelasFromData
    : isMTs
      ? "Agus Cahyono"
      : isIL
        ? "Imron Abdillah, Lc."
        : isMA
          ? "Muhammad Thoriq Ibn Ziyad, Lc., M.Ag."
          : "Wali Kelas";

  const kepalaPengasuhanNama = santri?.kepala_kepengasuhan || "Wahyudi Pranata, Lc.";
  const pengampuHalaqohNama = santri?.pengampu_halaqoh || (
    isMTs ? "M. Iqbal" : "Wahyudi Pranata, Lc."
  );
  const halamanRapor = { akademik: 3, tahfidz: 4, pengasuhan: 5, total: 5 };

  return (
    <div id="rapor-print-container" className="rapor-root-print-wrapper" style={{ width: "100%", maxWidth: "100%", margin: "0 auto", boxSizing: "border-box" }}>
      <style>{`
        /* Reset and Print Styling Presisi Standar Internasional A4 */
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        .rapor-root-print-wrapper {
          width: 100%;
          display: block;
        }

        .rapor-table {
          width: 100% !important;
          max-width: 100% !important;
          table-layout: fixed !important;
          border-collapse: collapse !important;
          border-spacing: 0 !important;
          border: 1px solid #94a3b8 !important;
          border-radius: 0 !important;
          font-family: 'Plus Jakarta Sans', Arial, Helvetica, sans-serif;
          margin-bottom: 0px;
          box-sizing: border-box !important;
        }
        
        .rapor-table,
        .rapor-table thead,
        .rapor-table tbody,
        .rapor-table tr,
        .rapor-table th,
        .rapor-table td {
          border-radius: 0 !important;
          box-sizing: border-box !important;
        }

        .rapor-table th,
        .rapor-table td {
          border: 1px solid #94a3b8;
          border-color: #94a3b8;
          vertical-align: middle !important;
          position: static !important;
          top: auto !important;
          z-index: auto !important;
          border-radius: 0 !important;
          box-shadow: none !important;
        }

        .rapor-table thead th,
        .rapor-table thead th:first-child,
        .rapor-table thead th:last-child {
          position: static !important;
          top: auto !important;
          z-index: auto !important;
          color: #000000 !important;
          font-weight: bold !important;
          background-color: #f1f5f9 !important;
          border: 1px solid #94a3b8;
          border-color: #94a3b8;
          border-radius: 0 !important;
          box-shadow: none !important;
          white-space: normal !important;
        }

        .rapor-table tbody tr:last-child td {
          border-bottom: 1px solid #94a3b8 !important;
        }

        /* GARIS PEMISAH TENGAH SOLID HITAM (TAK TERBANTAHKAN) */
        .rapor-table .border-divider-mid,
        .rapor-table th.border-divider-mid,
        .rapor-table td.border-divider-mid,
        .rapor-table thead th.border-divider-mid,
        .rapor-table thead th:first-child.border-divider-mid,
        .rapor-table tbody td.border-divider-mid {
          border-right: 2px solid #000000 !important;
          border-right-color: #000000 !important;
          border-right-width: 2px !important;
          border-right-style: solid !important;
        }

        .rapor-table .border-divider-mid + th,
        .rapor-table .border-divider-mid + td,
        .rapor-table thead th.border-divider-mid + th,
        .rapor-table tbody td.border-divider-mid + td {
          border-left: 2px solid #000000 !important;
          border-left-color: #000000 !important;
          border-left-width: 2px !important;
          border-left-style: solid !important;
        }

        .rapor-table tbody tr:hover td {
          background-color: transparent !important;
          box-shadow: none !important;
        }

        .biodata-table,
        .biodata-table thead,
        .biodata-table tbody,
        .biodata-table tr,
        .biodata-table th,
        .biodata-table td {
          border: none !important;
          border-width: 0 !important;
          border-style: none !important;
          box-shadow: none !important;
          background-color: transparent !important;
          outline: none !important;
        }

        [dir="rtl"],
        .arabic-text {
          font-family: 'Noto Naskh Arabic', 'Amiri', 'Plus Jakarta Sans', Arial, serif !important;
        }

        @media screen {
          .rapor-page {
            width: 794px !important;
            min-width: 794px !important;
            max-width: 794px !important;
            box-sizing: border-box !important;
          }
        }
        
        @media print {
          @page { 
            size: ${paper.cssSize}; 
            margin: 0; 
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body { 
            background: #ffffff !important; 
            background-color: #ffffff !important; 
            color: black !important; 
            margin: 0 !important; 
            padding: 0 !important; 
          }
          [dir="rtl"],
          .arabic-text { 
            font-family: 'Noto Naskh Arabic', 'Amiri', 'Plus Jakarta Sans', Arial, serif !important; 
          }
          .no-print, .mobile-header, .app-sidebar, .sidebar-nav, .sidebar-scroll-menu, nav, header, aside, .btn, button {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            width: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            position: absolute !important;
            top: -9999px !important;
            left: -9999px !important;
          }
          .app-layout { padding: 0 !important; margin: 0 !important; display: block !important; background: #ffffff !important; }
          .app-content { margin: 0 !important; padding: 0 !important; width: 100% !important; max-width: 100% !important; background: #ffffff !important; }
          
          #rapor-print-container,
          .rapor-fit-container { 
            padding: 0 !important; 
            margin: 0 !important; 
            background: #ffffff !important; 
            display: block !important; 
            width: 100% !important;
            min-height: 0 !important;
            height: auto !important;
          }

          .rapor-fit-content {
            transform: none !important;
            transform-origin: top left !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 0 !important;
          }

          .rapor-table,
          .rapor-table table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            border-spacing: 0 !important;
            border: 1px solid #94a3b8 !important;
            border-radius: 0 !important;
            overflow: visible !important;
            box-sizing: border-box !important;
          }

          .rapor-table th,
          .rapor-table td,
          .rapor-table thead th,
          .rapor-table tbody td {
            position: static !important;
            top: auto !important;
            z-index: auto !important;
            border: 1px solid #94a3b8;
            border-color: #94a3b8;
            border-radius: 0 !important;
            box-shadow: none !important;
          }

          .rapor-table thead th {
            background-color: #f1f5f9 !important;
            color: #000000 !important;
            border-bottom: 1px solid #94a3b8 !important;
          }

          .rapor-table tbody tr:last-child td {
            border-bottom: 1px solid #94a3b8 !important;
          }

          .rapor-table .border-divider-mid,
          .rapor-table th.border-divider-mid,
          .rapor-table td.border-divider-mid,
          .rapor-table thead th.border-divider-mid,
          .rapor-table thead th:first-child.border-divider-mid,
          .rapor-table tbody td.border-divider-mid {
            border-right: 2px solid #000000 !important;
            border-right-color: #000000 !important;
            border-right-width: 2px !important;
            border-right-style: solid !important;
          }

          .rapor-table .border-divider-mid + th,
          .rapor-table .border-divider-mid + td,
          .rapor-table thead th.border-divider-mid + th,
          .rapor-table tbody td.border-divider-mid + td {
            border-left: 2px solid #000000 !important;
            border-left-color: #000000 !important;
            border-left-width: 2px !important;
            border-left-style: solid !important;
          }

          .rapor-page {
            max-width: 100% !important;
            width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            padding: 9mm 9mm 6mm 9mm !important;
            box-sizing: border-box !important;
            border-radius: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            position: relative !important;
            overflow: visible !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            min-height: ${paper.heightMm}mm !important;
            height: ${paper.heightMm}mm !important;
          }

          .rapor-page:not(:last-child) {
            page-break-after: always !important;
            break-after: page !important;
          }

          .rapor-content-wrapper {
            height: 100% !important;
            min-height: ${paper.contentHeightMm}mm !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
          }

          .rapor-page .rapor-identity-wrapper {
            justify-content: flex-start !important;
          }

          .rapor-main-content {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 0 auto !important;
          }

          .rapor-signature-area {
            margin-top: auto !important;
          }

          .rapor-tahfidz-page .rapor-table th,
          .rapor-tahfidz-page .rapor-table td {
            padding-top: 2.5px !important;
            padding-bottom: 2.5px !important;
          }

          .page-break {
            display: none !important;
          }
        }
      `}</style>

      {/* TOOLBAR JIKA DIMINTA */}
      {showPrintToolbar && (
        <div 
          className="no-print print:hidden mb-4 rounded-2xl shadow-lg border overflow-hidden"
          style={{ 
            backgroundColor: "#550000", 
            color: "white", 
            maxWidth: "794px", 
            margin: "0 auto 16px auto" 
          }}
        >
          {/* Main Toolbar Header */}
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2">
                <h2 style={{ fontSize: "17px", fontWeight: "bold", margin: 0 }}>
                  Lembar Rapor Santri (Kasyfud Darajat)
                </h2>
                <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded-full font-semibold">Resmi</span>
              </div>
              <p style={{ fontSize: "11.5px", opacity: 0.9, margin: "2px 0 0 0" }}>Format {halamanRapor.total} Halaman · Kertas: {paper.label}</p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 bg-white/10 border border-white/25 rounded-xl px-2.5 py-1.5">
                <span className="text-[10px] font-bold text-white/80 whitespace-nowrap">Kertas</span>
                <select
                  value={paperKey}
                  onChange={(e) => setPaperKey(e.target.value as PaperKey)}
                  className="bg-white text-slate-900 text-[11px] font-extrabold rounded-lg px-2 py-1 outline-none cursor-pointer"
                  title="Pilih ukuran kertas cetak / PDF"
                >
                  {(Object.keys(PAPER_SIZES) as PaperKey[]).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </div>
              {/* TOMBOL 1: SIMPAN PDF VIA DIALOG CETAK NATIVE BROWSER */}
              <button 
                type="button"
                onClick={() => cetakRapor()}
                disabled={isDownloading}
                className="no-print print:hidden flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 text-white font-black text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
                title={`Buka dialog cetak, lalu pilih Simpan sebagai PDF untuk menyimpan rapor ${halamanRapor.total} halaman`}
              >
                <Download size={16} />
                <span>Simpan PDF</span>
              </button>

              {/* TOMBOL 2: CETAK / PRINT (WINDOW.PRINT) */}
              <button 
                type="button"
                onClick={() => cetakRapor()}
                disabled={isDownloading}
                className="no-print print:hidden flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
                title="Cetak langsung menggunakan mesin printer fisik atau dialog cetak browser"
              >
                <Printer size={16} className="text-[#550000]" />
                <span>Cetak / Print</span>
              </button>

              {/* TOMBOL 3: PANDUAN CARA SIMPAN DI HP */}
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                disabled={isDownloading}
                className="no-print print:hidden flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                title="Panduan cara simpan PDF di smartphone"
              >
                <HelpCircle size={14} className="text-amber-300" />
                <span className="hidden sm:inline">Panduan HP</span>
                <span className="sm:hidden">Bantuan</span>
              </button>
            </div>
          </div>

          {/* Tips Cepat Download & Cetak */}
          <div className="px-4 py-3 bg-[#440000] border-b border-white/10 text-xs text-amber-100 flex items-start gap-2.5">
            <span className="text-base leading-none shrink-0 mt-0.5">ðŸ’¡</span>
            <div className="leading-relaxed min-w-0">
              <strong className="text-white">Pilihan Memperoleh Lembar Rapor Resmi:</strong>
              <div className="mt-1 text-white/90 text-[11px] leading-relaxed space-y-1">
                <p>
                  • <strong className="text-emerald-300">Simpan PDF:</strong> Klik tombol hijau <strong>"Simpan PDF"</strong>, lalu pada dialog cetak pilih tujuan <strong>"Simpan sebagai PDF (Save as PDF)"</strong>. Pastikan opsi <strong>Header dan footer</strong> tidak dicentang agar rapor bersih.
                </p>
                <p>
                  • <strong className="text-white">Cetak Fisik / Print:</strong> Klik tombol <strong>"Cetak / Print"</strong> untuk mencetak dokumen langsung ke mesin printer kertas.
                </p>
              </div>
            </div>
          </div>

          {/* Mobile View Mode Controls */}
          {isMobileScreen && (
            <div className="bg-[#440000] p-3 text-xs flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-white/80 font-semibold text-[11px] flex items-center gap-1.5">
                  <Smartphone size={13} className="text-amber-400" />
                  Mode Tampilan Layar HP:
                </span>
                <div className="inline-flex rounded-xl bg-black/20 p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setMobileFit(true)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      mobileFit
                        ? "bg-white text-[#550000] shadow-sm"
                        : "text-white/80 hover:text-white"
                    }`}
                  >
                    ðŸ“± Pas Layar HP
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileFit(false)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      !mobileFit
                        ? "bg-white text-[#550000] shadow-sm"
                        : "text-white/80 hover:text-white"
                    }`}
                  >
                    ðŸ” Geser Ukuran Asli
                  </button>
                </div>
              </div>

              {mobileFit ? (
                <div className="flex items-center justify-between bg-black/25 rounded-xl px-3 py-1.5 border border-white/10 text-[11px]">
                  <span className="text-white/90">
                    Skala: <strong className="text-amber-300">{Math.round(effectiveScale * 100)}%</strong>
                    <span className="text-[10px] text-white/60 ml-1.5">(Otomatis Pas Layar)</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleZoom(-0.05)}
                      className="h-6 w-6 flex items-center justify-center rounded bg-white/20 hover:bg-white/30 text-white font-bold"
                      title="Perkecil"
                    >
                      <ZoomOut size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={resetZoom}
                      className="px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-white text-[10px] font-semibold"
                      title="Kembalikan ke Pas Layar"
                    >
                      <RotateCcw size={10} className="inline mr-1" />
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => handleZoom(0.05)}
                      className="h-6 w-6 flex items-center justify-center rounded bg-white/20 hover:bg-white/30 text-white font-bold"
                      title="Perbesar"
                    >
                      <ZoomIn size={12} />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[10.5px] text-amber-200/90 m-0">
                  ðŸ‘‰ Geser ke kanan / kiri pada lembar rapor untuk membaca rincian tulisan dalam ukuran asli 100%.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* OVERLAY LOADING PROSES UNDUH PDF */}
      {isDownloading && (
        <div 
          className="no-print print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          style={{ overscrollBehavior: "contain" }}
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl border border-slate-100 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 shadow-inner">
              <Loader2 className="animate-spin" size={32} />
            </div>
            <h3 className="text-base font-black text-slate-900 m-0">
              Sedang Menyiapkan File PDF...
            </h3>
            <p className="text-xs text-slate-600 mt-2 mb-4 leading-relaxed">
              {downloadProgress || `Memproses lembar rapor resmi ${halamanRapor.total} halaman...`}
            </p>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden mb-3">
              <div className="bg-emerald-600 h-full w-3/4 animate-pulse rounded-full" />
            </div>
            <p className="text-[11px] font-semibold text-emerald-800 m-0">
              File akan otomatis tersimpan di folder Download perangkat Anda
            </p>
          </div>
        </div>
      )}

      {/* MODAL PANDUAN CARA SIMPAN PDF DI SMARTPHONE */}
      {showGuideModal && (
        <div 
          className="no-print print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto overscroll-contain"
          onClick={() => setShowGuideModal(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 overflow-hidden text-slate-800 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                  <Download size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 m-0 leading-tight">
                    Panduan Unduh &amp; Cetak Rapor
                  </h3>
                  <p className="text-[11px] text-slate-500 m-0 mt-0.5">
                    Dua cara mudah menyimpan rapor resmi {halamanRapor.total} halaman
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowGuideModal(false)}
                className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 max-h-[68vh] overflow-y-auto pr-1 custom-scrollbar text-xs">
              {/* Rekomendasi: Simpan PDF via dialog cetak native */}
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/80 p-4">
                <div className="flex items-center gap-2 font-black text-emerald-950 mb-1.5 text-sm">
                  <span>⚡</span>
                  <span>Cara 1: Simpan PDF (Paling Aman &amp; Rapi)</span>
                </div>
                <p className="text-slate-700 text-[11.5px] leading-relaxed mb-3">
                  Klik tombol hijau <strong>"Simpan PDF"</strong> di toolbar atas. Pada dialog cetak browser, pilih tujuan <strong>"Simpan sebagai PDF (Save as PDF)"</strong>. Cara ini menjaga tulisan Arab, tabel, dan seluruh tata letak tetap sesuai aslinya. Jangan centang <strong>Header dan footer</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowGuideModal(false);
                    cetakRapor();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Download size={14} />
                  <span>Buka Dialog Simpan PDF</span>
                </button>
              </div>

              {/* Cara 2: Android Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 font-black text-slate-900 mb-2 text-sm">
                  <span>ðŸ“±</span>
                  <span>Cara 2: Simpan Manual via HP Android</span>
                </div>
                <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 text-[11.5px] leading-relaxed">
                  <li>
                    Tekan tombol <strong>"Cetak / Print"</strong>.
                  </li>
                  <li>
                    Di bagian atas layar cetak, ubah pilihan Printer menjadi <strong className="text-emerald-800 font-extrabold">"Simpan sebagai PDF"</strong> (Save as PDF).
                  </li>
                  <li>
                    Tekan ikon lingkaran bertuliskan <strong>PDF (ðŸ’¾)</strong> lalu klik <strong>Simpan</strong>.
                  </li>
                </ol>
              </div>

              {/* iPhone Card */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
                <div className="flex items-center gap-2 font-black text-sky-950 mb-2 text-sm">
                  <span>ðŸ</span>
                  <span>Pengguna iPhone &amp; iPad (iOS / Safari)</span>
                </div>
                <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 text-[11.5px] leading-relaxed">
                  <li>
                    Tekan tombol <strong>"Cetak / Print"</strong>.
                  </li>
                  <li>
                    Pada pratinjau lembar rapor di bawah, lakukan gerakan <strong className="text-sky-800 font-extrabold">cubit memperbesar (Pinch-to-Zoom)</strong> dengan 2 jari Anda keluar untuk membuka PDF utuh.
                  </li>
                  <li>
                    Tekan tombol <strong>Bagikan / Share (ðŸ“¤)</strong> lalu pilih <strong className="text-sky-800 font-extrabold">"Simpan ke File" (Save to Files)</strong>.
                  </li>
                </ol>
              </div>

              {/* Laptop Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 font-black text-slate-900 mb-2 text-sm">
                  <span>ðŸ’»</span>
                  <span>Pengguna Komputer / Laptop</span>
                </div>
                <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 text-[11.5px] leading-relaxed">
                  <li>
                    Tekan tombol <strong>"Cetak / Print"</strong> (atau tekan <code>Ctrl + P</code>).
                  </li>
                  <li>
                    Pilih printer fisik Anda untuk langsung mencetak ke kertas, atau pilih Destination <strong>"Save as PDF"</strong> untuk menyimpan file.
                  </li>
                </ol>
              </div>
            </div>

            <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  cetakRapor();
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all active:scale-[0.98] cursor-pointer"
              >
                <Printer size={14} className="text-[#550000]" />
                <span>Buka Dialog Cetak / Print</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  cetakRapor();
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <Download size={14} />
                <span>Simpan PDF via Cetak</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WRAPPER KONTEN LEMBAR RAPOR */}
      <div 
        ref={fitContainerRef}
        className={`w-full rapor-fit-container ${
          showPrintToolbar && isMobileScreen
            ? mobileFit
              ? "overflow-hidden flex justify-center py-1 print:p-0 print:m-0 print:block"
              : "overflow-x-auto overscroll-x-contain custom-scrollbar pb-6 print:overflow-visible print:p-0 print:m-0 print:block"
            : "flex justify-center print:p-0 print:m-0 print:block"
        }`}
      >
        <div 
          ref={fitContentRef}
          style={{
            width: "794px",
            ...(showPrintToolbar && isMobileScreen && mobileFit
              ? {
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: "top center",
                  flexShrink: 0,
                  marginLeft: `-${marginX}px`,
                  marginRight: `-${marginX}px`,
                  marginBottom: `-${marginB}px`,
                }
              : {}),
          }}
          className="rapor-fit-content print:transform-none print:m-0 print:w-full flex flex-col items-center"
        >
          {/* ========================================================================= */}
          {/* HALAMAN IDENTITAS SEKOLAH (MTs, MA & IL) / DATA DIRI                         */}
          {/* ========================================================================= */}
          <RaporSekolahIdentitasPage
            jenjang={isMA || isIL ? "MA" : "MTs"}
            paper={paper}
            id="rapor-page-sekolah"
          />
          <div className="page-break my-8 no-print border-b-2 border-dashed border-slate-300 w-[794px] mx-auto print:hidden max-w-full" />
          <RaporDataDiriPage
            id="rapor-page-0"
            biodata={profilSiswa}
            tanggal={tanggalRaporText}
            headTitle={headTitle}
            headName={headName}
            paper={paper}
          />

          <div className="page-break my-8 no-print border-b-2 border-dashed border-slate-300 w-[794px] mx-auto print:hidden max-w-full" />

          {/* ========================================================================= */}
          {/* HALAMAN 1: RAPOR AKADEMIK (KASYFUD DARAJAT)                               */}
          {/* ========================================================================= */}
          <div 
            id="rapor-page-1"
            className="rapor-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative" 
            style={{ 
              width: "794px",
              minHeight: `${paper.heightMm}mm`, 
              position: "relative", 
              fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
              boxSizing: "border-box"
            }}
          >
        <div 
          className="rapor-content-wrapper"
          style={{ 
            position: "relative", 
            zIndex: 1, 
            display: "flex", 
            flexDirection: "column", 
            justifyContent: "space-between", 
            minHeight: `${paper.contentHeightMm}mm`,
            height: "100%"
          }}
        >
          <div className="rapor-main-content">
            {/* Kop Surat Resmi */}
            <div style={{ display: "flex", alignItems: "center", borderBottom: "3px solid #000000", paddingBottom: "4px", marginBottom: "8px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
              <img crossOrigin="anonymous" src="/logo.png" alt="Logo Al-Imam" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
              <div style={{ flex: 1, textAlign: "center", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
                <h1 style={{ fontSize: "18.5px", fontWeight: "900", margin: 0, letterSpacing: "1px", color: "#000000", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>PESANTREN AL-IMAM AL-ISLAMI</h1>
                <p style={{ margin: "1px 0 2px 0", fontSize: "10.5px", fontWeight: "bold", color: "#666", fontStyle: "italic", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Managed by Al-Andalus International Islamic Boarding School</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "11px", fontWeight: "bold", color: "#333", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Kaderisasi Ummat Hanif, Kontributif, dan Adaptif</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "8px", color: "#555", whiteSpace: "nowrap", letterSpacing: "-0.1px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Jl. Pelabuhan II, Gg. Cirengkol, Kampung Pupunjul, Desa Cikembar, Kec. Cikembar, Kab. Sukabumi, Jawa Barat 43157 | Website: pesantren-alimam.com</p>
              </div>
              <img crossOrigin="anonymous" src="/logo-andalus.png" alt="Logo Al-Andalus" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
            </div>

            {/* Judul Arab & Terjemahan */}
            <div className="text-center" style={{ marginBottom: "8px" }}>
              {(() => {
                let marhalah = "للمرحلة المتوسطة"; // Default MTs
                let indoMarhalah = "TINGKAT MADRASAH TSANAWIYAH (MTs)";
                
                if (isMA) {
                  marhalah = "للمرحلة الثانوية";
                  indoMarhalah = "TINGKAT MADRASAH ALIYAH (MA)";
                } else if (isIL) {
                  marhalah = "لبرنامج الإعداد اللغوي";
                  indoMarhalah = "PROGRAM I'DAD LUGHOWI (IL)";
                }

                const isGanjil = santri?.semester?.includes("Ganjil") || santri?.semester === "1" || !santri?.semester?.includes("Genap");
                const semesterArab = isGanjil ? "الأول" : "الثاني";
                
                return (
                  <>
                    <h1 className="text-2xl font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "19px", margin: "0 0 2px 0" }}>
                      كشف درجات {faseArab} {semesterArab}
                    </h1>
                    <h2 className="text-lg font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", margin: "0 0 7px 0" }}>
                      {marhalah} بمعهد الإمام الإسلامي
                    </h2>
                    <h3 className="font-bold text-slate-800 tracking-wider uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11px", margin: "0 0 2px 0" }}>
                      LAPORAN HASIL EVALUASI BELAJAR
                    </h3>
                    <h4 className="font-bold text-slate-600 tracking-wide uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "10px", margin: 0 }}>
                      {raporJudulLabel} · {indoMarhalah}
                    </h4>
                  </>
                );
              })()}
            </div>

            {/* Biodata Santri */}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "8px", fontWeight: "bold", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
              <div>
                <div className="w-full overflow-x-auto">
<table className="biodata-table" style={{ width: "100%", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>Nama</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ textTransform: "uppercase", padding: "1.5px 0", border: "none" }}>{santri?.nama}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>NIS</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none", letterSpacing: "0.5px" }}>{displayNis}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>Kelas</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{(santri?.kelas || "").replace(/\s*(MTs|MA|SMP|SMA|SD|TK)\b/gi, "")}</td>
                    </tr>
                  </tbody>
                </table>
</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="w-full overflow-x-auto">
<table className="biodata-table" style={{ display: "inline-block", textAlign: "left", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Semester</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>
                        {santri?.semester?.includes("Ganjil") || santri?.semester === "1" ? "Ganjil" : santri?.semester?.includes("Genap") || santri?.semester === "2" ? "Genap" : santri?.semester}
                      </td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Tahun Pelajaran</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{santri?.tahun_ajaran}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Wali Kelas</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{waliKelasName}</td>
                    </tr>
                  </tbody>
                </table>
</div>
              </div>
            </div>

            {/* TABEL UTAMA AKADEMIK (10 Kolom Bilateral Simetris) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "8px" }}>
              <div className="w-full overflow-x-auto">
<table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "12px" }}>
                <colgroup>
                  {/* Sisi Kiri (50%) */}
                  <col style={{ width: "4.5%" }} />   {/* 1. No */}
                  <col style={{ width: "21%" }} />    {/* 2. Mata Pelajaran */}
                  <col style={{ width: "7%" }} />     {/* 3. KKM */}
                  <col style={{ width: "7%" }} />     {/* 4. Nilai */}
                  <col style={{ width: "10.5%" }} />  {/* 5. Rata-Rata Kelas */}
                  
                  {/* Sisi Kanan (50% Mirror Sempurna) */}
                  <col style={{ width: "10.5%" }} />  {/* 6. متوسط الفصل */}
                  <col style={{ width: "7%" }} />     {/* 7. النتيجة */}
                  <col style={{ width: "7%" }} />     {/* 8. الدرجة الصغرى */}
                  <col style={{ width: "21%" }} />    {/* 9. المواد الدراasية */}
                  <col style={{ width: "4.5%" }} />   {/* 10. رقم */}
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9", fontWeight: "bold" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11.5px", color: "#000000" }}>No</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 6px", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11.5px", color: "#000000" }}>Mata Pelajaran</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11.5px", color: "#000000" }}>KKM</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11.5px", color: "#000000" }}>Nilai</th>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "5px 1px", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11px", lineHeight: "1.15", letterSpacing: "-0.2px", color: "#000000" }}>Rata-Rata<br/>Kelas</th>
                    
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "5px 1px", textAlign: "center", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", lineHeight: "1.1", color: "#000000" }}>متوسط<br/>الفصل</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", color: "#000000" }}>النتيجة</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", lineHeight: "1.1", color: "#000000" }}>الدرجة<br/>الصغرى</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 6px", textAlign: "center", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px", color: "#000000" }}>المواد الدراسية</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "5px 2px", textAlign: "center", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", color: "#000000" }}>رقم</th>
                  </tr>
                </thead>
                <tbody>
                  {renderTabelKategori("A. Ilmu Syari'ah", "أ. العلوم الشرعية", nilai_akademik?.syariah || [], 1)}
                  {renderTabelKategori("B. Ilmu Bahasa", "ب. علوم اللغة العربية", nilai_akademik?.bahasa || [], (nilai_akademik?.syariah?.length || 0) + 1)}
                  {renderTabelKategori("C. Ilmu Pengetahuan Umum", "جـ . العلوم العامة", nilai_akademik?.umum || [], (nilai_akademik?.syariah?.length || 0) + (nilai_akademik?.bahasa?.length || 0) + 1)}

                  {/* Summary rows: Rekapitulasi Nilai Akademik Langsung di Bawah Mapel Umum */}
                  <tr style={{ backgroundColor: "#f8fafc", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", fontWeight: "bold", fontSize: "12px" }}>Jumlah Nilai</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }}>{kedisiplinan?.totalNilai}</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "13.5px" }} dir="rtl">{toArabicNum(kedisiplinan?.totalNilai)}</td>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "right", fontWeight: "bold", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px" }} dir="rtl">مجموع الدرجات</td>
                  </tr>
                  <tr style={{ backgroundColor: "white", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", fontWeight: "bold", fontSize: "12px" }}>Rata-Rata Santri</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }}>{kedisiplinan?.rataRata}</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "13.5px" }} dir="rtl">{toArabicNum(kedisiplinan?.rataRata)}</td>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "right", fontWeight: "bold", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px" }} dir="rtl">المعدل التراكمي</td>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", fontWeight: "bold", fontSize: "12px" }}>Ranking</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }}>{kedisiplinan?.ranking}</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "13.5px" }} dir="rtl">{toArabicNum(kedisiplinan?.ranking)}</td>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "right", fontWeight: "bold", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px" }} dir="rtl">الترتيب</td>
                  </tr>
                  <tr style={{ backgroundColor: "white", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", fontWeight: "bold", fontSize: "12px" }}>Jumlah Santri</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }}>{kedisiplinan?.jumlahSantri}</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 3px", backgroundColor: "transparent" }}></td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 3px", textAlign: "center", fontWeight: "bold", fontSize: "13.5px" }} dir="rtl">{toArabicNum(kedisiplinan?.jumlahSantri)}</td>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "right", fontWeight: "bold", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px" }} dir="rtl">عدد الطلاب</td>
                  </tr>
                </tbody>
              </table>
</div>
            </div>

            {/* 2. TABEL KETIDAKHADIRAN KELAS (Kotak Terpisah Bilateral Simetris) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "8px" }}>
              <div className="w-full overflow-x-auto">
<table 
                className="rapor-table" 
                style={{ 
                  width: "100%", 
                  tableLayout: "fixed", 
                  borderCollapse: "collapse", 
                  border: "1px solid #94a3b8", 
                  fontSize: "11.5px", 
                  fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" 
                }}
              >
                <colgroup>
                  {/* Sisi Kiri (50% Indonesia) */}
                  <col style={{ width: "32%" }} />
                  <col style={{ width: "18%" }} />
                  {/* Sisi Kanan (50% Arab Mirror) */}
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "32%" }} />
                </colgroup>
                <thead>
                  {/* Section D. Ketidakhadiran Kelas */}
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={2} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "12px", color: "#000000", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                      D. Ketidakhadiran Kelas
                    </th>
                    <th colSpan={2} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 8px", textAlign: "right", fontWeight: "bold", fontSize: "14px", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      د. الغياب الدراسي
                    </th>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontSize: "11px" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "left", color: "#000000" }}>Keterangan Absensi</th>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000" }}>Jumlah</th>
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">العدد</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">بيان الغياب</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>1. Sakit</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "11.5px" }}>
                      {absenAkad.sakit_hari ?? absenAkad.sakit ?? 0} Hari{absenAkad.sakit_jp ? ` (${absenAkad.sakit_jp} JP)` : ""}
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }} dir="rtl">{toArabicNum(absenAkad.sakit_hari ?? absenAkad.sakit ?? 0)} يوم</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">١. المرض</td>
                  </tr>
                  <tr style={{ backgroundColor: "#fafafa" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>2. Izin</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "11.5px" }}>
                      {absenAkad.izin_hari ?? absenAkad.izin ?? 0} Hari{absenAkad.izin_jp ? ` (${absenAkad.izin_jp} JP)` : ""}
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }} dir="rtl">{toArabicNum(absenAkad.izin_hari ?? absenAkad.izin ?? 0)} يوم</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٢. الإذن</td>
                  </tr>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>3. Alpha / Tanpa Keterangan</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "11.5px" }}>
                      {(absenAkad.alpha_hari ?? absenAkad.alpha ?? 0) > 0
                        ? `${absenAkad.alpha_hari ?? absenAkad.alpha ?? 0} Hari (${absenAkad.alpha_jp || 0} JP)`
                        : (absenAkad.alpha_jp || 0) > 0
                          ? `0 Hari (${absenAkad.alpha_jp} JP)`
                          : `0 Hari`}
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }} dir="rtl">{toArabicNum(absenAkad.alpha_hari ?? absenAkad.alpha ?? 0)} يوم</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px" }} dir="rtl">٣. الغياب</td>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", fontWeight: "bold" }}>Total Ketidakhadiran Kelas</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12px" }}>
                      {absenAkad.total_hari ?? absenAkad.total ?? ((absenAkad.sakit_hari ?? absenAkad.sakit ?? 0) + (absenAkad.izin_hari ?? absenAkad.izin ?? 0) + (absenAkad.alpha_hari ?? absenAkad.alpha ?? 0))} Hari
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px" }} dir="rtl">{toArabicNum(absenAkad.total_hari ?? absenAkad.total ?? 0)} يوم</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px", fontWeight: "bold" }} dir="rtl">مجموع الغياب الدراسي</td>
                  </tr>
                </tbody>
              </table>
</div>
            </div>

            {/* AREA TANDA TANGAN AKADEMIK (3 Kolom) + QR CODE */}
            <div 
              className="rapor-signature-area"
              style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "stretch",
                width: "100%",
                boxSizing: "border-box",
                paddingTop: "8px",
                marginTop: "8px", 
                fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" 
              }}
            >
              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "1fr 1.05fr 1.55fr", 
                textAlign: "center", 
                fontSize: "11px", 
                gap: "6px",
                flex: 1,
                marginRight: "16px",
                minWidth: 0
              }}>
                {/* Kolom 1: Orang Tua */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: "500" }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0", fontWeight: "bold" }}>Orang Tua / Wali</p>
                  </div>
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ 
                      fontWeight: "bold", 
                      margin: 0, 
                      fontSize: "10.5px", 
                      whiteSpace: "nowrap",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      maxWidth: "130px"
                    }}>
                      <span>(</span>
                      <span style={{ display: "inline-block", flex: 1, minWidth: "100px" }}>&nbsp;</span>
                      <span>)</span>
                    </p>
                  </div>
                </div>

                {/* Kolom 2: Kepala Madrasah */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: "500" }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0", fontWeight: "bold" }}>{headTitle}</p>
                  </div>
                  <SignatureSpace nama={headName} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({headName})
                    </p>
                  </div>
                </div>

                {/* Kolom 3: Wali Kelas */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: "500" }}>Sukabumi, {tanggalRaporText}</p>
                    <p style={{ margin: "2px 0 0 0", fontWeight: "bold" }}>Wali Kelas</p>
                  </div>
                  <SignatureSpace nama={waliKelasName} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({waliKelasName})
                    </p>
                  </div>
                </div>
              </div>

              {/* Sisi Kanan: QR Code Resmi Akademik */}
              <div style={{ 
                width: "90px", 
                height: "140px",
                flexShrink: 0, 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                justifyContent: "flex-end",
                textAlign: "center"
              }}>
                <div style={{ 
                  padding: "5px", 
                  backgroundColor: "white", 
                  border: "1px solid #94a3b8", 
                  display: "inline-block" 
                }}>
                  <img 
                    crossOrigin="anonymous"
                    src={`/api/qr?data=${encodeURIComponent(`https://sikap.pesantren-alimam.com/verify/${santri?.id || "santri"}?doc=akademik`)}`}
                    alt="QR Verifikasi Dokumen"
                    style={{ width: "78px", height: "78px", display: "block" }}
                  />
                </div>
                <p style={{ 
                  margin: "4px 0 0 0", 
                  fontSize: "7.5px", 
                  fontWeight: "bold", 
                  letterSpacing: "0.2px", 
                  color: "#000000",
                  whiteSpace: "nowrap"
                }}>
                  Scan Verifikasi Dokumen
                </p>
              </div>
            </div>
          </div>

          {/* Catatan Kaki Halaman 1 */}
          <div 
            className="rapor-footer" 
            style={{ 
              marginTop: "6px", 
              paddingTop: "3px", 
              fontSize: "9.5px", 
              fontStyle: "italic", 
              borderTop: "1px dashed #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
              boxSizing: "border-box"
            }}
          >
            <p style={{ margin: 0, marginLeft: "auto", fontWeight: "bold", whiteSpace: "nowrap", flexShrink: 0, color: "#111111" }}>Hal. {halamanRapor.akademik}/{halamanRapor.total}</p>
          </div>
        </div>
      </div>

      {/* PEMISAH HALAMAN */}
      <div className="page-break my-8 no-print border-b-2 border-dashed border-slate-300 w-[794px] mx-auto print:hidden max-w-full" />

      {/* ========================================================================= */}
      {/* HALAMAN 2: KEPRIBADIAN, TAHSIN & TAHFIDZ, DAN PENGESAHAN DOKUMEN          */}
      {/* ========================================================================= */}
      <div 
        id="rapor-page-2"
        className="rapor-page rapor-tahfidz-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative" 
        style={{ 
          width: "794px",
          minHeight: `${paper.heightMm}mm`, 
          position: "relative", 
          fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
          boxSizing: "border-box"
        }}
      >
        <div 
          className="rapor-content-wrapper"
          style={{ 
            position: "relative", 
            zIndex: 1, 
            display: "flex", 
            flexDirection: "column", 
            justifyContent: "space-between", 
            minHeight: `${paper.contentHeightMm}mm`,
            height: "100%"
          }}
        >
          <div className="rapor-main-content">
            {/* Kop Surat Resmi Halaman 2 */}
            <div style={{ display: "flex", alignItems: "center", borderBottom: "3px solid #000000", paddingBottom: "4px", marginBottom: "8px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
              <img crossOrigin="anonymous" src="/logo.png" alt="Logo Al-Imam" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
              <div style={{ flex: 1, textAlign: "center", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
                <h1 style={{ fontSize: "18.5px", fontWeight: "900", margin: 0, letterSpacing: "1px", color: "#000000", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>PESANTREN AL-IMAM AL-ISLAMI</h1>
                <p style={{ margin: "1px 0 2px 0", fontSize: "10.5px", fontWeight: "bold", color: "#666", fontStyle: "italic", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Managed by Al-Andalus International Islamic Boarding School</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "11px", fontWeight: "bold", color: "#333", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Kaderisasi Ummat Hanif, Kontributif, dan Adaptif</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "8px", color: "#555", whiteSpace: "nowrap", letterSpacing: "-0.1px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Jl. Pelabuhan II, Gg. Cirengkol, Kampung Pupunjul, Desa Cikembar, Kec. Cikembar, Kab. Sukabumi, Jawa Barat 43157 | Website: pesantren-alimam.com</p>
              </div>
              <img crossOrigin="anonymous" src="/logo-andalus.png" alt="Logo Al-Andalus" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
            </div>

            {/* Judul Arab & Terjemahan Halaman 2 */}
            <div className="text-center" style={{ marginBottom: "8px" }}>
              {(() => {
                let marhalah = "للمرحلة المتوسطة";
                let indoMarhalah = "TINGKAT MADRASAH TSANAWIYAH (MTs)";
                
                if (isMA) {
                  marhalah = "للمرحلة الثانوية";
                  indoMarhalah = "TINGKAT MADRASAH ALIYAH (MA)";
                } else if (isIL) {
                  marhalah = "لبرنامج الإعداد اللغوي";
                  indoMarhalah = "PROGRAM I'DAD LUGHOWI (IL)";
                }

                const isGanjil = santri?.semester?.includes("Ganjil") || santri?.semester === "1" || !santri?.semester?.includes("Genap");
                const semesterArab = isGanjil ? "الأول" : "الثاني";
                
                return (
                  <>
                    <h1 className="text-2xl font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "19px", margin: "0 0 2px 0" }}>
                      كشف تحفيظ القرآن {faseArab} {semesterArab}
                    </h1>
                    <h2 className="text-lg font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", margin: "0 0 7px 0" }}>
                      {marhalah} بمعهد الإمام الإسلامي
                    </h2>
                    <h3 className="font-bold text-slate-800 tracking-wider uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11px", margin: "0 0 2px 0" }}>
                      LAPORAN CAPAIAN TAHFIDZ &amp; TILAWAH AL-QUR'AN
                    </h3>
                    <h4 className="font-bold text-slate-600 tracking-wide uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "10px", margin: 0 }}>
                      {raporJudulLabel} · {indoMarhalah}
                    </h4>
                  </>
                );
              })()}
            </div>

            {/* Biodata Santri Halaman 2 */}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "8px", fontWeight: "bold", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
              <div>
                <div className="w-full overflow-x-auto">
<table className="biodata-table" style={{ width: "100%", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>Nama</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ textTransform: "uppercase", padding: "1.5px 0", border: "none" }}>{santri?.nama}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>NIS</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none", letterSpacing: "0.5px" }}>{displayNis}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 85, padding: "1.5px 0", border: "none" }}>Kelas</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{(santri?.kelas || "").replace(/\s*(MTs|MA|SMP|SMA|SD|TK)\b/gi, "")}</td>
                    </tr>
                  </tbody>
                </table>
</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="w-full overflow-x-auto">
<table className="biodata-table" style={{ display: "inline-block", textAlign: "left", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Semester</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>
                        {santri?.semester?.includes("Ganjil") || santri?.semester === "1" ? "Ganjil" : santri?.semester?.includes("Genap") || santri?.semester === "2" ? "Genap" : santri?.semester}
                      </td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Tahun Pelajaran</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{santri?.tahun_ajaran || "-"}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Pengampu Halaqoh</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{pengampuHalaqohNama}</td>
                    </tr>
                  </tbody>
                </table>
</div>
              </div>
            </div>

            {/* 1. KEPRIBADIAN SANTRI (Kotak Terpisah Bilateral Simetris) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <div className="w-full overflow-x-auto">
<table 
                className="rapor-table" 
                style={{ 
                  width: "100%", 
                  tableLayout: "fixed", 
                  borderCollapse: "collapse", 
                  border: "1px solid #94a3b8", 
                  marginBottom: "0px", 
                  fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
                  fontSize: "11.5px"
                }}
              >
                <colgroup>
                  {/* Sisi Kiri (50% Indonesia) */}
                  <col style={{ width: "32%" }} />
                  <col style={{ width: "18%" }} />
                  {/* Sisi Kanan (50% Arab Mirror) */}
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "32%" }} />
                </colgroup>
                <thead>
                  {/* Section A. Kepribadian Santri */}
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={2} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "12px", color: "#000000", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                      A. Kepribadian Santri
                    </th>
                    <th colSpan={2} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 8px", textAlign: "right", fontWeight: "bold", fontSize: "14px", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      أ. شخصية الطالب ومكارم الأخلاق
                    </th>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontSize: "11px" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "left", color: "#000000" }}>Aspek Penilaian</th>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000" }}>Predikat</th>
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">التقدير</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">جوانب التقييم</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>1. Adab &amp; Suluk</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12px" }}>{sikapGrade}</td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">{toArabicPredikat(sikapGrade)}</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">١. السلوك والأدب</td>
                  </tr>
                  <tr style={{ backgroundColor: "#fafafa" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>2. Kedisiplinan</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12px" }}>{disiplinGrade}</td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">{toArabicPredikat(disiplinGrade)}</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٢. المواظبة والانضباط</td>
                  </tr>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>3. Motivasi &amp; Kemandirian</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12px" }}>{sikapGrade}</td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">{toArabicPredikat(sikapGrade)}</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٣. الهمة</td>
                  </tr>
                  <tr style={{ backgroundColor: "#fafafa" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>4. Kerja Sama</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12px" }}>{sikapGrade}</td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">{toArabicPredikat(sikapGrade)}</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٤. التعاون والمشاركة</td>
                  </tr>
                </tbody>
              </table>
</div>
            </div>

            {/* 2. KETIDAKHADIRAN HALAQOH (Kotak Terpisah Bilateral Simetris) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <div className="w-full overflow-x-auto">
<table 
                className="rapor-table" 
                style={{ 
                  width: "100%", 
                  tableLayout: "fixed", 
                  borderCollapse: "collapse", 
                  border: "1px solid #94a3b8", 
                  marginBottom: "0px", 
                  fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
                  fontSize: "11.5px"
                }}
              >
                <colgroup>
                  {/* Sisi Kiri (50% Indonesia) */}
                  <col style={{ width: "32%" }} />
                  <col style={{ width: "18%" }} />
                  {/* Sisi Kanan (50% Arab Mirror) */}
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "32%" }} />
                </colgroup>
                <thead>
                  {/* Section B. Ketidakhadiran Halaqoh */}
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={2} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "12px", color: "#000000", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                      B. Ketidakhadiran Halaqoh
                    </th>
                    <th colSpan={2} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 8px", textAlign: "right", fontWeight: "bold", fontSize: "14px", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      ب. غياب الحلقات
                    </th>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontSize: "11px" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "left", color: "#000000" }}>Keterangan Absensi</th>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000" }}>Jumlah</th>
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">العدد</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">بيان الغياب</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>1. Sakit</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "11.5px" }}>
                      <strong style={{ fontSize: "12px" }}>{absenHalaq?.sakit || 0}</strong> <span style={{ color: "#444" }}>Pertemuan</span>
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "13px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      <strong>{toArabicNum(absenHalaq?.sakit || 0)}</strong> لقاء
                    </td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">١. المرض</td>
                  </tr>
                  <tr style={{ backgroundColor: "#fafafa" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>2. Izin</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "11.5px" }}>
                      <strong style={{ fontSize: "12px" }}>{absenHalaq?.izin || 0}</strong> <span style={{ color: "#444" }}>Pertemuan</span>
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "13px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      <strong>{toArabicNum(absenHalaq?.izin || 0)}</strong> لقاء
                    </td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٢. الإذن</td>
                  </tr>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px" }}>3. Alpha / Tanpa Keterangan</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "11.5px" }}>
                      <strong style={{ fontSize: "12px" }}>{absenHalaq?.alpha || 0}</strong> <span style={{ color: "#444" }}>Pertemuan</span>
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "13px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      <strong>{toArabicNum(absenHalaq?.alpha || 0)}</strong> لقاء
                    </td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13px" }} dir="rtl">٣. الغياب</td>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", fontWeight: "bold" }}>Total Ketidakhadiran Halaqoh</td>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "12px" }}>
                      <strong style={{ fontSize: "12.5px" }}>{absenHalaq?.total ?? ((absenHalaq?.sakit || 0) + (absenHalaq?.izin || 0) + (absenHalaq?.alpha || 0))}</strong> <span style={{ color: "#444", fontWeight: "bold" }}>Pertemuan</span>
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 8px", textAlign: "center", fontSize: "13.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontWeight: "bold" }} dir="rtl">
                      <strong>{toArabicNum(absenHalaq?.total ?? ((absenHalaq?.sakit || 0) + (absenHalaq?.izin || 0) + (absenHalaq?.alpha || 0)))}</strong> لقاء
                    </td>
                    <td style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px", fontWeight: "bold" }} dir="rtl">مجموع غياب الحلقات</td>
                  </tr>
                </tbody>
              </table>
</div>
            </div>

            {/* 3. LAPORAN TAHSIN (Bilateral Simetris Sempurna) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <div className="w-full overflow-x-auto">
<table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "11.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <colgroup>
                  {/* Sisi Kiri (50% Indonesia) */}
                  <col style={{ width: "28%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "11%" }} />
                  {/* Sisi Kanan (50% Arab Mirror) */}
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={3} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 8px", textAlign: "left", color: "#000000", fontWeight: "bold", fontSize: "12px" }}>
                      C. Laporan Tahsin
                    </th>
                    <th colSpan={3} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 8px", textAlign: "right", color: "#000000", fontWeight: "bold", fontSize: "14px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      جـ . تقرير التحسين
                    </th>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontSize: "11px" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "left", color: "#000000" }}>Jenis / Materi Ujian</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 4px", textAlign: "center", color: "#000000" }}>Sikap</th>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 4px", textAlign: "center", color: "#000000" }}>Nilai</th>
                    
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 4px", textAlign: "center", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">النتيجة</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 4px", textAlign: "center", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">السلوك</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "3.5px 8px", textAlign: "right", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">نوع ومادة الاختبار</th>
                  </tr>
                </thead>
                <tbody>
                  {ujianHalaqoh.length > 0 ? ujianHalaqoh.map((u: any, i: number) => {
                    let sikapStr = "Baik";
                    if (u.nilai_sikap >= 90) sikapStr = "Sangat Baik";
                    else if (u.nilai_sikap >= 80) sikapStr = "Baik";
                    else if (u.nilai_sikap >= 70) sikapStr = "Cukup";
                    else sikapStr = "Kurang";
                    
                    const nilaiAkhir = u.nilai_akhir ? Math.round(u.nilai_akhir) : Math.round(((u.nilai_bacaan || 0) + (u.nilai_kelancaran || u.nilai_sikap || 0)) / 2);
                    const indoInfo = formatExamIndo(u);
                    const arabInfo = formatExamArab(u);

                    return (
                      <tr key={i} style={{ backgroundColor: i % 2 === 0 ? "white" : "#fafafa" }}>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", verticalAlign: "middle" }}>
                          <div style={{ fontWeight: "bold", fontSize: "11.5px", color: "#000000", lineHeight: "1.25" }}>
                            {indoInfo.jenis}
                          </div>
                          {indoInfo.materi && (
                            <div style={{ fontSize: "10.5px", color: "#1e293b", marginTop: "2px", fontWeight: "600", lineHeight: "1.2" }}>
                              ({indoInfo.materi})
                            </div>
                          )}
                          {indoInfo.halText && (
                            <div style={{ fontSize: "10px", color: "#047857", marginTop: "2px", fontWeight: "bold" }}>
                              Jumlah: {indoInfo.halText}
                            </div>
                          )}
                        </td>
                        <td style={{ border: "1px solid #94a3b8", padding: "3.5px 4px", textAlign: "center", verticalAlign: "middle", fontSize: "11px" }}>
                          {sikapStr}
                        </td>
                        <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "3.5px 4px", textAlign: "center", verticalAlign: "middle", fontWeight: "bold", fontSize: "11.5px" }}>
                          <span>{nilaiAkhir}</span>
                          <span style={{ fontSize: "9.5px", marginLeft: "3px", color: u.is_lulus ? "#047857" : "#be123c", fontWeight: "bold" }}>
                            ({u.is_lulus ? "Lulus" : "Mengulang"})
                          </span>
                        </td>

                        <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "3.5px 4px", textAlign: "center", verticalAlign: "middle", fontWeight: "bold", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                          <span>{toArabicNum(nilaiAkhir)}</span>
                          <span style={{ fontSize: "11.5px", marginRight: "3px", color: u.is_lulus ? "#047857" : "#be123c", fontWeight: "bold" }}>
                            ({u.is_lulus ? "ناجح" : "راسب"})
                          </span>
                        </td>
                        <td style={{ border: "1px solid #94a3b8", padding: "3.5px 4px", textAlign: "center", verticalAlign: "middle", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12.5px" }} dir="rtl">
                          {toArabicSikap(sikapStr)}
                        </td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "right", verticalAlign: "middle" }} dir="rtl">
                          <div style={{ fontWeight: "bold", fontSize: "13.5px", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", lineHeight: "1.25" }}>
                            {arabInfo.jenisArab}
                          </div>
                          {arabInfo.materiArab && (
                            <div style={{ fontSize: "12.5px", color: "#1e293b", marginTop: "1px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", lineHeight: "1.2" }}>
                              ({arabInfo.materiArab})
                            </div>
                          )}
                          {arabInfo.halTextArab && (
                            <div style={{ fontSize: "11.5px", color: "#047857", marginTop: "1px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontWeight: "bold" }}>
                              المقدار: {arabInfo.halTextArab}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr style={{ backgroundColor: "white" }}>
                      <td colSpan={3} className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4.5px 8px", textAlign: "center", color: "#666" }}>Belum ada data riwayat ujian tahsin</td>
                      <td colSpan={3} style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4.5px 8px", textAlign: "center", color: "#666", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">لا توجد بيانات سابقة لاختبار التحسين</td>
                    </tr>
                  )}
                </tbody>
              </table>
</div>
            </div>

            {/* 4. EVALUASI PENCAPAIAN TAHSIN (Bilateral Simetris Sempurna) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <div className="w-full overflow-x-auto">
<table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "11px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <colgroup>
                  <col style={{ width: "50%" }} />
                  <col style={{ width: "50%" }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "4px 8px", textAlign: "left", fontSize: "11.5px", color: "#000000" }}>
                      D. Catatan Evaluasi
                    </th>
                    <th style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "4px 8px", textAlign: "right", fontSize: "13.5px", color: "#000000", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      د. التوجيهات والتقويم
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td className="border-divider-mid" style={{ border: "1px solid #94a3b8", borderRight: "2px solid #000000", padding: "5px 8px", verticalAlign: "top", color: "#333", fontStyle: "italic", lineHeight: "1.35", textAlign: "justify", fontSize: "10.5px" }}>
                      {(() => {
                        if (ujianHalaqoh.length === 0) {
                          return "Belum ada riwayat ujian tahsin pada periode ini. Tingkatkan keaktifan talaqqi, ketepatan makharijul huruf, serta latihan tilawah Al-Qur'an bersama Musyrif di halaqoh.";
                        }
                        
                        const passed = ujianHalaqoh.filter((u: any) => u.is_lulus).length;
                        const total = ujianHalaqoh.length;
                        
                        if (passed === total) {
                          return "Alhamdulillah, capaian pembelajaran Tahsin Al-Qur'an ananda pada periode ini menunjukkan hasil yang sangat memuaskan dan tuntas. Terus tingkatkan dan mantapkan ketepatan Makharijul Huruf, kaidah hukum Tajwid, serta kelancaran tilawah secara tartil dan istiqomah di halaqoh.";
                        } else if (passed > 0) {
                          return "Capaian pembelajaran Tahsin ananda sudah cukup baik dan menunjukkan kesungguhan belajar. Perbanyak latihan pengucapan makhraj huruf dan hukum tajwid tertentu bersama Musyrif agar kualitas bacaan Al-Qur'an semakin fasih dan lancar.";
                        } else {
                          return "Ananda memerlukan perhatian dan bimbingan lebih intensif dalam program Tahsin. Diharapkan ananda lebih aktif melatih pelafalan makharijul huruf dasar dan kaidah tajwid bersama Musyrif halaqoh agar dapat menuntaskan materi dengan optimal.";
                        }
                      })()}
                    </td>
                    <td style={{ border: "1px solid #94a3b8", borderLeft: "2px solid #000000", padding: "5px 8px", verticalAlign: "top", color: "#333", lineHeight: "1.35", textAlign: "justify", fontSize: "12.5px", fontFamily: "'Noto Naskh Arabic', 'Amiri', serif" }} dir="rtl">
                      {(() => {
                        if (ujianHalaqoh.length === 0) {
                          return "لا توجد بيانات سابقة لاختبار التحسين في هذه الفترة. يرجى الحرص على التلقي المباشر وضبط مخارج الحروف وملازمة التلاوة مع مشرف الحلقة.";
                        }
                        
                        const passed = ujianHalaqoh.filter((u: any) => u.is_lulus).length;
                        const total = ujianHalaqoh.length;
                        
                        if (passed === total) {
                          return "الحمد لله، أظهرت نتائج تعلم تحسين تلاوة القرآن الكريم للطالب في هذه الفترة تميزاً وإتقاناً طيباً. نوصي بالاستمرار في تعزيز مخارج الحروف، وضبط أحكام التجويد، والمواظبة على القراءة المرتلة بإتقان في الحلقة.";
                        } else if (passed > 0) {
                          return "مستوى إتقان التحسين لدى الطالب جيد ويظهر حرصاً طيباً في التعلم. يُرجى مضاعفة التدريب على مخارج الحروف وأحكام التجويد مع مشرف الحلقة لترسيخ فصاحة القراءة وطلاقتها.";
                        } else {
                          return "يحتاج الطالب إلى مزيد من العناية والتوجيه المكثف في برنامج التحسين. نوصي بالتركيز على ضبط مخارج الحروف الأساسية وقواعد التجويد ومضاعفة التدريب مع مشرف الحلقة لتحقيق التقدم المنشود.";
                        }
                      })()}
                    </td>
                  </tr>
                </tbody>
              </table>
</div>
            </div>

            {/* 5. AREA TANDA TANGAN (3 Kolom) + QR CODE */}
            <div 
              className="rapor-signature-area"
              style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "stretch",
                width: "100%",
                boxSizing: "border-box",
                paddingTop: "8px",
                marginTop: "8px", 
                fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" 
              }}
            >
              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "1fr 1.05fr 1.55fr", 
                textAlign: "center", 
                fontSize: "11px", 
                gap: "6px",
                flex: 1,
                marginRight: "16px",
                minWidth: 0
              }}>
                {/* Kolom 1: Orang Tua */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0" }}>Orang Tua / Wali</p>
                  </div>
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ 
                      fontWeight: "bold", 
                      margin: 0, 
                      fontSize: "10.5px", 
                      whiteSpace: "nowrap",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      maxWidth: "130px"
                    }}>
                      <span>(</span>
                      <span style={{ display: "inline-block", flex: 1, minWidth: "100px" }}>&nbsp;</span>
                      <span>)</span>
                    </p>
                  </div>
                </div>

                {/* Kolom 2: Kepala Bidang Kepengasuhan */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0" }}>Kepala Bidang Kepengasuhan</p>
                  </div>
                  <SignatureSpace nama={kepalaPengasuhanNama} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({kepalaPengasuhanNama})
                    </p>
                  </div>
                </div>

                {/* Kolom 3: Pengampu Halaqoh */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Sukabumi, {tanggalRaporText}</p>
                    <p style={{ margin: "2px 0 0 0" }}>Pengampu Halaqoh</p>
                  </div>
                  <SignatureSpace nama={pengampuHalaqohNama} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({pengampuHalaqohNama})
                    </p>
                  </div>
                </div>
              </div>

              {/* Sisi Kanan: QR Code Resmi Capaian Tahfidz */}
              <div style={{ 
                width: "90px", 
                height: "140px",
                flexShrink: 0, 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                justifyContent: "flex-end",
                textAlign: "center"
              }}>
                <div style={{ 
                  padding: "5px", 
                  backgroundColor: "white", 
                  border: "1px solid #94a3b8", 
                  display: "inline-block" 
                }}>
                  <img 
                    crossOrigin="anonymous"
                    src={`/api/qr?data=${encodeURIComponent(`https://sikap.pesantren-alimam.com/verify/${santri?.id || "santri"}?doc=tahfidz`)}`}
                    alt="QR Verifikasi Tahfidz"
                    style={{ width: "78px", height: "78px", display: "block" }}
                  />
                </div>
                <p style={{ 
                  margin: "4px 0 0 0", 
                  fontSize: "7.5px", 
                  fontWeight: "bold", 
                  letterSpacing: "0.2px", 
                  color: "#000000",
                  whiteSpace: "nowrap"
                }}>
                  Scan Verifikasi Dokumen
                </p>
              </div>
            </div>
          </div>

          {/* Catatan Kaki Halaman 2 */}
          <div 
            className="rapor-footer" 
            style={{ 
              marginTop: "6px", 
              paddingTop: "3px", 
              fontSize: "9.5px", 
              fontStyle: "italic", 
              borderTop: "1px dashed #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
              boxSizing: "border-box"
            }}
          >
            <p style={{ margin: 0, marginLeft: "auto", fontWeight: "bold", whiteSpace: "nowrap", flexShrink: 0, color: "#111111" }}>Hal. {halamanRapor.tahfidz}/{halamanRapor.total}</p>
          </div>
        </div>
      </div>

      {/* PEMISAH HALAMAN 2 KE 3 */}
      <div className="page-break my-8 no-print border-b-2 border-dashed border-slate-300 w-[794px] mx-auto print:hidden max-w-full" />

      {/* ========================================================================= */}
      {/* HALAMAN 3: RAPOR KEPENGASUHAN DAN KARAKTER ASRAMA                           */}
      {/* ========================================================================= */}
      <div 
        id="rapor-page-3"
        className="rapor-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative" 
        style={{ 
          width: "794px",
          minHeight: `${paper.heightMm}mm`, 
          position: "relative", 
          fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
          boxSizing: "border-box"
        }}
      >
        <div 
          className="rapor-content-wrapper"
          style={{ 
            position: "relative", 
            zIndex: 1, 
            display: "flex", 
            flexDirection: "column", 
            justifyContent: "space-between", 
            minHeight: `${paper.contentHeightMm}mm`,
            height: "100%"
          }}
        >
          <div className="rapor-main-content">
            {/* Kop Surat Resmi Halaman 3 */}
            <div style={{ display: "flex", alignItems: "center", borderBottom: "3px solid #000000", paddingBottom: "4px", marginBottom: "8px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
              <img crossOrigin="anonymous" src="/logo.png" alt="Logo Al-Imam" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
              <div style={{ flex: 1, textAlign: "center", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>
                <h1 style={{ fontSize: "18.5px", fontWeight: "900", margin: 0, letterSpacing: "1px", color: "#000000", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>PESANTREN AL-IMAM AL-ISLAMI</h1>
                <p style={{ margin: "1px 0 2px 0", fontSize: "10.5px", fontWeight: "bold", color: "#666", fontStyle: "italic", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Managed by Al-Andalus International Islamic Boarding School</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "11px", fontWeight: "bold", color: "#333", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Kaderisasi Ummat Hanif, Kontributif, dan Adaptif</p>
                <p style={{ margin: "1px 0 0 0", fontSize: "8px", color: "#555", whiteSpace: "nowrap", letterSpacing: "-0.1px", fontFamily: "'Plus Jakarta Sans', 'Times New Roman', serif" }}>Jl. Pelabuhan II, Gg. Cirengkol, Kampung Pupunjul, Desa Cikembar, Kec. Cikembar, Kab. Sukabumi, Jawa Barat 43157 | Website: pesantren-alimam.com</p>
              </div>
              <img crossOrigin="anonymous" src="/logo-andalus.png" alt="Logo Al-Andalus" style={{ width: "72px", height: "72px", objectFit: "contain" }} />
            </div>

            {/* Judul Halaman 3: Rapor Kepengasuhan & Karakter Asrama */}
            <div className="text-center" style={{ marginBottom: "8px" }}>
              {(() => {
                let marhalah = "للمرحلة المتوسطة";
                let indoMarhalah = "TINGKAT MADRASAH TSANAWIYAH (MTs)";
                
                if (isMA) {
                  marhalah = "للمرحلة الثانوية";
                  indoMarhalah = "TINGKAT MADRASAH ALIYAH (MA)";
                } else if (isIL) {
                  marhalah = "لبرنامج الإعداد اللغوي";
                  indoMarhalah = "PROGRAM I'DAD LUGHOWI (IL)";
                }

                const isGanjil = santri?.semester?.includes("Ganjil") || santri?.semester === "1" || !santri?.semester?.includes("Genap");
                const semesterArab = isGanjil ? "الأول" : "الثاني";

                return (
                  <>
                    <h1 className="text-2xl font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "19px", margin: "0 0 2px 0" }}>
                      كشف رعاية الطلاب والسلوك في السكن {faseArab} {semesterArab}
                    </h1>
                    <h2 className="text-lg font-bold arabic-text" dir="rtl" style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "14px", margin: "0 0 7px 0" }}>
                      {marhalah} بمعهد الإمام الإسلامي
                    </h2>
                    <h3 className="font-bold text-slate-800 tracking-wider uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "11px", margin: "0 0 2px 0" }}>
                      LAPORAN EVALUASI KEPENGASUHAN DAN KARAKTER ASRAMA
                    </h3>
                    <h4 className="font-bold text-slate-600 tracking-wide uppercase" style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif", fontSize: "10px", margin: 0 }}>
                      {raporJudulLabel} · {indoMarhalah}
                    </h4>
                  </>
                );
              })()}
            </div>

            {/* Biodata Santri & Domisili Asrama */}
            <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "11.5px", marginBottom: "8px", fontWeight: "bold", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
              <div style={{ flex: 1 }}>
                <table className="biodata-table" style={{ width: "100%", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 95, padding: "1.5px 0", border: "none" }}>Nama Santri</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ textTransform: "uppercase", padding: "1.5px 0", border: "none" }}>{santri?.nama}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 95, padding: "1.5px 0", border: "none" }}>NIS / NISN</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none", letterSpacing: "0.5px" }}>{displayNis}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 95, padding: "1.5px 0", border: "none" }}>Kelas</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{(santri?.kelas || "").replace(/\s*(SMP IT|SMA IT|MTs|MA|SMP|SMA|SD|TK)\b/gi, "")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ flex: 1, textAlign: "right" }}>
                <table className="biodata-table" style={{ width: "auto", display: "inline-block", textAlign: "left", border: "none", borderCollapse: "separate" }}>
                  <tbody>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 110, padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Kamar Aktif</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{pengasuhanData.kamar || "-"}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 110, padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Musyrif Asrama</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{pengasuhanData.musyrif || "-"}</td>
                    </tr>
                    <tr style={{ border: "none" }}>
                      <td style={{ width: 110, padding: "1.5px 0", whiteSpace: "nowrap", border: "none" }}>Tahun Pelajaran</td>
                      <td style={{ padding: "1.5px 6px", border: "none" }}>:</td>
                      <td style={{ padding: "1.5px 0", border: "none" }}>{santri?.tahun_ajaran || "2026/2027"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* A. EVALUASI 6 ASPEK PENGASUHAN (FORMAT BARU) */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "10.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <colgroup>
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "26%" }} />
                  <col style={{ width: "47%" }} />
                  <col style={{ width: "22%" }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={4} style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "11.5px", color: "#000000" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>A. Evaluasi Aspek Kepengasuhan (6 Aspek)</span>
                        <span style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px" }} dir="rtl">أ. تقييم جوانب التربية والسلوك في السكن</span>
                      </div>
                    </th>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc", fontSize: "10px" }}>
                    <th style={{ border: "1px solid #94a3b8", padding: "4px", textAlign: "center", color: "#000000" }}>No</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", color: "#000000" }}>Aspek Kepengasuhan</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", color: "#000000" }}>Catatan Musyrif / Pengasuh</th>
                    <th style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "center", color: "#000000" }}>Predikat</th>
                  </tr>
                </thead>
                <tbody>
                  {aspekPengasuhanList.map((a, idx) => (
                    <tr key={a.key} style={{ backgroundColor: idx % 2 === 0 ? "white" : "#fafafa" }}>
                      <td style={{ border: "1px solid #94a3b8", padding: "4px", textAlign: "center", verticalAlign: "top", fontWeight: "bold" }}>{idx + 1}</td>
                      <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: "bold", color: "#0f172a", lineHeight: "1.25" }}>{a.label}</div>
                        {a.label_arab ? (
                          <div style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12px", color: "#047857", marginTop: "1px" }} dir="rtl">{a.label_arab}</div>
                        ) : null}
                      </td>
                      <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", verticalAlign: "top", lineHeight: "1.35", color: "#334155", fontSize: "10px" }}>
                        {normalizeCatatanMusyrif(a.catatan || "") || (pengasuhanData.tersedia ? "-" : "Belum diisi oleh musyrif/pengasuh.")}
                      </td>
                      <td style={{ border: "1px solid #94a3b8", padding: "4px 6px", textAlign: "center", verticalAlign: "middle" }}>
                        <div style={{ fontWeight: "bold", color: "#0f172a" }}>{a.nilai || "-"}</div>
                        <div style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "12px", color: "#047857" }} dir="rtl">{a.predikat_arab || "-"}</div>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: "#f1f5f9", fontWeight: "bold" }}>
                    <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "5px 10px", textAlign: "right", fontSize: "11px", color: "#0f172a" }}>
                      RINGKASAN PREDIKAT 6 ASPEK KEPENGASUHAN :
                    </td>
                    <td style={{ border: "1px solid #94a3b8", padding: "5px 6px", textAlign: "center", fontSize: "10px", color: "#047857" }}>
                      <div>Sangat Baik: {ringkasanPengasuhan.sangat_baik} · Baik: {ringkasanPengasuhan.baik}</div>
                      <div>Kurang: {ringkasanPengasuhan.kurang}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* B. KEAKTIFAN BAHASA ARAB */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "10.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <colgroup>
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "78%" }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={2} style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "11.5px", color: "#000000" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>B. Keaktifan Berbahasa Arab</span>
                        <span style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px" }} dir="rtl">ب. النشاط في اللغة العربية</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Predikat</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", color: "#0f172a" }}>
                      {keaktifanArabRapor?.predikat || "Belum diisi"}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: "#fafafa" }}>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Catatan</td>
                    <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", color: "#334155", lineHeight: "1.35" }}>
                      {keaktifanArabRapor?.catatan || "-"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* C. KEDISIPLINAN & REKAP PELANGGARAN */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "10.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={4} style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "11.5px", color: "#000000" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>C. Kedisiplinan &amp; Rekap Pelanggaran</span>
                        <span style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px" }} dir="rtl">ج. الانضباط وسجل المخالفات</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: "white" }}>
                    <td colSpan={4} style={{ border: "1px solid #94a3b8", padding: "5px 8px", color: "#334155" }}>
                      Total Pelanggaran: <strong>{pelanggaranRapor.total ?? 0}</strong> · Berat: <strong>{pelanggaranRapor.berat ?? 0}</strong> · Sedang: <strong>{pelanggaranRapor.sedang ?? 0}</strong> · Ringan: <strong>{pelanggaranRapor.ringan ?? 0}</strong>
                    </td>
                  </tr>
                  {Array.isArray(pelanggaranRapor.items) && pelanggaranRapor.items.length > 0 ? (
                    <tr style={{ backgroundColor: "white" }}>
                      <td colSpan={4} style={{ border: "1px solid #94a3b8", padding: "0" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                          <thead>
                            <tr style={{ backgroundColor: "#f8fafc" }}>
                              <th style={{ borderBottom: "1px solid #cbd5e1", borderRight: "1px solid #cbd5e1", padding: "3px 6px", textAlign: "left" }}>Tanggal</th>
                              <th style={{ borderBottom: "1px solid #cbd5e1", borderRight: "1px solid #cbd5e1", padding: "3px 6px", textAlign: "left" }}>Pelanggaran</th>
                              <th style={{ borderBottom: "1px solid #cbd5e1", borderRight: "1px solid #cbd5e1", padding: "3px 6px", textAlign: "left" }}>Sanksi</th>
                              <th style={{ borderBottom: "1px solid #cbd5e1", padding: "3px 6px", textAlign: "center" }}>Kategori</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pelanggaranRapor.items.slice(0, 3).map((item: any, idx: number) => (
                              <tr key={item.id || idx} style={{ backgroundColor: idx % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #e2e8f0", padding: "2.5px 6px", whiteSpace: "nowrap" }}>{item.tanggal}</td>
                                <td style={{ borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #e2e8f0", padding: "2.5px 6px" }}>{item.pelanggaran}</td>
                                <td style={{ borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #e2e8f0", padding: "2.5px 6px" }}>{item.sanksi}</td>
                                <td style={{ borderBottom: "1px solid #e2e8f0", padding: "2.5px 6px", textAlign: "center" }}>{item.kategori}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {pelanggaranRapor.items.length > 3 ? (
                          <div style={{ padding: "3px 6px", fontSize: "9px", color: "#64748b" }}>
                            +{pelanggaranRapor.items.length - 3} pelanggaran lainnya
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            {/* D. KESEHATAN & KEBERSIHAN DIRI */}
            <div style={{ width: "100%", overflow: "visible", marginBottom: "7px" }}>
              <table className="rapor-table" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", border: "1px solid #94a3b8", fontSize: "10.5px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
                <colgroup>
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "28%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th colSpan={4} style={{ border: "1px solid #94a3b8", padding: "4px 8px", textAlign: "left", fontWeight: "bold", fontSize: "11.5px", color: "#000000" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>D. Ringkasan Kesehatan &amp; Kebersihan Diri</span>
                        <span style={{ fontFamily: "'Noto Naskh Arabic', 'Amiri', serif", fontSize: "13.5px" }} dir="rtl">د. ملخص الصحة والنظافة الشخصية</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {kesehatanRapor ? (
                    <>
                      <tr style={{ backgroundColor: "white" }}>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>TB / BB</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>{kesehatanRapor.tinggi_badan ?? "-"} cm / {kesehatanRapor.berat_badan ?? "-"} kg</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Riwayat Sakit</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>{kesehatanRapor.riwayat_sakit || "-"}</td>
                      </tr>
                      <tr style={{ backgroundColor: "#fafafa" }}>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Rambut / Kuku</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>{kesehatanRapor.rambut || "-"} / {kesehatanRapor.kuku || "-"}</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Telinga / Gigi</td>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>{kesehatanRapor.telinga || "-"} / {kesehatanRapor.gigi || "-"}</td>
                      </tr>
                      <tr style={{ backgroundColor: "white" }}>
                        <td style={{ border: "1px solid #94a3b8", padding: "4px 8px", fontWeight: "bold", verticalAlign: "top" }}>Catatan Gizi / Kesehatan</td>
                        <td colSpan={3} style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>{kesehatanRapor.catatan_gizi || "-"}</td>
                      </tr>
                    </>
                  ) : (
                    <tr style={{ backgroundColor: "white" }}>
                      <td colSpan={4} style={{ border: "1px solid #94a3b8", padding: "5px 8px", color: "#64748b" }}>
                        Belum diisi oleh petugas kesehatan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* AREA TANDA TANGAN (3 Kolom) + QR CODE RESMI PENGASUHAN */}
            <div className="rapor-signature-area" style={{ display: "flex", justifyContent: "space-between", alignItems: "stretch", width: "100%", boxSizing: "border-box", paddingTop: "8px", marginTop: "8px", fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.05fr 1.55fr", textAlign: "center", fontSize: "10.5px", gap: "6px", flex: 1, marginRight: "16px", minWidth: 0 }}>
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0" }}>Orang Tua / Wali</p>
                  </div>
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ 
                      fontWeight: "bold", 
                      margin: 0, 
                      fontSize: "10.5px", 
                      whiteSpace: "nowrap",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      maxWidth: "130px"
                    }}>
                      <span>(</span>
                      <span style={{ display: "inline-block", flex: 1, minWidth: "100px" }}>&nbsp;</span>
                      <span>)</span>
                    </p>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Mengetahui,</p>
                    <p style={{ margin: "2px 0 0 0" }}>Kepala Bidang Kepengasuhan</p>
                  </div>
                  <SignatureSpace nama={kepalaPengasuhanNama} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({kepalaPengasuhanNama})
                    </p>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "140px", padding: "0 2px" }}>
                  <div>
                    <p style={{ margin: 0 }}>Sukabumi, {tanggalRaporText}</p>
                    <p style={{ margin: "2px 0 0 0" }}>Musyrif Pembina Asrama</p>
                  </div>
                  <SignatureSpace nama={pengasuhanData.musyrif} />
                  <div style={{ minHeight: "28px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                    <p style={{ fontWeight: "bold", margin: 0, fontSize: "10.5px", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
                      ({pengasuhanData.musyrif || "-"})
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ width: "90px", height: "140px", flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", textAlign: "center" }}>
                <div style={{ padding: "5px", backgroundColor: "white", border: "1px solid #94a3b8", display: "inline-block" }}>
                  <img
                    crossOrigin="anonymous"
                    src={`/api/qr?data=${encodeURIComponent(`https://sikap.pesantren-alimam.com/verify/${santri?.id || "santri"}?doc=pengasuhan`)}`}
                    alt="QR Verifikasi Kepengasuhan"
                    style={{ width: "78px", height: "78px", display: "block" }}
                  />
                </div>
                <p style={{ margin: "4px 0 0 0", fontSize: "7.5px", fontWeight: "bold", letterSpacing: "0.2px", color: "#000000", whiteSpace: "nowrap" }}>
                  Scan Verifikasi Dokumen
                </p>
              </div>
            </div>
          </div>

          {/* Catatan Kaki Halaman 3 */}
          <div 
            className="rapor-footer" 
            style={{ 
              marginTop: "6px", 
              paddingTop: "3px", 
              fontSize: "9.5px", 
              fontStyle: "italic", 
              borderTop: "1px dashed #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
              boxSizing: "border-box"
            }}
          >
            <p style={{ margin: 0, marginLeft: "auto", fontWeight: "bold", whiteSpace: "nowrap", flexShrink: 0, color: "#111111" }}>Hal. {halamanRapor.pengasuhan}/{halamanRapor.total}</p>
          </div>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}



