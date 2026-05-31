"use client";

import React, { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import Button from "@/components/ui/Button";

interface PdfViewerProps {
  url: string;
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const renderTaskRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadPdf = async () => {
      try {
        setLoading(true);
        setError(false);
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjs.getDocument(url);
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setTotalPages(pdf.numPages);
        renderPage(1, pdf);
        setLoading(false);
      } catch (err) {
        console.error("Error loading PDF:", err);
        setError(true);
        setLoading(false);
      }
    };

    loadPdf();
  }, [url]);


  const renderPage = async (pageNum: number, doc = pdfDoc) => {
  if (!doc || !canvasRef.current) return;

  try {
    const page = await doc.getPage(pageNum);

    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const renderContext = {
      canvasContext: context,
      viewport,
    };

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {}
    }

    renderTaskRef.current = page.render(renderContext);

    await renderTaskRef.current.promise;

  } catch (err: any) {
    if (err?.name !== "RenderingCancelledException") {
      console.error(err);
    }
  }
};

  const handlePrev = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden flex flex-col">
      <div className="flex items-center justify-between p-4 border-bottom border-gray-100 flex-wrap gap-4">
        {totalPages > 1 && (
          <div className="flex items-center gap-4">
            <Button
              tag="button"
              variant="outline"
              color="primary"
              size="sm"
              onClick={handlePrev}
              disabled={currentPage <= 1 || loading}
            >
              <ChevronLeft size={18} />
              Atrás
            </Button>

            <span className="text-sm font-medium text-gray-600 bg-gray-50 px-3 py-1 rounded-lg">
              Página {currentPage} de {totalPages}
            </span>

            <Button
              tag="button"
              variant="outline"
              color="primary"
              size="sm"
              onClick={handleNext}
              disabled={currentPage >= totalPages || loading}
            >
              Siguiente
              <ChevronRight size={18} />
            </Button>
          </div>
        )}

        <Button
          tag="a"
          href={url}
          target="_blank"
          variant="ghost"
          color="primary"
          size="sm"
        >
          <Download size={18} />
          Descargar
        </Button>
      </div>

      <div className="relative min-h-[400px] bg-gray-50 flex justify-center p-4 overflow-auto">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gray-50/80 z-10">
            <div className="w-10 h-10 border-4 border-[#01b051]/20 border-t-[#01b051] rounded-full animate-spin"></div>
            <p className="text-gray-500 font-medium">Cargando documento...</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center bg-gray-50">
            <div className="text-red-500 bg-red-50 p-4 rounded-full">
              <AlertCircle size={32} />
            </div>
            <p className="text-red-600 font-medium">Error al cargar el documento. Por favor, intente nuevamente.</p>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={`shadow-2xl bg-white max-w-full h-auto rounded-sm ${loading ? 'opacity-0' : 'opacity-100'}`}
        />
      </div>
    </div>
  );
}

function AlertCircle({ size }: { size: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
