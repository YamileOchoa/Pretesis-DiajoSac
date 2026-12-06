import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import SectionContainer from "@/components/section-container/SectionContainer";
import GuideCard from "@/components/guide-card/GuideCard";
import Pagination from "@/components/pagination/Pagination";
import { getGuides } from "@/libs/api/guideApi";
import Image from "next/image";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

export default async function GuiasPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const search = params.search || "";
  const pageSize = 8;

  let guides: Awaited<ReturnType<typeof getGuides>>["items"] = [];
  let totalPages = 1;
  let guidesError: string | null = null;

  try {
    const res = await getGuides("server", currentPage, pageSize, search);
    guides = res.items;
    totalPages = res.pages;
  } catch (error: any) {
    guidesError =
      error?.message ||
      "El servicio no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos.";
    console.warn("GuiasPage: no se pudieron cargar las guías:", guidesError);
  }

  const baseUrl = `/guias${search ? `?search=${encodeURIComponent(search)}` : ""}`;

  return (
    <div className="w-full flex-grow">
      <HeroSection 
        backgroundUrl="/images/blog-seguridad.webp" 
        darkHero={false}
        title={<>Conozca nuestro <span className="text-[#01b051]">blog de seguridad</span> en el trabajo</>}
        paragraph={<>En esta sección, encontrarás recursos clave con recomendaciones prácticas para mantene
        r un <span className="text-[#01b051]">entorno laboral seguro.</span> Nuestros blogs están diseñados 
        para ayudar a empresas y trabajadores a cumplir con las mejores prácticas en seguridad industrial.</>}
        stats={
          <>
            <div className="statItem">
              <span className="statNumber">100+</span>
              <span className="statLabel">GUÍAS DISPONIBLES</span>
            </div>
            <div className="statItem">
              <span className="statNumber">100%</span>
              <span className="statLabel">GRATIS</span>
            </div>
          </>
        }
      >
      </HeroSection>

      <SectionContainer
        title="RECURSOS DE SEGURIDAD"
        subtitle="Nuestro Blog de Seguridad"
        description="Explora más de 100 blogs especializados diseñados para ayudarte a implementar las mejores prácticas de seguridad en tu entorno laboral."
        align="center"
      >
        <div className="max-w-[620px] mx-auto w-full mb-8">
          <form action="/guias" method="get" className="flex gap-4">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Buscar blog de seguridad..."
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#01b051] focus:ring-2 focus:ring-[#01b051]/10 transition-all"
            />
            <button 
              type="submit"
              className="px-6 py-3 bg-[#01b051] text-white font-semibold rounded-xl hover:bg-[#019645] transition-colors"
            >
              Buscar
            </button>
          </form>
        </div>

        <div id="guides-container">
          {guidesError ? (
            <div className="text-center py-12 px-6 max-w-lg mx-auto bg-amber-50 border border-amber-200 rounded-2xl">
              <p className="text-gray-900 font-semibold text-lg mb-2">
                No pudimos cargar las guías en este momento
              </p>
              <p className="text-gray-600 mb-6">{guidesError}</p>
              <a
                href={`${baseUrl}${baseUrl.includes("?") ? "&" : "?"}page=${currentPage}`}
                className="inline-block px-6 py-3 bg-[#01b051] text-white font-semibold rounded-xl hover:bg-[#019645] transition-colors"
              >
                Reintentar
              </a>
            </div>
          ) : guides.length === 0 ? (
            <div className="text-center py-16 flex flex-col items-center">
              <Image
                src="/images/no-results.png"
                alt="No se encontraron resultados"
                width={280}
                height={280}
                className="mb-6 opacity-80"
              />
              <p className="text-gray-500 text-lg">No se encontraron resultados para tu búsqueda</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mt-8">
              {guides.map((guide) => (
                <GuideCard key={guide.id} guide={guide} />
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-12 flex justify-center">
            <Pagination 
              currentPage={currentPage} 
              totalPages={totalPages} 
              baseUrl={baseUrl} 
            />
          </div>
        )}
      </SectionContainer>
    </div>
  );
}
