import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import SectionContainer from "@/components/section-container/SectionContainer";
import WebinarCalendar from "@/components/webinar/WebinarCalendar";
import ContactWebinar from "@/components/contact-form/ContactWebinar";
import { getWebinarsApi } from "@/libs/api/webinarApi";
import type { Webinar } from "@/types/Webinar";

export const dynamic = "force-dynamic";

export default async function WebinarsPage() {
  let webinars: Webinar[] = [];
  try {
    webinars = await getWebinarsApi("server");
  } catch (error) {
    console.error("Error al cargar webinars:", error);
  }

  return (
    <div className="w-full flex-grow">
      <HeroSection 
        backgroundUrl="/images/webinars.webp"
        title={<><span className="text-[#01b051]">Sesiones en Vivo</span> con Expertos</>}
        paragraph="Únete a nuestras sesiones en vivo con expertos. Interactúa, pregunta y aprende en tiempo real."
      />

      <SectionContainer
        id="webinars"
        title="SESIONES EN VIVO"
        subtitle="Próximos Webinars"
        description="Únete a nuestras sesiones en vivo con expertos. Interactúa, pregunta y aprende en tiempo real."
        align="center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-12 max-w-[1400px] mx-auto px-4 lg:px-8">
          <WebinarCalendar webinars={webinars} />
          <ContactWebinar webinars={webinars} />
        </div>
      </SectionContainer>
    </div>
  );
}
