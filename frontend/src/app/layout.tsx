import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { QuoteCartProvider } from "@/context/QuoteCartContext";
import { ToastProvider } from "@/context/ToastContext";
import ToastContainer from "@/components/ui/Toast/Toast";
import CartDrawer from "@/components/cart/CartDrawer";
import QuoteCartDrawer from "@/components/quote/QuoteCartDrawer";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: {
    default: "DIAJO SAC - Equipos de Seguridad Industrial",
    template: "%s | DIAJO SAC",
  },
  description: "Brindamos soluciones productivas y efectivas en seguridad laboral, ofreciendo una amplia gama de EPP para diversos sectores industriales en Perú.",
  openGraph: {
    type: "website",
    locale: "es_PE",
    url: "https://diajosac.com",
    siteName: "DIAJO SAC",
    title: "DIAJO SAC - Equipos de Seguridad Industrial",
    description: "Brindamos soluciones productivas y efectivas en seguridad laboral, ofreciendo una amplia gama de EPP para diversos sectores industriales en Perú.",
    images: [
      {
        url: "https://res.cloudinary.com/diajosac/image/upload/v1741485268/assets/snfldf370dh7r4swjrqm.webp",
        width: 1200,
        height: 630,
        alt: "DIAJO SAC - Seguridad Industrial",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIAJO SAC - Equipos de Seguridad Industrial",
    description: "Distribuidora Industrial y de Artículos en General.",
    images: ["https://res.cloudinary.com/diajosac/image/upload/v1741485268/assets/snfldf370dh7r4swjrqm.webp"],
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${outfit.variable} h-full antialiased`}
    >
      <body className={`${outfit.className} min-h-screen flex flex-col`}>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <QuoteCartProvider>
                {children}
                <CartDrawer />
                <QuoteCartDrawer />
                <ToastContainer />
              </QuoteCartProvider>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
