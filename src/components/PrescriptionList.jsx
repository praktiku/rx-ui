import React, { useState } from "react";
import { getPrescriptionStatus } from "../lib/utils";
import { SyncStatusDropdown } from "./SyncStatusDropdown";

export default function PrescriptionList({
  prescriptions,
  onSelect,
  onAdd,
  onDelete,
  onLogout,
}) {
  const [hoveredId, setHoveredId] = useState(null);

  const handleDelete = (e, id) => {
    e.stopPropagation(); // Prevent triggering onSelect
    if (window.confirm("Apakah Anda yakin ingin menghapus resep ini?")) {
      onDelete(id);
    }
  };

  return (
    <div className="screen">
      <div className="topbar">
        <button
          className="icon-btn"
          onClick={onLogout}
          aria-label="Keluar"
          title="Keluar"
        >
          🚪
        </button>
        <div className="topbar-title">Daftar Resep</div>
        <SyncStatusDropdown />
      </div>

      <div style={{ padding: "12px" }}>
        {prescriptions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">Belum ada resep</div>
            <div className="empty-text">
              Klik tombol + untuk menambah resep baru
            </div>
          </div>
        ) : (
          prescriptions.map((prescription) => {
            const status = getPrescriptionStatus(prescription);
            return (
              <div
                key={prescription.id}
                className="card prescription-card"
                onClick={() => onSelect(prescription.id)}
                onMouseEnter={() => setHoveredId(prescription.id)}
                onMouseLeave={() => setHoveredId(null)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(prescription.id);
                  }
                }}
                aria-label={`Lihat resep ${prescription.patient_name}`}
              >
                <div className="prescription-card-content">
                  <div className="prescription-card-info">
                    <div className="label">{prescription.patient_name}</div>
                    <div className="muted small" style={{ marginTop: "4px" }}>
                      {prescription.doctor_name}
                    </div>
                    <div className="muted small">{prescription.date}</div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      className={`badge ${
                        status === "active" ? "badge-success" : "badge-danger"
                      }`}
                    >
                      {status === "active" ? "Aktif" : "Kedaluwarsa"}
                    </span>
                    {hoveredId === prescription.id && (
                      <button
                        className="btn-delete-hover"
                        onClick={(e) => handleDelete(e, prescription.id)}
                        aria-label="Hapus resep"
                        title="Hapus resep"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Action Button */}
      <button
        className="fab"
        onClick={onAdd}
        aria-label="Tambah resep baru"
        title="Tambah resep baru"
      >
        +
      </button>
    </div>
  );
}
