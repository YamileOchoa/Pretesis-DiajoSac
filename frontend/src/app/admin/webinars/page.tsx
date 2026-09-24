"use client";

import React, { useState, useEffect, useCallback } from "react";
import WebinarsTable from "@/components/admin/webinars-modals/WebinarsTable";
import WebinarModalNuevo from "@/components/admin/webinars-modals/WebinarModalNuevo";
import WebinarModalVer from "@/components/admin/webinars-modals/WebinarModalVer";
import WebinarModalEliminar from "@/components/admin/webinars-modals/WebinarModalEliminar";
import {
  getAdminWebinars,
  createWebinar,
  updateWebinar,
  deleteWebinar,
  getWebinarRegistrations,
} from "@/libs/api/admin/adminWebinarApi";
import type { Webinar } from "@/types/Webinar";
import type { WebinarRegistration } from "@/types/WebinarRegistration";

export default function AdminWebinarsPage() {
  // ── Datos ──────────────────────────────────────────────────────────────
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Estado de modales ──────────────────────────────────────────────────
  const [selectedWebinar, setSelectedWebinar] = useState<Webinar | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [registrations, setRegistrations] = useState<WebinarRegistration[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ── Fetch ──────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminWebinars();
      setWebinars(Array.isArray(res) ? res : res?.data ?? []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleNew = () => {
    setSelectedWebinar(null);
    setSaveError("");
    setIsFormOpen(true);
  };

  const handleEdit = (webinar: Webinar) => {
    setSelectedWebinar(webinar);
    setSaveError("");
    setIsFormOpen(true);
  };

  const handleView = async (webinar: Webinar) => {
    setSelectedWebinar(webinar);
    setRegistrations([]);
    setIsViewOpen(true);
    setLoadingRegistrations(true);
    try {
      const res = await getWebinarRegistrations(webinar.id);
      setRegistrations(Array.isArray(res) ? res : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  const handleDelete = (webinar: Webinar) => {
    setSelectedWebinar(webinar);
    setDeleteError("");
    setIsDeleteOpen(true);
  };

  const handleSave = async (data: { title: string; description: string; event_date: string; start_time: string; end_time: string }) => {
    setIsSaving(true);
    setSaveError("");
    try {
      if (selectedWebinar) {
        await updateWebinar(selectedWebinar.id, data);
      } else {
        await createWebinar(data);
      }
      setIsFormOpen(false);
      loadData();
    } catch (e: any) {
      setSaveError(e.message ?? "Error al guardar el webinar");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedWebinar) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteWebinar(selectedWebinar.id);
      setIsDeleteOpen(false);
      loadData();
    } catch (e: any) {
      setDeleteError(e.message ?? "Error al eliminar el webinar");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Webinars</h1>
          <p className="text-gray-500 text-sm mt-1">Gestión de webinars, fechas e inscripciones</p>
        </div>
        <button
          onClick={loadData}
          className="text-sm px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-md transition"
        >
          Recargar
        </button>
      </div>

      <WebinarsTable
        webinars={webinars}
        loading={loading}
        onNew={handleNew}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
      />

      <WebinarModalNuevo
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        webinar={selectedWebinar}
        onSave={handleSave}
        isSaving={isSaving}
        saveError={saveError}
      />

      <WebinarModalVer
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        webinar={selectedWebinar}
        registrations={registrations}
        loadingRegistrations={loadingRegistrations}
      />

      <WebinarModalEliminar
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        webinar={selectedWebinar}
        isDeleting={isDeleting}
        deleteError={deleteError}
      />
    </div>
  );
}
