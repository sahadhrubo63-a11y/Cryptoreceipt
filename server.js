import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set("etag", false);

function noCache(_req, res, next) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
}

app.use("/assets", express.static(path.join(__dirname, "public/assets")));

app.get("/styles.css", noCache, (_req, res) => {
  res.sendFile(path.join(__dirname, "styles.css"));
});

app.get("/app.js", noCache, (_req, res) => {
  res.sendFile(path.join(__dirname, "app.js"));
});

app.get("/signature.js", noCache, (_req, res) => {
  res.sendFile(path.join(__dirname, "signature.js"));
});

app.get("*", noCache, (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`CryptoReceipt server running at http://0.0.0.0:${PORT}`);
});
