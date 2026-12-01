"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Phone, ShieldCheck, ChevronRight, Pencil, Home, Eye, EyeOff, Plus, Check, X, Calendar, BadgeCheck
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import styles from "./perfil.module.css";
import { useProfile } from "@/hooks/useProfile";
import { updateAvatar } from "@/services/profile.service";
import Navbar from "@/components/navbar/navbar";
import { useRouter } from "next/navigation";

export default function PerfilPage() {
  const { profile, loading, error, updateUserProfile, updateUserPassword, refetch } = useProfile();
  const router = useRouter();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [showPass, setShowPass] = useState({ current: false, new: false, confirm: false });

  const [formData, setFormData] = useState({ first_name: "", last_name: "", phone: "", dni: "" });
  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    if (profile) {
      setFormData({
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        phone: profile.phone || "",
        dni: profile.dni || "",
      });
      setAvatarUrl(profile.avatar_url || "");
    }
  }, [profile]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
  };

  const handleCancelEdit = () => {
    if (profile) {
      setFormData({
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        phone: profile.phone || "",
        dni: profile.dni || "",
      });
      setAvatarUrl(profile.avatar_url || "");
    }
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      await updateUserProfile(formData);

      if (avatarUrl !== (profile?.avatar_url || "")) {
        try {
          await updateAvatar(avatarUrl);
          await refetch();
        } catch (err: any) {
          return toast.error(err?.response?.data?.detail || "Error al actualizar el avatar");
        }
      }

      toast.success("Perfil actualizado correctamente");
      setIsEditingProfile(false);
    } catch {
      toast.error("Error de conexión con el servidor");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePassword = async () => {
    const { current_password, new_password, confirm_password } = passwordData;

    if (!current_password) return toast.error("Ingresa tu contraseña actual");
    if (!new_password) return toast.error("Ingresa la nueva contraseña");
    if (!confirm_password) return toast.error("Confirma la nueva contraseña");
    if (new_password !== confirm_password) return toast.error("Las nuevas contraseñas no coinciden");
    if (new_password.length < 8) return toast.error("Mínimo 8 caracteres");
    if (!/[A-Z]/.test(new_password)) return toast.error("Debe incluir al menos una mayúscula");
    if (!/[0-9]/.test(new_password)) return toast.error("Debe incluir al menos un número");

    setIsSavingPassword(true);
    try {
      await updateUserPassword({ current_password, new_password });
      toast.success("Contraseña actualizada. Inicia sesión nuevamente.");

      localStorage.removeItem("token");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      if (Array.isArray(detail)) return toast.error(detail[0].msg);
      toast.error(detail || "Error al cambiar contraseña");
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.pageWrapper}>
        <Navbar hasHero={false} />
        <div className={styles.loader}>Cargando...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.pageWrapper}>
        <Navbar hasHero={false} />
        <main className={styles.mainContainer}>
          <div className={styles.contentLimit}>
            <div
              className={styles.whitePaper}
              style={{ maxWidth: 520, margin: "3rem auto", textAlign: "center", padding: "2.5rem 2rem" }}
            >
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.75rem", color: "#111827" }}>
                No pudimos cargar tu perfil
              </h2>
              <p style={{ color: "#6b7280", marginBottom: "1.5rem" }}>{error}</p>
              <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
                <button type="button" className={styles.btnOn} onClick={refetch}>
                  Reintentar
                </button>
                <Link href="/" className={styles.btnOff}>
                  Ir al inicio
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={styles.pageWrapper}>
        <Navbar hasHero={false} />
        <main className={styles.mainContainer}>
          <div className={styles.contentLimit}>
            <div
              className={styles.whitePaper}
              style={{ maxWidth: 520, margin: "3rem auto", textAlign: "center", padding: "2.5rem 2rem" }}
            >
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.75rem", color: "#111827" }}>
                Inicia sesión para ver tu perfil
              </h2>
              <p style={{ color: "#6b7280", marginBottom: "1.5rem" }}>
                Necesitas una sesión activa para acceder a tus datos personales.
              </p>
              <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
                <Link href="/login?redirect=/perfil" className={styles.btnOn}>
                  Iniciar sesión
                </Link>
                <Link href="/" className={styles.btnOff}>
                  Ir al inicio
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isGoogleAccount = profile.auth_provider === "google";
  const handleSaveAvatar = async () => {
    if (!avatarUrl) return;

    try {
      await updateAvatar(avatarUrl);
      await refetch();

      toast.success("Avatar actualizado");
    } catch (err: any) {
      toast.error("Error al actualizar avatar");
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Toaster position="top-right" />
      <Navbar hasHero={false} />
      <main className={styles.mainContainer}>
        <div className={styles.contentLimit}>
          {/* Header */}
          <div className={styles.headerSection}>
            <div className={styles.headerTop}>

              <div className={styles.headerIcon}>
                <Home size={26} />
              </div>
              <div className={styles.headerText}>
                <h1 className={styles.headerTitle}>Mi perfil</h1>
                <nav className={styles.breadcrumb} aria-label="Migas de pan">
                  <Link href="/">
                    <Home size={13} /> Inicio
                  </Link>
                  <ChevronRight size={11} />
                  <span className={styles.breadcrumbActive}>Mi perfil</span>
                </nav>
              </div>
            </div>
          </div>

          <div className={styles.mainLayout}>

            {/* SIDEBAR */}
            <aside className={styles.sideCard}>
              <div className={styles.avatarZone}>
                <div className={styles.circle}>
                  {profile.avatar_url
                    ? <img src={profile.avatar_url} alt="Avatar" />
                    : profile.first_name?.charAt(0)}
                  <button
                    className={`${styles.pencilCircle} ${isEditingProfile ? styles.pencilActive : ""}`}
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    title={isEditingProfile ? "Cancelar edición" : "Editar perfil"}
                  >
                    {isEditingProfile ? <X size={16} /> : <Pencil size={16} />}
                  </button>
                </div>
              </div>

              <div className={styles.sideData}>
                <h2>{profile.first_name} {profile.last_name}</h2>
                <p className={styles.sideEmail}>{profile.email}</p>
                <div className={styles.miniStats}>
                  <div className={styles.statItem}><Phone size={14} /> {profile.phone || "---"}</div>
                  <div className={styles.statItem}><ShieldCheck size={14} /> {profile.auth_provider}</div>
                  <div className={styles.statItem}>
                    <BadgeCheck size={14} /> {profile.dni || "---"}
                  </div>
                  {profile.created_at && (
                    <div className={styles.statItem}>
                      <Calendar size={14} /> Miembro desde {formatDate(profile.created_at)}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.avatarUrlBox}>
                <label>URL Imagen</label>
                <div className={styles.urlInputGroup}>
                  <input
                    value={avatarUrl}
                    onChange={e => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    disabled={!isEditingProfile}
                    className={!isEditingProfile ? styles.disabledInput : ""}
                  />
                  <button
                    className={styles.btnAdd}
                    disabled={!isEditingProfile || !avatarUrl}
                    onClick={handleSaveAvatar}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </aside>

            {/* FORMULARIOS */}
            <section className={styles.formContainer}>

              {/* DATOS PERSONALES */}
              <div className={`${styles.whitePaper} ${isEditingProfile ? styles.paperActive : ""}`}>
                <div className={styles.paperHeader}>
                  <div className={styles.greenLine} />
                  <h3>DATOS PERSONALES</h3>
                </div>

                <div className={styles.gridFields}>
                  <div className={styles.group}>
                    <label>Nombre</label>
                    <input
                      disabled={!isEditingProfile}
                      value={formData.first_name}
                      onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                      className={!isEditingProfile ? styles.disabledInput : ""}
                    />
                  </div>
                  <div className={styles.group}>
                    <label>Apellido</label>
                    <input
                      disabled={!isEditingProfile}
                      value={formData.last_name}
                      onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                      className={!isEditingProfile ? styles.disabledInput : ""}
                    />
                  </div>
                  <div className={styles.group}>
                    <label>Teléfono</label>
                    <input
                      disabled={!isEditingProfile}
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      className={!isEditingProfile ? styles.disabledInput : ""}
                    />
                  </div>
                  <div className={styles.group}>
                    <label>DNI</label>
                    <input
                      disabled={!isEditingProfile}
                      value={formData.dni}
                      onChange={e => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })}
                      placeholder="8 dígitos"
                      maxLength={8}
                      className={!isEditingProfile ? styles.disabledInput : ""}
                    />
                  </div>
                  <div className={styles.group}>
                    <label>Email</label>
                    <input value={profile.email} disabled className={styles.disabledInput} />
                  </div>
                </div>

                {isEditingProfile && (
                  <div className={styles.actions}>
                    <button type="button" className={styles.btnOff} onClick={handleCancelEdit} disabled={isSavingProfile}>
                      Cancelar
                    </button>
                    <button type="button" className={styles.btnOn} onClick={handleSaveProfile} disabled={isSavingProfile}>
                      {isSavingProfile ? "Guardando..." : <><Check size={14} /> Guardar cambios</>}
                    </button>
                  </div>
                )}
              </div>

              {/* SEGURIDAD */}
              <div className={styles.whitePaper}>
                <div className={styles.paperHeader}>
                  <div className={styles.greenLine} />
                  <h3>SEGURIDAD</h3>
                </div>

                {isGoogleAccount ? (
                  <div className={styles.googleNotice}>
                    <ShieldCheck size={18} />
                    <div>
                      <p className={styles.googleNoticeTitle}>Cuenta vinculada con Google</p>
                      <p className={styles.googleNoticeText}>
                        La contraseña de esta cuenta es gestionada por Google.
                        Para cambiarla, accede a la configuración de seguridad de tu cuenta Google.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={styles.passwordGrid}>
                      <div className={styles.group}>
                        <label>Contraseña actual</label>
                        <div className={styles.passWrapper}>
                          <input
                            type={showPass.current ? "text" : "password"}
                            value={passwordData.current_password}
                            onChange={e => setPasswordData({ ...passwordData, current_password: e.target.value })}
                            placeholder="Tu contraseña actual"
                          />
                          <button type="button" onClick={() => setShowPass({ ...showPass, current: !showPass.current })}>
                            {showPass.current ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      <div className={styles.group}>
                        <label>Nueva contraseña</label>
                        <div className={styles.passWrapper}>
                          <input
                            type={showPass.new ? "text" : "password"}
                            value={passwordData.new_password}
                            onChange={e => setPasswordData({ ...passwordData, new_password: e.target.value })}
                            placeholder="Mín. 8 caracteres, 1 mayúscula, 1 número"
                          />
                          <button type="button" onClick={() => setShowPass({ ...showPass, new: !showPass.new })}>
                            {showPass.new ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      <div className={`${styles.group} ${styles.full}`}>
                        <label>Confirmar nueva contraseña</label>
                        <div className={styles.passWrapper}>
                          <input
                            type={showPass.confirm ? "text" : "password"}
                            value={passwordData.confirm_password}
                            onChange={e => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                            placeholder="Repite la nueva contraseña"
                          />
                          <button type="button" onClick={() => setShowPass({ ...showPass, confirm: !showPass.confirm })}>
                            {showPass.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.btnOn}
                        onClick={handleSavePassword}
                        disabled={isSavingPassword}
                      >
                        {isSavingPassword ? "Guardando..." : <><Check size={14} /> Cambiar contraseña</>}
                      </button>
                    </div>
                  </>
                )}
              </div>

            </section>
          </div>
        </div>
      </main>
    </div>
  );
}