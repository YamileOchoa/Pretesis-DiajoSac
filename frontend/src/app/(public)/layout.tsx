import React from "react";
import Header from "@/components/header/header";
import Footer from "@/components/footer/footer";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="public-main flex-grow flex flex-col">{children}</main>
      <Footer />
    </>
  );
}
