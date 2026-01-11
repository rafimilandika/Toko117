import * as XLSX from "xlsx";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { loadData } from "./storage";
import { getPhotosByBarang } from "./db";

function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(",");
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new Blob([u8arr], { type: mime });
}

export async function exportBackup() {
  const data = loadData();

  /* =======================
     1. EXCEL BARANG
  ======================== */
  const barangExcel = data.barang.map((p) => ({
    ID: p.id,
    Nama: p.nama,
    Harga: p.harga,
  }));

  const worksheet = XLSX.utils.json_to_sheet(barangExcel);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "barang");

  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array",
  });

  /* =======================
     2. ZIP FOTO
  ======================== */
  const zip = new JSZip();
  zip.file("barang.xlsx", excelBuffer);

  const fotoFolder = zip.folder("foto");

  // Gather photos from IndexedDB for each barang and add to zip
  for (const p of data.barang) {
    try {
      const fotos = await getPhotosByBarang(p.id);
      if (!fotos || fotos.length === 0) continue;

      const folderNama = `${p.nama}_${p.id.slice(0, 5)}`;
      const folder = fotoFolder.folder(folderNama);

      fotos.forEach((f, idx) => {
        // f.image is expected to be a data URL (data:image/...;base64,...)
        const blob = dataURLtoBlob(f.image);
        folder.file(`foto_${idx + 1}.jpg`, blob);
      });
    } catch (err) {
      // ignore a single item's photos failing to export
      console.warn(`Failed to read photos for ${p.id}:`, err);
    }
  }

  const content = await zip.generateAsync({ type: "blob" });

  const tanggal = new Date().toISOString().slice(0, 10);
  saveAs(content, `backup-toko-${tanggal}.zip`);
}
