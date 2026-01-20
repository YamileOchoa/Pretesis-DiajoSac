import fs from "fs";
import path from "path";
import Handlebars from "handlebars";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===============================
// 1️⃣ ID DINÁMICO DESDE LA CLI
// ===============================
const id = process.argv[2];

if (!id) {
  console.error("❌ Debes pasar el ID de la guía");
  process.exit(1);
}

// ===============================
// 2️⃣ HELPERS
// ===============================

// Helper Base64 imágenes
Handlebars.registerHelper("img", function (filename) {
  const imgPath = path.join(__dirname, "images", filename);
  const ext = path.extname(filename).substring(1);
  const mime = `image/${ext === "jpg" ? "jpeg" : ext}`;
  const base64 = fs.readFileSync(imgPath).toString("base64");

  return new Handlebars.SafeString(
    `data:${mime};base64,${base64}`
  );
});

// Helper recursivo listas
Handlebars.registerHelper("renderList", function (items) {
  let html = "<ul>";

  items.forEach(item => {
    html += "<li>";

    if (typeof item === "string") {
      html += item;
    } else {
      html += item.item;

      // 🔹 IMAGEN OPCIONAL POR ITEM (NUEVO)
      if (item.imagen) {
        html += `
          <div class="item-image">
            <img src="${Handlebars.helpers.img(item.imagen)}">
          </div>
        `;
      }

      if (item.subitems?.length) {
        html += Handlebars.helpers.renderList(item.subitems);
      }
    }

    html += "</li>";
  });

  html += "</ul>";
  return new Handlebars.SafeString(html);
});

// ===============================
// 3️⃣ RUTAS DINÁMICAS
// ===============================

const paddedId = String(id).padStart(2, "0");


const dataPath   = path.join(__dirname, "data", `guia-${paddedId}.json`);
const templatePath = path.join(__dirname, "templates", "guia.hbs");
const outputPath = path.join(__dirname, "output", `guia-${paddedId}.pdf`);

if (!fs.existsSync(dataPath)) {
  console.error(`❌ No existe ${dataPath}`);
  process.exit(1);
}

// ===============================
// 4️⃣ RENDER HTML
// ===============================
const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
const templateHtml = fs.readFileSync(templatePath, "utf-8");
const htmlFinal = Handlebars.compile(templateHtml)(data);

// ===============================
// 5️⃣ GENERAR PDF
// ===============================
const browser = await puppeteer.launch({ headless: "new" });
const page = await browser.newPage();

await page.setContent(htmlFinal, { waitUntil: "load" });

await page.pdf({
  path: outputPath,
  format: "A4",
  printBackground: true
});

await browser.close();

console.log(`✅ PDF generado: guia-${id}.pdf`);
