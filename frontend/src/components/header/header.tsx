"use client";
 
import React, { useEffect } from "react";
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
    const noHeroPaths = ["/productos", "/carrito", "/perfil", "/guias/"];
    finalHasHero = !noHeroPaths.some(p => pathname.startsWith(p));
  }
 
  if (finalDarkHero === undefined) {
    const lightHeroPaths = ["/nosotros", "/guias"];
    // Note: "/guias" covers lists, but guide detail (which starts with "/guias/") doesn't have dark hero either.
    finalDarkHero = !lightHeroPaths.some(p => pathname.startsWith(p));
  }

  useEffect(() => {
    if (finalHasHero) {
      document.body.classList.add("has-hero");
      document.body.classList.remove("no-hero");
    } else {
      document.body.classList.add("no-hero");
      document.body.classList.remove("has-hero");
    }
    return () => {
      document.body.classList.remove("has-hero", "no-hero");
    };
  }, [finalHasHero]);
 
  return (
    <header className="w-full z-[1000]">
      <Navbar hasHero={finalHasHero} darkHero={finalDarkHero} />
    </header>
  );
};
 
export default Header;
