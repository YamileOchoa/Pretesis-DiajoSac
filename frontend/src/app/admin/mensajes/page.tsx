"use client";

import React, { useState, useEffect } from "react";
import MensajesStats from "@/components/admin/messages/MensajesStats";
import MensajesTable from "@/components/admin/messages/MensajesTable";
import MensajesModals from "@/components/admin/messages/MensajesModals";
import QuoteModal from "@/components/admin/messages/QuoteModal";
import { Toaster } from "react-hot-toast";

import {
  getAdminContacts,
  deleteContact,
  toggleRespondContact,
} from "@/libs/api/admin/adminContactApi";
import {
  getAllRegistrations,
  toggleRespondRegistration,
} from "@/libs/api/admin/adminWebinarApi";

export default function AdminMensajesPage() {
  // Datos
  const [contacts, setContacts] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Tab activo
  const [activeTab, setActiveTab] = useState<"contacts" | "registrations">(
    "contacts",
  );

  // Estado modales
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [currentItem, setCurrentItem] = useState<any>(null);
  const [quoteContact, setQuoteContact] = useState<any>(null);
  const [currentType, setCurrentType] = useState<"contact" | "registration">(
    "contact",
  );

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [contactsResult, registrationsResult] = await Promise.allSettled([
        getAdminContacts(),
        getAllRegistrations(),
      ]);

      setContacts(
        contactsResult.status === "fulfilled"
          ? (contactsResult.value ?? [])
          : [],
      );
      setRegistrations(
        registrationsResult.status === "fulfilled"
          ? (registrationsResult.value ?? [])
          : [],
      );
    } catch (e) {
      setError("Error al cargar los mensajes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handlers para abrir modales
  const handleOpenDetail = (item: any, type: "contact" | "registration") => {
    setCurrentItem(item);
    setCurrentType(type);
    setIsDetailOpen(true);
  };

  const handleOpenConfirm = (item: any, type: "contact" | "registration") => {
    setCurrentItem(item);
    setCurrentType(type);
    setConfirmError("");
    setIsConfirmOpen(true);
  };

  const handleOpenDelete = (item: any) => {
    setCurrentItem(item);
    setCurrentType("contact");
    setDeleteError("");
    setIsDeleteOpen(true);
  };

  const handleOpenConfirmFromDetail = () => {
    setConfirmError("");
    setIsConfirmOpen(true);
  };

  const handleOpenDeleteFromDetail = () => {
    setDeleteError("");
    setIsDeleteOpen(true);
  };

  // Handlers para acciones API
  const handleConfirmRespond = async () => {
    if (!currentItem) return;
    setIsConfirming(true);
    setConfirmError("");

    try {
      if (currentType === "contact") {
        const updated = await toggleRespondContact(currentItem.id);
        setContacts((prev) =>
          prev.map((c) => (c.id === currentItem.id ? updated : c)),
        );
      } else {
        const updated = await toggleRespondRegistration(currentItem.id);
        setRegistrations((prev) =>
          prev.map((r) => (r.id === currentItem.id ? updated : r)),
        );
      }
      setIsConfirmOpen(false);

      // Si el detalle estaba abierto, actualizarlo también
      if (isDetailOpen) {
        setCurrentItem((prev: any) => ({
          ...prev,
          is_responded: !prev.is_responded,
        }));
      }
    } catch (err: any) {
      setConfirmError(err.message || "Error al actualizar estado");
    } finally {
      setIsConfirming(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!currentItem) return;
    setIsDeleting(true);
    setDeleteError("");

    try {
      await deleteContact(currentItem.id);
      setContacts((prev) => prev.filter((c) => c.id !== currentItem.id));
      setIsDeleteOpen(false);
    } catch (err: any) {
      setDeleteError(err.message || "Error al eliminar");
    } finally {
      setIsDeleting(false);
    }
  };

  // Cuando la cotización cambia de estado se refleja en la fila; al enviarla,
  // el mensaje se marca como respondido (si aún no lo estaba)
  const handleQuoteStatusChange = async (status: string) => {
    if (!quoteContact) return;
    const contactId = quoteContact.id;
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId ? { ...c, quote_status: status } : c,
      ),
    );
    if (status === "enviada" && !quoteContact.is_responded) {
      try {
        const updated = await toggleRespondContact(contactId);
        setContacts((prev) =>
          prev.map((c) => (c.id === contactId ? updated : c)),
        );
        setQuoteContact(updated);
      } catch {
        // si falla, el admin puede marcarlo manualmente
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Toaster position="top-right" />
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Mensajes</h1>
          <p className="text-gray-500 text-sm mt-1">
            Bandeja de entrada de contactos y registros
          </p>
        </div>
        <button
          onClick={loadData}
          className="text-sm px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-md transition"
        >
          Recargar
        </button>
      </div>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg">
          {error}
        </div>
      ) : (
        <>
          <MensajesStats
            contactsCount={contacts.length}
            registrationsCount={registrations.length}
          />

          <MensajesTable
            contacts={contacts}
            registrations={registrations}
            loading={loading}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenDetail={handleOpenDetail}
            onOpenConfirm={handleOpenConfirm}
            onOpenDelete={handleOpenDelete}
          />
        </>
      )}

      <MensajesModals
        isDetailOpen={isDetailOpen}
        onCloseDetail={() => setIsDetailOpen(false)}
        isConfirmOpen={isConfirmOpen}
        onCloseConfirm={() => setIsConfirmOpen(false)}
        onConfirmRespond={handleConfirmRespond}
        isConfirming={isConfirming}
        confirmError={confirmError}
        isDeleteOpen={isDeleteOpen}
        onCloseDelete={() => setIsDeleteOpen(false)}
        onConfirmDelete={handleConfirmDelete}
        isDeleting={isDeleting}
        deleteError={deleteError}
        currentItem={currentItem}
        currentType={currentType}
        onOpenConfirmFromDetail={handleOpenConfirmFromDetail}
        onOpenDeleteFromDetail={handleOpenDeleteFromDetail}
        onOpenQuote={() => setQuoteContact(currentItem)}
      />

      {quoteContact?.quote_id && (
        <QuoteModal
          quoteId={quoteContact.quote_id}
          onClose={() => setQuoteContact(null)}
          onStatusChange={handleQuoteStatusChange}
        />
      )}
    </div>
  );
}
