const { readDb, writeDb } = require("./database");

function addAuditLog(text, severity = "success", icon) {
  const db = readDb();
  const now = new Date();
  const derivedIcon =
    icon || (severity === "success" ? "✅" : severity === "error" ? "❌" : "⚠️");

  db.auditLogs.unshift({
    id: `log-${Date.now()}`,
    time: now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    icon: derivedIcon,
    text,
    severity,
    createdAt: now.toISOString(),
  });

  db.auditLogs = db.auditLogs.slice(0, 100);
  writeDb(db);
}

module.exports = {
  addAuditLog,
};
