export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

/**
 * GET /api/halaqoh/pengampu
 *
 * Mengembalikan daftar pegawai yang khusus berperan sebagai PENGAMPU HALAQOH:
 *   1. Pegawai yang sudah memiliki kelompok halaqoh (pernah ditunjuk)
 *   2. Pegawai dengan kategori MUSYRIF / MUSYRIFAH
 *   3. Pegawai dengan jabatan yang mengandung kata "musyrif" atau "halaqoh"
 *
 * Sengaja TIDAK menyertakan:
 *   - Guru mapel biasa (jabatan Guru, kata_mapel, Wali Kelas, Pengajar)
 *   - Kepala Sekolah, Mudir, Kepala Kurikulum, Kepala Kepengasuhan
 *   - Pegawai umum
 */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // 1. Ambil ID pegawai yang sudah/pernah mengampu kelompok halaqoh
    const kelompokList = await prisma.halaqohKelompok.findMany({
      select: { pegawai_id: true },
      distinct: ['pegawai_id'],
    });
    const existingPengampuIds = kelompokList.map((k) => k.pegawai_id);

    // 2. Cari pegawai dengan role/jabatan musyrif atau pengampu halaqoh
    const byRole = await prisma.pegawai.findMany({
      where: {
        OR: [
          { kategori_pegawai: { equals: 'MUSYRIF', mode: 'insensitive' } },
          { kategori_pegawai: { equals: 'MUSYRIFAH', mode: 'insensitive' } },
          { jabatan: { contains: 'musyrif', mode: 'insensitive' } },
          { jabatan: { contains: 'halaqoh', mode: 'insensitive' } },
          { jabatan: { contains: 'pengampu', mode: 'insensitive' } },
          { jabatan: { contains: 'tahfidz', mode: 'insensitive' } },
        ],
      },
      select: { id: true, nama_lengkap: true, jabatan: true, kategori_pegawai: true },
      orderBy: { nama_lengkap: 'asc' },
    });

    // 3. Ambil data semua pengampu yang sudah punya kelompok (jika belum tercakup)
    const byKelompok =
      existingPengampuIds.length > 0
        ? await prisma.pegawai.findMany({
            where: { id: { in: existingPengampuIds } },
            select: { id: true, nama_lengkap: true, jabatan: true, kategori_pegawai: true },
            orderBy: { nama_lengkap: 'asc' },
          })
        : [];

    // 4. Gabung & deduplikasi berdasarkan id
    const merged = [...byRole, ...byKelompok];
    const seen = new Set<string>();
    const pengampu = merged
      .filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      })
      .sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap, 'id'));

    return NextResponse.json(pengampu);
  } catch (error: any) {
    console.error('Error fetching pengampu halaqoh:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
