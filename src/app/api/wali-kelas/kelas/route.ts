import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isWaliKelasSession } from "@/lib/waliAccess";
import { getWaliKelasScope } from "@/lib/waliKelasScope";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.userId || !isWaliKelasSession(session)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Khusus Wali Kelas / Pimpinan / Kurikulum / Admin" },
        { status: 403 },
      );
    }

    const scope = await getWaliKelasScope(session);

    return NextResponse.json({
      success: true,
      isFullAccess: scope.isFullAccess,
      pegawaiNama: scope.pegawaiNama,
      kelas: scope.kelasList,
      kelasList: scope.kelasList,
    });
  } catch (error) {
    console.error("GET /api/wali-kelas/kelas error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat daftar kelas" },
      { status: 500 },
    );
  }
}
