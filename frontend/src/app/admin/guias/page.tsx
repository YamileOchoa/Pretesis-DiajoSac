"use client";

import React, { useState, useEffect, useCallback } from "react";
import GuidesTable from "@/components/admin/guides-modals/GuidesTable";
import GuideModalNuevo from "@/components/admin/guides-modals/GuideModalNuevo";
import GuideModalVer from "@/components/admin/guides-modals/GuideModalVer";
import GuideModalEliminar from "@/components/admin/guides-modals/GuideModalEliminar";
import {
  getAdminGuides,
  getAdminGuideById,
  createGuideWithDocx,
  updateGuide,
  deleteGuide,
} from "@/libs/api/admin/adminGuideApi";
import type { GuideResponse } from "@/types/Guide";

// ─── Cloudinary upload (solo aquí, en la capa de datos) ─────────────────────
async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", "diajosac");
  fd.append("folder", "diajosac/guides");
  const res = await fetch("https://api.cloudinary.com/v1_1/diajosac/image/upload", {
    method: "POST",
    body: fd,
  });
  const data = await res.json();
  if (!data.secure_url) throw new Error("Error al subir imagen");
  return data.secure_url;
}

export default function AdminGuiasPage() {
  // ── Datos ─────────────────────────────────────────────────────────────────
  const [guides, setGuides] = useState<GuideResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchValue, setSearchValue] = useState("");
  const [searchTimer, setSearchTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  // ── Estado de modales ─────────────────────────────────────────────────────
  const [selectedGuide, setSelectedGuide] = useState<GuideResponse | null>(null);

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [isViewOpen, setIsViewOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const loadGuides = useCallback(async (page: number, search: string) => {
    setLoading(true);
    try {
      const result = await getAdminGuides(page, search);
      setGuides(result.data);
      setTotal(result.total);
      setTotalPages(result.pages);
    } catch {
      // error silencioso — tabla mostrará vacío
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGuides(currentPage, searchValue);
  }, [currentPage, loadGuides]); // searchValue se maneja con debounce aparte

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSearchChange = (val: string) => {
    setSearchValue(val);
    if (searchTimer) clearTimeout(searchTimer);
    const t = setTimeout(() => {
      setCurrentPage(1);
      loadGuides(1, val);
    }, 400);
    setSearchTimer(t);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    loadGuides(page, searchValue);
  };

  const handleNew = () => {
    setSelectedGuide(null);
    setSaveError("");
    setIsNewOpen(true);
  };

  const handleEdit = async (guide: GuideResponse) => {
    // Cargamos datos frescos antes de abrir el modal
    try {
      const fresh = await getAdminGuideById(guide.id);
      setSelectedGuide(fresh);
    } catch {
      setSelectedGuide(guide);
    }
    setSaveError("");
    setIsNewOpen(true);
  };

  const handleView = async (guide: GuideResponse) => {
    try {
      const fresh = await getAdminGuideById(guide.id);
      setSelectedGuide(fresh);
    } catch {
      setSelectedGuide(guide);
    }
    setIsViewOpen(true);
  };

  const handleDelete = (guide: GuideResponse) => {
    setSelectedGuide(guide);
    setDeleteError("");
    setIsDeleteOpen(true);
  };

  // ── onSave: toda la lógica Cloudinary + API vive aquí ────────────────────
  const handleSave = async ({
    title, description, imgFile, docxFile, currentImageUrl, currentFileName,
  }: {
    title: string;
    description: string;
    imgFile: File | null;
    docxFile: File | null;
    currentImageUrl: string;
    currentFileName: string;
  }) => {
    setIsSaving(true);
    setSaveError("");

    try {
      const isEditing = !!selectedGuide;

      if (!isEditing) {
        // CREAR: requiere imagen + docx
        const imageUrl = await uploadImage(imgFile!);
        await createGuideWithDocx(title, description, imageUrl, docxFile!);
      } else {
        // EDITAR: imagen y docx son opcionales
        let imageUrl = currentImageUrl;
        let fileName = currentFileName;

        if (imgFile) {
          imageUrl = await uploadImage(imgFile);
        }

        if (docxFile) {
          // Subir nuevo docx: crear guía temporal, tomar file_name, borrar temporal
          const temp = await createGuideWithDocx(title, description, imageUrl, docxFile);
          fileName = temp.file_name;
          await deleteGuide(temp.id);
        }

        await updateGuide(selectedGuide!.id, {
          title,
          description,
          image_url: imageUrl,
          file_name: fileName,
        });
      }

      setIsNewOpen(false);
      loadGuides(currentPage, searchValue);
    } catch (e: any) {
      setSaveError(e.message ?? "Error al guardar la guía");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedGuide) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteGuide(selectedGuide.id);
      setIsDeleteOpen(false);
      loadGuides(currentPage, searchValue);
    } catch (e: any) {
      setDeleteError(e.message ?? "Error al eliminar");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800">Blog de Seguridad</h1>
        <p className="text-gray-500 text-sm mt-1">Gestión de guías y blogs de seguridad industrial</p>
      </div>

      <GuidesTable
        guides={guides}
        total={total}
        loading={loading}
        currentPage={currentPage}
        totalPages={totalPages}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        onPageChange={handlePageChange}
        onNew={handleNew}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
      />

      <GuideModalNuevo
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        onSuccess={() => {}}
        guide={selectedGuide}
        onSave={handleSave}
        isSaving={isSaving}
        saveError={saveError}
      />

      <GuideModalVer
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        guide={selectedGuide}
      />

      <GuideModalEliminar
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        guide={selectedGuide}
        isDeleting={isDeleting}
        deleteError={deleteError}
      />
    </div>
  );
}
