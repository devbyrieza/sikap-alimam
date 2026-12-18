import { prisma } from "@/lib/prisma";
import type { SessionPayload } from "@/lib/auth";
import { getRoleList } from "@/lib/waliAccess";
import { getJenjangFromKelas, sortKelas } from "@/lib/kelas";

const FULL_ACCESS_ROLES = new Set([
  "admin_super",
  "admin",
  "super_admin",
  "admin_rapor",
  "mudir",
  "kepala_sekolah",
  "kepala_kurikulum",
  "kadiv_kurikulum",
]);

export interface KelasScope {
  id: string;
  nama: string;
  jenjang: string | null;
  wali_kelas_id: string | null;
  wali_kelas?: { id: string; nama_lengkap: string } | null;
}

export interface WaliKelasScope {
  isFullAccess: boolean;
  pegawaiId: string | null;
  pegawaiNama: string | null;
  kelasList: KelasScope[];
}

export function hasFullWaliKelasAccess(session: SessionPayload | null): boolean {
  return getRoleList(session).some((r) => FULL_ACCESS_ROLES.has(r));
}

export function isWaliKelasRoleSession(session: SessionPayload | null): boolean {
  return getRoleList(session).some((r) => r === "wali_kelas" || r.startsWith("wali_kelas_"));
}

/**
 * Session dianggap "wali kelas murni" jika memiliki peran wali kelas
 * dan tidak memiliki peran akses penuh (admin/mudir/pimpinan/kurikulum).
 * Hanya session seperti ini yang dibatasi ke kelas binaannya sendiri.
 */
export function isWaliKelasOnlySession(session: SessionPayload | null): boolean {
  return isWaliKelasRoleSession(session) && !hasFullWaliKelasAccess(session);
}

async function resolvePegawaiForSession(session: SessionPayload | null) {
  if (!session) return null;
  try {
    const or: Array<Record<string, unknown>> = [];
    if (session.asatidz_id) or.push({ id: session.asatidz_id });
    if (session.userId) or.push({ user_id: session.userId });
    if (session.email) or.push({ email: { equals: session.email, mode: "insensitive" } });
    if (session.nama) or.push({ nama_lengkap: { equals: session.nama, mode: "insensitive" } });
    if (or.length === 0) return null;

    let pegawai = await prisma.pegawai.findFirst({
      where: { OR: or as never },
      select: { id: true, nama_lengkap: true, jabatan: true },
    });

    if (!pegawai && session.nama) {
      const coreName = session.nama.replace(/^Wali dari\s+/i, "").split(",")[0].trim();
      if (coreName.length >= 3) {
        pegawai = await prisma.pegawai.findFirst({
          where: { nama_lengkap: { contains: coreName, mode: "insensitive" } },
          select: { id: true, nama_lengkap: true, jabatan: true },
        });
      }
    }
    return pegawai;
  } catch {
    return null;
  }
}

const isMTs = (jenjang: string) => jenjang === "MTs" || jenjang === "SMP IT";
const isMA = (jenjang: string) => jenjang === "MA" || jenjang === "SMA IT";

function fallbackKelasByIdentity(
  session: SessionPayload | null,
  pegawai: { nama_lengkap: string; jabatan: string | null } | null,
  allKelas: KelasScope[],
): KelasScope[] {
  const nama = `${pegawai?.nama_lengkap || session?.nama || ""}`.toLowerCase();
  const jabatan = `${pegawai?.jabatan || ""}`.toLowerCase();
  const sorted = sortKelas(allKelas);

  // 1) Jabatan menyebut nama kelas secara eksplisit (mis. "Wali Kelas 7 MTs")
  const byJabatanName = sorted.filter(
    (k) => k.nama.trim().length >= 2 && jabatan.includes(k.nama.trim().toLowerCase()),
  );
  if (byJabatanName.length > 0) return byJabatanName;

  // 2) Jabatan menyebut "kelas <angka>"
  const angkaMatch = jabatan.match(/kelas\s*(\d{1,2})/);
  if (angkaMatch) {
    const nomor = angkaMatch[1];
    const byNomor = sorted.filter((k) => new RegExp(`^${nomor}(\\D|$)`).test(k.nama.trim()));
    if (byNomor.length > 0) return byNomor;
  }

  // 3) Pemetaan nama wali kelas yang sudah dikenal (kompatibilitas data lama)
  const isMTsOnly7 = (k: KelasScope) =>
    isMTs(getJenjangFromKelas(k.nama, k.jenjang)) && /^7(\D|$)/.test(k.nama.trim());
  const byJenjang = (predicate: (j: string) => boolean) =>
    sorted.filter((k) => predicate(getJenjangFromKelas(k.nama, k.jenjang)));

  if (nama.includes("agus cahyono") || nama.includes("zakaria")) {
    const list = sorted.filter(isMTsOnly7);
    if (list.length > 0) return list;
  }
  if (nama.includes("imron") || nama.includes("hasan basri")) {
    const list = byJenjang((j) => j === "IL");
    if (list.length > 0) return list;
  }
  if (nama.includes("thoriq") || nama.includes("fauzan")) {
    const list = byJenjang(isMA);
    if (list.length > 0) return list;
  }

  return [];
}

/**
 * Menentukan kelas yang boleh diakses pengguna.
 * - Admin Super, Mudir, Kepala Sekolah, Kepala/Kadiv Kurikulum: semua kelas.
 * - Wali Kelas: hanya kelas yang wali_kelas_id-nya tertaut ke pegawai bersangkutan.
 */
export async function getWaliKelasScope(
  session: SessionPayload | null,
): Promise<WaliKelasScope> {
  const allKelas = await prisma.kelas.findMany({
    where: { is_active: true },
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nama: true,
      jenjang: true,
      wali_kelas_id: true,
      wali_kelas: { select: { id: true, nama_lengkap: true } },
    },
  });

  if (hasFullWaliKelasAccess(session)) {
    return {
      isFullAccess: true,
      pegawaiId: null,
      pegawaiNama: session?.nama || null,
      kelasList: sortKelas(allKelas),
    };
  }

  const pegawai = await resolvePegawaiForSession(session);
  let allowed: KelasScope[] = pegawai
    ? allKelas.filter((k) => k.wali_kelas_id === pegawai.id)
    : [];

  if (allowed.length === 0) {
    allowed = fallbackKelasByIdentity(session, pegawai, allKelas);
  }

  return {
    isFullAccess: false,
    pegawaiId: pegawai?.id ?? null,
    pegawaiNama: pegawai?.nama_lengkap ?? null,
    kelasList: sortKelas(allowed),
  };
}

export async function getAllowedKelasIds(session: SessionPayload | null): Promise<{
  isFullAccess: boolean;
  kelasIds: string[] | null;
}> {
  const scope = await getWaliKelasScope(session);
  return {
    isFullAccess: scope.isFullAccess,
    kelasIds: scope.isFullAccess ? null : scope.kelasList.map((k) => k.id),
  };
}
