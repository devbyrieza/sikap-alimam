"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  BookHeart,
  BookMarked,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Database,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  IdCard,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RotateCcw,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/* ═══════════════════════════ Konfigurasi menu ═══════════════════════════ */

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Peran yang boleh melihat menu (huruf kecil semua; pencocokan tidak peka huruf besar/kecil). */
  roles: string[];
  /** Menu dengan aturan akses khusus (lihat canSeeRestricted). */
  restricted?: boolean;
}

const NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: [
      "admin_super", "guru", "musyrif", "pengasuh", "pengampu_halaqoh", "pengampu", "wali_kelas", "mudir",
      "kepala_sekolah", "kepala_pengasuhan", "kadiv_pengasuhan", "kepala_asrama", "kadiv_asrama",
      "kepala_kedisiplinan", "kadiv_kedisiplinan", "kepala_kurikulum", "kadiv_kurikulum", "admin_keuangan",
    ],
  },
  { href: "/wali", label: "Beranda", icon: LayoutDashboard, roles: ["wali_santri", "orang_tua", "wali"] },
  { href: "/wali/spp", label: "SPP & Keuangan", icon: CreditCard, roles: ["wali_santri", "orang_tua", "wali"] },
  { href: "/keuangan", label: "Keuangan", icon: CreditCard, roles: ["admin_keuangan", "admin_super", "mudir"] },
  {
    href: "/presensi/santri",
    label: "Presensi Santri",
    icon: ClipboardCheck,
    roles: [
      "guru", "wali_kelas", "kepala_kedisiplinan", "kadiv_kedisiplinan", "kepala_kurikulum",
      "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir",
    ],
  },
  {
    href: "/jurnal",
    label: "Jurnal Mengajar",
    icon: BookMarked,
    roles: ["guru", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
  },
  {
    href: "/jurnal/monitoring",
    label: "Pantau Jurnal Guru",
    icon: ClipboardList,
    roles: ["wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
    restricted: true,
  },
  {
    href: "/nilai",
    label: "Input Nilai",
    icon: BarChart3,
    roles: ["guru", "wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
  },
  {
    href: "/nilai/rekap",
    label: "Laporan Nilai",
    icon: FileSpreadsheet,
    roles: ["wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
    restricted: true,
  },
  {
    href: "/nilai/leger",
    label: "Leger Nilai Mapel",
    icon: FileSpreadsheet,
    roles: ["guru", "wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
  },
  {
    href: "/akademik/pantau-nilai",
    label: "Pantau Nilai",
    icon: BarChart3,
    roles: ["wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
    restricted: true,
  },
  {
    href: "/wali-kelas",
    label: "Hub Wali Kelas",
    icon: Users,
    roles: ["wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
  },
  {
    href: "/rapor/identitas-massal",
    label: "Cetak Identitas Rapor",
    icon: IdCard,
    roles: ["kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir", "admin_rapor"],
  },
  {
    href: "/rapor/biodata",
    label: "Data Diri Santri",
    icon: IdCard,
    roles: ["kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir", "admin_rapor", "wali_kelas"],
  },
  {
    href: "/halaqoh",
    label: "Halaqoh & Mutabaah",
    icon: BookHeart,
    roles: [
      "pengampu", "pengampu_halaqoh", "musyrif", "pengasuh", "guru", "wali_kelas",
      "kepala_pengasuhan", "kadiv_pengasuhan", "kepala_asrama", "kadiv_asrama",
      "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir",
    ],
  },
  {
    href: "/halaqoh/monitoring",
    label: "Pantau Ujian Tahfidz",
    icon: Award,
    roles: ["wali_kelas", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "admin_super", "mudir"],
    restricted: true,
  },
  {
    href: "/ibadah",
    label: "Ibadah & Adab (BPI)",
    icon: HeartHandshake,
    roles: [
      "pengasuh", "musyrif", "kepala_pengasuhan", "kadiv_pengasuhan", "kepala_asrama", "kadiv_asrama",
      "kepala_kedisiplinan", "kadiv_kedisiplinan", "wali_kelas", "admin_super", "mudir",
    ],
  },
  {
    href: "/pengasuhan",
    label: "Rapor Kepengasuhan",
    icon: Building2,
    roles: [
      "musyrif", "pengasuh", "kepala_pengasuhan", "kadiv_pengasuhan", "kepala_asrama", "kadiv_asrama",
      "kepala_kedisiplinan", "kadiv_kedisiplinan", "wali_kelas", "admin_super", "mudir",
    ],
  },
  {
    href: "/presensi/asatidz",
    label: "Absensi Pegawai",
    icon: UserCheck,
    roles: [
      "guru", "musyrif", "pengasuh", "pengampu", "pengampu_halaqoh", "wali_kelas",
      "kepala_sekolah", "kepala_kurikulum", "kadiv_kurikulum", "kepala_pengasuhan",
      "kadiv_pengasuhan", "admin_super", "mudir",
    ],
  },
  {
    href: "/pengaturan/kendali",
    label: "Pusat Kendali",
    icon: Settings,
    roles: ["admin_super", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah", "mudir"],
  },
  { href: "/master", label: "Master Data", icon: Database, roles: ["admin_super", "mudir", "kepala_kurikulum", "kadiv_kurikulum", "kepala_sekolah"] },
];

export const ROLE_LABEL: Record<string, string> = {
  ADMIN_SUPER: "Admin Super",
  ADMIN: "Admin Super",
  ADMIN_KEUANGAN: "Admin Keuangan",
  MUDIR: "Mudir Pesantren",
  KEPALA_SEKOLAH: "Kepala Sekolah",
  KEPALA_PENGASUHAN: "Kepala Pengasuhan",
  KADIV_PENGASUHAN: "Kepala Pengasuhan",
  KEPALA_ASRAMA: "Kepala Asrama",
  KADIV_ASRAMA: "Kepala Asrama",
  KEPALA_KEDISIPLINAN: "Kepala Kedisiplinan",
  KADIV_KEDISIPLINAN: "Kepala Kedisiplinan",
  KEPALA_KURIKULUM: "Kepala Kurikulum",
  KADIV_KURIKULUM: "Kepala Kurikulum",
  WALI_KELAS: "Wali Kelas",
  WALI_KELAS_MTS: "Wali Kelas MTs",
  WALI_KELAS_IL: "Wali Kelas IL",
  WALI_KELAS_MA: "Wali Kelas MA",
  GURU: "Guru Mapel",
  GURU_ADE: "Guru Bahasa Indonesia",
  GURU_ARIFIN: "Guru Akidah",
  GURU_HARDIANSYAH: "Guru IPA Terpadu",
  GURU_TEGUH: "Guru Entrepreneurship",
  GURU_IMAM: "Guru Asatidz",
  GURU_SAIF: "Guru Asatidz",
  GURU_BACHTIAR: "Guru Bahasa Inggris (Bachtiar)",
  PENGASUH: "Pengasuh",
  MUSYRIF: "Pengasuh",
  PENGAMPU_HALAQOH: "Pengampu Halaqoh",
  PENGAMPU: "Pengampu Halaqoh",
  WALI_SANTRI: "Portal Wali Santri",
};

// TODO: pengecualian berdasarkan nama ini sebaiknya diganti dengan peran "wali_kelas"
// / "kepala_kurikulum" langsung di database, lalu daftar nama di bawah dihapus.
const WALI_KELAS_BY_NAME = ["agus cahyono", "imron", "thoriq"];
const KURIKULUM_BY_NAME = ["imron"];

/* ═══════════════════════════ Helper ═══════════════════════════ */

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#550000]/40 focus-visible:ring-offset-1";

function formatRoleDisplay(roleStr: string, email?: string, nama?: string): string {
  if (!roleStr) return "Pengguna";
  const rUpper = roleStr.toUpperCase();
  const namaLower = (nama || "").toLowerCase();

  if (rUpper === "GURU") {
    if (namaLower.includes("rieza") || namaLower.includes("reza")) return "Guru Mapel (Matematika MTs)";
    if (namaLower.includes("bachtiar")) return "Guru Mapel (Bahasa Inggris)";
    if (namaLower.includes("wahab")) return "Guru Mapel (Fiqh)";
    if (namaLower.includes("imron")) return "Guru Mapel (Nahwu & Tahsin)";
    if (namaLower.includes("wahyudi")) return "Guru Mapel (Bahasa Arab)";
    if (namaLower.includes("cahyono") || namaLower.includes("agus")) return "Guru Mapel (Kitabah)";
    if (namaLower.includes("thoriq")) return "Guru Mapel (Siroh & Hadis)";
    if (namaLower.includes("iqbal")) return "Guru Mapel (Shorf & Tahsin)";
    return "Guru Mapel";
  }

  if (rUpper === "ADMIN_SUPER") {
    if (namaLower.includes("wahab")) return "Mudir Pesantren";
    return "Admin Super";
  }

  if (rUpper === "MUDIR") {
    return "Mudir Pesantren";
  }

  if (rUpper === "KEPALA_SEKOLAH") {
    return "Kepala Sekolah";
  }

  if (rUpper === "KEPALA_KURIKULUM" || rUpper === "KADIV_KURIKULUM") {
    return "Kepala Kurikulum";
  }

  if (rUpper === "KEPALA_PENGASUHAN" || rUpper === "KADIV_PENGASUHAN") {
    return "Kepala Pengasuhan";
  }

  if (rUpper === "WALI_KELAS") {
    if (namaLower.includes("cahyono") || namaLower.includes("agus")) return "Wali Kelas 7 MTs";
    if (namaLower.includes("imron")) return "Wali Kelas IL";
    if (namaLower.includes("thoriq")) return "Wali Kelas MA";
    return "Wali Kelas";
  }

  if (rUpper === "PENGAMPU_HALAQOH" || rUpper === "PENGAMPU") {
    return "Pengampu Halaqoh";
  }

  if (rUpper === "PENGASUH") {
    return "Pengasuh";
  }

  if (rUpper === "MUSYRIF") {
    if (namaLower.includes("iqbal")) return "Pengampu Halaqoh";
    return "Pengasuh";
  }

  if (rUpper === "ADMIN_KEUANGAN") {
    return "Admin Keuangan";
  }

  if (roleStr.includes(",")) {
    return roleStr
      .toUpperCase()
      .split(",")
      .map((r) => ROLE_LABEL[r.trim()] || r.trim())
      .join(" & ");
  }
  return ROLE_LABEL[rUpper] || roleStr;
}

/* ═══════════════════════════ Tipe ═══════════════════════════ */

interface SidebarUser {
  nama: string;
  role: string;
  email: string;
  foto_url?: string;
  originalRole?: string;
  originalNama?: string;
}

interface SidebarProps {
  user: SidebarUser;
}

interface SidebarContentProps {
  user: SidebarUser;
  items: NavItem[];
  activeHref: string | null;
  onNavigate: () => void;
  onLogout: () => void;
  /** Hanya diisi pada drawer mobile: menampilkan tombol tutup. */
  onClose?: () => void;
}

/* ═══════════════════════════ Isi sidebar ═══════════════════════════ */
/* Didefinisikan di luar komponen Sidebar agar tidak dibuat ulang (dan di-remount) pada setiap render. */

function SidebarContent({ user, items, activeHref, onNavigate, onLogout, onClose }: SidebarContentProps) {
  const roleUpper = (user?.role || "").toUpperCase();
  const originalRoleUpper = (user?.originalRole || "").toUpperCase();
  const isUserSwitched = Boolean(user?.originalRole && originalRoleUpper !== roleUpper);
  const isAdminRole = roleUpper.includes("ADMIN") || roleUpper.includes("MUDIR");

  const isWaliSantri =
    roleUpper === "WALI_SANTRI" ||
    roleUpper.includes("WALI_SANTRI") ||
    (user?.nama || "").toLowerCase().startsWith("wali dari");
  const isWaliRole = isWaliSantri;

  const [waliSppLocked, setWaliSppLocked] = useState<boolean>(false);
  const [switchRoles, setSwitchRoles] = useState<any[]>([]);
  const [canSwitch, setCanSwitch] = useState<boolean>(false);
  const [switching, setSwitching] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/auth/switch-role")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success) {
          setSwitchRoles(res.roles || []);
          setCanSwitch(Boolean(res.canSwitch));
        }
      })
      .catch(() => {});
  }, []);

  const executeSwitchRole = async (targetRole: string) => {
    if (!targetRole || targetRole.toUpperCase() === roleUpper) return;
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_role: targetRole }),
      });
      const data = await res.json();
      if (data.success && data.redirectTo) {
        window.location.href = data.redirectTo;
      } else {
        alert(data.error || "Gagal beralih peran");
        setSwitching(false);
      }
    } catch (err) {
      console.error("Gagal beralih peran:", err);
      alert("Terjadi kendala saat beralih peran");
      setSwitching(false);
    }
  };

  const handleRoleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    executeSwitchRole(e.target.value);
  };

  const handleSwitchBack = async () => {
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ switch_back: true }),
      });
      const data = await res.json();
      if (data.success && data.redirectTo) {
        window.location.href = data.redirectTo;
      } else {
        alert(data.error || "Gagal kembali ke peran utama");
        setSwitching(false);
      }
    } catch (err) {
      console.error("Gagal kembali ke peran utama:", err);
      setSwitching(false);
    }
  };

  useEffect(() => {
    if (!isWaliRole && !isWaliSantri) return;
    fetch("/api/wali/anak")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          const hasLockedChild = res.data.some((s: any) => {
            const spp = s.spp;
            const verifying = spp?.status === "menunggu_verifikasi";
            const unlockedManual = spp?.isUnlockedManual;
            return !s.lunas && !verifying && !unlockedManual;
          });
          setWaliSppLocked(hasLockedChild);
        }
      })
      .catch(() => {});
  }, [isWaliRole, isWaliSantri]);

  const displayName = isWaliRole
    ? (user?.nama || "User").replace(/^Wali dari\s+/i, "")
    : user?.nama || "User";
  const initial = (displayName || "U").charAt(0).toUpperCase();

  // Saring peran tujuan: Peran aktif saat ini TIDAK BOLEH muncul sebagai pilihan beralih!
  // Jika sedang beralih peran, tombol "Kembali ke [Peran Asli]" sudah ada di banner atas sehingga tidak diduplikasi di bawah.
  const availableTargetRoles = useMemo(() => {
    return switchRoles.filter((r) => {
      const rUpper = r.role.toUpperCase();
      if (rUpper === roleUpper) return false;
      if (isUserSwitched && rUpper === originalRoleUpper) return false;
      return true;
    });
  }, [switchRoles, roleUpper, isUserSwitched, originalRoleUpper]);

  return (
    <>
      {/* Logo */}
      <div
        className="sidebar-logo flex items-center justify-between gap-2.5 border-b bg-white pb-4 pl-[18px] pr-3.5"
        style={{
          paddingTop: "max(18px, env(safe-area-inset-top))",
          borderBottomColor: "var(--border)",
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="/logo.png" alt="Logo Al-Imam" width={44} height={44} className="h-11 w-11 shrink-0 object-contain" />
          <div className="min-w-0">
            <h1 className="m-0 text-base font-extrabold leading-tight tracking-tight text-[#550000]">SIKAP</h1>
            <p className="m-0 mt-0.5 truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Al-Imam Al-Islami
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 ${focusRing}`}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Role Switcher & Mode Akses (Platinum Standard Intra-User Switcher) */}
      {(canSwitch || isUserSwitched) && (
        <div className="border-b border-slate-200/80 bg-gradient-to-b from-slate-50/90 to-white px-3.5 py-3">
          {/* Switched Mode Banner (Saat user sedang beralih ke peran tambahannya) */}
          {isUserSwitched && (
            <div className="mb-2.5 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 p-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  Peran Tambahan Aktif
                </span>
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-black text-amber-800">
                  Peran Tambahan
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-700 truncate mb-2">
                Sebagai: <span className="font-extrabold text-[#550000]">{formatRoleDisplay(user.role, user?.email, user?.nama)}</span>
              </p>
              <button
                type="button"
                onClick={handleSwitchBack}
                disabled={switching}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 text-[11px] font-bold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw size={12} className={switching ? "animate-spin" : ""} />
                <span>Kembali ke {ROLE_LABEL[user.originalRole || "ADMIN_SUPER"] || "Peran Utama"}</span>
              </button>
            </div>
          )}

          {/* Quick Role Switcher */}
          {availableTargetRoles.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <ArrowLeftRight size={11} className="text-[#550000]" />
                  Beralih Peran
                </span>
                {switching && (
                  <span className="text-[9px] font-bold text-amber-600 animate-pulse">Memproses peralihan...</span>
                )}
              </div>

              {availableTargetRoles.length === 1 ? (
                /* Tombol Cepat 1-Klik untuk Pengguna Multi-Role (seperti Ust. Maulidin Bachtiar atau Ust. Rieza Eka Tomara) */
                <button
                  type="button"
                  onClick={() => executeSwitchRole(availableTargetRoles[0].role)}
                  disabled={switching}
                  className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-[#ddc192]/60 bg-gradient-to-r from-white via-[#fdfbf7] to-[#fbf7ee] hover:from-[#fdf8f0] hover:to-[#f7edd9] hover:border-[#550000]/40 text-slate-800 shadow-xs transition-all group active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-[#550000]/10 flex items-center justify-center shrink-0 group-hover:bg-[#550000] text-[#550000] group-hover:text-white transition-colors">
                      <ArrowLeftRight
                        size={13}
                        className={switching ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-300"}
                      />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                        Beralih ke:
                      </div>
                      <div className="text-[11px] font-extrabold text-[#550000] truncate">
                        {availableTargetRoles[0].label}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    size={14}
                    className="text-[#550000]/60 group-hover:text-[#550000] group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </button>
              ) : (
                /* Dropdown Pilihan untuk Pengguna dengan 3+ Peran */
                <div className="relative">
                  <select
                    value=""
                    onChange={handleRoleSelect}
                    disabled={switching}
                    aria-label="Pilih peran tujuan"
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-[11px] font-bold text-slate-800 shadow-xs transition-colors hover:border-[#550000]/40 focus:border-[#550000] focus:outline-none focus:ring-2 focus:ring-[#550000]/20 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    <option value="" disabled>
                      — Pilih Peran Tujuan ({availableTargetRoles.length} Pilihan) —
                    </option>
                    {availableTargetRoles.map((r) => (
                      <option key={r.role} value={r.role}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400">
                    <ChevronDown size={13} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigasi */}
      <nav className="sidebar-nav sidebar-scroll-menu overscroll-contain" aria-label="Menu utama">
        <div className="sidebar-section-title">Menu Utama</div>
        {items.map(({ href, label, icon: Icon }) => {
          const active = activeHref === href;
          const isLockedWaliMenu = waliSppLocked && (href === "/wali/rapor" || href === "/wali/akademik" || href === "/wali/tahfidz");
          const isSppMenu = href === "/wali/spp";

          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`sidebar-link ${active ? "active" : ""} ${focusRing} ${
                isLockedWaliMenu ? "text-rose-800 bg-rose-50/50 hover:bg-rose-100/50" : ""
              }`}
            >
              <Icon size={18} aria-hidden="true" className={isLockedWaliMenu ? "text-rose-600 shrink-0" : "shrink-0"} />
              <span className="flex-1 truncate">{label}</span>
              {isLockedWaliMenu && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                  <Lock size={10} /> Terkunci
                </span>
              )}
              {waliSppLocked && isSppMenu && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white animate-pulse">
                  Bayar SPP
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="mb-3 flex items-center gap-2.5">
          {user?.foto_url ? (
            <img
              src={user.foto_url}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full border-[1.5px] border-[#ebdcc3] object-cover shadow-sm"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ebdcc3] bg-[#fdf5f5] text-sm font-extrabold text-[#550000]"
            >
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-[#550000]" title={displayName}>
              {displayName}
            </p>
            <p
              className={`truncate text-[11px] ${
                isAdminRole ? "font-bold text-[#550000]" : "font-medium text-slate-500"
              }`}
            >
              {formatRoleDisplay(user?.role || "", user?.email, user?.nama)}
            </p>
            {isUserSwitched && (
              <span className="inline-block mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-black bg-amber-100 text-amber-800">
                Mode Beralih (Asli: {ROLE_LABEL[user.originalRole || "ADMIN_SUPER"] || user.originalRole})
              </span>
            )}
          </div>
        </div>

        {!isWaliSantri && (
          <button
            type="button"
            onClick={() => {
              onNavigate();
              window.dispatchEvent(new CustomEvent("open-teacher-mapel-modal"));
            }}
            className={`btn btn-ghost btn-sm mb-1.5 w-full cursor-pointer justify-center border-[#ebdcc3] bg-white py-[7px] text-[11px] font-bold text-[#380000] transition-colors hover:bg-[#fdf5f5] ${focusRing}`}
          >
            <BookOpen size={13} className="mr-1" aria-hidden="true" />
            Atur Profil &amp; Mapel
          </button>
        )}

        <div className="flex w-full gap-1.5">
          <Link
            href="/profile"
            onClick={onNavigate}
            className={`btn btn-ghost btn-sm flex-1 justify-center border-[#ebdcc3] bg-[#fcfaf8] py-[7px] text-[11px] text-slate-500 ${focusRing}`}
          >
            <Settings size={13} aria-hidden="true" />
            Profil
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className={`btn btn-ghost btn-sm flex-1 cursor-pointer justify-center border-[#ebdcc3] bg-[#fdf5f5] py-[7px] text-[11px] text-[#550000] ${focusRing}`}
          >
            <LogOut size={13} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════ Sidebar ═══════════════════════════ */

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // Menu yang boleh dilihat pengguna
  const visibleNav = useMemo(() => {
    const userRoles = (user?.role || "")
      .toLowerCase()
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
    const userName = (user?.nama || "").toLowerCase();
    const isWaliByName = WALI_KELAS_BY_NAME.some((n) => userName.includes(n));
    const hasRole = (list: string[]) => userRoles.some((r) => list.includes(r));

    const canSeeRestricted = () => {
      const isSuper = hasRole(["admin_super", "mudir", "kepala_sekolah", "admin_rapor"]);
      const isKurikulum =
        hasRole(["kadiv_kurikulum", "kepala_kurikulum"]) || KURIKULUM_BY_NAME.some((n) => userName.includes(n));
      const isWali = userRoles.includes("wali_kelas") || isWaliByName;
      return isSuper || isKurikulum || isWali;
    };

    return NAV.filter((item) => {
      if (item.restricted) return canSeeRestricted();
      return hasRole(item.roles) || (item.roles.includes("wali_kelas") && isWaliByName);
    });
  }, [user?.role, user?.nama]);

  // Satu menu aktif saja: kecocokan terpanjang (mis. /halaqoh/monitoring tidak ikut menyalakan /halaqoh)
  const activeHref = useMemo(() => {
    let best: string | null = null;
    for (const { href } of visibleNav) {
      const match = (href === "/dashboard" || href === "/wali") ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      if (match && (best === null || href.length > best.length)) best = href;
    }
    return best;
  }, [pathname, visibleNav]);

  // Tutup drawer saat pindah halaman
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Drawer mobile: kunci scroll latar + tutup dengan Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      router.push("/login");
      router.refresh();
    }
  }, [router]);

  const contentProps = { user, items: visibleNav, activeHref, onLogout: handleLogout };

  return (
    <>
      {/* Header mobile (ditampilkan lewat CSS di layar ≤ 768px) */}
      <div
        className="mobile-header no-print print:hidden fixed inset-x-0 top-0 z-50 h-14 items-center justify-between bg-[#550000] px-4 shadow-[0_2px_12px_rgba(85,0,0,0.25)]"
        style={{ display: "none", borderBottom: "1px solid rgba(221, 193, 146, 0.2)" }}
      >
        <span className="text-base font-extrabold tracking-tight text-white">SIKAP</span>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileOpen}
          aria-controls="sidebar-drawer"
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      {/* Sidebar desktop */}
      <aside className="app-sidebar no-print print:hidden overscroll-contain">
        <SidebarContent {...contentProps} onNavigate={() => undefined} />
      </aside>

      {/* Overlay + drawer mobile */}
      {mobileOpen && (
        <>
          <div
            className="no-print print:hidden fixed inset-0 z-[1000] bg-slate-900/65 backdrop-blur-[6px]"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <aside
            id="sidebar-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="app-sidebar no-print print:hidden"
            // Inline agar menimpa gaya .app-sidebar versi desktop
            style={{
              position: "fixed",
              top: 0,
              bottom: 0,
              left: 0,
              height: "100dvh",
              transform: "translateX(0)",
              zIndex: 1001,
              width: 290,
              maxWidth: "86vw",
              background: "#ffffff",
              boxShadow: "10px 0 40px rgba(0,0,0,0.35)",
              display: "flex",
              flexDirection: "column",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
          >
            <SidebarContent {...contentProps} onNavigate={closeMobile} onClose={closeMobile} />
          </aside>
        </>
      )}

      <style>{`
        @media screen and (max-width: 768px) {
          .mobile-header { display: flex !important; }
        }
        @media print {
          .mobile-header,
          .app-sidebar,
          nav,
          header,
          aside {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            height: 0 !important;
            width: 0 !important;
            position: absolute !important;
            top: -9999px !important;
            left: -9999px !important;
          }
        }
      `}</style>
    </>
  );
}