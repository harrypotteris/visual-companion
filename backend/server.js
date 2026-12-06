const express = require("express");
const cors    = require("cors");
const multer  = require("multer");

const { describeScene } = require("./vision");

const app = express();

app.use(cors({ origin: "*" }));
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Backend running ✅" });
});

app.post("/describe", upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image uploaded" });
  try {
    const description = await describeScene(req.file.buffer, req.file.mimetype);
    res.json({ description });
  } catch (err) {
    console.error("❌ /describe error:", err.status, err.message);
    res.status(502).json({ error: "Vision API failed", detail: err.message });
  }
});

/* Lists model IDs your NVIDIA key can see: /models?q=vision */
app.get("/models", async (req, res) => {
  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/models", {
      headers: { Authorization: `Bearer ${process.env.NVIDIA_API_KEY}` }
    });
    const j = await r.json();
    const q = (req.query.q || "").toLowerCase();
    const ids = (j.data || []).map(m => m.id).filter(id => id.toLowerCase().includes(q));
    res.json({ status: r.status, count: ids.length, ids });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* Face features disabled: stubs so the frontend doesn't break */
app.post("/recognize", upload.single("image"), (req, res) => {
  res.json({ name: null, reason: "disabled" });
});
app.post("/save-person", upload.single("image"), (req, res) => {
  res.status(501).json({ error: "Face saving is disabled" });
});
app.get("/people", (req, res) => res.json([]));
app.delete("/people/:name", (req, res) => {
  res.status(404).json({ error: "not found" });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
