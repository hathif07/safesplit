const express = require("express");
const cors = require("cors");
const { PORT } = require("./config");
const { readDb } = require("./utils/database");
const assetsRouter = require("./routes/assets");
const contextRulesRouter = require("./routes/contextRules");
const nomineesRouter = require("./routes/nominees");
const deadManSwitchRouter = require("./routes/deadManSwitch");
const auditLogsRouter = require("./routes/auditLogs");

readDb();

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "SafeSplit Backend API",
    status: "running",
    version: "1.0.0",
    endpoints: [
      "GET /api/assets",
      "POST /api/assets/split",
      "POST /api/assets/:id/reconstruct",
      "GET /api/context-rules",
      "PUT /api/context-rules",
      "POST /api/context-rules/verify",
      "GET /api/nominees",
      "POST /api/nominees",
      "DELETE /api/nominees/:id",
      "POST /api/nominees/:id/invite",
      "GET /api/dead-man-switch",
      "PUT /api/dead-man-switch",
      "POST /api/dead-man-switch/check-in",
      "POST /api/dead-man-switch/run",
      "GET /api/audit-logs"
    ]
  });
});

app.use("/api/assets", assetsRouter);
app.use("/api/context-rules", contextRulesRouter);
app.use("/api/nominees", nomineesRouter);
app.use("/api/dead-man-switch", deadManSwitchRouter);
app.use("/api/audit-logs", auditLogsRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({
    message: "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`SafeSplit backend listening on port ${PORT}`);
});
