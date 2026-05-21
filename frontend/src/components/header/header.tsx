"use client";

import React from "react";
import Navbar from "../navbar/navbar";

interface HeaderProps {
  hasHero?: boolean;
  darkHero?: boolean;
}

const Header: React.FC<HeaderProps> = ({ hasHero = true, darkHero = true }) => {
  return (
    <header className="w-full z-[1000]">
      <Navbar hasHero={hasHero} darkHero={darkHero} />
    </header>
  );
};

export default Header;
