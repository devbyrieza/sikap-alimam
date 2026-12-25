import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getKelasWeight } from "@/lib/kelas";
import {
  buildBiodataItem,
  parseBiodataPayload,
  toPrismaBiodataData,
} from "@/lib/biodataSantriServer";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = [
  "admin_super",
  "admin_rapor",
  "mudir",
  "kepala_sekolah",
  "kepala_kurikulum",
  "kadiv_kurikulum",
  "wali_kelas",
];

function hasAccess(role: string | undefined | null): boolean {
  const roles = (role || "")
    .toLowerCase()
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
  return roles.some((role) => ALLOWED_ROLES.some((item) => role.includes(item)));
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAccess(session.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const santriList = await prisma.santriAktif.findMany({
      where: { status_kesiswaan: "aktif" },
      include: {
        kelas: { select: { nama: true, jenjang: true } },
        biodata: true,
      },
    });

    const items = santriList
      .map((santri) => buildBiodataItem(santri))
      .sort((a, b) => {
        const diff = getKelasWeight(a.kelas_nama) - getKelasWeight(b.kelas_nama);
        if (diff !== 0) return diff;
        return a.nama_lengkap.localeCompare(b.nama_lengkap, "id", { sensitivity: "base" });
      });

    return NextResponse.json(
      { success: true, items },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } }
    );
  } catch (error) {
    console.error("GET /api/rapor/biodata error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat data biodata santri" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAccess(session.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const santriId = String(body.santri_id || "").trim();
    if (!santriId) {
      return NextResponse.json({ success: false, error: "santri_id wajib diisi" }, { status: 400 });
    }

    const { values, errors } = parseBiodataPayload(body);
    if (errors.length > 0) {
      return NextResponse.json({ success: false, error: errors.join(". ") }, { status: 400 });
    }

    const santri = await prisma.santriAktif.findUnique({
      where: { id: santriId },
      include: {
        kelas: { select: { nama: true, jenjang: true } },
        biodata: true,
      },
    });
    if (!santri) {
      return NextResponse.json({ success: false, error: "Santri tidak ditemukan" }, { status: 404 });
    }

    const data = toPrismaBiodataData(values);
    const saved = await prisma.biodataSantri.upsert({
      where: { santri_id: santriId },
      create: { santri_id: santriId, ...data },
      update: data,
    });

    const item = buildBiodataItem({ ...santri, biodata: saved });

    return NextResponse.json(
      { success: true, item },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } }
    );
  } catch (error) {
    console.error("PUT /api/rapor/biodata error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan data biodata santri" },
      { status: 500 }
    );
  }
}
