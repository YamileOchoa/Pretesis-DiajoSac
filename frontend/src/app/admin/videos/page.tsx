"use client";

import React, { useState, useEffect, useCallback } from "react";
import VideosTable from "@/components/admin/videos-modals/VideosTable";
import VideoModalNuevo from "@/components/admin/videos-modals/VideoModalNuevo";
import VideoModalVer from "@/components/admin/videos-modals/VideoModalVer";
import VideoModalEliminar from "@/components/admin/videos-modals/VideoModalEliminar";
import {
  getAdminVideos,
  createVideo,
  updateVideo,
  deleteVideo,
  getAdminVideoCategories,
  createVideoCategory,
} from "@/libs/api/admin/adminVideoApi";
import type { TrainingVideo } from "@/types/TrainingVideo";
import type { VideoCategory } from "@/types/VideoCategory";

export default function AdminVideosPage() {
  // ── Datos ──────────────────────────────────────────────────────────────
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [categories, setCategories] = useState<VideoCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Estado de modales ──────────────────────────────────────────────────
  const [selectedVideo, setSelectedVideo] = useState<TrainingVideo | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [isViewOpen, setIsViewOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ── Fetch ──────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [videosResult, catsResult] = await Promise.allSettled([
        getAdminVideos(),
        getAdminVideoCategories(),
      ]);
      setVideos(videosResult.status === "fulfilled" ? (videosResult.value ?? []) : []);
      setCategories(catsResult.status === "fulfilled" ? (catsResult.value ?? []) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Helpers ────────────────────────────────────────────────────────────
  const getCategoryName = (id: number) =>
    categories.find((c) => c.id === id)?.name ?? `Cat. ${id}`;

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleNew = () => {
    setSelectedVideo(null);
    setSaveError("");
    setIsFormOpen(true);
  };

  const handleEdit = (video: TrainingVideo) => {
    setSelectedVideo(video);
    setSaveError("");
    setIsFormOpen(true);
  };

  const handleView = (video: TrainingVideo) => {
    setSelectedVideo(video);
    setIsViewOpen(true);
  };

  const handleDelete = (video: TrainingVideo) => {
    setSelectedVideo(video);
    setDeleteError("");
    setIsDeleteOpen(true);
  };

  // onSave: crear nuevo video
  const handleSave = async ({
    youtubeUrl, categoryId, isFeatured,
  }: { youtubeUrl: string; categoryId: number; isFeatured: boolean }) => {
    setIsSaving(true);
    setSaveError("");
    try {
      await createVideo({ youtube_url: youtubeUrl, category_id: categoryId, is_featured: isFeatured });
      setIsFormOpen(false);
      loadData();
    } catch (e: any) {
      setSaveError(e.message ?? "Error al guardar el video");
    } finally {
      setIsSaving(false);
    }
  };

  // onUpdate: editar video existente
  const handleUpdate = async ({
    categoryId, isFeatured, isNew, isActive,
  }: { categoryId: number; isFeatured: boolean; isNew: boolean; isActive: boolean }) => {
    if (!selectedVideo) return;
    setIsSaving(true);
    setSaveError("");
    try {
      await updateVideo(selectedVideo.id, {
        category_id: categoryId,
        is_featured: isFeatured,
        is_new: isNew,
        is_active: isActive,
      });
      setIsFormOpen(false);
      loadData();
    } catch (e: any) {
      setSaveError(e.message ?? "Error al actualizar el video");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCategory = async (name: string) => {
    await createVideoCategory({ name });
    // Recargar categorías después de crear
    try {
      const cats = await getAdminVideoCategories();
      setCategories(cats ?? []);
    } catch {}
  };

  const handleConfirmDelete = async () => {
    if (!selectedVideo) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteVideo(selectedVideo.id);
      setIsDeleteOpen(false);
      loadData();
    } catch (e: any) {
      setDeleteError(e.message ?? "Error al eliminar el video");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Videos</h1>
          <p className="text-gray-500 text-sm mt-1">Gestión de videos de capacitación y sus categorías</p>
        </div>
        <button
          onClick={loadData}
          className="text-sm px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-md transition"
        >
          Recargar
        </button>
      </div>

      <VideosTable
        videos={videos}
        categories={categories}
        loading={loading}
        onNew={handleNew}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
      />

      <VideoModalNuevo
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        video={selectedVideo}
        categories={categories}
        onSave={handleSave}
        onUpdate={handleUpdate}
        onCreateCategory={handleCreateCategory}
        isSaving={isSaving}
        saveError={saveError}
      />

      <VideoModalVer
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        video={selectedVideo}
        categoryName={selectedVideo ? getCategoryName(selectedVideo.category_id) : ""}
      />

      <VideoModalEliminar
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        video={selectedVideo}
        isDeleting={isDeleting}
        deleteError={deleteError}
      />
    </div>
  );
}
