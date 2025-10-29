import Home from "../components/Home";
import { usePrescriptions } from "../hooks/usePrescriptions";

export default function HomeRoute() {
  const { prescriptions, isLoading } = usePrescriptions();

  if (isLoading) {
    return (
      <div className="screen">
        <div style={{ padding: "20px", textAlign: "center" }}>
          <div>Memuat data...</div>
        </div>
      </div>
    );
  }

  return <Home prescriptionCount={prescriptions.length} />;
}
