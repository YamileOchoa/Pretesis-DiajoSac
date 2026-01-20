import fs from "fs";
import path from "path";
import mammoth from "mammoth";

const WORD_DIR = "word";
const JSON_DIR = "pdf/data";

if (!fs.existsSync(JSON_DIR)) {
  fs.mkdirSync(JSON_DIR, { recursive: true });
}

/**
 * Función para limpiar texto y eliminar espacios extra
 */
const cleanText = (text) => text.replace(/\s+/g, " ").trim();

const files = fs.readdirSync(WORD_DIR).filter(f => f.endsWith(".docx"));

for (const file of files) {
  const id = file.match(/\d+/)?.[0]?.padStart(2, "0");
  if (!id) continue;

  console.log(`Procesando: ${file}...`);

  const { value } = await mammoth.extractRawText({
    path: path.join(WORD_DIR, file),
  });

  // Dividimos por líneas y limpiamos
  const lines = value
    .split("\n")
    .map(cleanText)
    .filter(Boolean);

  if (lines.length === 0) continue;

  const json = {
    titulo: lines.shift(), // La primera línea siempre es el título
    contenido: [],
    imagenes: ["orejeras.png", "caidas.png", "botas.png", "bloqueo.png"]
  };

  let lastParent = null;

  for (const line of lines) {
    // REGLA 1: Si la línea termina en ":" es una sección o un padre con subitems
    if (line.endsWith(":")) {
      lastParent = {
        item: line,
        subitems: []
      };
      json.contenido.push(lastParent);
    } 
    // REGLA 2: Si no hay un padre activo, la línea es un ítem independiente
    else if (!lastParent) {
      json.contenido.push({
        item: line
      });
    } 
    // REGLA 3: Si hay un padre activo y la línea es texto normal, va a subitems
    else {
      lastParent.subitems.push(line);
    }
  }

  // Guardar resultado
  fs.writeFileSync(
    path.join(JSON_DIR, `guia-${id}.json`),
    JSON.stringify(json, null, 2, 'utf-8')
  );

  console.log(`✅ guia-${id}.json generado con ${json.contenido.length} secciones.`);
}