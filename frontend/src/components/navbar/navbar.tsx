"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, User, LogOut, ChevronDown, Menu, X, ClipboardList } from "lucide-react";
import Button from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useQuoteCart } from "@/context/QuoteCartContext";
import NotificationBell from "@/components/notifications/NotificationBell";
import styles from "./navbar.module.css";
import { useProfile } from "@/hooks/useProfile";

interface NavbarProps {
  hasHero?: boolean;
  darkHero?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ hasHero = true, darkHero = true }) => {
  const pathname = usePathname();
  const { isAuthenticated: isAuth, logout } = useAuth();
  const { cartCount, openCart } = useCart();
  const { quoteCount, openQuoteCart } = useQuoteCart();
  const [scrolled, setScrolled] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { profile } = useProfile();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    if (hasHero) {
      window.addEventListener("scroll", handleScroll);
      handleScroll();
    } else {
      setScrolled(true);
    }
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hasHero]);

  useEffect(() => {
    const updateNavbarHeight = () => {
      const navbar = document.getElementById("mainNavbar");
      if (navbar) {
        const height = navbar.getBoundingClientRect().height;
        document.documentElement.style.setProperty("--navbar-height", `${height}px`);
      }
    };
    updateNavbarHeight();
    window.addEventListener("resize", updateNavbarHeight);
    const navbar = document.getElementById("mainNavbar");
    let resizeObserver: ResizeObserver | null = null;
    if (navbar && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateNavbarHeight);
      resizeObserver.observe(navbar);
    }
    return () => {
      window.removeEventListener("resize", updateNavbarHeight);
      if (resizeObserver && navbar) resizeObserver.unobserve(navbar);
    };
  }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(`.${styles.userMenuWrapper}`)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setDropdownOpen(false);
  };

  const navLinks = [
    { text: "Inicio", href: "/", iconArrow: true },
    { text: "Productos", href: "/productos", iconArrow: true },
    { text: "Nosotros", href: "/nosotros", iconArrow: true },
    { text: "Blog de Seguridad", href: "/guias", iconArrow: true },
    { text: "Ubícanos", href: "/contacto#mapa" },
  ];

  const navbarClasses = [
    styles.navbar,
    hasHero ? (darkHero ? styles.navbarDark : styles.navbarLight) : styles.navbarNoHero,
    scrolled ? "navbar-scrolled" : "",
  ].join(" ");

  const avatarLetter =
    (profile?.first_name?.charAt(0) || "") + (profile?.last_name?.charAt(0) || "") || "U";

  return (
    <nav id="mainNavbar" className={navbarClasses}>
      <div className={styles.navbarInner}>

        <Link href="/" className={styles.logoContainer} aria-label="Ir a Inicio">
          <img src="/logo-diajo.svg" alt="DIAJO SAC" className="h-10 w-auto" title="DIAJO SAC"/>
        </Link>

        <div className={styles.mobileControls}>
          {isAuth && isMobile && (
            <>
              <NotificationBell isScrolled={scrolled} />
              <button
                onClick={() => {
                  openCart();
                  setMenuOpen(false);
                }}
                className={styles.iconLinkMobile}
                aria-label="Abrir carrito"
              >
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className={styles.cartBadge}>{cartCount}</span>
                )}
              </button>
            </>
          )}
          {!isAuth && isMobile && (
            <button
              onClick={() => {
                openQuoteCart();
                setMenuOpen(false);
              }}
              className={styles.iconLinkMobile}
              aria-label="Abrir cotización"
              title="Mi cotización"
            >
              <ClipboardList size={24} />
              {quoteCount > 0 && (
                <span className={styles.cartBadge}>{quoteCount}</span>
              )}
            </button>
          )}
          <button
            className={styles.menuToggle}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        <div className={`${styles.menuContainer} ${menuOpen ? styles.menuOpen : ""}`}>
          <ul className={styles.navList}>

            {/* ── MOBILE: Avatar + datos ARRIBA DE TODO (solo autenticado) ── */}
            {isAuth && isMobile && menuOpen && (
              <li className={styles.mobileUserInfoItem}>
                <div className={styles.avatarCircle}>
                  {profile?.avatar_url
                    ? <img src={profile.avatar_url} alt="avatar" className={styles.avatarImg} />
                    : <span>{avatarLetter}</span>}
                </div>
                <div>
                  <h4>{profile?.first_name || "Usuario"} {profile?.last_name || ""}</h4>
                  <p>{profile?.email}</p>
                </div>
              </li>
            )}

            {/* ── NAV LINKS ── */}
            {navLinks.map((link) => (
              <React.Fragment key={link.text}>
                <li className={styles.navItem}>
                  <Link
                    href={link.href}
                    className={`${styles.navLink} ${pathname === link.href ? styles.active : ""}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.text}
                    {link.iconArrow && <ChevronDown size={16} className={styles.arrowIcon} />}
                  </Link>
                </li>
                {link.text === "Blog de Seguridad" && (
                  <li className={`${styles.navItem} ${styles.hasSubmenu}`}>
                    <Link
                      href="/capacitacion"
                      className={`${styles.navLink} ${pathname.startsWith("/capacitacion") ? styles.active : ""}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      Capacitación
                      <ChevronDown size={16} className={styles.arrowIcon} />
                    </Link>
                    <ul className={styles.submenu}>
                      <li><Link href="/capacitacion#videos" onClick={() => setMenuOpen(false)}>Videos</Link></li>
                      <li><Link href="/capacitacion#webinars" onClick={() => setMenuOpen(false)}>Webinars</Link></li>
                    </ul>
                  </li>
                )}
              </React.Fragment>
            ))}

            {/* ── MOBILE: Links de usuario con mismo estilo que navLinks ── */}
            {isAuth && isMobile && menuOpen && (
              <>
                <li className={styles.navItem}>
                  <Link
                    href="/perfil"
                    className={styles.navLink}
                    onClick={() => setMenuOpen(false)}
                  >
                    <User size={16} className={styles.arrowIcon} />
                    Mi perfil
                  </Link>
                </li>
                <li className={styles.navItem}>
                  <Link
                    href="/mis-pedidos"
                    className={styles.navLink}
                    onClick={() => setMenuOpen(false)}
                  >
                    <ClipboardList size={16} className={styles.arrowIcon} />
                    Mis pedidos
                  </Link>
                </li>
                <li className={styles.navItem}>
                  <button
                    className={`${styles.navLink} ${styles.navLinkLogout}`}
                    onClick={handleLogout}
                  >
                    <LogOut size={16} className={styles.arrowIcon} />
                    Cerrar sesión
                  </button>
                </li>
              </>
            )}

            {/* ── NO AUTENTICADO ── */}
            {!isAuth && (
              <div className={styles.authWrapper}>
                {!isMobile && (
                  <li className={styles.navItem}>
                    <div className={styles.cartIconContainer}>
                      <button
                        onClick={() => {
                          openQuoteCart();
                          setMenuOpen(false);
                        }}
                        className={styles.iconLink}
                        aria-label="Abrir cotización"
                        title="Mi cotización"
                      >
                        <ClipboardList size={24} />
                        {quoteCount > 0 && (
                          <span className={styles.cartBadge}>{quoteCount}</span>
                        )}
                      </button>
                    </div>
                  </li>
                )}
                <li className={styles.navItem}>
                  <Button
                    tag="a"
                    variant="outline"
                    color="primary"
                    className={
                      isMobile || menuOpen
                        ? `${styles.loginBtn} !text-[var(--primary-color-500)] !border-[var(--primary-color-500)] !bg-transparent`
                        : styles.loginBtn
                    }
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                  >
                    Iniciar Sesión
                  </Button>
                </li>
                <li className={styles.navItem}>
                  <Button
                    tag="a"
                    variant="normal"
                    color="primary"
                    href="/contacto"
                    onClick={() => setMenuOpen(false)}
                  >
                    Contáctanos
                  </Button>
                </li>
              </div>
            )}


            {/* ── DESKTOP: carrito + dropdown usuario ── */}
            {isAuth && !isMobile && (
              <div className={styles.userWrapper}>
                <li className={styles.navItem}>
                  <NotificationBell isScrolled={scrolled} />
                </li>
                <li className={styles.navItem}>
                  <div className={styles.cartIconContainer}>
                    <button
                      onClick={() => {
                        openCart();
                        setMenuOpen(false);
                      }}
                      className={styles.iconLink}
                      aria-label="Abrir carrito"
                    >
                      <ShoppingCart size={24} />
                      {cartCount > 0 && (
                        <span className={styles.cartBadge}>{cartCount}</span>
                      )}
                    </button>
                  </div>
                </li>

                <li className={`${styles.navItem} ${styles.userMenuWrapper}`}>
                  <button
                    className={styles.iconLink}
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    aria-label="Menú de usuario"
                  >
                    {profile?.avatar_url && !avatarImgError
                      ? <img src={profile.avatar_url} alt="avatar" className={styles.avatarSmall} onError={() => setAvatarImgError(true)} />
                      : <User size={24} />}
                  </button>

                  {dropdownOpen && (
                    <div className={styles.profileDropdown}>
                      <div className={styles.dropdownHeader}>
                        <div className={styles.avatarCircle}>
                          {profile?.avatar_url
                            ? <img src={profile.avatar_url} alt="avatar" className={styles.avatarImg} />
                            : avatarLetter}
                        </div>
                        <div>
                          <h4>{profile?.first_name || "Usuario"} {profile?.last_name || ""}</h4>
                          <p>{profile?.email}</p>
                        </div>
                      </div>
                      <div className={styles.dropdownBody}>
                        <Link
                          href="/perfil"
                          className={styles.dropdownItem}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <User size={16} /> Mi perfil
                        </Link>
                        <Link
                          href="/mis-pedidos"
                          className={styles.dropdownItem}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <ClipboardList size={16} /> Mis pedidos
                        </Link>
                        <button onClick={handleLogout} className={styles.logoutDropdown}>
                          <LogOut size={16} /> Cerrar sesión
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              </div>
            )}

          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
