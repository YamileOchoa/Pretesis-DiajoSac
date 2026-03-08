import fs from "fs";
import path from "path";
import mammoth from "mammoth";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const targetId = process.argv[2]?.padStart(2, "0") ?? null;

const BACKEND_DIR = path.join(__dirname, "..");
const WORD_DIR    = path.join(BACKEND_DIR, "word");
const JSON_DIR    = path.join(BACKEND_DIR, "pdf", "data");
const IMAGES_DIR  = path.join(BACKEND_DIR, "pdf", "images");

for (const dir of [WORD_DIR, JSON_DIR, IMAGES_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const cleanText = (text) => text.replace(/\s+/g, " ").trim();

const allFiles = fs.readdirSync(WORD_DIR).filter(f => f.endsWith(".docx"));
const files = targetId
  ? allFiles.filter(f => f.match(/\d+/)?.[0]?.padStart(2, "0") === targetId)
  : allFiles;

if (files.length === 0) {
  console.log(targetId ? `❌ No se encontró guia-${targetId}.docx` : "ℹ️ No hay archivos .docx");
  process.exit(targetId ? 1 : 0);
}

for (const file of files) {
  const id = file.match(/\d+/)?.[0]?.padStart(2, "0");
  if (!id) continue;

  console.log(`Procesando: ${file}...`);

  let imageCounter = 0;
  const imageMap = {};   // { "guia01-img01.png": true }

  // ── 1. Extraer imágenes y generar HTML con marcadores ──
  const { value: html } = await mammoth.convertToHtml(
    { path: path.join(WORD_DIR, file) },
    {
      convertImage: mammoth.images.imgElement(async (image) => {
        imageCounter++;
        const ext      = image.contentType?.split("/")[1] ?? "png";
        const filename = `guia${id}-img${String(imageCounter).padStart(2, "0")}.${ext}`;
        const filepath = path.join(IMAGES_DIR, filename);

        const buffer = await image.read();
        fs.writeFileSync(filepath, buffer);
        imageMap[imageCounter] = filename;

        console.log(`  🖼️  Imagen guardada: ${filename}`);

        // Marcador visible en el HTML como texto dentro de un párrafo especial
        return { src: `IMGPLACEHOLDER_${imageCounter}` };
      }),
    }
  );

  // ── 2. Parsear el HTML línea a línea preservando marcadores ──
  // Convertimos cada <p>, <li> en una línea, y los <img> en marcadores de texto
  const lines = html
    // Imágenes → marcador de texto ANTES de cerrar el tag padre
    .replace(/<img[^>]*src="IMGPLACEHOLDER_(\d+)"[^>]*>/g, "\n__IMG_$1__\n")
    // Saltos de bloque → nueva línea
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    // Quitar resto de tags
    .replace(/<[^>]+>/g, "")
    // Entidades HTML
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#\d+;/g, "")
    // Dividir y limpiar
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  if (lines.length === 0) continue;

  const json = {
    titulo:    lines.shift(),
    contenido: [],
    imagenes:  ["orejeras.png", "caidas.png", "botas.png", "bloqueo.png"],
  };

  let lastParent = null;

  for (const line of lines) {
    // ── Marcador de imagen ──
    const imgMatch = line.match(/^__IMG_(\d+)__$/);
    if (imgMatch) {
      const imgIndex  = parseInt(imgMatch[1]);
      const filename  = imageMap[imgIndex];
      if (filename) {
        // Asociar al último ítem creado
        const target = lastParent ?? json.contenido[json.contenido.length - 1];
        if (target && typeof target === "object") {
          target.imagen = filename;
          console.log(`  ✅ Imagen "${filename}" asociada a: "${target.item?.substring(0, 40)}..."`);
        }
      }
      continue;
    }

    // ── Texto normal ──
    if (line.endsWith(":")) {
      lastParent = { item: line, subitems: [] };
      json.contenido.push(lastParent);
    } else if (!lastParent) {
      json.contenido.push({ item: line });
    } else {
      lastParent.subitems.push(line);
    }
  }

  fs.writeFileSync(
    path.join(JSON_DIR, `guia-${id}.json`),
    JSON.stringify(json, null, 2),
    "utf-8"
  );

  console.log(`✅ guia-${id}.json — ${json.contenido.length} secciones, ${imageCounter} imágenes extraídas`);
}