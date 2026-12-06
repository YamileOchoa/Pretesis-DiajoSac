import React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";
import { getGuideById, getGuides } from "@/libs/api/guideApi";
import RelatedGuides from "@/components/RelatedGuides";
import PdfViewer from "@/components/PdfViewer";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function GuideDetailPage({ params }: PageProps) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    redirect("/404");
  }

  const currentId = parseInt(id);
  
  let guide;
  try {
    guide = await getGuideById("server", currentId);
  } catch (err: any) {
    if (err?.status >= 500 || err?.isNetworkError || err?.isServiceUnavailable) {
      return (
        <div className="pb-16 pt-16 bg-gray-50 flex-grow">
          <div className="max-w-[700px] mx-auto px-4 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              No pudimos cargar la guía en este momento
            </h1>
            <p className="text-gray-600 mb-6">
              {err?.message || "El servicio no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos."}
            </p>
            <div className="flex justify-center gap-3">
              <a
                href={`/guias/${currentId}`}
                className="px-5 py-2.5 bg-[#01b051] text-white font-semibold rounded-xl hover:bg-[#019645] transition-colors"
              >
                Reintentar
              </a>
              <Link
                href="/guias"
                className="px-5 py-2.5 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-100 transition-colors"
              >
                Volver a guías
              </Link>
            </div>
          </div>
        </div>
      );
    }
    redirect("/404");
  }

  // To match original behavior of getting 8 related guides from a "random" page
  let relatedGuides: Awaited<ReturnType<typeof getGuides>>["items"] = [];
  let allGuides: Awaited<ReturnType<typeof getGuides>>["items"] = [];
  try {
    const randomNumber = Math.floor(Math.random() * 3) + 1;
    const [relatedRes, allRes] = await Promise.allSettled([
      getGuides("server", randomNumber, 8),
      getGuides("server", 1, 100),
    ]);
    if (relatedRes.status === "fulfilled") relatedGuides = relatedRes.value.items;
    if (allRes.status === "fulfilled") allGuides = allRes.value.items;
  } catch {
    relatedGuides = [];
    allGuides = [];
  }
  const index = allGuides.findIndex(g => g.id === currentId);
  const prevGuide = allGuides[index - 1];
  const nextGuide = allGuides[index + 1];

  const pdfUrl = `/api/guides/${guide.id}/pdf`;

  return (
    <div className="pb-16 pt-8 bg-gray-50 flex-grow">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/guias" className="inline-flex items-center gap-2 text-[#01b051] font-medium hover:text-[#019645] transition-colors mb-4">
            <ArrowLeft size={18} />
            <span>Volver a guías</span>
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
            {guide.title}
          </h1>
        </div>

        <section className="space-y-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              {prevGuide && (
                <Button
                  tag="a"
                  href={`/guias/${prevGuide.id}`}
                  variant="outline"
                  color="primary"
                  size="sm"
                >
                  <ChevronLeft size={16} />
                  Atrás
                </Button>
              )}
              {nextGuide && (
                <Button
                  tag="a"
                  href={`/guias/${nextGuide.id}`}
                  variant="outline"
                  color="primary"
                  size="sm"
                >
                  Siguiente
                  <ChevronRight size={16} />
                </Button>
              )}
            </div>
          </div>

          <PdfViewer url={pdfUrl} />

          <RelatedGuides guides={relatedGuides} />
        </section>
      </div>
    </div>
  );
}
