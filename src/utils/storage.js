const KEY = "LAUNDRY_VITE_APP";

export function loadData() {
  return (
    JSON.parse(localStorage.getItem(KEY)) || {
      barang: [],
      fotos: [],
    }
  );
}

export function deleteData(id) {
  const data = loadData() || { barang: [] };
  data.barang = (data.barang || []).filter((b) => b.id !== id);
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}
