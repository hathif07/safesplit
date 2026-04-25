const express = require("express");
const { readDb, writeDb } = require("../utils/database");
const { addAuditLog } = require("../utils/audit");

const router = express.Router();

router.get("/", (_req, res) => {
  const db = readDb();
  res.json({ nominees: db.nominees });
});

router.post("/", (req, res) => {
  const { name, email, role = "heir", trust = 50 } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: "name and email are required" });
  }

  const db = readDb();
  const roleEmoji = {
    heir: "👩",
    guardian: "🛡️",
    emergency: "🚨",
    witness: "👁️",
  };

  const nominee = {
    id: `nom-${Date.now()}`,
    name,
    email,
    role,
    trust,
    emoji: roleEmoji[role] || "👤",
    addedAt: new Date().toISOString(),
  };

  db.nominees.push(nominee);
  writeDb(db);
  addAuditLog(`Nominee "${name}" added`, "success", "👥");

  return res.status(201).json({
    message: "Nominee added successfully",
    nominee,
  });
});

router.delete("/:id", (req, res) => {
  const db = readDb();
  const index = db.nominees.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Nominee not found" });
  }

  const [removed] = db.nominees.splice(index, 1);
  writeDb(db);
  addAuditLog(`Nominee "${removed.name}" removed`, "warn", "🗑️");

  return res.json({ message: "Nominee removed successfully" });
});

router.post("/:id/invite", (req, res) => {
  const db = readDb();
  const nominee = db.nominees.find((item) => item.id === req.params.id);
  if (!nominee) {
    return res.status(404).json({ message: "Nominee not found" });
  }

  addAuditLog(`Inheritance invite sent to "${nominee.name}"`, "success", "📧");
  return res.json({
    message: "Invite simulated successfully",
    nominee,
  });
});

module.exports = router;
