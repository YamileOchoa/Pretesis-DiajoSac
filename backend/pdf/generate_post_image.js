import fs from "fs";
import path from "path";
import Handlebars from "handlebars";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===============================
// USO: node pdf/generate_post_image.js <salida.png>
// Recibe por stdin un JSON:
// {
//   "titulo": "Guante Multiflex Látex",
//   "tagline": "Categoría o frase corta del producto",   (opcional)
//   "features": [{ "text": "Característica del producto", "icon": "grip" }],   (máx. 3)
//   "brand": "STEELPRO",
//   "productImage": "data:image/png;base64,..."   (opcional)
// }
// ===============================
const outputPath = process.argv[2];
if (!outputPath) {
  console.error("❌ Debes indicar la ruta de salida del PNG");
  process.exit(1);
}

const IMAGES_DIR = path.join(__dirname, "images");
const TEMPLATE_PATH = path.join(__dirname, "..", "templates", "post.hbs");
const SAFE_NAME = /^[a-z0-9_-]+\.png$/i;
const DATA_URI = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

// Íconos de los beneficios (trazo verde, viewBox 24x24)
const ICONS = {
  grip: '<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  shield:
    '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  comfort:
    '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>',
  strong: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  water: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  heat: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  vision:
    '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  quality:
    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
};

const iconSvg = (name) =>
  new Handlebars.SafeString(
    `<svg viewBox="0 0 24 24" fill="none" stroke="#0a8f3c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ICONS.check}</svg>`,
  );

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf-8");
};

// Helper Base64 (mismo criterio que generate_pdf.js). Solo acepta nombres simples de la carpeta images
Handlebars.registerHelper("img", function (filename) {
  if (!SAFE_NAME.test(filename))
    throw new Error(`Nombre de imagen no permitido: ${filename}`);
  const imgPath = path.join(IMAGES_DIR, filename);
  const base64 = fs.readFileSync(imgPath).toString("base64");
  return new Handlebars.SafeString(`data:image/png;base64,${base64}`);
});

const data = JSON.parse(await readStdin());
const titulo = String(data.titulo ?? "").trim();
if (!titulo) {
  console.error("❌ Falta el título");
  process.exit(1);
}

const tagline = String(data.tagline ?? "").trim();
const brand = String(data.brand ?? "").trim();
const features = (data.features ?? [])
  .slice(0, 3)
  .map((f) => ({ text: String(f.text ?? "").trim(), svg: iconSvg(f.icon) }))
  .filter((f) => f.text);
const productImage = DATA_URI.test(data.productImage ?? "")
  ? data.productImage
  : null;

// La última palabra del título va resaltada en amarillo (como en los afiches)
const words = titulo.split(/\s+/);
const tituloFin = words.length > 1 ? words.pop() : "";
const tituloInicio = words.join(" ");

// Tamaños según la cantidad de texto para que todo entre en el diseño
const tituloSize =
  titulo.length <= 22
    ? 70
    : titulo.length <= 30
      ? 56
      : titulo.length <= 44
        ? 50
        : 42;
const taglineSize = tagline.length <= 36 ? 34 : tagline.length <= 56 ? 29 : 25;
const brandSize = brand.length <= 9 ? 38 : brand.length <= 14 ? 30 : 24;
const longestFeature = Math.max(0, ...features.map((f) => f.text.length));
const featureSize = longestFeature <= 16 ? 30 : longestFeature <= 28 ? 26 : 22;

const template = Handlebars.compile(fs.readFileSync(TEMPLATE_PATH, "utf-8"));
const html = template({
  tituloInicio,
  tituloFin,
  tagline,
  brand,
  features,
  productImage,
  tituloSize,
  taglineSize,
  brandSize,
  featureSize,
});

const browser = await puppeteer.launch({
  headless: true,
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage();
  await page.setJavaScriptEnabled(false);
  await page.setViewport({ width: 1080, height: 1080, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  await page.screenshot({ path: outputPath, type: "png" });
} finally {
  await browser.close();
}

console.log(`✅ Imagen generada: ${outputPath}`);
