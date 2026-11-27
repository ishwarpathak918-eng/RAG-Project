import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pdf from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";
import { indexDocument, listDocuments, removeDocument, answerQuestion } from "./rag.js";

const app = express();
const port = Number(process.env.PORT || 5000);
const allowedOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, [".pdf", ".txt", ".md", ".docx"].includes(ext));
  }
});

app.use(cors({ origin: allowedOrigin.split(",").map(s => s.trim()) }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "knowledge-rag-api" }));
app.get("/api/documents", async (_req, res, next) => {
  try { res.json({ documents: await listDocuments() }); } catch (e) { next(e); }
});

app.post("/api/documents", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a PDF, TXT, MD, or DOCX file (max 12 MB)." });
    const ext = path.extname(req.file.originalname).toLowerCase();
    let text = "";
    let pageCount = null;
    if (ext === ".pdf") {
      const parsed = await pdf(req.file.buffer);
      text = parsed.text;
      pageCount = parsed.numpages;
    } else if (ext === ".docx") {
      const parsed = await mammoth.extractRawText({ buffer: req.file.buffer });
      text = parsed.value;
    } else {
      text = req.file.buffer.toString("utf8");
    }
    const document = await indexDocument({ filename: req.file.originalname, text, pageCount });
    res.status(201).json({ document, message: "Document indexed successfully." });
  } catch (e) { next(e); }
});

app.delete("/api/documents/:id", async (req, res, next) => {
  try {
    const removed = await removeDocument(req.params.id);
    res.json({ removed });
  } catch (e) { next(e); }
});

app.post("/api/chat", async (req, res, next) => {
  try {
    const question = String(req.body?.question || "").trim();
    if (!question) return res.status(400).json({ error: "Question is required." });
    if (question.length > 2000) return res.status(400).json({ error: "Question is too long (max 2000 characters)." });
    const result = await answerQuestion(question, req.body?.history);
    res.json(result);
  } catch (e) { next(e); }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 500;
  res.status(status).json({
    error: status === 413 ? "File is too large. Maximum size is 12 MB." :
      (err.message || "Something went wrong.")
  });
});

app.listen(port, () => console.log(`RAG API running on http://localhost:${port}`));
