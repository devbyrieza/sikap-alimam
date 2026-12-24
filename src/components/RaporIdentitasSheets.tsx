import type { BiodataSiswaRapor } from "@/lib/biodataSiswaRapor";

export type IdentityPaperKey = "F4" | "A4" | "Letter" | "Legal";

export interface IdentityPaperSpec {
  label: string;
  short: string;
  widthMm: number;
  heightMm: number;
  cssSize: string;
  contentHeightMm: number;
}

export const IDENTITY_PAPER_SIZES: Record<IdentityPaperKey, IdentityPaperSpec> = {
  F4: {
    label: "F4 / Folio — 215 × 330 mm",
    short: "F4",
    widthMm: 215,
    heightMm: 330,
    cssSize: "215mm 330mm",
    contentHeightMm: 310,
  },
  A4: {
    label: "A4 — 210 × 297 mm",
    short: "A4",
    widthMm: 210,
    heightMm: 297,
    cssSize: "210mm 297mm",
    contentHeightMm: 277,
  },
  Letter: {
    label: "Letter — 216 × 279 mm",
    short: "Letter",
    widthMm: 216,
    heightMm: 279,
    cssSize: "216mm 279mm",
    contentHeightMm: 259,
  },
  Legal: {
    label: "Legal — 216 × 356 mm",
    short: "Legal",
    widthMm: 216,
    heightMm: 356,
    cssSize: "216mm 356mm",
    contentHeightMm: 335,
  },
};

const IDENTITAS_SEKOLAH_COMMON = [
  { label: "Nama Pesantren", value: "Al Imam Al Islami" },
  { label: "NSP", value: "510032020813" },
  { label: "Alamat", value: "Jl. Pelabuhan II KM 18, Kp. Pupunjul, RT.01/RW.02" },
] as const;

const IDENTITAS_SEKOLAH_ADDRESS = [
  { label: "Kelurahan", value: "Cikembar" },
  { label: "Kecamatan", value: "Cikembar" },
  { label: "Kabupaten", value: "Sukabumi" },
  { label: "Provinsi", value: "Jawa Barat" },
  { label: "Kode Pos", value: "43157" },
  { label: "Website", value: "www.pesantren-alimam.com" },
  { label: "E-mail", value: "alandalusalimam@gmail.com" },
] as const;

const IDENTITAS_SEKOLAH_DATA: Record<"MTs" | "MA", ReadonlyArray<{ label: string; value: string }>> = {
  MTs: [
    ...IDENTITAS_SEKOLAH_COMMON,
    { label: "Nama Sekolah", value: "MTs Al Imam" },
    { label: "NPSN", value: "20277749" },
    { label: "NSM", value: "121232020034" },
    { label: "Alamat", value: "Jl. Pelabuhan II KM 18, Kp. Pupunjul, RT.01/RW.02" },
    ...IDENTITAS_SEKOLAH_ADDRESS,
  ],
  MA: [
    ...IDENTITAS_SEKOLAH_COMMON,
    { label: "Nama Sekolah", value: "MA Al Imam" },
    { label: "NPSN", value: "20277314" },
    { label: "NSM", value: "131232020011" },
    { label: "Alamat", value: "Jl. Pelabuhan II KM 18, Kp. Pupunjul, RT.01/RW.02" },
    ...IDENTITAS_SEKOLAH_ADDRESS,
  ],
};

export function RaporSekolahIdentitasPage({
  jenjang,
  paper,
  id,
}: {
  jenjang: "MTs" | "MA";
  paper: IdentityPaperSpec;
  id?: string;
}) {
  const rows = IDENTITAS_SEKOLAH_DATA[jenjang];
  const compact = paper.contentHeightMm < 290;

  return (
    <div
      id={id}
      className="rapor-page identitas-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative"
      style={{
        width: "794px",
        minHeight: `${paper.heightMm}mm`,
        position: "relative",
        fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div
        className="rapor-content-wrapper rapor-identity-wrapper rapor-school-identity-wrapper"
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          minHeight: `${paper.contentHeightMm}mm`,
          height: "100%",
        }}
      >
        <div style={{ textAlign: "center", padding: compact ? "5mm 4mm 0 4mm" : "10mm 4mm 0 4mm" }}>
          <h1
            style={{
              fontSize: compact ? "22px" : "25px",
              fontWeight: 900,
              letterSpacing: "1px",
              margin: 0,
              color: "#000000",
              textTransform: "uppercase",
            }}
          >
            IDENTITAS SEKOLAH
          </h1>
          <div
            style={{
              width: "76mm",
              height: "1.5px",
              backgroundColor: "#000000",
              margin: compact ? "8px auto 18px auto" : "12px auto 26px auto",
            }}
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "max-content 10px minmax(0, 1fr)",
              columnGap: compact ? "6px" : "8px",
              rowGap: compact ? "15px" : "20px",
              fontSize: compact ? "16.5px" : "19px",
              fontWeight: 600,
              color: "#000000",
              lineHeight: compact ? 1.95 : 2.05,
              textAlign: "left",
              width: "100%",
              maxWidth: "700px",
              margin: "0 auto",
            }}
          >
            {rows.map((row, index) => (
              <div key={`${row.label}-${index}`} style={{ display: "contents" }}>
                <span style={{ whiteSpace: "nowrap" }}>{row.label}</span>
                <span>:</span>
                <span>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RaporDataDiriPage({
  biodata,
  tanggal,
  headTitle,
  headName,
  paper,
  id = "rapor-page-0",
}: {
  biodata: BiodataSiswaRapor;
  tanggal: string;
  headTitle: string;
  headName: string;
  paper: IdentityPaperSpec;
  id?: string;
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

  const compact = paper.contentHeightMm < 290;
  const rowPadding = compact ? "1.5px 0" : "4.5px 0";
  const rowFontSize = compact ? "14px" : "14.5px";
  const bottomFontSize = compact ? "13px" : "14px";

  return (
    <div
      id={id}
      className="rapor-page identitas-page mx-auto bg-white p-[10mm] sm:p-[12mm] shadow-2xl rounded-3xl border border-slate-200/80 print:shadow-none print:border-none print:p-0 print:max-w-full relative"
      style={{
        width: "794px",
        minHeight: `${paper.heightMm}mm`,
        position: "relative",
        fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div
        className="rapor-content-wrapper rapor-identity-wrapper"
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          minHeight: `${paper.contentHeightMm}mm`,
          height: "100%",
        }}
      >
        <div>
          <div style={{ textAlign: "center", margin: compact ? "3mm 0 5mm 0" : "6mm 0 8mm 0", position: "relative", zIndex: 1 }}>
            <h1
              style={{
                fontSize: compact ? "20px" : "22px",
                fontWeight: "900",
                letterSpacing: "0.8px",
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
                  <td style={{ width: "34px", padding: rowPadding, fontSize: rowFontSize, fontWeight: 600, verticalAlign: "top", color: "#000000" }}>{row.no}</td>
                  <td style={{ width: "248px", padding: rowPadding, fontSize: rowFontSize, fontWeight: 600, verticalAlign: "top", color: "#000000" }}>{row.label}</td>
                  <td style={{ width: "16px", padding: rowPadding, fontSize: rowFontSize, fontWeight: 600, verticalAlign: "top", color: "#000000" }}>:</td>
                  <td style={{ padding: rowPadding, fontSize: rowFontSize, fontWeight: 600, verticalAlign: "top", color: "#000000", textTransform: "uppercase", lineHeight: "1.4", whiteSpace: "normal" }}>
                    {row.value ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "18px",
            marginTop: compact ? "6mm" : "10mm",
            padding: "0 8mm 0 2mm",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            aria-label="Area tempel foto 2 x 3"
            style={{
              width: "20mm",
              height: "30mm",
              border: "1px solid #000000",
              backgroundColor: "#ffffff",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontSize: "9px",
                fontWeight: 700,
                color: "#94a3b8",
                textAlign: "center",
                lineHeight: 1.35,
              }}
            >
              FOTO
              <br />
              2 x 3
            </span>
          </div>
          <div
            style={{
              flex: "0 1 300px",
              maxWidth: "60%",
              marginLeft: "auto",
              marginRight: "4mm",
              textAlign: "center",
              paddingBottom: "2px",
            }}
          >
            <p style={{ margin: 0, fontSize: bottomFontSize, fontWeight: 600, color: "#000000" }}>Sukabumi, {tanggal}</p>
            <p style={{ margin: "2px 0 0 0", fontSize: bottomFontSize, fontWeight: 600, color: "#000000" }}>{headTitle}</p>
            <div style={{ height: "106px" }} />
            <p style={{ margin: 0, fontSize: bottomFontSize, fontWeight: "800", color: "#000000", lineHeight: 1.3 }}>{headName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
