import React, { useState, useEffect } from "react";
import { generateSIPNumber, getPrescriptionStatus } from "../lib/utils";

export default function PrescriptionDetail({
  prescription,
  onBack,
  onUpdate,
  isNew,
}) {
  const [isEditing, setIsEditing] = useState(isNew || false);
  const [editedData, setEditedData] = useState(prescription);
  const [selectedLicenseType, setSelectedLicenseType] = useState("random");

  useEffect(() => {
    setEditedData(prescription);
    if (isNew) {
      setIsEditing(true);
    }
  }, [prescription, isNew]);

  const handleSave = () => {
    onUpdate(editedData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedData(prescription);
    setIsEditing(false);
  };

  const handleMedChange = (index, field, value) => {
    const newMeds = [...editedData.medications];
    newMeds[index] = { ...newMeds[index], [field]: value };
    setEditedData({ ...editedData, medications: newMeds });
  };

  const handleFieldChange = (field, value) => {
    setEditedData({ ...editedData, [field]: value });
  };

  const handleGenerateSIP = () => {
    const newSIP = generateSIPNumber(selectedLicenseType);
    setEditedData({ ...editedData, sip_number: newSIP });
  };

  const handleAddMedication = () => {
    const newMed = {
      id: `med-${Date.now()}`,
      name: "",
      qty: "",
      dose: "",
      instr: "",
      note: "",
    };
    setEditedData({
      ...editedData,
      medications: [...editedData.medications, newMed],
    });
  };

  const handleRemoveMedication = (index) => {
    const newMeds = editedData.medications.filter((_, i) => i !== index);
    setEditedData({ ...editedData, medications: newMeds });
  };

  // Calculate dynamic status based on validity date
  const currentStatus = getPrescriptionStatus(editedData);

  // Calculate validity date (1 week after prescription date)
  const getValidityDate = (dateString) => {
    try {
      // Parse date in format DD/MM/YYYY
      const parts = dateString.split("/");
      if (parts.length === 3) {
        const date = new Date(parts[2], parts[1] - 1, parts[0]);
        date.setDate(date.getDate() + 7); // Add 7 days
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      }
    } catch (error) {
      console.error("Error calculating validity date:", error);
    }
    return "";
  };

  const validityDate = getValidityDate(editedData.date);

  return (
    <div className="screen">
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Kembali">
          ←
        </button>
        <div className="topbar-title">Detail Resep</div>
        <div style={{ width: "32px" }} />
      </div>

      <div className="card">
        <div className="prescription-header">
          <div className="brand-alodokter">ALODOKTER</div>
          <div className="rx-symbol">Rx</div>
        </div>

        <div className="status-row">
          <div className="status-label">Status Resep</div>
          <span
            className={`status-badge ${
              currentStatus === "active" ? "status-active" : "status-expired"
            }`}
          >
            {currentStatus === "active" ? "Aktif" : "Kedaluwarsa"}
          </span>
        </div>

        <div className="divider" />

        <div className="doctor-info-section">
          <div className="doctor-info-row">
            <div className="info-label">Nama Dokter</div>
            {isEditing ? (
              <input
                type="text"
                className="form-input"
                value={editedData.doctor_name}
                onChange={(e) =>
                  handleFieldChange("doctor_name", e.target.value)
                }
              />
            ) : (
              <div className="info-value">{editedData.doctor_name}</div>
            )}
          </div>
          <div className="doctor-info-row">
            <div className="info-label">Nomor SIP</div>
            {isEditing ? (
              <div style={{ flex: 1 }}>
                <div
                  style={{ display: "flex", gap: "8px", marginBottom: "4px" }}
                >
                  <select
                    className="form-input"
                    value={selectedLicenseType}
                    onChange={(e) => setSelectedLicenseType(e.target.value)}
                    style={{ flex: "1" }}
                  >
                    <option value="random">Acak (Random)</option>
                    <option value="SIP">SIP - Dokter Umum</option>
                    <option value="SIPD">SIPD - Dokter Umum</option>
                    <option value="SIPDSp">SIPDSp - Dokter Spesialis</option>
                    <option value="SIPPDSG">
                      SIPPDSG - Dokter Gigi Spesialis
                    </option>
                  </select>
                  <button
                    type="button"
                    className="btn-generate"
                    onClick={handleGenerateSIP}
                    title="Generate nomor SIP otomatis"
                  >
                    🔄
                  </button>
                </div>
                <input
                  type="text"
                  className="form-input"
                  value={editedData.sip_number}
                  onChange={(e) =>
                    handleFieldChange("sip_number", e.target.value)
                  }
                  placeholder="Nomor SIP"
                />
              </div>
            ) : (
              <div className="info-value">{editedData.sip_number}</div>
            )}
          </div>
        </div>

        <div className="divider" />

        <div className="rx-date-row">
          <div className="rx-symbol-large">R/</div>
          {isEditing ? (
            <input
              type="text"
              className="form-input"
              value={editedData.date}
              onChange={(e) => handleFieldChange("date", e.target.value)}
              style={{ width: "120px" }}
            />
          ) : (
            <div className="prescription-date">{editedData.date}</div>
          )}
        </div>

        <div className="medication-list">
          {editedData.medications.map((m, i) => (
            <div className="medication-item" key={m.id}>
              {isEditing ? (
                <div className="med-edit-container">
                  <div style={{ flex: 1 }}>
                    <input
                      type="text"
                      className="form-input"
                      value={m.name}
                      onChange={(e) =>
                        handleMedChange(i, "name", e.target.value)
                      }
                      placeholder="Nama obat"
                    />
                    <input
                      type="text"
                      className="form-input small"
                      value={m.qty}
                      onChange={(e) =>
                        handleMedChange(i, "qty", e.target.value)
                      }
                      placeholder="Jumlah"
                    />
                    <input
                      type="text"
                      className="form-input small"
                      value={m.dose}
                      onChange={(e) =>
                        handleMedChange(i, "dose", e.target.value)
                      }
                      placeholder="Dosis"
                    />
                    <input
                      type="text"
                      className="form-input small"
                      value={m.instr}
                      onChange={(e) =>
                        handleMedChange(i, "instr", e.target.value)
                      }
                      placeholder="Instruksi"
                    />
                    <input
                      type="text"
                      className="form-input small"
                      value={m.note}
                      onChange={(e) =>
                        handleMedChange(i, "note", e.target.value)
                      }
                      placeholder="Catatan"
                    />
                  </div>
                  {editedData.medications.length > 1 && (
                    <button
                      className="btn-remove"
                      onClick={() => handleRemoveMedication(i)}
                      aria-label="Hapus obat"
                      title="Hapus obat"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="medication-name">{m.name}</div>
                  <div className="medication-qty">{m.qty}</div>
                  <div className="medication-dose">{m.dose}</div>
                  <div className="medication-instruction">{m.instr}</div>
                  {currentStatus === "expired" && (
                    <div className="medication-expired">
                      Resep sudah tidak berlaku
                    </div>
                  )}
                </>
              )}
            </div>
          ))}

          {isEditing && (
            <button
              className="btn-add-med"
              onClick={handleAddMedication}
              aria-label="Tambah obat"
            >
              + Tambah Obat
            </button>
          )}
        </div>

        <div className="divider" />

        <div className="patient-info-grid">
          <div className="patient-info-item">
            <div className="patient-label">Nama pasien</div>
            {isEditing ? (
              <input
                type="text"
                className="form-input"
                value={editedData.patient_name}
                onChange={(e) =>
                  handleFieldChange("patient_name", e.target.value)
                }
              />
            ) : (
              <div className="patient-value">{editedData.patient_name}</div>
            )}
          </div>
          <div className="patient-info-item">
            <div className="patient-label">Jenis kelamin</div>
            {isEditing ? (
              <select
                className="form-input"
                value={editedData.gender}
                onChange={(e) => handleFieldChange("gender", e.target.value)}
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            ) : (
              <div className="patient-value">{editedData.gender}</div>
            )}
          </div>
          <div className="patient-info-item">
            <div className="patient-label">Usia</div>
            {isEditing ? (
              <input
                type="text"
                className="form-input"
                value={editedData.age}
                onChange={(e) => handleFieldChange("age", e.target.value)}
              />
            ) : (
              <div className="patient-value">{editedData.age}</div>
            )}
          </div>
        </div>

        <div className="divider" />

        <div className="validity-text">
          Berlaku 1 kali pemakaian sampai tanggal {validityDate}
        </div>

        <div className="divider" />

        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          {isEditing ? (
            <>
              <button className="btn btn-primary" onClick={handleSave}>
                Simpan
              </button>
              <button className="btn btn-secondary" onClick={handleCancel}>
                Batal
              </button>
            </>
          ) : (
            <button
              className="btn btn-primary"
              onClick={() => setIsEditing(true)}
            >
              Edit Resep
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
