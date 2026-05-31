import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import SectionContainer from "@/components/section-container/SectionContainer";
import FormSection from "@/components/form-section/FormSection";
import LocationInfo from "@/components/location-info/LocationInfo";

export const metadata = {
  title: "Contacto | DIAJO SAC",
  description: "Contáctanos en DIAJO S.A.C. para obtener información sobre nuestros equipos de protección personal. Estamos disponibles para atenderte en Lima, Perú, a través de nuestro formulario, teléfono o correo electrónico.",
   openGraph: {
    type: "website",
    locale: "es_PE",
    url: "https://diajosac.com",
    siteName: "DIAJO SAC",
    title: "DIAJO SAC - Equipos de Seguridad Industrial",
    description: "Distribuidora Industrial y de Artículos en General. Equipos de protección personal de alta calidad para empresas en Perú.",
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

export default function ContactPage() {
  return (
    <div className="w-full flex-grow pb-12">
      <HeroSection
        backgroundUrl="/images/contacto.webp"
        title={
          <>Contáctanos y elige las <span className="text-[#01b051]">mejores soluciones de protección</span> para tu equipo</>
        }
        paragraph={
          <>Estamos listos para asesorarte y resolver tus consultas. Nuestro equipo te ayudará a encontrar las soluciones en seguridad industrial más adecuadas para tu empresa, garantizando protección, confianza y cumplimiento.</>
        }
      />

      <SectionContainer
        title="CONTACTO"
        subtitle="Contáctanos Para Cualquier Consulta"
        description="Si tienes dudas o necesitas más información, por favor envíanos tu consulta y nos pondremos en contacto contigo lo antes posible."
        align="left"
      >
        <FormSection />
      </SectionContainer>

      <SectionContainer
        id="mapa"
        title="UBÍCANOS"
        subtitle="Estamos cerca de ti, listos para ayudarte"
        description="Visítanos en Av. El Sauce 567, Surquillo, Lima. ¡Te esperamos!"
        align="left"
      >
        <LocationInfo />
      </SectionContainer>
    </div>
  );
}
