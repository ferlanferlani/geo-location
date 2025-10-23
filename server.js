// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const DATA_FILE = path.join(__dirname, "locations.json");

// Middleware
app.use(bodyParser.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Helper: Simpan lokasi
function saveLocation(payload) {
  let arr = [];
  try {
    if (fs.existsSync(DATA_FILE)) {
      arr = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (e) {
    console.error("❌ Error baca file:", e);
  }

  arr.push(payload);

  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(arr, null, 2));
  } catch (e) {
    console.error("❌ Error simpan file:", e);
  }
}

// Endpoint pelaporan lokasi (dari semua user)
app.post("/report-location", (req, res) => {
  const { id, lat, lon, accuracy, timestamp, info, note } = req.body;

  if (typeof lat !== "number" || typeof lon !== "number") {
    return res.status(400).json({ ok: false, message: "invalid coordinates" });
  }

  const ip =
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";

  const payload = {
    id,
    lat: parseFloat(lat.toFixed(6)),
    lon: parseFloat(lon.toFixed(6)),
    accuracy,
    timestamp: timestamp || Date.now(),
    ip,
    info: info || null,
    note: note || null,
    receivedAt: new Date().toISOString(),
  };

  saveLocation(payload);
  io.emit("location-update", payload); // kirim ke admin (real-time)

  console.log("📍 Data lokasi diterima:", payload);
  res.json({ ok: true });
});

// Endpoint untuk mengambil riwayat lokasi
app.get("/history", (req, res) => {
  try {
    const arr = fs.existsSync(DATA_FILE)
      ? JSON.parse(fs.readFileSync(DATA_FILE, "utf8"))
      : [];
    res.json(arr);
  } catch (e) {
    res.status(500).json({ error: "cannot read file" });
  }
});

// Socket.io
io.on("connection", (socket) => {
  console.log("✅ Admin connected:", socket.id);
  socket.on("disconnect", () =>
    console.log("❎ Admin disconnected:", socket.id)
  );
});

// Jalankan server
const PORT = 3005;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(
    `🖥️ Monitor running at http://localhost:${PORT}/1AGAM9G337WUMtaN8SQCAtpwxRX.html`
  );
});
