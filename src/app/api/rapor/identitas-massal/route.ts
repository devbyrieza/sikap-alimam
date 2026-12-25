import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getBiodataSiswaRapor } from "@/lib/biodataSiswaRapor";
import { getJenjangFromKelas, getKelasWeight } from "@/lib/kelas";
import { getOfficialNis } from "@/lib/officialSantri";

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

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const roles = (session.role || "")
      .toLowerCase()
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
    const allowed = roles.some((role) => ALLOWED_ROLES.some((item) => role.includes(item)));
    if (!allowed) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const santriList = await prisma.santriAktif.findMany({
      where: { status_kesiswaan: "aktif" },
      include: {
        kelas: { select: { id: true, nama: true, jenjang: true } },
        biodata: true,
      },
    });

    const santri = santriList
      .map((item) => {
        const kelasNama = item.kelas?.nama || "";
        const jenjang = getJenjangFromKelas(kelasNama, item.kelas?.jenjang);
        const nis = item.nis || getOfficialNis(item.nama_lengkap) || "";
        const biodata = getBiodataSiswaRapor(
          {
            nama_lengkap: item.nama_lengkap,
            nis,
            nisn: item.nisn,
            tempat_lahir: item.tempat_lahir,
            tanggal_lahir: item.tanggal_lahir,
            jenis_kelamin: item.jenis_kelamin,
            kelas_nama: kelasNama,
            jenjang,
            foto_url: item.foto_url,
          },
          item.biodata
        );

        return {
          id: item.id,
          nama_lengkap: item.nama_lengkap,
          nis,
          nisn: item.nisn || "",
          jenjang,
          kelas_nama: kelasNama,
          biodata,
        };
      })
      .sort((a, b) => {
        const weightDiff = getKelasWeight(a.kelas_nama) - getKelasWeight(b.kelas_nama);
        if (weightDiff !== 0) return weightDiff;
        return a.nama_lengkap.localeCompare(b.nama_lengkap, "id", { sensitivity: "base" });
      });

    return NextResponse.json({ success: true, santri });
  } catch (error: any) {
    console.error("GET /api/rapor/identitas-massal error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memuat data identitas santri" },
      { status: 500 },
    );
  }
}
