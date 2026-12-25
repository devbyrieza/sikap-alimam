import { calculateHalaman } from "@/lib/quran-madinah";

export function mergeUjianTahfidzSegments<T extends Record<string, any>>(rows: T[]): T[] {
  if (!Array.isArray(rows) || rows.length === 0) return rows;

  const groups = new Map<string, T[]>();
  const orderedKeys: string[] = [];

  rows.forEach((row, idx) => {
    const startNomor = Number(row.surah_nomor || 0);
    const endNomor = Number(row.surah_selesai_nomor || startNomor || 0);
    const startNama = String(row.surah_nama || "").trim().toLowerCase();
    const endNama = String(row.surah_selesai_nama || "").trim().toLowerCase();
    const isItqon = row.jenis_ujian === "ujian_itqon";
    const isMultiSurah = isItqon || (startNomor && endNomor && endNomor !== startNomor) || (endNama && endNama !== startNama);
    const tanggalKey = row.tanggal ? new Date(row.tanggal).toISOString().slice(0, 10) : "";
    const key = isMultiSurah
      ? `single:${String(row.id ?? idx)}`
      : [
          row.jenis_ujian || "",
          tanggalKey,
          row.pegawai_id || "",
          row.santri_id || "",
        ].join("|");
    if (!groups.has(key)) {
      groups.set(key, []);
      orderedKeys.push(key);
    }
    groups.get(key)!.push(row);
  });

  const result: T[] = [];
  for (const key of orderedKeys) {
    const group = groups.get(key)!;
    if (group.length === 1) {
      result.push(group[0]);
      continue;
    }

    const sorted = [...group].sort((a, b) => {
      const sa = Number(a.surah_nomor || 999);
      const sb = Number(b.surah_nomor || 999);
      if (sa !== sb) return sa - sb;
      const aa = Number(a.ayat_dari || 0);
      const ab = Number(b.ayat_dari || 0);
      if (aa !== ab) return aa - ab;
      return String(a.id || "").localeCompare(String(b.id || ""));
    });

    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const startNomor = Number(first.surah_nomor || 0);
    const endNomor = Number(last.surah_selesai_nomor || last.surah_nomor || 0);
    const startAyat = first.ayat_dari !== null && first.ayat_dari !== undefined ? Number(first.ayat_dari) : null;
    const endAyat = last.ayat_ke !== null && last.ayat_ke !== undefined ? Number(last.ayat_ke) : null;

    let pages: number | null = null;
    if (startNomor && endNomor && startAyat && endAyat) {
      const rentangBersambung = sorted.every((item) => item.rentang_bersambung !== false);
      const calc = calculateHalaman(startNomor, startAyat, endAyat, endNomor, rentangBersambung);
      if (calc > 0) pages = Math.round(calc * 10) / 10;
    }
    if (!pages) {
      const sum = sorted.reduce((acc, item) => acc + (Number(item.jumlah_halaman) || 0), 0);
      if (sum > 0) pages = Math.round(sum * 10) / 10;
    }

    const avg = (field: string) => {
      const values = sorted
        .map((item) => Number(item[field]))
        .filter((value) => Number.isFinite(value));
      if (!values.length) return first[field];
      return Math.round(values.reduce((acc, value) => acc + value, 0) / values.length);
    };

    const catatan = Array.from(
      new Set(sorted.map((item) => String(item.catatan || "").trim()).filter(Boolean))
    ).join("; ");

    const merged: any = {
      ...first,
      id: `merged-${sorted.map((item) => String(item.id || "")).join("-")}`,
      surah_nomor: first.surah_nomor ?? null,
      surah_nama: first.surah_nama ?? null,
      surah_selesai_nomor: last.surah_selesai_nomor || last.surah_nomor || null,
      surah_selesai_nama: last.surah_selesai_nama || last.surah_nama || null,
      ayat_dari: first.ayat_dari ?? null,
      ayat_ke: last.ayat_ke ?? null,
      rentang_bersambung: sorted.every((item) => item.rentang_bersambung !== false),
      ayat_sampai_surah_awal: first.ayat_ke ?? null,
      ayat_dari_surah_akhir: last.ayat_dari ?? null,
      jumlah_halaman: pages ?? first.jumlah_halaman ?? null,
      nilai_bacaan: avg("nilai_bacaan"),
      nilai_kelancaran: avg("nilai_kelancaran"),
      nilai_sikap: avg("nilai_sikap"),
      nilai_akhir: avg("nilai_akhir"),
      is_lulus: sorted.every((item) => Boolean(item.is_lulus)),
      catatan: catatan || first.catatan || null,
      juz: last.juz || first.juz || null,
      tanggal: first.tanggal,
      created_at: first.created_at,
    };

    result.push(merged as T);
  }

  return result;
}
