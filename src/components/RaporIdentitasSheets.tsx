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
        <div style={{ textAlign: "center", padding: "6mm 4mm 0 4mm" }}>
          <h1
            style={{
              fontSize: "20px",
              fontWeight: 900,
              letterSpacing: "0.8px",
              margin: 0,
              color: "#000000",
              textTransform: "uppercase",
            }}
          >
            IDENTITAS SEKOLAH
          </h1>
          <div
            style={{
              width: "64mm",
              height: "1.5px",
              backgroundColor: "#000000",
              margin: "10px auto 20px auto",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#000000",
              lineHeight: 1.65,
            }}
          >
            {rows.map((row, index) => (
              <div key={`${row.label}-${index}`}>
                {row.label} : {row.value}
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

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "18px",
            marginTop: "10mm",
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
            <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: "#000000" }}>Sukabumi, {tanggal}</p>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", fontWeight: 600, color: "#000000" }}>{headTitle}</p>
            <div style={{ height: "62px" }} />
            <p style={{ margin: 0, fontSize: "13px", fontWeight: "800", color: "#000000", textDecoration: "underline", lineHeight: 1.3 }}>{headName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
