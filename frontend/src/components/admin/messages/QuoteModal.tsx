"use client";

import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  createQuotePdf,
  fetchQuotePdf,
  generateQuoteWithAI,
  getQuote,
  quoteErrorMessage,
  saveQuote,
  sendQuote,
  setQuoteResult,
} from "@/libs/api/admin/adminQuoteApi";
import type { Money, QuoteDetail, QuoteStatus } from "@/types/AdminQuote";

export const QUOTE_STATUS_STYLES: Record<QuoteStatus, string> = {
  pendiente: "bg-yellow-100 text-yellow-800",
  en_proceso: "bg-blue-100 text-blue-800",
  enviada: "bg-purple-100 text-purple-800",
  aceptada: "bg-green-100 text-green-800",
  rechazada: "bg-red-100 text-red-800",
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  pendiente: "Pendiente",
  en_proceso: "En proceso",
  enviada: "Enviada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
};

const STATUS_STYLES = QUOTE_STATUS_STYLES;
const STATUS_LABELS = QUOTE_STATUS_LABELS;

interface DraftItem {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: string; // texto para poder editar cómodamente; vacío = precio del catálogo
}

const formatMoney = (value: Money) => {
  if (value === null || value === undefined || value === "") return "—";
  return `S/ ${Number(value).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const isLocked = (status: QuoteStatus) =>
  ["enviada", "aceptada", "rechazada"].includes(status);

interface ConfirmState {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => void;
}

interface QuoteModalProps {
  quoteId: string;
  onClose: () => void;
  // Avisa al padre cada vez que cambia el estado de la cotización
  onStatusChange?: (status: QuoteStatus) => void;
}

export default function QuoteModal({
  quoteId,
  onClose,
  onStatusChange,
}: QuoteModalProps) {
  const [detail, setDetail] = useState<QuoteDetail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [notes, setNotes] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const lastStatus = useRef<QuoteStatus | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const applyDetail = (d: QuoteDetail) => {
    setDetail(d);
    setItems(
      d.items.map((it) => ({
        product_id: it.product_id,
        product_name: it.product_name,
        quantity: it.quantity,
        unit_price: it.unit_price === null ? "" : String(Number(it.unit_price)),
      })),
    );
    setNotes(d.admin_notes ?? "");
    setDirty(false);
    // Solo se avisa cuando el estado realmente cambia (no al abrir el modal)
    if (lastStatus.current !== null && lastStatus.current !== d.status)
      onStatusChange?.(d.status);
    lastStatus.current = d.status;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await getQuote(quoteId);
        if (!cancelled) applyDetail(d);
      } catch (e) {
        if (!cancelled) setLoadError(quoteErrorMessage(e));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteId]);

  const refresh = async (id: string) => applyDetail(await getQuote(id));

  // Envoltorio común: bloquea botones, muestra errores y refresca
  const run = async (
    key: string,
    action: () => Promise<void>,
    okMessage?: string,
  ) => {
    if (!detail) return;
    setBusy(key);
    try {
      await action();
      await refresh(detail.id);
      if (okMessage) toast.success(okMessage);
    } catch (e) {
      toast.error(quoteErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const draftPayload = () =>
    items.map((it) => ({
      product_id: it.product_id,
      quantity: it.quantity,
      unit_price: it.unit_price.trim() === "" ? null : Number(it.unit_price),
    }));

  const doGenerate = () =>
    run(
      "generate",
      () => generateQuoteWithAI(detail!.id),
      "Cotización generada con los precios del catálogo",
    );

  const handleGenerate = () => {
    if (!dirty) return doGenerate();
    setConfirm({
      title: "Hay cambios sin guardar",
      message:
        "Generar con IA volverá a cargar los productos y precios del catálogo, y perderás lo que editaste.",
      confirmLabel: "Generar de todos modos",
      onConfirm: doGenerate,
    });
  };

  const handleSave = () => {
    if (items.length === 0) {
      toast.error("Debe haber al menos un producto");
      return;
    }
    if (
      items.some(
        (it) =>
          it.unit_price.trim() !== "" && Number.isNaN(Number(it.unit_price)),
      )
    ) {
      toast.error("Hay un precio con formato inválido");
      return;
    }
    return run(
      "save",
      () => saveQuote(detail!.id, draftPayload(), notes.trim() || null),
      "Cambios guardados",
    );
  };

  const openPdfTab = async (id: string) => {
    // Se abre la pestaña primero para que el navegador no la bloquee como popup
    const tab = window.open("", "_blank");
    try {
      const blob = await fetchQuotePdf(id);
      const url = URL.createObjectURL(
        new Blob([blob], { type: "application/pdf" }),
      );
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      toast.error(quoteErrorMessage(e));
    }
  };

  const handlePdf = async () => {
    if (!detail) return;
    if (dirty) {
      toast.error("Guarda los cambios antes de generar el PDF");
      return;
    }
    setBusy("pdf");
    try {
      await createQuotePdf(detail.id);
      await refresh(detail.id);
      toast.success("PDF generado con los precios del catálogo");
      await openPdfTab(detail.id);
    } catch (e) {
      toast.error(quoteErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleSend = () => {
    if (!detail) return;
    setConfirm({
      title: "¿Enviar la cotización?",
      message: (
        <>
          Se enviará el PDF por correo a{" "}
          <strong>{detail.contact.sender_email}</strong>
          {detail.total !== null && (
            <>
              {" "}
              por un total de <strong>{formatMoney(detail.total)}</strong>
            </>
          )}
          . Después ya no podrás modificarla.
        </>
      ),
      confirmLabel: "Sí, enviar",
      onConfirm: () =>
        run(
          "send",
          () => sendQuote(detail.id),
          "Cotización enviada por correo",
        ),
    });
  };

  const locked = detail ? isLocked(detail.status) : false;

  const updateItem = (index: number, patch: Partial<DraftItem>) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    );
    setDirty(true);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
    setDirty(true);
  };

  const handleClose = () => {
    if (!dirty) return onClose();
    setConfirm({
      title: "Hay cambios sin guardar",
      message:
        "Si cierras ahora, perderás los cambios que hiciste en la cotización.",
      confirmLabel: "Cerrar sin guardar",
      tone: "danger",
      onConfirm: onClose,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={handleClose}
      >
        <div
          className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Cotización</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 text-lg"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>

          {loadError ? (
            <p className="text-sm text-red-600">{loadError}</p>
          ) : !detail ? (
            <p className="text-sm text-gray-500">Cargando…</p>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">
                    {detail.contact.sender_company}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {detail.contact.sender_first_name}{" "}
                    {detail.contact.sender_last_name} ·{" "}
                    {detail.contact.sender_email} ·{" "}
                    {detail.contact.sender_phone}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${STATUS_STYLES[detail.status]}`}
                >
                  {STATUS_LABELS[detail.status]}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-1">
                  Mensaje del cliente
                </h3>
                <pre className="whitespace-pre-wrap text-sm text-gray-600 bg-gray-50 rounded-lg p-3 font-sans">
                  {detail.contact.message}
                </pre>
              </div>

              {!locked && (
                <button
                  onClick={handleGenerate}
                  disabled={busy !== null}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-green-700 text-white font-medium hover:bg-green-800 disabled:opacity-50"
                >
                  {busy === "generate"
                    ? "Generando…"
                    : detail.items.length > 0
                      ? "Regenerar cotización con IA"
                      : "Generar cotización con IA"}
                </button>
              )}

              {detail.ai_notes && (
                <div className="text-sm bg-yellow-50 border border-yellow-200 text-yellow-900 rounded-lg p-3 whitespace-pre-wrap">
                  <strong className="block mb-1">Avisos de la IA</strong>
                  {detail.ai_notes}
                </div>
              )}

              {items.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">
                    Productos y precios (S/ con IGV)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b">
                          <th className="py-2 pr-2">Producto</th>
                          <th className="py-2 px-2 w-24">Cant.</th>
                          <th className="py-2 px-2 w-32">P. unit.</th>
                          <th className="py-2 pl-2 w-28 text-right">
                            Subtotal
                          </th>
                          {!locked && <th className="w-8" />}
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((it, i) => {
                          const price =
                            it.unit_price.trim() === ""
                              ? null
                              : Number(it.unit_price);
                          const sub =
                            price === null || Number.isNaN(price)
                              ? null
                              : price * it.quantity;
                          return (
                            <tr
                              key={`${it.product_id}-${i}`}
                              className="border-b border-gray-100"
                            >
                              <td className="py-2 pr-2 text-gray-800">
                                {it.product_name}
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="number"
                                  min={1}
                                  disabled={locked}
                                  value={it.quantity}
                                  onChange={(e) =>
                                    updateItem(i, {
                                      quantity: Math.max(
                                        1,
                                        Math.floor(Number(e.target.value) || 1),
                                      ),
                                    })
                                  }
                                  className="w-20 border rounded px-2 py-1 disabled:bg-gray-50"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  disabled={locked}
                                  placeholder="Catálogo"
                                  value={it.unit_price}
                                  onChange={(e) =>
                                    updateItem(i, {
                                      unit_price: e.target.value,
                                    })
                                  }
                                  className="w-28 border rounded px-2 py-1 disabled:bg-gray-50"
                                />
                              </td>
                              <td className="py-2 pl-2 text-right text-gray-700">
                                {sub === null ? "—" : formatMoney(sub)}
                              </td>
                              {!locked && (
                                <td className="py-2 text-right">
                                  <button
                                    onClick={() => removeItem(i)}
                                    className="text-red-500 hover:text-red-700"
                                    aria-label="Quitar producto"
                                  >
                                    ✕
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 text-sm text-gray-700 text-right space-y-0.5">
                    <div>Subtotal: {formatMoney(detail.subtotal)}</div>
                    <div>IGV (18%): {formatMoney(detail.igv)}</div>
                    <div className="font-semibold text-base">
                      Total: {formatMoney(detail.total)}
                    </div>
                    {dirty && (
                      <div className="text-xs text-orange-600">
                        Los totales se actualizan al guardar.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {items.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Notas internas
                  </label>
                  <textarea
                    value={notes}
                    disabled={locked}
                    maxLength={5000}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      setDirty(true);
                    }}
                    rows={2}
                    className="mt-1 w-full border rounded-lg px-3 py-2 text-sm disabled:bg-gray-50"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t">
                {!locked && items.length > 0 && (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={busy !== null || !dirty}
                      className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      {busy === "save" ? "Guardando…" : "Guardar cambios"}
                    </button>
                    <button
                      onClick={handlePdf}
                      disabled={busy !== null}
                      className="px-4 py-2 rounded-lg bg-green-700 text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      {busy === "pdf" ? "Generando PDF…" : "Generar PDF"}
                    </button>
                  </>
                )}
                {detail.has_pdf && (
                  <button
                    onClick={() => openPdfTab(detail.id)}
                    disabled={busy !== null}
                    className="px-4 py-2 rounded-lg border border-green-700 text-green-700 hover:bg-green-50 disabled:opacity-50"
                  >
                    Ver PDF
                  </button>
                )}
                {!locked && detail.has_pdf && !dirty && (
                  <button
                    onClick={handleSend}
                    disabled={busy !== null}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {busy === "send" ? "Enviando…" : "Enviar por correo"}
                  </button>
                )}
                {detail.status === "enviada" && (
                  <>
                    <button
                      onClick={() =>
                        run(
                          "accept",
                          () => setQuoteResult(detail.id, "aceptada"),
                          "Marcada como aceptada",
                        )
                      }
                      disabled={busy !== null}
                      className="px-4 py-2 rounded-lg border border-green-600 text-green-700 hover:bg-green-50 disabled:opacity-50"
                    >
                      Marcar aceptada
                    </button>
                    <button
                      onClick={() =>
                        run(
                          "reject",
                          () => setQuoteResult(detail.id, "rechazada"),
                          "Marcada como rechazada",
                        )
                      }
                      disabled={busy !== null}
                      className="px-4 py-2 rounded-lg border border-red-500 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Marcar rechazada
                    </button>
                  </>
                )}
              </div>
              {detail.sent_at && (
                <p className="text-xs text-gray-500">
                  Enviada el {new Date(detail.sent_at).toLocaleString("es-PE")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {confirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirm(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-800">
              {confirm.title}
            </h3>
            <p className="text-sm text-gray-600 mt-2">{confirm.message}</p>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setConfirm(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const action = confirm.onConfirm;
                  setConfirm(null);
                  action();
                }}
                className={`px-4 py-2 rounded-lg text-white ${
                  confirm.tone === "danger"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-700 hover:bg-green-800"
                }`}
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
