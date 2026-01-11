import { useState } from "react";
import Dashboard from "./components/dashboard";
import FormBarang from "./components/formBarang";

function App() {
  const [page, setPage] = useState("dashboard");
  const [selected, setSelected] = useState(null);

  return (
    <>
      {page === "dashboard" && (
        <Dashboard setPage={setPage} setSelected={setSelected} />
      )}
      {page === "form" && <FormBarang setPage={setPage} selected={selected} />}
    </>
  );
}

export default App;
