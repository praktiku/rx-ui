import { useNavigate } from "@tanstack/react-router";
import PrescriptionList from "../components/PrescriptionList";
import { usePrescriptions } from "../hooks/usePrescriptions";
import { signOut } from "../lib/auth";

export default function ListRoute() {
  const navigate = useNavigate();
  const { prescriptions, isLoading, deletePrescription } = usePrescriptions();

  const handleSelect = (id) => {
    navigate({ to: `/prescription/${id}` });
  };

  const handleAdd = () => {
    navigate({ to: "/prescription/new" });
  };

  const handleLogout = async () => {
    if (window.confirm("Apakah Anda yakin ingin keluar?")) {
      await signOut();
      window.location.reload(); // Reload to trigger auth check
    }
  };

  if (isLoading) {
    return (
      <div className="screen">
        <div style={{ padding: "20px", textAlign: "center" }}>
          <div>Memuat data...</div>
        </div>
      </div>
    );
  }

  return (
    <PrescriptionList
      prescriptions={prescriptions}
      onSelect={handleSelect}
      onAdd={handleAdd}
      onDelete={deletePrescription}
      onLogout={handleLogout}
    />
  );
}
