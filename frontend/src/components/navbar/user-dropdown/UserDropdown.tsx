"use client";

import Link from "next/link";
import {
  User,
  ClipboardList,
  LogOut,
} from "lucide-react";
import { useState } from "react";

import styles from "./user-dropdown.module.css";

interface Props {
  user: {
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
    avatar_url?: string | null;
  };

  onLogout: () => void;
}

export default function UserDropdown({
  user,
  onLogout,
}: Props) {
  const [imgError, setImgError] = useState(false);
  const initials = `${user?.first_name?.[0] || ""}${user?.last_name?.[0] || ""}`;

  return (
    <div className={styles.dropdown}>
      <div className={styles.userHeader}>
        <div className={styles.avatar}>
          {user?.avatar_url && !imgError ? (  // ← agrega && !imgError
            <img
              src={user.avatar_url}
              alt="Avatar"
              onError={() => setImgError(true)}
              className={styles.avatarImage}
            />
          ) : (
            initials || "U"
          )}
        </div>

        <div>
          <h4>
            {user?.first_name}{" "}
            {user?.last_name}
          </h4>

          <p>{user?.email}</p>
        </div>
      </div>

      <div className={styles.menu}>
        <Link
          href="/perfil"
          className={styles.item}
        >
          <User size={18} />
          Mi perfil
        </Link>

        <Link
          href="/mis-pedidos"
          className={styles.item}
        >
          <ClipboardList size={18} />
          Mis pedidos
        </Link>

        <button
          onClick={onLogout}
          className={styles.logout}
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}