import { useState, useRef, useEffect } from "react";
import { loadData, saveData } from "../utils/storage";
import {
  savePhoto,
  getPhotosByBarang,
  deletePhotosByBarang,
} from "../utils/db";

export default function FormBarang({ setPage, selected }) {
  const fileRef = useRef(null);

  const [foto, setFoto] = useState([]);

  const data = loadData() || {};
  data.barang = data.barang || [];
  const [form, setForm] = useState({
    nama: "",
    harga: "",
  });

  useEffect(() => {
    if (!selected) return;
    setForm(selected);
    let mounted = true;
    (async () => {
      try {
        const imgs = await getPhotosByBarang(selected.id);
        if (mounted) setFoto(imgs || []);
      } catch (err) {
        if (mounted) setFoto([]);
      }
    })();
    return () => (mounted = false);
  }, [selected]);

  const ambilFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const photoObj = { id: crypto.randomUUID(), image: reader.result };
      // Replace existing preview with the newly taken/selected photo
      setFoto([photoObj]);
      setForm((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };
  const simpan = async () => {
    if (selected && selected.id) {
      // edit mode: update existing item
      const id = selected.id;
      const updatedItem = { ...form, id };
      const idx = data.barang.findIndex((b) => b.id === id);
      if (idx >= 0) data.barang[idx] = updatedItem;
      else data.barang.push(updatedItem);

      // If there are any new photos (no `idBarang`), replace existing photos
      const hasNew = foto.some((p) => !p.idBarang);
      if (hasNew) {
        await deletePhotosByBarang(id);
        for (const p of foto) {
          const photoToSave = {
            id: crypto.randomUUID(),
            image: p.image,
            idBarang: id,
          };
          await savePhoto(photoToSave);
        }
      } else {
        // save only new photos (those not already linked to this item)
        for (const p of foto) {
          if (p.idBarang === id) continue; // already saved
          const photoToSave = {
            id: crypto.randomUUID(),
            image: p.image,
            idBarang: id,
          };
          await savePhoto(photoToSave);
        }
      }
    } else {
      // create mode: add new item and save all photos
      const id = crypto.randomUUID();
      const newItem = { ...form, id };
      data.barang.push(newItem);

      for (const p of foto) {
        const photoToSave = {
          id: crypto.randomUUID(),
          image: p.image,
          idBarang: id,
        };
        await savePhoto(photoToSave);
      }
    }

    if (fileRef.current) fileRef.current.value = null;
    setFoto([]);

    saveData(data);
    setPage("dashboard");
  };
  return (
    <>
      <div className="container">
        <button
          className="btn"
          onClick={() => {
            if (confirm("Data belum disimpan. Kembali?")) {
              setPage("dashboard");
            }
          }}
        >
          ← Kembali
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: "none" }}
          onChange={ambilFoto}
        />

        <button
          className="btn btn-primary"
          onClick={() => fileRef.current.click()}
        >
          📸 Ambil Foto
        </button>
        <div className="imagePreview">
          {foto.map((p) => (
            <img
              key={p.id}
              src={p.image}
              alt="Preview"
              style={{ width: 300 }}
            />
          ))}
        </div>
        <input
          placeholder="Nama"
          value={form.nama}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
        />
        <input
          placeholder="Harga"
          type="number"
          value={form.harga}
          onChange={(e) => setForm({ ...form, harga: e.target.value })}
        />
        <button className="btn btn-primary" onClick={simpan}>
          Simpan
        </button>
      </div>
    </>
  );
}
