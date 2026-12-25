import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyBiodataToken } from "@/lib/biodataToken";
import {
  buildBiodataItem,
  parseBiodataPayload,
  toPrismaBiodataData,
} from "@/lib/biodataSantriServer";

export const dynamic = "force-dynamic";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const santriId = String(searchParams.get("santri_id") || "").trim();
    const token = String(searchParams.get("token") || "").trim();

    if (!santriId || !verifyBiodataToken(santriId, token)) {
      return NextResponse.json(
        { success: false, error: "Link formulir tidak valid atau sudah kedaluwarsa." },
        { status: 403, headers: NO_CACHE_HEADERS }
      );
    }

    const santri = await prisma.santriAktif.findFirst({
      where: { id: santriId, status_kesiswaan: "aktif" },
      include: {
        kelas: { select: { nama: true, jenjang: true } },
        biodata: true,
      },
    });
    if (!santri) {
      return NextResponse.json(
        { success: false, error: "Data santri tidak ditemukan." },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const item = buildBiodataItem(santri);
    return NextResponse.json(
      {
        success: true,
        santri: {
          id: item.id,
          nama_lengkap: item.nama_lengkap,
          nis: item.nis,
          nisn: item.nisn,
          jenis_kelamin: item.jenis_kelamin,
          kelas_nama: item.kelas_nama,
          jenjang: item.jenjang,
        },
        form: item.form,
        missingFields: item.missingFields,
        complete: item.complete,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/isi-biodata error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat formulir data diri." },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const santriId = String(searchParams.get("santri_id") || "").trim();
    const token = String(searchParams.get("token") || "").trim();

    if (!santriId || !verifyBiodataToken(santriId, token)) {
      return NextResponse.json(
        { success: false, error: "Link formulir tidak valid atau sudah kedaluwarsa." },
        { status: 403, headers: NO_CACHE_HEADERS }
      );
    }

    const santri = await prisma.santriAktif.findFirst({
      where: { id: santriId, status_kesiswaan: "aktif" },
      select: { id: true },
    });
    if (!santri) {
      return NextResponse.json(
        { success: false, error: "Data santri tidak ditemukan." },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const { values, errors } = parseBiodataPayload(body);
    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, error: errors.join(". ") },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const data = toPrismaBiodataData(values);
    const saved = await prisma.biodataSantri.upsert({
      where: { santri_id: santriId },
      create: { santri_id: santriId, ...data },
      update: data,
    });

    const fullSantri = await prisma.santriAktif.findUnique({
      where: { id: santriId },
      include: {
        kelas: { select: { nama: true, jenjang: true } },
        biodata: true,
      },
    });
    const item = fullSantri
      ? buildBiodataItem({ ...fullSantri, biodata: saved })
      : null;

    return NextResponse.json(
      {
        success: true,
        complete: item?.complete ?? true,
        missingFields: item?.missingFields ?? [],
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("PUT /api/isi-biodata error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan data diri. Silakan coba lagi." },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
