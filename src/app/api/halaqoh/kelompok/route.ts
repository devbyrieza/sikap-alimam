export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { syncHalaqohFromExcel } from '@/lib/syncHalaqohFromExcel';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  let pegawai_id = searchParams.get('pegawai_id');
  const sesi = searchParams.get('sesi');
  const mode = searchParams.get('mode');

  try {
    const totalKelompok = await prisma.halaqohKelompok.count();
    if (totalKelompok === 0) {
      await syncHalaqohFromExcel().catch(() => {});
    }

    // Resolution for logged in teacher / pengampu
    const userRole = (session.role || "").toLowerCase();
    
    // If mode=all, we don't enforce pegawai_id filter (useful for Badal / Search)
    if (mode !== 'all') {
      if (!pegawai_id && !userRole.includes("admin_super") && !userRole.includes("mudir") && !userRole.includes("kepala_pengasuhan") && !userRole.includes("kadiv_pengasuhan")) {
        if (session.asatidz_id) {
          pegawai_id = session.asatidz_id;
        } else if (session.userId) {
          const p = await prisma.pegawai.findFirst({
            where: {
              OR: [
                { user_id: session.userId },
                { email: session.email },
                ...(session.nama ? [{ nama_lengkap: { contains: session.nama.split(" ")[0], mode: "insensitive" as const } }] : [])
              ]
            }
          });
          if (p) pegawai_id = p.id;
        }
      }
    }

    const kelompok = await prisma.halaqohKelompok.findMany({
      where: {
        ...(pegawai_id && { pegawai_id }),
        ...(sesi && { sesi }) },
      include: {
        pegawai: { select: { nama_lengkap: true } },
        anggota: {
          include: {
            santri: {
              include: { kelas: true }
            } } } } });
    return NextResponse.json(kelompok);


  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { pegawai_id, kelas_id, nama_kelompok, tingkatan } = body;

    const newKelompok = await prisma.halaqohKelompok.create({
      data: {
        pegawai_id,
        kelas_id,
        nama_kelompok, tingkatan } });
    return NextResponse.json(newKelompok);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });

  try {
    await prisma.halaqohKelompok.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { id, pegawai_id, kelas_id, nama_kelompok, tingkatan } = body;
    if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });

    const updated = await prisma.halaqohKelompok.update({
      where: { id },
      data: {
        pegawai_id,
        ...(kelas_id !== undefined && { kelas_id }),
        nama_kelompok,
        tingkatan
      }
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { id, pegawai_id, nama_kelompok, tingkatan } = body;
    if (!id) return NextResponse.json({ error: 'ID kelompok wajib diisi' }, { status: 400 });
    if (!pegawai_id) return NextResponse.json({ error: 'Pengampu baru wajib dipilih' }, { status: 400 });

    const [existingKelompok, targetPegawai] = await Promise.all([
      prisma.halaqohKelompok.findUnique({ where: { id } }),
      prisma.pegawai.findUnique({ where: { id: pegawai_id }, select: { id: true, nama_lengkap: true } })
    ]);

    if (!existingKelompok) {
      return NextResponse.json({ error: 'Kelompok halaqoh tidak ditemukan' }, { status: 404 });
    }
    if (!targetPegawai) {
      return NextResponse.json({ error: 'Pengampu baru tidak ditemukan' }, { status: 404 });
    }

    // Hanya memperbarui pegawai_id (dan nama_kelompok/tingkatan jika diubah).
    // HalaqohAnggota dan CatatanHalaqoh historis tetap utuh terhubung ke kelompok_id.
    const updated = await prisma.halaqohKelompok.update({
      where: { id },
      data: {
        pegawai_id,
        ...(nama_kelompok && nama_kelompok.trim() ? { nama_kelompok: nama_kelompok.trim() } : {}),
        ...(tingkatan !== undefined ? { tingkatan } : {})
      },
      include: {
        pegawai: { select: { nama_lengkap: true } }
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}