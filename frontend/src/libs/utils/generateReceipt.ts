import jsPDF from "jspdf";

interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
  variant?: string | null;
}

interface ReceiptData {
  orderId: string;
  date: Date;
  customerName: string;
  email: string;
  phone?: string;
  paymentLabel: string;
  items: ReceiptItem[];
  total: number;
  storeAddress: string;
  storeHours: string;
}

// Altura de página A4 en mm
const PAGE_H = 297;

/** Dibuja el pie del comprobante anclado al fondo de la página */
function drawFooter(
  doc: jsPDF,
  W: number,
  margin: number,
  LIGHT: [number, number, number],
  GRAY: [number, number, number]
): void {
  const footerY = PAGE_H - 18;

  doc.setDrawColor(...LIGHT);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY, W - margin, footerY);

  doc.setTextColor(...GRAY);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.text(
    "Este comprobante es válido como constancia de su pedido. Gracias por su compra.",
    W / 2,
    footerY + 5,
    { align: "center" }
  );
  doc.text(
    "DIAJO SAC  |  Equipos de Seguridad Industrial  |  Lima, Perú",
    W / 2,
    footerY + 10,
    { align: "center" }
  );
}

export function generateReceipt(data: ReceiptData): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const margin = 20;
  let y = 0;

  // ── Paleta de colores ─────────────────────────────────────
  const GREEN = [1, 140, 65] as [number, number, number];   // verde corporativo más sobrio
  const DARK  = [30, 30, 40] as [number, number, number];
  const GRAY  = [110, 110, 120] as [number, number, number];
  const LIGHT = [243, 246, 243] as [number, number, number];
  const WHITE = [255, 255, 255] as [number, number, number];

  // ── Encabezado ────────────────────────────────────────────
  // Banda principal
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, W, 42, "F");

  // Franja decorativa inferior del encabezado
  doc.setFillColor(0, 100, 45);
  doc.rect(0, 39, W, 3, "F");

  // Nombre de empresa
  doc.setTextColor(...WHITE);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("DIAJO SAC", margin, 17);

  // Subtítulo
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Equipos de Seguridad Industrial", margin, 24);
  doc.text("RUC: 20612345678  ·  www.diajosac.com.pe", margin, 30);

  // Badge comprobante — lado derecho
  doc.setFillColor(...WHITE);
  doc.roundedRect(W - margin - 54, 9, 54, 16, 3, 3, "F");
  doc.setTextColor(...GREEN);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text("COMPROBANTE DE PEDIDO", W - margin - 27, 15, { align: "center" });
  doc.setFontSize(8.5);
  doc.text(`#${data.orderId.slice(0, 8).toUpperCase()}`, W - margin - 27, 21, { align: "center" });

  y = 52;

  // ── Bloque info del pedido (3 columnas) ──────────────────
  doc.setFillColor(...LIGHT);
  doc.roundedRect(margin, y, W - margin * 2, 26, 4, 4, "F");

  const col = [margin + 6, margin + 62, margin + 118];

  const drawField = (label: string, value: string, cx: number, cy: number) => {
    doc.setTextColor(...GRAY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(label.toUpperCase(), cx, cy);
    doc.setTextColor(...DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(value, cx, cy + 7);
  };

  drawField(
    "Fecha de emisión",
    data.date.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" }),
    col[0], y + 8
  );
  drawField("Método de pago", data.paymentLabel, col[1], y + 8);
  drawField("Estado", "PAGADO", col[2], y + 8);

  // Separadores verticales
  doc.setDrawColor(215, 220, 215);
  doc.setLineWidth(0.3);
  doc.line(col[1] - 4, y + 4, col[1] - 4, y + 22);
  doc.line(col[2] - 4, y + 4, col[2] - 4, y + 22);

  y += 34;

  // ── Datos del cliente ─────────────────────────────────────
  doc.setTextColor(...GREEN);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.text("DATOS DEL CLIENTE", margin, y);
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.35);
  doc.line(margin, y + 2, W - margin, y + 2);
  y += 9;

  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(data.customerName || "—", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...GRAY);
  if (data.email) { doc.text(data.email, margin, y); y += 5; }
  if (data.phone) { doc.text(data.phone, margin, y); y += 5; }

  y += 7;

  // ── Tabla de productos ────────────────────────────────────
  doc.setTextColor(...GREEN);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.text("DETALLE DEL PEDIDO", margin, y);
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.35);
  doc.line(margin, y + 2, W - margin, y + 2);
  y += 8;

  // Cabecera de tabla
  doc.setFillColor(...GREEN);
  doc.rect(margin, y, W - margin * 2, 8, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("PRODUCTO / DESCRIPCIÓN", margin + 3, y + 5.5);
  doc.text("CANT.", margin + 104, y + 5.5, { align: "right" });
  doc.text("P. UNIT.", margin + 130, y + 5.5, { align: "right" });
  doc.text("SUBTOTAL", W - margin - 3, y + 5.5, { align: "right" });
  y += 9;

  // Filas de productos
  data.items.forEach((item, i) => {
    const subtotal = item.price * item.quantity;
    const bg = i % 2 === 0 ? WHITE : LIGHT;
    doc.setFillColor(...bg);
    doc.rect(margin, y - 1, W - margin * 2, 9, "F");

    doc.setTextColor(...DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);

    const label = item.variant ? `${item.name} (${item.variant})` : item.name;
    doc.text(label.slice(0, 50), margin + 3, y + 5);
    doc.text(String(item.quantity), margin + 104, y + 5, { align: "right" });
    doc.text(`S/ ${item.price.toFixed(2)}`, margin + 130, y + 5, { align: "right" });
    doc.text(`S/ ${subtotal.toFixed(2)}`, W - margin - 3, y + 5, { align: "right" });
    y += 9;
  });

  // ── Resumen de totales ────────────────────────────────────
  y += 4;
  const subtotalSinIgv = data.total / 1.18;
  const igv = data.total - subtotalSinIgv;

  const summaryX = margin + 95;
  const summaryW = W - margin - summaryX;

  // Subtotal
  doc.setFillColor(...LIGHT);
  doc.rect(summaryX, y, summaryW, 8, "F");
  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Subtotal (sin IGV)", summaryX + 3, y + 5.5);
  doc.text(`S/ ${subtotalSinIgv.toFixed(2)}`, W - margin - 3, y + 5.5, { align: "right" });
  y += 8;

  // IGV
  doc.setFillColor(...LIGHT);
  doc.rect(summaryX, y, summaryW, 8, "F");
  doc.setTextColor(...GRAY);
  doc.text("IGV (18%)", summaryX + 3, y + 5.5);
  doc.text(`S/ ${igv.toFixed(2)}`, W - margin - 3, y + 5.5, { align: "right" });
  y += 8;

  // Total pagado
  doc.setFillColor(...GREEN);
  doc.rect(summaryX, y, summaryW, 11, "F");
  doc.setTextColor(...WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("TOTAL PAGADO", summaryX + 3, y + 7.5);
  doc.text(`S/ ${data.total.toFixed(2)}`, W - margin - 3, y + 7.5, { align: "right" });

  y += 19;

  // ── Punto de recojo ───────────────────────────────────────
  doc.setFillColor(...LIGHT);
  doc.roundedRect(margin, y, W - margin * 2, 20, 3, 3, "F");

  // Franja lateral verde
  doc.setFillColor(...GREEN);
  doc.rect(margin, y, 3, 20, "F");

  doc.setTextColor(...GREEN);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("PUNTO DE RECOJO", margin + 7, y + 7);
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(data.storeAddress, margin + 7, y + 13);
  doc.setTextColor(...GRAY);
  doc.setFontSize(7.5);
  doc.text(data.storeHours, margin + 7, y + 18);

  // ── Pie de página anclado al fondo ────────────────────────
  drawFooter(doc, W, margin, LIGHT, GRAY);

  // ── Descargar ─────────────────────────────────────────────
  const filename = `comprobante-${data.orderId.slice(0, 8).toUpperCase()}.pdf`;
  doc.save(filename);
}