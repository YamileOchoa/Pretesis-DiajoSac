"use client";

import React, { useState, useEffect, useRef } from "react";
import { LogOut, ChevronDown, User } from "lucide-react";
import { logoutAdmin } from "@/libs/api/admin/adminAuthApi";
import NotificationBell from "@/components/admin/notifications/NotificationBell";
import styles from "./admin-header.module.css";

export const AdminHeader: React.FC = () => {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  const handleLogout = () => {
    logoutAdmin();
  };

  return (
    <header className={styles.header}>
      {/* SECCIÓN IZQUIERDA: Identificador del Panel */}
      <div className={styles.leftSection}>
        <div>
          <h1 className={styles.welcomeText}>Panel de Administración</h1>
          <p className={styles.welcomeSubtitle}>DIAJO SAC</p>
        </div>
      </div>

      {/* SECCIÓN DERECHA: Notificaciones y Perfil */}
      <div className={styles.rightSection}>
        {/* Campanita de Notificaciones */}
        <NotificationBell />

        {/* Divisor vertical */}
        <div className={styles.divider} aria-hidden="true" />

        {/* Menú de Perfil de Usuario */}
        <div className={styles.profileContainer} ref={profileRef}>
          <button
            type="button"
            className={`${styles.profileButton} ${
              profileOpen ? styles.profileButtonActive : ""
            }`}
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label="Menú de perfil del administrador"
          >
            <div className={styles.avatar}>AD</div>
            <div className={styles.profileInfo}>
              <span className={styles.profileName}>Admin</span>
              <span className={styles.profileRole}>Administrador</span>
            </div>
            <ChevronDown
              size={16}
              className={`${styles.chevron} ${
                profileOpen ? styles.chevronOpen : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className={styles.dropdownMenu} role="menu">
              <div className={styles.dropdownUserCard}>
                <div className={styles.userCardIcon}>
                  <User size={16} />
                </div>
                <div className={styles.userCardDetails}>
                  <span className={styles.userCardName}>Administrador</span>
                  <span className={styles.userCardRole}>admin@diajosac.com</span>
                </div>
              </div>

              <div className={styles.dropdownDivider} />

              <button
                type="button"
                className={styles.logoutButton}
                onClick={handleLogout}
                role="menuitem"
              >
                <LogOut size={16} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
