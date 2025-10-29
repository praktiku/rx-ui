import React, { useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { useNavigate } from "@tanstack/react-router";

export default function Home({ prescriptionCount }) {
  const navigate = useNavigate();
  const [activeCard, setActiveCard] = useState(null);

  const menuItems = [
    {
      id: "prescriptions",
      title: "Resep Saya",
      icon: "📋",
      description: "Lihat dan kelola resep",
      color: "#2b63ff",
      count: prescriptionCount,
      action: () => navigate({ to: "/prescriptions" }),
    },
    {
      id: "new",
      title: "Resep Baru",
      icon: "➕",
      description: "Buat resep baru",
      color: "#10b981",
      action: () => navigate({ to: "/prescription/new" }),
    },
    {
      id: "history",
      title: "Riwayat",
      icon: "📊",
      description: "Lihat riwayat resep",
      color: "#f59e0b",
      action: () => alert("Fitur riwayat segera hadir!"),
    },
    {
      id: "settings",
      title: "Pengaturan",
      icon: "⚙️",
      description: "Kelola preferensi",
      color: "#6366f1",
      action: () => alert("Fitur pengaturan segera hadir!"),
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
      },
    },
  };

  return (
    <div className="screen home-screen">
      {/* Header with 3D effect */}
      <motion.div
        className="home-header"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 80 }}
      >
        <div className="home-header-content">
          <motion.div
            className="logo-3d"
            animate={{
              rotateY: [0, 360],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            <div className="brand-large">ALODOKTER</div>
            <div className="rx-large">Rx</div>
          </motion.div>
          <h1 className="home-title">Sistem Manajemen Resep</h1>
          <p className="home-subtitle">Kelola resep digital dengan mudah</p>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        className="quick-stats"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <div className="stat-card">
          <div className="stat-number">{prescriptionCount}</div>
          <div className="stat-label">Total Resep</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {new Date().toLocaleDateString("id-ID", { day: "numeric" })}
          </div>
          <div className="stat-label">
            {new Date().toLocaleDateString("id-ID", { month: "long" })}
          </div>
        </div>
      </motion.div>

      {/* Menu Grid */}
      <motion.div
        className="menu-grid"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {menuItems.map((item) => (
          <motion.div
            key={item.id}
            className="menu-card"
            variants={cardVariants}
            whileHover={{
              scale: 1.05,
              rotateY: 5,
              rotateX: 5,
              z: 50,
            }}
            whileTap={{ scale: 0.95 }}
            onHoverStart={() => setActiveCard(item.id)}
            onHoverEnd={() => setActiveCard(null)}
            onClick={item.action}
            style={{
              background: `linear-gradient(135deg, ${item.color}15 0%, ${item.color}30 100%)`,
            }}
          >
            <motion.div
              className="menu-card-icon"
              animate={
                activeCard === item.id
                  ? { rotate: [0, -10, 10, -10, 0], scale: [1, 1.2, 1] }
                  : {}
              }
              transition={{ duration: 0.5 }}
            >
              <span style={{ fontSize: "48px" }}>{item.icon}</span>
            </motion.div>
            <h3 className="menu-card-title" style={{ color: item.color }}>
              {item.title}
            </h3>
            <p className="menu-card-description">{item.description}</p>
            {item.count !== undefined && (
              <motion.div
                className="menu-card-badge"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, type: "spring" }}
              >
                {item.count}
              </motion.div>
            )}
          </motion.div>
        ))}
      </motion.div>

      {/* Floating Action Button */}
      <motion.button
        className="fab"
        whileHover={{ scale: 1.1, rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => navigate({ to: "/prescription/new" })}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.8, type: "spring" }}
      >
        <span style={{ fontSize: "24px" }}>+</span>
      </motion.button>
    </div>
  );
}
