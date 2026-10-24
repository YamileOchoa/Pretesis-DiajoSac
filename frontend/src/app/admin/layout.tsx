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
  Power,
} from "lucide-react";
import { logoutAdmin, isAuthenticated } from "@/libs/api/admin/adminAuthApi";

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
    { label: "Dashboard", href: "/admin", icon: <LayoutGrid size={20} />, id: "dashboard" },
    { label: "PRODUCTOS", type: "label" },
    { label: "Productos", href: "/admin/productos", icon: <Package size={20} />, id: "productos" },
    { label: "Marcas", href: "/admin/marcas", icon: <Layers size={20} />, id: "marcas" },
    { label: "Categorías", href: "/admin/categorias", icon: <Tag size={20} />, id: "categorias" },
    { label: "CONTENIDO", type: "label" },
    { label: "Blog de Seguridad", href: "/admin/guias", icon: <BookText size={20} />, id: "guias" },
    { label: "Videos", href: "/admin/videos", icon: <SquarePlay size={20} />, id: "videos" },
    { label: "Webinars", href: "/admin/webinars", icon: <CalendarHeart size={20} />, id: "webinars" },
    { label: "VENTAS", type: "label" },
    { label: "Pedidos", href: "/admin/pedidos", icon: <ShoppingBag size={20} />, id: "pedidos" },
    { label: "COMUNICACIÓN", type: "label" },
    { label: "Mensajes", href: "/admin/mensajes", icon: <MessagesSquare size={20} />, id: "mensajes" },
  ];

  return (
    <div className="flex min-h-screen font-[family-name:var(--font-outfit)] bg-[#f5f5f5]">
      {/* SIDEBAR */}
      <aside className="w-[220px] min-h-screen bg-[#0d1f15] flex flex-col p-6 fixed top-0 left-0 bottom-0 z-50">
        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/10">
          <img src="/assets/logoadmin.png" alt="Diajo SAC" className="w-100 h-12" />
        </div>

        <nav className="flex flex-col gap-1 flex-1 overflow-y-auto">
          {navItems.map((item, index) =>
            item.type === "label" ? (
              <p key={index} className="text-white/40 text-[0.65rem] font-semibold tracking-[0.08em] mt-4 mb-1 ml-2">
                {item.label}
              </p>
            ) : (
              <Link
                key={index}
                href={item.href!}
                className={`flex items-center gap-3 p-2.5 rounded-lg text-white/60 no-underline text-sm transition-all hover:bg-white/10 hover:text-white ${
                  pathname === item.href ? "bg-[#01b051] text-white" : ""
                }`}
              >
                {item.icon} {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#01b051] flex items-center justify-center text-white text-[0.75rem] font-bold">
              AD
            </div>
            <div>
              <p className="text-white text-[0.85rem] font-semibold">Admin</p>
              <p className="text-white/40 text-[0.7rem]">Administrador</p>
            </div>
          </div>
          <button
            onClick={() => logoutAdmin()}
            className="bg-transparent border-none text-white/60 p-2 rounded-md hover:text-[#ff4d4d] hover:bg-[#ff4d4d]/10 transition-all active:scale-95"
          >
            <Power size={18} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ml-[220px] flex-1 p-8 min-h-screen min-w-0 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
