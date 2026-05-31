import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import AboutUs from "@/components/about/AboutUs";
import FeatureCard from "@/components/cards/feature-card/FeatureCard";
import SectionContainer from "@/components/section-container/SectionContainer";
import AchievementsSection from "@/components/achievements/AchievementsSection";
import ContactList from "@/components/contact-list/ContactList";
import ContactCta from "@/components/contact-cta/ContactCta";

export const metadata = {
  title: "DIAJO SAC - Seguridad y Protección Industrial B2B de Alta Calidad",
  description: "Conoce a DIAJO SAC, expertos en soluciones de seguridad y protección industrial para empresas. Ofrecemos productos y servicios de calidad que garantizan un entorno seguro, eficiente y el cumplimiento de los estándares industriales.",
  openGraph: {
    title: "Nosotros | DIAJO SAC",
    description: "Conoce a DIAJO SAC, expertos en soluciones de seguridad y protección industrial para empresas. Ofrecemos productos y servicios de calidad que garantizan un entorno seguro, eficiente y el cumplimiento de los estándares industriales.",
    images: [
      {
        url: "https://res.cloudinary.com/diajosac/image/upload/q_auto,f_auto/v1741485268/assets/snfldf370dh7r4swjrqm.webp",
        width: 1200,
        height: 630,
        alt: "Sobre DIAJO SAC",
      },
    ],
  },
};

export default function AboutPage() {
  return (
    <div className="w-full flex-grow pb-12">
      <HeroSection
        backgroundUrl="/images/Nosotros.webp"
        darkHero={false}
        title={
          <>Protegemos lo que más importa: <span>Tu equipo de {" "}colaboradores</span></>
        }
        paragraph={
          <>Nos enfocamos en ofrecer equipos de seguridad industrial que protegen la vida de los trabajadores.
            Con más de <span className="text-[#01b051] font-bold">18 años </span>
            de experiencia, nos hemos ganado la confianza de nuestros clientes y logrado construir
            una sólida reputación en el sector de la seguridad industrial en Perú.</>
        }
        stats={
          <>
            <div className="statItem">
              <span className="statNumber">18</span>
              <span className="statLabel">AÑOS PROTEGIENDO</span>
            </div>
            <div className="statItem">
              <span className="statNumber">100%</span>
              <span className="statLabel">COMPROMISO</span>
            </div>
          </>
        }
      />

      <SectionContainer
        title="DIAJO SAC"
        subtitle="Conoce Nuestra Historia y Valores"
        description="Descubre quiénes somos y qué nos impulsa a trabajar cada día por la seguridad industrial en el Perú."
        align="center"
      >
        <AboutUs
          companyLogoSrc="/images/diajo-logo-image.jpg"
          workerImageSrc="https://res.cloudinary.com/diajosac/image/upload/q_auto,f_auto/v1741485268/assets/snfldf370dh7r4swjrqm.webp"
        />
      </SectionContainer>

      <SectionContainer
        title="NUESTRA CULTURA"
        subtitle="Compromiso y Seguridad"
        description="Nuestro compromiso es proporcionar equipos de protección personal que garanticen la seguridad en cada entorno laboral."
        align="center"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 w-full justify-items-center">
          <FeatureCard
            icon="award"
            title="Excelencia"
            description="Nos dedicamos a ofrecer soluciones industriales de alta calidad, asegurando una respuesta ágil y eficiente para satisfacer las necesidades de nuestros clientes."
          />
          <FeatureCard
            icon="handshake"
            title="Compromiso"
            description="Dedicados a proteger la vida y el bienestar de cada trabajador, siendo este el centro de todas nuestras decisiones y acciones."
          />
          <FeatureCard
            icon="check-circle"
            title="Confianza"
            description="Construimos relaciones duraderas basadas en la transparencia, el respeto y resultados comprobables con nuestros clientes y colaboradores."
          />
        </div>
      </SectionContainer>

      <SectionContainer
        title="NUESTROS LOGROS"
        subtitle="Lo Que Nos Distingue"
        description="A lo largo de nuestra trayectoria, hemos alcanzado importantes hitos que reflejan nuestro compromiso con la excelencia."
        align="center"
      >
        <AchievementsSection />
      </SectionContainer>

      <SectionContainer
        title="NOSOTROS"
        subtitle="Seguridad Para Tu Empresa"
        description="Comprometidos con ofrecerte las mejores soluciones en protección industrial, ayudando a tu empresa a mantener un entorno laboral seguro."
        align="center"
      >
        <ContactList />
      </SectionContainer>

      <SectionContainer
        title=""
        subtitle=""
      >
        <ContactCta />
      </SectionContainer>
    </div>
  );
}
