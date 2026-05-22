import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import SectionContainer from "@/components/section-container/SectionContainer";
import FeaturedVideo from "@/components/featured-video/FeaturedVideo";
import VideoCard from "@/components/cards/video-card/VideoCard";
import Pagination from "@/components/pagination/Pagination";
import WebinarCalendar from "@/components/webinar/WebinarCalendar";
import ContactWebinar from "@/components/contact-form/ContactWebinar";
import Button from "@/components/ui/Button";
import { getTrainingVideosApi } from "@/libs/api/trainingVideoApi";
import { getWebinarsApi } from "@/libs/api/webinarApi";
import type { Webinar } from "@/types/Webinar";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function CapacitacionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const PAGE_SIZE = 8;

  let webinars: Webinar[] = [];
  try {
    webinars = await getWebinarsApi("server");
  } catch (error) {
    console.error("Error al cargar webinars:", error);
  }

  let allForFeatured: any[] = [];
  try {
    const res = await getTrainingVideosApi("server", undefined, 1, 100);
    allForFeatured = res.items;
  } catch (error) {
    console.error("Error al cargar videos destacados:", error);
  }
  const featuredVideo = allForFeatured.find((v) => v.is_featured === 1 && v.is_active === 1);

  let regularVideos: any[] = [];
  let totalPages = 1;
  try {
    const res = await getTrainingVideosApi(
      "server",
      undefined,
      currentPage,
      PAGE_SIZE,
      true
    );
    regularVideos = res.items;
    totalPages = res.pages;
  } catch (error) {
    console.error("Error al cargar videos de capacitación:", error);
  }

  return (
    <div className="w-full flex-grow">
      <HeroSection
        backgroundUrl="/images/capacitacion.webp"
        title={<>Aprende <span className="text-[#01b051]">Seguridad Industrial</span> con Expertos</>}
        paragraph="Accede a videos educativos y recursos especializados en seguridad industrial. Capacita a tu equipo en el uso correcto de EPP y la prevención de riesgos laborales. Contenido práctico diseñado para fortalecer la cultura preventiva en tu empresa. Próximamente incorporaremos webinars y sesiones en vivo con expertos."
        button={
          <Button tag="a" variant="normal" color="primary" href="#videos">
            Ver Videos
          </Button>
        }
      />

      {featuredVideo && (
        <SectionContainer
          id="video-destacado"
          title="VIDEO DESTACADO"
          subtitle={featuredVideo.title}
          description={featuredVideo.description}
          align="center"
        >
          <FeaturedVideo video={featuredVideo} />
        </SectionContainer>
      )}

      {regularVideos.length > 0 && (
        <SectionContainer
          id="videos"
          title="APRENDE A TU RITMO"
          subtitle="Videos de Capacitación"
          description="Explora nuestra biblioteca de videos educativos sobre seguridad industrial, EPPs y mejores prácticas laborales."
          align="center"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-8 max-w-[1400px] mx-auto">
            {regularVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              baseUrl="/capacitacion"
            />
          </div>
        </SectionContainer>
      )}

      {webinars.length > 0 && (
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
      )}
    </div>
  );
}
