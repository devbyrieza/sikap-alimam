import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  buildLegerExcel,
  type LegerExcelPayload,
  type LegerKomponen,
  type LegerRowInput,
} from "@/lib/legerExcel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toKomponen(value: unknown): LegerKomponen | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  return {
    harian: toNullableNumber(v.harian),
    kompetensi: toNullableNumber(v.kompetensi),
    sikap: toNullableNumber(v.sikap),
    ujian: toNullableNumber(v.ujian),
  };
}

function toRow(value: unknown): LegerRowInput | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const nama = typeof v.nama === "string" ? v.nama.trim() : "";
  if (!nama) return null;
  const rank = toNullableNumber(v.rank);
  return {
    rank: rank === null ? null : Math.trunc(rank),
    nis: typeof v.nis === "string" || typeof v.nis === "number" ? v.nis : null,
    nama,
    pts: toKomponen(v.pts),
    raporBayangan: toNullableNumber(v.raporBayangan),
    pas: toKomponen(v.pas),
    raporPas: toNullableNumber(v.raporPas),
    raporAkhir: toNullableNumber(v.raporAkhir),
  };
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Payload tidak valid." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Payload tidak valid." },
      { status: 400 },
    );
  }
  const raw = body as Record<string, unknown>;
  const mapel = typeof raw.mapel === "string" ? raw.mapel.trim() : "";
  const kelas = typeof raw.kelas === "string" ? raw.kelas.trim() : "";
  const semester = typeof raw.semester === "string" ? raw.semester.trim() : "";
  const tahunAjaran =
    typeof raw.tahunAjaran === "string" ? raw.tahunAjaran.trim() : "";
  const kkm = toNullableNumber(raw.kkm);
  if (!mapel || !kelas || !semester || !tahunAjaran || kkm === null) {
    return NextResponse.json(
      { error: "Data leger belum lengkap." },
      { status: 400 },
    );
  }
  if (!Array.isArray(raw.rows)) {
    return NextResponse.json(
      { error: "Daftar santri tidak valid." },
      { status: 400 },
    );
  }
  const rows = raw.rows
    .map(toRow)
    .filter((r): r is LegerRowInput => r !== null);
  if (rows.length === 0) {
    return NextResponse.json(
      { error: "Belum ada data santri untuk diunduh." },
      { status: 400 },
    );
  }
  if (rows.length > 1000) {
    return NextResponse.json(
      { error: "Jumlah santri terlalu banyak." },
      { status: 400 },
    );
  }

  const payload: LegerExcelPayload = {
    mapel,
    kelas,
    semester,
    tahunAjaran,
    kkm,
    rows,
  };

  try {
    const buffer = await buildLegerExcel(payload);
    const safe = (s: string) =>
      s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_");
    const filename = `Leger_Nilai_${safe(mapel)}_${safe(kelas)}_${safe(semester)}_${safe(tahunAjaran)}.xlsx`;
    const asciiFilename = filename
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/"/g, "");

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Gagal membuat Excel leger nilai:", err);
    return NextResponse.json(
      { error: "Gagal membuat file Excel." },
      { status: 500 },
    );
  }
}
