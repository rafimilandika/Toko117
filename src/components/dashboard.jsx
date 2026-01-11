import { useState, useEffect } from "react";
import { loadData, deleteData } from "../utils/storage";
import { exportBackup } from "../utils/exportData";
import { importBackup } from "../utils/importData";
import { getPhotosByBarang, deletePhotosByBarang } from "../utils/db";

export default function Dashboard({ setPage, setSelected }) {
  const { barang = [] } = loadData() || {};
  const [keyword, setKeyword] = useState("");
  const [photosMap, setPhotosMap] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSrc, setModalSrc] = useState("");
  const [modalAlt, setModalAlt] = useState("");
  const [showTop, setShowTop] = useState(false);

  const searched = barang
    .filter((p) =>
      (p.nama || "").toLowerCase().includes((keyword || "").toLowerCase())
    )
    .sort((a, b) =>
      (a.nama || "").toLowerCase().localeCompare((b.nama || "").toLowerCase())
    );

  useEffect(() => {
    // lock scroll while modal is open
    if (modalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 200);
    window.addEventListener("scroll", onScroll, { passive: true });
    // set initial state
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const map = {};
      for (const p of barang) {
        try {
          const imgs = await getPhotosByBarang(p.id);
          if (!mounted) return;
          if (imgs && imgs.length > 0) map[p.id] = imgs[0].image;
        } catch (err) {
          // ignore per-item errors
        }
      }
      if (mounted) setPhotosMap(map);
    };
    load();
    return () => (mounted = false);
  }, [barang]);

  const hapusData = async (id) => {
    if (!confirm("Hapus foto ini?")) return;
    // first delete photos in IndexedDB, then remove entry from storage
    try {
      await deletePhotosByBarang(id);
    } catch (err) {
      console.error("failed to delete photos:", err);
    }
    await deleteData(id);
    // remove from local photos map to trigger re-render
    setPhotosMap((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };
  return (
    <>
      <div className="container">
        <button className="btn btn-primary" onClick={exportBackup}>
          📦 Export Data
        </button>

        <input
          type="file"
          accept=".zip"
          style={{ display: "none" }}
          id="importBackup"
          onChange={(e) => importBackup(e.target.files[0])}
        />

        <button
          className="btn btn-warning"
          onClick={() => document.getElementById("importBackup").click()}
        >
          ♻️ Import Backup
        </button>

        <button
          className="btn btn-add"
          onClick={() => {
            setPage("form");
          }}
        >
          + Tambah Barang
        </button>
        <input
          placeholder="Cari nama barang..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />

        {searched.length === 0 ? (
          <p className="no-data">Tidak ada data barang.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Nama Barang</th>
                <th>Harga</th>
                <th>Stok</th>
              </tr>
            </thead>
            <tbody>
              {searched.map((p) => (
                <tr key={p.id}>
                  <td>
                    {(photosMap[p.id] || p.image) && (
                      <img
                        src={photosMap[p.id] || p.image}
                        alt="Foto Barang"
                        style={{ width: 50, height: 50, cursor: "pointer" }}
                        onClick={() => {
                          setModalSrc(photosMap[p.id] || p.image);
                          setModalAlt(p.nama || "");
                          setModalOpen(true);
                        }}
                      />
                    )}
                  </td>
                  <td>{p.nama}</td>
                  <td>{p.harga}</td>
                  <td>
                    <button
                      className="btn btn-add"
                      onClick={() => {
                        setSelected(p);
                        setPage("form");
                      }}
                    >
                      edit
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => hapusData(p.id)}
                    >
                      🗑️ Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showTop && (
        <button
          aria-label="Back to top"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "auto" })}
        >
          ↑
        </button>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.85)",
            zIndex: 9999,
          }}
          onClick={() => setModalOpen(false)}
        >
          <button
            aria-label="close"
            onClick={(e) => {
              e.stopPropagation();
              setModalOpen(false);
            }}
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              background: "transparent",
              border: "none",
              color: "#fff",
              fontSize: 32,
              cursor: "pointer",
            }}
          >
            ×
          </button>

          <img
            src={modalSrc}
            alt={modalAlt}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
            }}
          />
        </div>
      )}
    </>
  );
}
