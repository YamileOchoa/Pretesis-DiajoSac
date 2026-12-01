import React from "react";
import HeroSection from "@/components/hero-section/HeroSection";
import SectionContainer from "@/components/section-container/SectionContainer";
import ServicesSection from "@/components/services-section/ServicesSection";
import CategoriesGrid from "@/components/categories-grid/CategoriesGrid";
import BrandsCarousel from "@/components/brands-carousel/BrandsCarousel";
import ContactList from "@/components/contact-list/ContactList";
import LocationInfo from "@/components/location-info/LocationInfo";
import FormSection from "@/components/form-section/FormSection";
import Button from "@/components/ui/Button";
import PersonalizedRecommendations from "@/components/PersonalizedRecommendations";
import { getCategories } from "@/libs/api/categoryApi";
import { getBrands } from "@/libs/api/brandApi";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let brands: Awaited<ReturnType<typeof getBrands>> = [];
  let categoriesError = false;
  let brandsError = false;

  const [catResult, brandResult] = await Promise.allSettled([
    getCategories("server"),
    getBrands("server"),
  ]);

  if (catResult.status === "fulfilled") {
    categories = catResult.value;
  } else {
    categoriesError = true;
    console.warn("HomePage: no se pudieron cargar las categorías:", catResult.reason?.message || catResult.reason);
  }

  if (brandResult.status === "fulfilled") {
    brands = brandResult.value.filter((brand) => brand.image_url !== "");
  } else {
    brandsError = true;
    console.warn("HomePage: no se pudieron cargar las marcas:", brandResult.reason?.message || brandResult.reason);
  }

  return (
    <div className="w-full flex-grow">
      <HeroSection
        backgroundUrl="/images/portada-inicio.webp"
        title={
          <>Protege a tu equipo de colaboradores con <span className="text-[#01b051]">EPPs</span> de calidad</>
        }
        paragraph={
          <>Con más de <span className="text-[#01b051] font-bold">18 años</span> de experiencia, ofrecemos una amplia gama de productos para la seguridad de tus operarios.</>
        }
        slogan="¡Trabajemos más seguros!"
        button={
          <Button
            tag="a"
            variant="normal"
            color="primary"
            href="/productos"
          >
            Ver Productos
          </Button>
        }
      />

      <PersonalizedRecommendations />

      <SectionContainer
        id="servicios"
        title="NUESTROS SERVICIOS"
        subtitle="¿Qué Ofrecemos?"
        description="Todo lo que tu equipo necesita en seguridad industrial, desde EPPs hasta productos de limpieza y primeros auxilios."
        align="left"
      >
        <ServicesSection />
      </SectionContainer>

      <SectionContainer
        title="NUESTRAS CATEGORÍAS"
        subtitle="Encuentra lo que tu Equipo Necesita"
        description="Desde seguridad personal hasta productos para primeros auxilios y limpieza, tenemos lo que tu equipo necesita."
        align="left"
      >
        {categoriesError ? (
          <div className="p-6 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
            <p className="font-medium">No pudimos cargar las categorías en este momento.</p>
            <p className="text-sm mt-1">Por favor, intenta recargar la página en unos momentos.</p>
          </div>
        ) : (
          <CategoriesGrid categories={categories} />
        )}
      </SectionContainer>

      <SectionContainer
        title="MARCAS CON LAS QUE TRABAJAMOS"
        subtitle="Alianzas con los Mejores del Sector"
        description="Contamos con el respaldo de marcas líderes en seguridad industrial y protección para garantizar la calidad y confianza de nuestros productos."
        align="left"
      >
        {brandsError ? (
          <div className="p-6 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
            <p className="font-medium">No pudimos cargar las marcas en este momento.</p>
            <p className="text-sm mt-1">Por favor, intenta recargar la página en unos momentos.</p>
          </div>
        ) : (
          <BrandsCarousel brands={brands} />
        )}
      </SectionContainer>

      <SectionContainer
        title="CONTACTO"
        subtitle="Contáctanos Para Cualquier Consulta"
        description="Si tienes dudas o necesitas más información, por favor envíanos tu consulta y nos pondremos en contacto contigo lo antes posible."
        align="left"
      >
        <FormSection />
      </SectionContainer>

      <SectionContainer
        title="NUESTRO EQUIPO"
        subtitle="Conoce a los Profesionales Detrás de la Empresa"
        description="Un equipo de profesionales comprometidos con brindarte el mejor servicio y apoyo en todo momento."
        align="left"
      >
        <ContactList />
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
