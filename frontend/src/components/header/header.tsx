"use client";

import React from "react";
import Navbar from "../navbar/navbar";
import { usePathname } from "next/navigation";

interface HeaderProps {
  hasHero?: boolean;
  darkHero?: boolean;
}

const Header: React.FC<HeaderProps> = ({ hasHero, darkHero }) => {
  const pathname = usePathname() || "";

  let finalHasHero = hasHero;
  let finalDarkHero = darkHero;

  if (finalHasHero === undefined) {
    const noHeroPaths = ["/productos", "/carrito", "/perfil"];
    finalHasHero = !noHeroPaths.some(p => pathname.startsWith(p));
  }

  if (finalDarkHero === undefined) {
    const lightHeroPaths = ["/nosotros", "/guias"];
    finalDarkHero = !lightHeroPaths.some(p => pathname.startsWith(p));
  }

  return (
    <header className="w-full z-[1000]">
      <Navbar hasHero={finalHasHero} darkHero={finalDarkHero} />
    </header>
  );
};

export default Header;
