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
  } catch (err) {
    redirect("/404");
  }

  // To match original behavior of getting 8 related guides from a "random" page
  const randomNumber = Math.floor(Math.random() * 3) + 1;
  const { items: relatedGuides } = await getGuides("server", randomNumber, 8);

  // For prev/next navigation
  const { items: allGuides } = await getGuides("server", 1, 100);
  const index = allGuides.findIndex(g => g.id === currentId);
  const prevGuide = allGuides[index - 1];
  const nextGuide = allGuides[index + 1];

  const pdfUrl = `${process.env.NEXT_PUBLIC_API_URL}/guides/${guide.id}/pdf`;

  return (
    <main className="pt-24 pb-16 bg-gray-50 min-h-screen">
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
    </main>
  );
}
