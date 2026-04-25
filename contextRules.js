const express = require("express");
const { readDb, writeDb } = require("../utils/database");
const { addAuditLog } = require("../utils/audit");
const { verifyContext } = require("../utils/context");

const router = express.Router();

router.get("/", (_req, res) => {
  const db = readDb();
  res.json(db.contextRules);
});

router.put("/", (req, res) => {
  const db = readDb();
  db.contextRules = {
    ...db.contextRules,
    ...req.body,
    config: {
      ...db.contextRules.config,
      ...(req.body.config || {}),
    },
  };
  writeDb(db);
  addAuditLog("Context rules updated", "success", "⚙️");
  res.json({
    message: "Context rules updated successfully",
    rules: db.contextRules,
  });
});

router.post("/verify", (req, res) => {
  const db = readDb();
  const result = verifyContext(db.contextRules, req.body || {});
  db.contextRules.locationVerified = result.locationVerified;
  writeDb(db);

  addAuditLog(
    result.passed ? "Context verification passed" : `Context verification failed: ${result.failures.join(", ")}`,
    result.passed ? "success" : "error",
    "📍"
  );

  res.json(result);
});

module.exports = router;
