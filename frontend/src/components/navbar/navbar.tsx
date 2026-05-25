"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, User, LogOut, ChevronDown, Menu, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import CartDrawer from "@/components/cart/CartDrawer";
import styles from "./navbar.module.css";

interface NavbarProps {
  hasHero?: boolean;
  darkHero?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ hasHero = true, darkHero = true }) => {
  const pathname = usePathname();
  const { isAuthenticated: isAuth, logout } = useAuth();
  const { cartCount, openCart } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    if (hasHero) {
      window.addEventListener("scroll", handleScroll);
      handleScroll();
    } else {
      setScrolled(true);
    }

    return () => window.removeEventListener("scroll", handleScroll);
  }, [hasHero]);

  // Dynamically measure navbar height and set CSS variable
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

    let resizeObserver: ResizeObserver | null = null;
    const navbar = document.getElementById("mainNavbar");
    if (navbar && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateNavbarHeight();
      });
      resizeObserver.observe(navbar);
    }

    return () => {
      window.removeEventListener("resize", updateNavbarHeight);
      if (resizeObserver && navbar) {
        resizeObserver.unobserve(navbar);
      }
    };
  }, []);

  const handleLogout = () => {
    logout();
  };

  const navLinks = [
    { text: "Inicio", href: "/", iconArrow: true },
    { text: "Productos", href: "/productos", iconArrow: true },
    { text: "Nosotros", href: "/nosotros", iconArrow: true },
    { text: "Blog de Seguridad", href: "/guias", iconArrow: true },
    { text: "Ubícanos", href: "/contacto#mapa", icon: "location" },
  ];

  const navbarClasses = [
    styles.navbar,
    hasHero
      ? darkHero
        ? styles.navbarDark
        : styles.navbarLight
      : styles.navbarNoHero,
    scrolled ? "navbar-scrolled" : "",
  ].join(" ");

  return (
    <nav id="mainNavbar" className={navbarClasses}>
      <div className={styles.navbarInner}>
        <Link href="/" className={styles.logoContainer} aria-label="Ir a Inicio">
          <img src="/logo-diajo.svg" alt="DIAJO SAC" className="h-10 w-auto" />
        </Link>

        <button
          className={styles.menuToggle}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`${styles.menuContainer} ${menuOpen ? styles.menuOpen : ""}`}>
          <ul className={styles.navList}>
            {navLinks.map((link) => (
              <React.Fragment key={link.text}>
                <li className={styles.navItem}>
                  <Link
                    href={link.href}
                    className={`${styles.navLink} ${
                      pathname === link.href ? styles.active : ""
                    }`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.text}
                    {link.iconArrow && (
                      <ChevronDown size={16} className={styles.arrowIcon} />
                    )}
                  </Link>
                </li>

                {link.text === "Blog de Seguridad" && (
                  <li className={`${styles.navItem} ${styles.hasSubmenu}`}>
                    <Link
                      href="/capacitacion"
                      className={`${styles.navLink} ${
                        pathname.startsWith("/capacitacion") ? styles.active : ""
                      }`}
                      onClick={() => setMenuOpen(false)}
                    >
                      Capacitación
                      <ChevronDown size={16} className={styles.arrowIcon} />
                    </Link>

                    <ul className={styles.submenu}>
                      <li>
                        <Link href="/capacitacion#videos" onClick={() => setMenuOpen(false)}>
                          Videos
                        </Link>
                      </li>
                      <li>
                        <Link href="/capacitacion#webinars" onClick={() => setMenuOpen(false)}>
                          Webinars
                        </Link>
                      </li>
                    </ul>
                  </li>
                )}
              </React.Fragment>
            ))}

            {isAuth ? (
              <div className={styles.userWrapper}>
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
                <li className={styles.navItem}>
                  <Link href="/perfil" className={styles.iconLink}>
                    <User size={24} />
                  </Link>
                </li>
                <li className={styles.navItem}>
                  <button onClick={handleLogout} className={styles.logoutBtn}>
                    <LogOut size={24} />
                  </button>
                </li>
              </div>
            ) : (
              <div className={styles.authWrapper}>
                <li className={styles.navItem}>
                  <Button tag="a" variant="outline" color="primary" className={styles.loginBtn} href="/login" onClick={() => setMenuOpen(false)}>
                    Iniciar Sesión
                  </Button>
                </li>
                <li className={styles.navItem}>
                  <Button tag="a" variant="normal" color="primary" href="/contacto" onClick={() => setMenuOpen(false)}>
                    Contáctanos
                  </Button>
                </li>
              </div>
            )}
          </ul>
        </div>
      </div>
      <CartDrawer />
    </nav>
  );
};

export default Navbar;
