import { useParams, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import PrescriptionDetail from "../components/PrescriptionDetail";
import { usePrescriptions } from "../hooks/usePrescriptions";
import { formatDate, generateId } from "../lib/utils";

export default function DetailRoute() {
  const { id } = useParams({ strict: false });
  const navigate = useNavigate();
  const { prescriptions, updatePrescription } = usePrescriptions();
  const [draftPrescription, setDraftPrescription] = useState(null);

  const isNew = id === "new";

  useEffect(() => {
    if (isNew) {
      const newId = generateId("rx", prescriptions.length + 1);
      const today = new Date();

      const newPrescription = {
        id: newId,
        patient_name: "Nama Pasien",
        gender: "Laki-laki",
        age: "0 Tahun",
        doctor_name: "dr. Nama Dokter",
        sip_number: "000/0000/DPMPTSP/SIP/I/2024",
        date: formatDate(today),
        validity: "1 kali pemakaian sampai tanggal ...",
        medications: [
          {
            id: `med-${Date.now()}`,
            name: "Nama Obat",
            qty: "0 Tablet x1",
            dose: "0 tablet",
            instr: "Instruksi penggunaan",
            note: "Catatan tambahan",
          },
        ],
      };
      setDraftPrescription(newPrescription);
    }
  }, [isNew, prescriptions.length]);

  const prescription =
    draftPrescription || prescriptions.find((p) => p.id === id);

  const handleUpdate = async (updatedPrescription) => {
    await updatePrescription(updatedPrescription);
    navigate({ to: "/" });
  };

  const handleBack = () => {
    navigate({ to: "/" });
  };

  if (!prescription) {
    return (
      <div className="screen">
        <div style={{ padding: "20px", textAlign: "center" }}>
          <div>Resep tidak ditemukan</div>
          <button
            className="btn btn-primary"
            onClick={handleBack}
            style={{ marginTop: "16px" }}
          >
            Kembali ke Daftar
          </button>
        </div>
      </div>
    );
  }

  return (
    <PrescriptionDetail
      prescription={prescription}
      onBack={handleBack}
      onUpdate={handleUpdate}
      isNew={isNew}
    />
  );
}
