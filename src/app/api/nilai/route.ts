import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getOfficialNis, syncOfficialNisInDatabase } from '@/lib/officialSantri';

// GET: list nilai by mapel_id + kelas_id + semester + tahun_ajaran
export async function GET(req: NextRequest) {
  // Trigger self-healing background sync jika database belum tersinkron
  syncOfficialNisInDatabase(prisma).catch(() => {});

  const { searchParams } = new URL(req.url);
  let mapel_id = searchParams.get('mapel_id');
  const kelas_id = searchParams.get('kelas_id');
  const semester = searchParams.get('semester');
  const tahun_ajaran = searchParams.get('tahun_ajaran');
  const nama_mapel_custom = searchParams.get('nama_mapel_custom');
  const santri_id = searchParams.get('santri_id');

  if (!mapel_id && nama_mapel_custom) {
    const existingMapel = await prisma.mataPelajaran.findFirst({
      where: { nama: { equals: nama_mapel_custom, mode: "insensitive" }, ...(kelas_id ? { kelas_id } : {}) }
    });
    if (existingMapel) {
      mapel_id = existingMapel.id;
    } else if (!santri_id) { // Jika query bukan by santri_id
      return NextResponse.json({ nilai: [] });
    }
  }

  const where: Record<string, unknown> = {};
  if (mapel_id) where.mapel_id = mapel_id;
  if (kelas_id) where.kelas_id = kelas_id;
  if (semester) where.semester = semester;
  if (tahun_ajaran) where.tahun_ajaran = tahun_ajaran;
  if (santri_id) where.santri_id = santri_id;

  const nilai = await prisma.nilaiSantri.findMany({
    where,
    include: {
      santri: { select: { id: true, nama_lengkap: true, nis: true } },
      mapel: { select: { id: true, nama: true } } },
    orderBy: { santri: { nama_lengkap: 'asc' } } });

  const formattedNilai = nilai.map((n) => ({
    ...n,
    santri: {
      ...n.santri,
      nis: getOfficialNis(n.santri.nama_lengkap) || n.santri.nis,
    },
  }));

  return NextResponse.json({ nilai: formattedNilai });
}

const JENIS_KEYS = [
  'harian_pts',
  'kompetensi_pts',
  'sikap_pts',
  'pts',
  'harian_pas',
  'kompetensi_pas',
  'sikap_pas',
  'pas',
] as const;

const LEGACY_UI_KEYS = ['harian', 'kompetensi', 'sikap', 'ujian'] as const;

// POST: bulk upsert nilai (High-Density) — mendukung PTS & PAS dalam satu lembar
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    // return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); // DISABLED FOR MVP/TESTING
  }

  // Cek Kunci Nilai
  const lockSetting = await prisma.kalenderAkademik.findFirst({
    where: { kategori: "PENGATURAN_SISTEM", nama_kegiatan: "LOCK_INPUT_NILAI" }
  });
  if (lockSetting?.is_libur && !session?.role?.includes("ADMIN_SUPER") && !session?.role?.includes("MUDIR")) {
    return NextResponse.json({ error: "Akses Ditolak: Penginputan nilai sudah dikunci oleh Admin Kurikulum." }, { status: 403 });
  }

  const body = await req.json();
  const { data, mapel_id, kelas_id, semester, tahun_ajaran, nama_mapel_custom } = body;
  const legacyPeriode = body.periode as string | undefined;

  let finalMapelId = mapel_id;
  if (!finalMapelId && nama_mapel_custom) {
    const existing = await prisma.mataPelajaran.findFirst({
      where: { nama: { equals: nama_mapel_custom, mode: "insensitive" }, kelas_id }
    });
    if (existing) {
      finalMapelId = existing.id;
    } else {
      const newMapel = await prisma.mataPelajaran.create({
        data: { nama: nama_mapel_custom.trim(), kelas_id, is_active: true }
      });
      finalMapelId = newMapel.id;
    }
  }

  if (!data || !Array.isArray(data) || !finalMapelId || !kelas_id || !semester || !tahun_ajaran) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
  }

  const upsertOrDelete = async (santriId: string, jenis: string, value: unknown) => {
    if (value === undefined) return 0;
    if (value !== null && value !== '') {
      const numValue = Number(value);
      if (!Number.isFinite(numValue)) return 0;
      const existing = await prisma.nilaiSantri.findFirst({
        where: {
          santri_id: santriId,
          mapel_id: finalMapelId,
          kelas_id,
          semester,
          jenis,
          tahun_ajaran },
        select: { id: true } });

      if (existing) {
        await prisma.nilaiSantri.update({
          where: { id: existing.id },
          data: { nilai: numValue } });
      } else {
        await prisma.nilaiSantri.create({
          data: {
            santri_id: santriId,
            mapel_id: finalMapelId,
            kelas_id,
            semester,
            jenis,
            tahun_ajaran,
            nilai: numValue } });
      }
      return 1;
    }
    // Hapus record jika user mengosongkan form
    const existing = await prisma.nilaiSantri.findFirst({
      where: {
        santri_id: santriId,
        mapel_id: finalMapelId,
        kelas_id,
        semester,
        jenis,
        tahun_ajaran }
    });
    if (existing) {
      await prisma.nilaiSantri.delete({ where: { id: existing.id } });
      return 1;
    }
    return 0;
  };

  let count = 0;

  // Format baru:
  // [ { santri_id, nilai: { harian_pts, kompetensi_pts, sikap_pts, pts, harian_pas, kompetensi_pas, sikap_pas, pas } } ]
  // Format lama (kompatibilitas): [ { santri_id, nilai: { harian, kompetensi, sikap, ujian } } ] + body.periode
  for (const item of data) {
    if (!item?.santri_id || !item?.nilai) continue;
    const nilaiItem = item.nilai as Record<string, unknown>;
    const pakaiFormatBaru = JENIS_KEYS.some((key) => key in nilaiItem);

    if (pakaiFormatBaru) {
      for (const jenis of JENIS_KEYS) {
        count += await upsertOrDelete(item.santri_id, jenis, nilaiItem[jenis]);
      }
    } else if (legacyPeriode) {
      const periode = String(legacyPeriode).toLowerCase(); // pts | pas
      for (const uiKey of LEGACY_UI_KEYS) {
        const jenis = uiKey === 'ujian' ? periode : `${uiKey}_${periode}`;
        count += await upsertOrDelete(item.santri_id, jenis, nilaiItem[uiKey]);
      }
    }
  }

  return NextResponse.json({ success: true, count });
}
