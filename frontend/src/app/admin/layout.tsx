"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Package,
  Layers,
  Tag,
  BookText,
  SquarePlay,
  CalendarHeart,
  MessagesSquare,
  ShoppingBag,
  Share2,
} from "lucide-react";
import { isAuthenticated } from "@/libs/api/admin/adminAuthApi";
import AdminHeader from "@/components/admin/layout/AdminHeader";
import styles from "./admin-layout.module.css";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated()) {
      window.location.href = "/admin/login";
    }
  }, []);

  if (!mounted) return null;

  const navItems = [
    { label: "GENERAL", type: "label" },
    {
      label: "Dashboard",
      href: "/admin",
      icon: <LayoutGrid size={20} />,
      id: "dashboard",
    },
    { label: "PRODUCTOS", type: "label" },
    {
      label: "Productos",
      href: "/admin/productos",
      icon: <Package size={20} />,
      id: "productos",
    },
    {
      label: "Marcas",
      href: "/admin/marcas",
      icon: <Layers size={20} />,
      id: "marcas",
    },
    {
      label: "Categorías",
      href: "/admin/categorias",
      icon: <Tag size={20} />,
      id: "categorias",
    },
    { label: "CONTENIDO", type: "label" },
    {
      label: "Blog de Seguridad",
      href: "/admin/guias",
      icon: <BookText size={20} />,
      id: "guias",
    },
    {
      label: "Videos",
      href: "/admin/videos",
      icon: <SquarePlay size={20} />,
      id: "videos",
    },
    {
      label: "Webinars",
      href: "/admin/webinars",
      icon: <CalendarHeart size={20} />,
      id: "webinars",
    },
    { label: "VENTAS", type: "label" },
    {
      label: "Pedidos",
      href: "/admin/pedidos",
      icon: <ShoppingBag size={20} />,
      id: "pedidos",
    },
    { label: "COMUNICACIÓN", type: "label" },
    {
      label: "Mensajes",
      href: "/admin/mensajes",
      icon: <MessagesSquare size={20} />,
      id: "mensajes",
    },
    {
      label: "Redes sociales",
      href: "/admin/redes-sociales",
      icon: <Share2 size={20} />,
      id: "redes-sociales",
    },
  ];

  return (
    <div className="flex min-h-screen font-[family-name:var(--font-outfit)] bg-[#f5f5f5]">
      {/* SIDEBAR */}
      <aside className="w-[220px] min-h-screen bg-[#0d1f15] flex flex-col p-6 fixed top-0 left-0 bottom-0 z-50">
        <div className="flex items-center gap-3  pb-4 border-b border-white/10">
          <img
            src="/assets/logoadmin.png"
            alt="Diajo SAC"
            className="w-100 h-12"
          />
        </div>

        <nav className={styles.sidebarNav}>
          {navItems.map((item, index) =>
            item.type === "label" ? (
              <p key={index} className={styles.navLabel}>
                {item.label}
              </p>
            ) : (
              <Link
                key={index}
                href={item.href!}
                className={`${styles.navLink} ${
                  pathname === item.href ? styles.navLinkActive : ""
                }`}
              >
                {item.icon} {item.label}
              </Link>
            ),
          )}
        </nav>
      </aside>
      <div className={styles.contentArea}>
        <AdminHeader />
        <main className={styles.mainContent}>{children}</main>
      </div>
    </div>
  );
}
