const express = require("express");
const cors = require("cors");
const path = require("path");
const { networkInterfaces } = require("os");
const todosRouter = require("./routes/todos");
const syncRouter = require("./routes/sync");

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = "0.0.0.0";

app.use(cors());
app.use(express.json());

app.use("/api/todos", todosRouter);
app.use("/api/sync", syncRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

const clientDist = path.join(__dirname, "..", "client", "dist");
app.use(express.static(clientDist));
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientDist, "index.html"));
});

function getLocalIP() {
  const nets = networkInterfaces();
  for (const ifaces of Object.values(nets)) {
    for (const iface of ifaces) {
      if (iface.family === "IPv4" && !iface.internal) return iface.address;
    }
  }
  return "localhost";
}

app.listen(PORT, HOST, () => {
  const ip = getLocalIP();
  console.log(`\n  Server running on port ${PORT}`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Network: http://${ip}:${PORT}  <-- use this on iPhone\n`);
});
