"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  GraduationCap,
  IdCard,
  Loader2,
  Printer,
  School,
} from "lucide-react";
import {
  IDENTITY_PAPER_SIZES,
  RaporDataDiriPage,
  RaporSekolahIdentitasPage,
  type IdentityPaperKey,
} from "@/components/RaporIdentitasSheets";

interface SantriIdentitasRow {
  id: string;
  nama_lengkap: string;
  nis: string;
  nisn: string;
  jenjang: "MTs" | "IL" | "MA";
  kelas_nama: string;
  biodata: {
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
  };
}

type LembarMode = "semua" | "sekolah" | "data";
type JenjangFilter = "semua" | "MTs" | "IL" | "MA";

const JENJANG_LABEL: Record<JenjangFilter, string> = {
  semua: "Semua Jenjang",
  MTs: "MTs",
  IL: "IL",
  MA: "MA",
};

function getKepala(jenjang: SantriIdentitasRow["jenjang"]) {
  if (jenjang === "MA") {
    return { title: "Kepala Madrasah Aliyah", name: "Rethna Kartika Septianiar, S.Pd." };
  }
  if (jenjang === "IL") {
    return { title: "Kepala Kurikulum", name: "Imron Abdillah, Lc." };
  }
  return { title: "Kepala Madrasah Tsanawiyah", name: "Ade Supyana, S.Pd.I." };
}

export default function IdentitasMassalPage() {
  const [santriList, setSantriList] = useState<SantriIdentitasRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lembar, setLembar] = useState<LembarMode>("semua");
  const [jenjang, setJenjang] = useState<JenjangFilter>("semua");
  const [paperKey, setPaperKey] = useState<IdentityPaperKey>("F4");
  const [previewScale, setPreviewScale] = useState(1);
  const stackWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/rapor/identitas-massal", { signal: controller.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || "Gagal memuat data identitas santri");
        setSantriList(Array.isArray(json?.santri) ? json.santri : []);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setError(err?.message || "Gagal memuat data identitas santri");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, []);

  const paper = IDENTITY_PAPER_SIZES[paperKey];
  const tanggal = useMemo(
    () =>
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    [],
  );

  const filteredSantri = useMemo(
    () => santriList.filter((item) => jenjang === "semua" || item.jenjang === jenjang),
    [santriList, jenjang],
  );

  const sekolahSantri = useMemo(
    () => filteredSantri.filter((item) => item.jenjang === "MTs" || item.jenjang === "MA"),
    [filteredSantri],
  );

  const halamanSekolah = lembar === "semua" || lembar === "sekolah" ? sekolahSantri : [];
  const halamanDataDiri = lembar === "semua" || lembar === "data" ? filteredSantri : [];

  const counts = useMemo(() => {
    const mts = santriList.filter((s) => s.jenjang === "MTs").length;
    const ma = santriList.filter((s) => s.jenjang === "MA").length;
    const il = santriList.filter((s) => s.jenjang === "IL").length;
    return { total: santriList.length, mts, ma, il };
  }, [santriList]);

  const totalHalaman = halamanSekolah.length + halamanDataDiri.length;

  useEffect(() => {
    let prevTitle = "";
    const beforePrint = () => {
      prevTitle = document.title;
      document.title = "";
    };
    const afterPrint = () => {
      document.title = prevTitle;
    };
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, []);

  useEffect(() => {
    const updateScale = () => {
      const available =
        stackWrapRef.current?.clientWidth ||
        (typeof window !== "undefined" ? Math.max(280, window.innerWidth - 32) : 960);
      setPreviewScale(Math.min(1, Math.max(0.3, Number((available / 794).toFixed(3)))));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    const t1 = setTimeout(updateScale, 150);
    const t2 = setTimeout(updateScale, 600);
    return () => {
      window.removeEventListener("resize", updateScale);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading, totalHalaman, paperKey]);

  const handlePrint = async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    window.print();
  };

  const printCss = `
    @page {
      size: ${paper.cssSize};
      margin: 0;
    }

    @media print {
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      .no-print,
      .app-sidebar,
      .sidebar-nav,
      .sidebar-scroll-menu,
      nav,
      header,
      aside {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        width: 0 !important;
      }
      .app-layout {
        display: block !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      .app-content {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        background: #ffffff !important;
      }
      .identitas-print-root {
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
        min-height: 0 !important;
      }
      .identitas-stack-wrap {
        max-width: none !important;
        overflow: visible !important;
      }
      .identitas-print-stack {
        display: block !important;
        gap: 0 !important;
        zoom: 1 !important;
      }
      .rapor-page.identitas-page {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        min-height: ${paper.heightMm}mm !important;
        height: ${paper.heightMm}mm !important;
        padding: 11mm 9mm 2mm 9mm !important;
        margin: 0 !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .rapor-page.identitas-page:not(:last-child) {
        break-after: page !important;
        page-break-after: always !important;
      }
      .rapor-page .rapor-content-wrapper {
        height: 100% !important;
        min-height: ${paper.contentHeightMm}mm !important;
      }
      .rapor-page .rapor-identity-wrapper {
        justify-content: flex-start !important;
      }
    }
  `;

  return (
    <div
      className="identitas-print-root"
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "24px 16px 48px",
        fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
      }}
    >
      <style>{printCss}</style>

      <div
        className="no-print"
        style={{
          maxWidth: "960px",
          margin: "0 auto 24px auto",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #550000 0%, #7a0000 62%, #1e293b 100%)",
            borderRadius: "22px",
            padding: "24px 26px",
            color: "white",
            boxShadow: "0 18px 30px -12px rgba(85, 0, 0, 0.35)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "rgba(255,255,255,0.16)", borderRadius: 999, padding: "4px 11px", fontSize: 11, fontWeight: 800, marginBottom: 10 }}>
                <FileText size={13} /> Cetak Massal Identitas Rapor
              </div>
              <h1 style={{ margin: 0, fontSize: 25, fontWeight: 900, lineHeight: 1.2 }}>
                Lembar Identitas Santri Al-Imam
              </h1>
              <p style={{ margin: "7px 0 0", fontSize: 12.5, opacity: 0.9, lineHeight: 1.55, maxWidth: 620 }}>
                Cetak lembar identitas sekolah untuk MTs &amp; MA serta lembar identitas data diri untuk seluruh santri MTs, IL, dan MA.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Link
                href="/rapor/biodata"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  background: "white",
                  color: "#550000",
                  border: "1px solid rgba(255,255,255,0.28)",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                <IdCard size={15} /> Lengkapi Data Diri
              </Link>
              <Link
                href="/wali-kelas/rapor"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  background: "rgba(255,255,255,0.14)",
                  color: "white",
                  border: "1px solid rgba(255,255,255,0.28)",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                <ArrowLeft size={15} /> Kembali ke Cetak Rapor
              </Link>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "white",
            borderRadius: "20px",
            border: "1px solid #e2e8f0",
            padding: "18px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            boxShadow: "0 4px 14px rgba(15, 23, 42, 0.05)",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {[
              { key: "semua" as LembarMode, label: "Semua Lembar", desc: "Identitas sekolah + data diri", icon: <FileText size={16} /> },
              { key: "sekolah" as LembarMode, label: "Lembar Identitas Sekolah", desc: "Khusus MTs & MA", icon: <School size={16} /> },
              { key: "data" as LembarMode, label: "Lembar Data Diri", desc: "MTs, IL, dan MA", icon: <IdCard size={16} /> },
            ].map((item) => {
              const active = lembar === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setLembar(item.key)}
                  style={{
                    flex: "1 1 220px",
                    textAlign: "left",
                    borderRadius: 14,
                    border: active ? "2px solid #550000" : "1.5px solid #e2e8f0",
                    background: active ? "#fff7f7" : "#f8fafc",
                    padding: "12px 14px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    color: active ? "#550000" : "#334155",
                  }}
                >
                  <span style={{ marginTop: 1 }}>{item.icon}</span>
                  <span>
                    <span style={{ display: "block", fontSize: 12.5, fontWeight: 800 }}>{item.label}</span>
                    <span style={{ display: "block", marginTop: 2, fontSize: 11, color: "#64748b", fontWeight: 600 }}>{item.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 5 }}>
                Filter Jenjang
              </label>
              <select
                value={jenjang}
                onChange={(e) => setJenjang(e.target.value as JenjangFilter)}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 11, border: "1.5px solid #cbd5e1", fontSize: 13, fontWeight: 700, color: "#1e293b", background: "white" }}
              >
                {(["semua", "MTs", "IL", "MA"] as JenjangFilter[]).map((item) => (
                  <option key={item} value={item}>{JENJANG_LABEL[item]}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 5 }}>
                Ukuran Kertas
              </label>
              <select
                value={paperKey}
                onChange={(e) => setPaperKey(e.target.value as IdentityPaperKey)}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 11, border: "1.5px solid #cbd5e1", fontSize: 13, fontWeight: 700, color: "#1e293b", background: "white" }}
              >
                {(Object.keys(IDENTITY_PAPER_SIZES) as IdentityPaperKey[]).map((key) => (
                  <option key={key} value={key}>{IDENTITY_PAPER_SIZES[key].label}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                onClick={handlePrint}
                disabled={loading || totalHalaman === 0}
                style={{
                  width: "100%",
                  minHeight: 42,
                  borderRadius: 11,
                  border: "none",
                  background: loading || totalHalaman === 0 ? "#cbd5e1" : "#550000",
                  color: "white",
                  fontSize: 13,
                  fontWeight: 900,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  cursor: loading || totalHalaman === 0 ? "not-allowed" : "pointer",
                  boxShadow: loading || totalHalaman === 0 ? "none" : "0 5px 14px rgba(85, 0, 0, 0.25)",
                }}
              >
                <Printer size={16} /> Cetak / Print ({totalHalaman} Halaman)
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, borderTop: "1px solid #f1f5f9", paddingTop: 12, fontSize: 11.5, color: "#475569", fontWeight: 600 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#f8fafc", borderRadius: 8, padding: "5px 9px" }}>
              <GraduationCap size={13} color="#550000" /> Total santri aktif: <strong>{counts.total}</strong>
            </span>
            <span style={{ background: "#f8fafc", borderRadius: 8, padding: "5px 9px" }}>MTs: <strong>{counts.mts}</strong></span>
            <span style={{ background: "#f8fafc", borderRadius: 8, padding: "5px 9px" }}>MA: <strong>{counts.ma}</strong></span>
            <span style={{ background: "#f8fafc", borderRadius: 8, padding: "5px 9px" }}>IL: <strong>{counts.il}</strong></span>
            <span style={{ background: "#fff7ed", color: "#9a3412", borderRadius: 8, padding: "5px 9px" }}>
              IL tidak memiliki lembar identitas sekolah
            </span>
            <span style={{ background: "#f0fdf4", color: "#166534", borderRadius: 8, padding: "5px 9px" }}>
              Jika dialog cetak menampilkan tanggal/nama aplikasi, matikan opsi Header dan footer
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="no-print" style={{ textAlign: "center", padding: "64px 16px", color: "#475569" }}>
          <Loader2 size={34} className="animate-spin" style={{ margin: "0 auto 12px", color: "#550000" }} />
          <p style={{ margin: 0, fontWeight: 800, fontSize: 13 }}>Memuat data identitas seluruh santri...</p>
        </div>
      ) : error ? (
        <div className="no-print" style={{ maxWidth: 520, margin: "40px auto", background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", borderRadius: 16, padding: "18px 20px", display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 13 }}>
          <AlertCircle size={18} /> {error}
        </div>
      ) : totalHalaman === 0 ? (
        <div className="no-print" style={{ maxWidth: 520, margin: "40px auto", background: "#fff7ed", border: "1px solid #fed7aa", color: "#9a3412", borderRadius: 16, padding: "18px 20px", display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 13 }}>
          <AlertCircle size={18} />
          {lembar === "sekolah" && jenjang === "IL"
            ? "Jenjang IL tidak memiliki lembar identitas sekolah. Pilih MTs/MA atau mode Lembar Data Diri."
            : "Tidak ada halaman yang siap dicetak untuk pilihan ini."}
        </div>
      ) : (
        <div
          ref={stackWrapRef}
          className="identitas-stack-wrap"
          style={{ width: "100%", maxWidth: "960px", margin: "0 auto", overflowX: "hidden" }}
        >
        <div
          className="identitas-print-stack"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "24px",
            zoom: previewScale,
          } as CSSProperties}
        >
          {halamanSekolah.map((item, index) => (
            <RaporSekolahIdentitasPage
              key={`sekolah-${item.id}`}
              id={`identitas-sekolah-${index}`}
              jenjang={item.jenjang === "MA" ? "MA" : "MTs"}
              paper={paper}
            />
          ))}
          {halamanDataDiri.map((item, index) => {
            const kepala = getKepala(item.jenjang);
            return (
              <RaporDataDiriPage
                key={`data-${item.id}`}
                id={`identitas-data-${index}`}
                biodata={item.biodata}
                tanggal={tanggal}
                headTitle={kepala.title}
                headName={kepala.name}
                paper={paper}
              />
            );
          })}
        </div>
        </div>
      )}

      {!loading && !error && totalHalaman > 0 && (
        <div className="no-print" style={{ maxWidth: 960, margin: "24px auto 0", textAlign: "center", color: "#64748b", fontSize: 11.5, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <CheckCircle2 size={14} color="#059669" />
          {halamanSekolah.length} lembar identitas sekolah dan {halamanDataDiri.length} lembar identitas data diri siap dicetak.
        </div>
      )}
    </div>
  );
}
