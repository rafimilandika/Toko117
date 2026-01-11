import JSZip from "jszip";
import * as XLSX from "xlsx";
import { saveData } from "./storage";

function blobToBase64(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

export async function importBackup(file) {
  if (!file) return;

  if (!confirm("Import akan MENIMPA data lama. Lanjutkan?")) return;

  const zip = await JSZip.loadAsync(file);

  /* =======================
     1. BACA EXCEL
  ======================== */
  const excelFile = zip.file("barang.xlsx");
  if (!excelFile) {
    alert("File backup tidak valid (barang.xlsx tidak ditemukan)");
    return;
  }

  const excelBuffer = await excelFile.async("arraybuffer");
  const workbook = XLSX.read(excelBuffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet);

  const barang = rows.map((r) => ({
    id: r.ID,
    nama: r.Nama,
    harga: r.Harga,
  }));

  /* =======================
     2. BACA FOTO
  ======================== */
  const fotos = [];

  for (const p of barang) {
    const folderPrefix = `foto/${p.nama}_${p.id.slice(0, 5)}/`;

    for (const filename in zip.files) {
      if (filename.startsWith(folderPrefix)) {
        const blob = await zip.files[filename].async("blob");
        const base64 = await blobToBase64(blob);

        fotos.push({
          id: crypto.randomUUID(),
          barangId: p.id,
          image: base64,
          createdAt: Date.now(),
        });
      }
    }
  }

  /* =======================
     3. SIMPAN KE STORAGE
  ======================== */
  saveData({ barang, fotos });

  alert("Import berhasil 🎉");
  window.location.reload();
}
