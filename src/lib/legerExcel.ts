import ExcelJS from "exceljs";
import JSZip from "jszip";

export type LegerKomponen = {
  harian: number | null;
  kompetensi: number | null;
  sikap: number | null;
  ujian: number | null;
};

export type LegerRowInput = {
  rank: number | null;
  nis: string | number | null;
  nama: string;
  pts: LegerKomponen | null;
  raporBayangan: number | null;
  pas: LegerKomponen | null;
  raporPas: number | null;
  raporAkhir: number | null;
};

export type LegerExcelPayload = {
  mapel: string;
  kelas: string;
  semester: string;
  tahunAjaran: string;
  kkm: number;
  rows: LegerRowInput[];
};

const P = {
  white: "FFFFFFFF",
  ink: "FF1F2937",
  inkSoft: "FF475569",
  muted: "FF64748B",
  forest: "FF0B3D2E",
  forestSoft: "FFE7F3EC",
  forestTint: "FFF1F8F4",
  pts: "FF0F6B4F",
  ptsSoft: "FFD9EFE6",
  ptsTint: "FFEFFAF4",
  pas: "FF1D4E89",
  pasSoft: "FFDCE9F8",
  pasTint: "FFF1F6FD",
  akhir: "FF334155",
  akhirSoft: "FFE2E8F0",
  border: "FFC9D8D0",
  borderSoft: "FFDCE7E1",
  zebra: "FFF5FAF7",
  rankGoldFill: "FFFDE68A",
  rankGoldText: "FF78350F",
  rankSilverFill: "FFE2E8F0",
  rankSilverText: "FF334155",
  rankBronzeFill: "FFFED7AA",
  rankBronzeText: "FF7C2D12",
  greenFill: "FFC6EFCE",
  greenFillSoft: "FFE2F5E9",
  greenText: "FF006100",
  greenTextSoft: "FF065F46",
  amberFill: "FFFFEB9C",
  amberFillSoft: "FFFFF3C4",
  amberText: "FF9C6500",
  amberTextSoft: "FF92400E",
  redFill: "FFFFC7CE",
  redFillSoft: "FFFDE8E8",
  redText: "FF9C0006",
  redTextSoft: "FFB91C1C",
} as const;

type FontSpec = {
  name: string;
  size: number;
  bold: boolean;
  italic: boolean;
  color: { argb: string };
};
type AlignSpec = {
  horizontal: "left" | "center" | "right";
  vertical: "middle";
  wrapText: boolean;
  indent: number;
};
type SideSpec = { style: "thin" | "medium"; color: { argb: string } };
type BorderSpec = {
  top?: SideSpec;
  left?: SideSpec;
  bottom?: SideSpec;
  right?: SideSpec;
};
type StyleSpec = {
  font?: FontSpec;
  fill?: string;
  alignment?: AlignSpec;
  border?: BorderSpec;
  numFmt?: string;
};

const font = (
  size = 11,
  bold = false,
  color: string = P.ink,
  extra: { italic?: boolean } = {},
): FontSpec => ({
  name: "Calibri",
  size,
  bold,
  italic: extra.italic ?? false,
  color: { argb: color },
});

const align = (
  horizontal: "left" | "center" | "right" = "center",
  vertical: "middle" = "middle",
  wrapText = false,
  indent = 0,
): AlignSpec => ({ horizontal, vertical, wrapText, indent });

const line = (style: "thin" | "medium", color: string): SideSpec => ({
  style,
  color: { argb: color },
});

function cloneBorder(b: BorderSpec | undefined): BorderSpec | undefined {
  if (!b) return undefined;
  const side = (s: SideSpec | undefined): SideSpec | undefined =>
    s ? { style: s.style, color: { argb: s.color.argb } } : undefined;
  return {
    top: side(b.top),
    left: side(b.left),
    bottom: side(b.bottom),
    right: side(b.right),
  };
}

function applyStyle(ws: ExcelJS.Worksheet, r: number, c: number, s: StyleSpec) {
  const cell = ws.getCell(r, c);
  cell.style = {};
  if (s.font) {
    cell.font = { ...s.font, color: { argb: s.font.color.argb } };
  }
  if (s.fill) {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: s.fill },
    };
  }
  if (s.alignment) {
    cell.alignment = { ...s.alignment };
  }
  if (s.border) {
    const border = cloneBorder(s.border);
    if (border) cell.border = border;
  }
  if (s.numFmt) {
    cell.numFmt = s.numFmt;
  }
}

function setCell(
  ws: ExcelJS.Worksheet,
  r: number,
  c: number,
  value: ExcelJS.CellValue | undefined,
  s: StyleSpec,
) {
  const cell = ws.getCell(r, c);
  if (value !== undefined) {
    cell.value = value;
  }
  applyStyle(ws, r, c, s);
}

function tableBorder(
  r: number,
  c: number,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  thinColor: string = P.border,
  outerColor: string = P.forest,
): BorderSpec {
  return {
    top: r === r1 ? line("medium", outerColor) : line("thin", thinColor),
    bottom: r === r2 ? line("medium", outerColor) : line("thin", thinColor),
    left: c === c1 ? line("medium", outerColor) : line("thin", thinColor),
    right: c === c2 ? line("medium", outerColor) : line("thin", thinColor),
  };
}

function mergeStyled(
  ws: ExcelJS.Worksheet,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  value: ExcelJS.CellValue | undefined,
  styleFn: StyleSpec | ((r: number, c: number) => StyleSpec),
) {
  if (r1 !== r2 || c1 !== c2) {
    ws.mergeCells(r1, c1, r2, c2);
  }
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const s = typeof styleFn === "function" ? styleFn(r, c) : styleFn;
      applyStyle(ws, r, c, s);
    }
  }
  if (value !== undefined) {
    ws.getCell(r1, c1).value = value;
  }
}

function num(v: number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function tierOf(
  value: number | null | undefined,
  kkm: number,
): "atas" | "pas" | "bawah" | "kosong" {
  const n = num(value);
  if (n === null) return "kosong";
  if (n > kkm) return "atas";
  if (Math.abs(n - kkm) < 0.01) return "pas";
  return "bawah";
}

const STATUS_LABEL = {
  atas: "Di Atas KKM",
  pas: "Pas KKM",
  bawah: "Di Bawah KKM",
  kosong: "Belum Ada Nilai",
} as const;

type Stats = {
  total: number;
  sudah: number;
  belum: number;
  diAtas: number;
  pas: number;
  diBawah: number;
  pasBelow: number;
  avg: number;
  max: number;
  min: number;
};

function calcStats(rows: LegerRowInput[], kkm: number): Stats {
  const akhir = rows
    .map((x) => num(x.raporAkhir))
    .filter((v): v is number => v !== null);
  const diAtas = rows.filter(
    (x) => tierOf(x.raporAkhir, kkm) === "atas",
  ).length;
  const pas = rows.filter((x) => tierOf(x.raporAkhir, kkm) === "pas").length;
  const diBawah = rows.filter(
    (x) => tierOf(x.raporAkhir, kkm) === "bawah",
  ).length;
  const pasBelow = rows.filter((x) => {
    const ujian = num(x.pas?.ujian);
    return ujian !== null && ujian < kkm;
  }).length;
  return {
    total: rows.length,
    sudah: akhir.length,
    belum: rows.length - akhir.length,
    diAtas,
    pas,
    diBawah,
    pasBelow,
    avg: akhir.length ? akhir.reduce((a, b) => a + b, 0) / akhir.length : 0,
    max: akhir.length ? Math.max(...akhir) : 0,
    min: akhir.length ? Math.min(...akhir) : 0,
  };
}

function addDataBarsXml(
  xml: string,
  bars: Array<{ ref: string; min: number; max: number; color: string }>,
): string {
  if (xml.includes("conditionalFormatting")) {
    throw new Error("Unexpected existing conditionalFormatting");
  }
  const cfXml = bars
    .map(
      (b, i) =>
        `<conditionalFormatting sqref="${b.ref}">` +
        `<cfRule type="dataBar" priority="${i + 1}">` +
        `<dataBar><cfvo type="num" val="${b.min}"/><cfvo type="num" val="${b.max}"/>` +
        `<color rgb="${b.color}"/></dataBar></cfRule></conditionalFormatting>`,
    )
    .join("");
  const marker = "<printOptions";
  if (!xml.includes(marker)) throw new Error("printOptions marker not found");
  return xml.replace(marker, cfXml + marker);
}

export async function buildLegerExcel(
  payload: LegerExcelPayload,
): Promise<Buffer> {
  const mapel = payload.mapel || "Mapel";
  const kelas = payload.kelas || "-";
  const semester = payload.semester || "Ganjil";
  const tahun = payload.tahunAjaran || "2026/2027";
  const kkm = Number(payload.kkm) || 85;
  const rows = payload.rows;
  const st = calcStats(rows, kkm);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Sikap Al-Imam";
  wb.lastModifiedBy = "Sikap Al-Imam";
  wb.created = new Date();
  wb.modified = new Date();
  wb.title = `Leger Nilai ${mapel} Kelas ${kelas} ${semester} ${tahun}`;
  wb.subject = `Leger Nilai ${mapel} Semester ${semester} ${tahun}`;
  wb.description = `Leger nilai ${mapel} kelas ${kelas}, Semester ${semester} Tahun Ajaran ${tahun}, KKM ${kkm}.`;
  wb.calcProperties = { fullCalcOnLoad: true };

  const ws = wb.addWorksheet("Leger Nilai", {
    properties: { tabColor: { argb: P.forest }, defaultRowHeight: 20 },
    views: [{ state: "frozen", xSplit: 3, ySplit: 5, showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      verticalCentered: false,
      printTitlesRow: "1:5",
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.45,
        bottom: 0.45,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const widths = [
    9.5, 14.5, 34, 8.5, 8.5, 8.5, 8.5, 12.5, 8.5, 8.5, 8.5, 8.5, 12.5, 12.5,
    7.5, 15.5,
  ];
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  const HEADER_FIRST = 4;
  const HEADER_LAST = 5;
  const DATA_FIRST = 6;
  const DATA_LAST = DATA_FIRST + rows.length - 1;
  const LEGEND_ROW = DATA_LAST + 2;
  const LAST_COL = 16;

  ws.getRow(1).height = 38;
  mergeStyled(
    ws,
    1,
    1,
    1,
    LAST_COL,
    `LEGER NILAI ${mapel.toUpperCase()} — KELAS ${kelas.toUpperCase()}`,
    {
      font: font(20, true, P.white),
      fill: P.forest,
      alignment: align("center", "middle"),
    },
  );

  ws.getRow(2).height = 24;
  mergeStyled(
    ws,
    2,
    1,
    2,
    LAST_COL,
    `Semester ${semester}   •   Tahun Ajaran ${tahun}   •   KKM ${kkm} (${kkm === 85 ? "Diniyah" : "Umum"})`,
    {
      font: font(11, true, P.forest),
      fill: P.forestSoft,
      alignment: align("center", "middle"),
    },
  );

  ws.getRow(3).height = 8;
  ws.getRow(HEADER_FIRST).height = 25;
  ws.getRow(HEADER_LAST).height = 31;

  const hdrThin = "FFDBE5E0";
  for (const [c, label] of [
    [1, "Peringkat"],
    [2, "NIS"],
    [3, "Nama Santri"],
  ] as const) {
    mergeStyled(ws, HEADER_FIRST, c, HEADER_LAST, c, label, (r, cc) => ({
      font: font(11, true, P.white),
      fill: "FF0F172A",
      alignment: align("center", "middle", true),
      border: tableBorder(
        r,
        cc,
        HEADER_FIRST,
        1,
        HEADER_LAST,
        LAST_COL,
        hdrThin,
      ),
    }));
  }

  const groups = [
    { c1: 4, c2: 8, label: "PENILAIAN PTS", fill: P.pts },
    { c1: 9, c2: 13, label: "PENILAIAN PAS", fill: P.pas },
    { c1: 14, c2: 16, label: "HASIL AKHIR", fill: P.akhir },
  ];
  for (const g of groups) {
    mergeStyled(
      ws,
      HEADER_FIRST,
      g.c1,
      HEADER_FIRST,
      g.c2,
      g.label,
      (r, c) => ({
        font: font(11, true, P.white),
        fill: g.fill,
        alignment: align("center", "middle"),
        border: tableBorder(
          r,
          c,
          HEADER_FIRST,
          1,
          HEADER_LAST,
          LAST_COL,
          hdrThin,
        ),
      }),
    );
  }

  const subHeaders: Array<[number, string, string, string, boolean]> = [
    [4, "NH", P.ptsSoft, P.forest, false],
    [5, "NK", P.ptsSoft, P.forest, false],
    [6, "NS", P.ptsSoft, P.forest, false],
    [7, "PTS", P.pts, P.white, true],
    [8, "Rapor Bayangan", P.ptsSoft, P.forest, false],
    [9, "NH", P.pasSoft, P.pas, false],
    [10, "NK", P.pasSoft, P.pas, false],
    [11, "NS", P.pasSoft, P.pas, false],
    [12, "PAS", P.pas, P.white, true],
    [13, "Rapor PAS", P.pasSoft, P.pas, false],
    [14, "Rapor Akhir", P.akhir, P.white, true],
    [15, "KKM", P.akhirSoft, P.akhir, false],
    [16, "Status", P.akhirSoft, P.akhir, false],
  ];
  for (const [c, label, bg, fg, bold] of subHeaders) {
    setCell(ws, HEADER_LAST, c, label, {
      font: font(10, bold, fg),
      fill: bg,
      alignment: align("center", "middle", true),
      border: tableBorder(
        HEADER_LAST,
        c,
        HEADER_FIRST,
        1,
        HEADER_LAST,
        LAST_COL,
        hdrThin,
      ),
    });
  }

  const scoreCols = new Set([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  for (let i = 0; i < rows.length; i++) {
    const x = rows[i];
    const r = DATA_FIRST + i;
    ws.getRow(r).height = 22;
    const isZebra = i % 2 === 1;
    const baseFill = isZebra ? P.zebra : P.white;
    const pts = [
      num(x.pts?.harian),
      num(x.pts?.kompetensi),
      num(x.pts?.sikap),
      num(x.pts?.ujian),
    ];
    const pasVals = [
      num(x.pas?.harian),
      num(x.pas?.kompetensi),
      num(x.pas?.sikap),
      num(x.pas?.ujian),
    ];
    const statusLabel = STATUS_LABEL[tierOf(x.raporAkhir, kkm)];
    const akhir = num(x.raporAkhir);

    for (let c = 1; c <= LAST_COL; c++) {
      let value: ExcelJS.CellValue | undefined;
      const s: StyleSpec = {
        font: font(11, false, P.ink),
        fill: baseFill,
        alignment: align("center", "middle"),
        border: tableBorder(
          r,
          c,
          HEADER_FIRST,
          1,
          DATA_LAST,
          LAST_COL,
          hdrThin,
        ),
      };

      switch (c) {
        case 1: {
          value = x.rank;
          let f: string = baseFill;
          let t: string = P.ink;
          if (x.rank === 1) {
            f = P.rankGoldFill;
            t = P.rankGoldText;
          } else if (x.rank === 2) {
            f = P.rankSilverFill;
            t = P.rankSilverText;
          } else if (x.rank === 3) {
            f = P.rankBronzeFill;
            t = P.rankBronzeText;
          }
          s.font = font(11, true, t);
          s.fill = f;
          s.numFmt = "0";
          break;
        }
        case 2:
          value = x.nis;
          s.font = font(10, false, P.inkSoft);
          s.numFmt = "0";
          break;
        case 3:
          value = x.nama;
          s.font = font(11, true, P.ink);
          s.alignment = align("left", "middle", false, 1);
          break;
        case 4:
        case 5:
        case 6:
          value = pts[c - 4];
          s.font = font(10.5, false, P.ink);
          break;
        case 7:
          value = pts[3];
          s.font = font(11, true, P.forest);
          s.fill = P.ptsTint;
          break;
        case 8:
          value = num(x.raporBayangan);
          s.font = font(11, true, P.ink);
          s.fill = i % 2 === 1 ? "FFF0F8F4" : P.white;
          break;
        case 9:
        case 10:
        case 11:
          value = pasVals[c - 9];
          s.font = font(10.5, false, P.ink);
          break;
        case 12:
          value = pasVals[3];
          s.font = font(11, true, P.pas);
          s.fill = P.pasTint;
          break;
        case 13:
          value = num(x.raporPas);
          s.font = font(11, true, P.ink);
          s.fill = i % 2 === 1 ? "FFEFF5FC" : P.white;
          break;
        case 14: {
          value = akhir;
          if (akhir !== null) {
            const tier = tierOf(akhir, kkm);
            if (tier === "atas") {
              s.fill = P.greenFillSoft;
              s.font = font(11.5, true, P.greenTextSoft);
            } else if (tier === "pas") {
              s.fill = P.amberFillSoft;
              s.font = font(11.5, true, P.amberTextSoft);
            } else {
              s.fill = P.redFillSoft;
              s.font = font(11.5, true, P.redTextSoft);
            }
          } else {
            s.fill = "FFF8FAF9";
            s.font = font(11.5, true, P.muted);
          }
          s.numFmt = "0";
          break;
        }
        case 15:
          value = kkm;
          s.font = font(10.5, false, P.muted);
          s.numFmt = "0";
          break;
        case 16: {
          value = statusLabel;
          const tier = tierOf(akhir, kkm);
          if (tier === "atas") {
            s.fill = P.greenFill;
            s.font = font(10.5, true, P.greenText);
          } else if (tier === "pas") {
            s.fill = P.amberFill;
            s.font = font(10.5, true, P.amberText);
          } else if (tier === "bawah") {
            s.fill = P.redFill;
            s.font = font(10.5, true, P.redText);
          } else {
            s.fill = P.akhirSoft;
            s.font = font(10.5, true, P.muted);
          }
          break;
        }
      }

      if (value === null || value === undefined) {
        if (scoreCols.has(c)) {
          value = "—";
          s.font = font(10.5, false, P.muted);
          s.fill = isZebra ? P.zebra : P.white;
        }
      }

      setCell(ws, r, c, value, s);
    }
  }

  ws.getRow(LEGEND_ROW).height = 22;
  mergeStyled(
    ws,
    LEGEND_ROW,
    1,
    LEGEND_ROW,
    LAST_COL,
    `Keterangan:   Di Atas KKM (hijau)   •   Pas KKM (kuning)   •   Di Bawah KKM (merah)        |        Nilai Rapor Akhir diwarnai sesuai KKM ${mapel} = ${kkm}.`,
    {
      font: font(9, false, P.inkSoft, { italic: true }),
      fill: P.forestTint,
      alignment: align("left", "middle", false, 1),
    },
  );

  ws.pageSetup.printArea = `A1:P${LEGEND_ROW}`;
  ws.headerFooter.oddFooter = `&L&8Leger Nilai ${mapel} — Kelas ${kelas} — Semester ${semester} ${tahun}&R&8Halaman &P dari &N`;

  const rs = wb.addWorksheet("Ringkasan", {
    properties: { tabColor: { argb: "FFD97706" }, defaultRowHeight: 21 },
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      verticalCentered: false,
      margins: {
        left: 0.35,
        right: 0.35,
        top: 0.45,
        bottom: 0.45,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const rWidths = [28, 14, 23, 14, 23, 14];
  rWidths.forEach((w, i) => {
    rs.getColumn(i + 1).width = w;
  });

  rs.getRow(1).height = 38;
  mergeStyled(rs, 1, 1, 1, 6, "RINGKASAN LEGER NILAI", {
    font: font(20, true, P.white),
    fill: P.forest,
    alignment: align("center", "middle"),
  });
  rs.getRow(2).height = 24;
  mergeStyled(
    rs,
    2,
    1,
    2,
    6,
    `${mapel}   •   Kelas ${kelas}   •   Semester ${semester}   •   Tahun Ajaran ${tahun}`,
    {
      font: font(11, true, P.forest),
      fill: P.forestSoft,
      alignment: align("center", "middle"),
    },
  );
  rs.getRow(3).height = 8;

  const cards = [
    { c1: 1, c2: 2, title: "IDENTITAS", color: P.forest },
    { c1: 3, c2: 4, title: "STATISTIK SISWA", color: P.pas },
    { c1: 5, c2: 6, title: "STATISTIK NILAI", color: "FFB45309" },
  ];
  rs.getRow(4).height = 24;
  for (const card of cards) {
    mergeStyled(rs, 4, card.c1, 4, card.c2, card.title, (_r, _c) => ({
      font: font(11, true, P.white),
      fill: card.color,
      alignment: align("center", "middle"),
      border: {
        top: line("medium", card.color),
        left: line("medium", card.color),
        right: line("medium", card.color),
        bottom: line("thin", card.color),
      },
    }));
  }

  const cardCell = (
    r: number,
    c: number,
    value: ExcelJS.CellValue,
    cardIdx: number,
    opts: {
      label?: boolean;
      bold?: boolean;
      color?: string;
      numFmt?: string;
    } = {},
  ) => {
    const card = cards[cardIdx];
    const isLabel = !!opts.label;
    const bg = isLabel
      ? [P.forestTint, "FFF4F8FD", "FFFBF6EE"][cardIdx]
      : P.white;
    const color =
      opts.color ??
      (isLabel ? P.inkSoft : [P.forest, P.pas, "FF92400E"][cardIdx]);
    setCell(rs, r, c, value, {
      font: font(isLabel ? 10.5 : 12, !!opts.bold, color),
      fill: bg,
      alignment: align(
        isLabel ? "left" : "center",
        "middle",
        false,
        isLabel ? 1 : 0,
      ),
      border: {
        top: line("thin", P.borderSoft),
        left:
          c === card.c1
            ? line("medium", card.color)
            : line("thin", P.borderSoft),
        right:
          c === card.c2
            ? line("medium", card.color)
            : line("thin", P.borderSoft),
        bottom:
          r === 11 ? line("medium", card.color) : line("thin", P.borderSoft),
      },
      numFmt: opts.numFmt,
    });
  };

  const ident: Array<[string, ExcelJS.CellValue]> = [
    ["Mata Pelajaran", mapel],
    ["Kelas", kelas],
    ["Semester", semester],
    ["Tahun Ajaran", tahun],
    ["KKM", kkm],
  ];
  ident.forEach(([label, value], idx) => {
    const r = 5 + idx;
    cardCell(r, 1, label, 0, { label: true });
    cardCell(r, 2, value, 0, {
      bold: true,
      numFmt: idx === 4 ? "0" : undefined,
    });
  });
  mergeStyled(
    rs,
    10,
    1,
    11,
    2,
    "Nilai diolah dari komponen Penilaian Harian, PTS, dan PAS.",
    (r, c) => ({
      font: font(9, false, P.muted, { italic: true }),
      fill: P.forestTint,
      alignment: align("left", "middle", true, 1),
      border: {
        top: line("thin", P.borderSoft),
        left: c === 1 ? line("medium", P.forest) : line("thin", P.borderSoft),
        right: c === 2 ? line("medium", P.forest) : line("thin", P.borderSoft),
        bottom:
          r === 11 ? line("medium", P.forest) : line("thin", P.borderSoft),
      },
    }),
  );

  const rng = "'Leger Nilai'!";
  const nRange = `${rng}$N$${DATA_FIRST}:$N$${DATA_LAST}`;
  const pRange = `${rng}$P$${DATA_FIRST}:$P$${DATA_LAST}`;
  const lRange = `${rng}$L$${DATA_FIRST}:$L$${DATA_LAST}`;
  const cRange = `${rng}$C$${DATA_FIRST}:$C$${DATA_LAST}`;

  const siswaRows: Array<[string, ExcelJS.CellValue, string, string]> = [
    [
      "Total Santri",
      { formula: `COUNTA(${cRange})`, result: st.total },
      "0",
      P.pas,
    ],
    [
      "Sudah Ada Nilai",
      { formula: `COUNT(${nRange})`, result: st.sudah },
      "0",
      P.pas,
    ],
    [
      "Belum Ada Nilai",
      { formula: "$D$5-$D$6", result: st.belum },
      "0",
      P.muted,
    ],
    [
      "Di Atas KKM",
      { formula: `COUNTIF(${pRange},"Di Atas KKM")`, result: st.diAtas },
      "0",
      P.greenTextSoft,
    ],
    [
      "Pas KKM",
      { formula: `COUNTIF(${pRange},"Pas KKM")`, result: st.pas },
      "0",
      P.amberTextSoft,
    ],
    [
      "Di Bawah KKM",
      { formula: `COUNTIF(${pRange},"Di Bawah KKM")`, result: st.diBawah },
      "0",
      P.redTextSoft,
    ],
    [
      "PAS di Bawah KKM",
      {
        formula: `COUNTIFS(${lRange},"<"&$B$9,${lRange},"<>")`,
        result: st.pasBelow,
      },
      "0",
      "FFC2410C",
    ],
  ];
  siswaRows.forEach(([label, val, numFmt, color], idx) => {
    const r = 5 + idx;
    cardCell(r, 3, label, 1, { label: true });
    cardCell(r, 4, val, 1, { bold: true, numFmt, color });
  });

  const nilaiRows: Array<[string, ExcelJS.CellValue, string, string]> = [
    [
      "Rata-rata",
      { formula: `IFERROR(AVERAGE(${nRange}),0)`, result: st.avg },
      "0.0",
      "FF92400E",
    ],
    [
      "Nilai Tertinggi",
      { formula: `IFERROR(MAX(${nRange}),0)`, result: st.max },
      "0",
      "FF92400E",
    ],
    [
      "Nilai Terendah",
      { formula: `IFERROR(MIN(${nRange}),0)`, result: st.min },
      "0",
      "FF92400E",
    ],
    [
      "Tuntas KKM",
      { formula: "$D$8+$D$9", result: st.diAtas + st.pas },
      "0",
      P.greenTextSoft,
    ],
    [
      "Belum Tuntas",
      { formula: "$D$10", result: st.diBawah },
      "0",
      P.redTextSoft,
    ],
    [
      "Ketuntasan",
      {
        formula: "IFERROR($F$8/$D$5,0)",
        result: st.total ? (st.diAtas + st.pas) / st.total : 0,
      },
      "0.0%",
      "FF92400E",
    ],
    [
      "Rentang Nilai",
      { formula: "$F$6-$F$7", result: st.max - st.min },
      "0.0",
      "FF92400E",
    ],
  ];
  nilaiRows.forEach(([label, val, numFmt, color], idx) => {
    const r = 5 + idx;
    cardCell(r, 5, label, 2, { label: true });
    cardCell(r, 6, val, 2, { bold: true, numFmt, color });
  });

  rs.getRow(12).height = 10;
  rs.getRow(13).height = 24;
  mergeStyled(rs, 13, 1, 13, 6, "KOMPOSISI HASIL AKHIR RAPOR", {
    font: font(11, true, P.white),
    fill: P.akhir,
    alignment: align("center", "middle"),
  });

  rs.getRow(14).height = 24;
  const compHeaderStyle = (c: number): StyleSpec => ({
    font: font(10, true, P.akhir),
    fill: P.akhirSoft,
    alignment: align("center", "middle", true),
    border: {
      top: line("medium", P.akhir),
      bottom: line("thin", P.akhir),
      left: c === 1 ? line("medium", P.akhir) : line("thin", P.border),
      right: c === 6 ? line("medium", P.akhir) : line("thin", P.border),
    },
  });
  setCell(rs, 14, 1, "Kategori", compHeaderStyle(1));
  setCell(rs, 14, 2, "Jumlah Santri", compHeaderStyle(2));
  setCell(rs, 14, 3, "Persentase", compHeaderStyle(3));
  mergeStyled(rs, 14, 4, 14, 6, "Keterangan", (_r, c) => ({
    font: font(10, true, P.akhir),
    fill: P.akhirSoft,
    alignment: align("center", "middle", true),
    border: {
      top: line("medium", P.akhir),
      bottom: line("thin", P.akhir),
      left: line("thin", P.border),
      right: c === 6 ? line("medium", P.akhir) : line("thin", P.border),
    },
  }));

  const compRows = [
    {
      r: 15,
      label: "Di Atas KKM",
      count: st.diAtas,
      pct: st.total ? st.diAtas / st.total : 0,
      note: "Melampaui batas KKM — tuntas.",
      fill: P.greenFillSoft,
      text: P.greenTextSoft,
      bar: "FF34D399",
      formulaCount: "$D$8",
    },
    {
      r: 16,
      label: "Pas KKM",
      count: st.pas,
      pct: st.total ? st.pas / st.total : 0,
      note: "Tepat di batas KKM — tuntas.",
      fill: P.amberFillSoft,
      text: P.amberTextSoft,
      bar: "FFFBBF24",
      formulaCount: "$D$9",
    },
    {
      r: 17,
      label: "Di Bawah KKM",
      count: st.diBawah,
      pct: st.total ? st.diBawah / st.total : 0,
      note: "Belum mencapai KKM — perlu tindak lanjut.",
      fill: P.redFillSoft,
      text: P.redTextSoft,
      bar: "FFF87171",
      formulaCount: "$D$10",
    },
  ];

  const compBorder = (r: number, c: number): BorderSpec => ({
    top: line("thin", P.borderSoft),
    bottom: r === 18 ? line("medium", P.akhir) : line("thin", P.borderSoft),
    left: c === 1 ? line("medium", P.akhir) : line("thin", P.borderSoft),
    right: c === 6 ? line("medium", P.akhir) : line("thin", P.borderSoft),
  });

  for (const cr of compRows) {
    rs.getRow(cr.r).height = 24;
    setCell(rs, cr.r, 1, cr.label, {
      font: font(11, true, cr.text),
      fill: cr.fill,
      alignment: align("left", "middle", false, 1),
      border: compBorder(cr.r, 1),
    });
    setCell(
      rs,
      cr.r,
      2,
      { formula: cr.formulaCount, result: cr.count },
      {
        font: font(11.5, true, cr.text),
        fill: P.white,
        alignment: align("center", "middle"),
        border: compBorder(cr.r, 2),
        numFmt: "0",
      },
    );
    setCell(
      rs,
      cr.r,
      3,
      { formula: `IFERROR($B${cr.r}/$D$5,0)`, result: cr.pct },
      {
        font: font(11.5, true, P.ink),
        fill: P.white,
        alignment: align("right", "middle", false, 1),
        border: compBorder(cr.r, 3),
        numFmt: "0.0%",
      },
    );
    mergeStyled(rs, cr.r, 4, cr.r, 6, cr.note, (_r, c) => ({
      font: font(10.5, false, P.inkSoft),
      fill: P.white,
      alignment: align("left", "middle", false, 1),
      border: compBorder(cr.r, c),
    }));
  }

  rs.getRow(18).height = 24;
  setCell(rs, 18, 1, "Total Santri", {
    font: font(11, true, P.akhir),
    fill: "FFF1F5F9",
    alignment: align("left", "middle", false, 1),
    border: compBorder(18, 1),
  });
  setCell(
    rs,
    18,
    2,
    { formula: "SUM($B$15:$B$17)", result: st.total },
    {
      font: font(11.5, true, P.akhir),
      fill: "FFF1F5F9",
      alignment: align("center", "middle"),
      border: compBorder(18, 2),
      numFmt: "0",
    },
  );
  setCell(
    rs,
    18,
    3,
    { formula: "SUM($C$15:$C$17)", result: 1 },
    {
      font: font(11.5, true, P.akhir),
      fill: "FFF1F5F9",
      alignment: align("right", "middle", false, 1),
      border: compBorder(18, 3),
      numFmt: "0.0%",
    },
  );
  mergeStyled(rs, 18, 4, 18, 6, "Seluruh santri terklasifikasi.", (_r, c) => ({
    font: font(10.5, false, P.inkSoft),
    fill: "FFF1F5F9",
    alignment: align("left", "middle", false, 1),
    border: compBorder(18, c),
  }));

  rs.getRow(19).height = 8;
  rs.getRow(20).height = 20;
  mergeStyled(
    rs,
    20,
    1,
    20,
    6,
    'Catatan: Persentase dihitung terhadap total santri. Ringkasan ini merujuk pada lembar "Leger Nilai".',
    {
      font: font(9, false, P.muted, { italic: true }),
      fill: P.forestTint,
      alignment: align("left", "middle", false, 1),
    },
  );

  rs.pageSetup.printArea = "A1:F20";
  rs.headerFooter.oddFooter = `&L&8Ringkasan Leger Nilai ${mapel} — Kelas ${kelas} — Semester ${semester} ${tahun}&R&8Halaman &P dari &N`;

  const raw = await wb.xlsx.writeBuffer();
  const zip = await JSZip.loadAsync(raw);

  const barsBySheet: Record<
    string,
    Array<{ ref: string; min: number; max: number; color: string }>
  > = {
    "xl/worksheets/sheet1.xml": [
      {
        ref: `G${DATA_FIRST}:G${DATA_LAST}`,
        min: 0,
        max: 100,
        color: "FF86EFAC",
      },
      {
        ref: `L${DATA_FIRST}:L${DATA_LAST}`,
        min: 0,
        max: 100,
        color: "FF93C5FD",
      },
      {
        ref: `N${DATA_FIRST}:N${DATA_LAST}`,
        min: 0,
        max: 100,
        color: "FF6EE7B7",
      },
    ],
    "xl/worksheets/sheet2.xml": [
      { ref: "C15:C15", min: 0, max: 1, color: compRows[0].bar },
      { ref: "C16:C16", min: 0, max: 1, color: compRows[1].bar },
      { ref: "C17:C17", min: 0, max: 1, color: compRows[2].bar },
      { ref: "C18:C18", min: 0, max: 1, color: "FF94A3B8" },
    ],
  };

  for (const [sheetPath, bars] of Object.entries(barsBySheet)) {
    const entry = zip.file(sheetPath);
    if (!entry) throw new Error(`Missing zip entry: ${sheetPath}`);
    const xml = await entry.async("string");
    zip.file(sheetPath, addDataBarsXml(xml, bars));
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
