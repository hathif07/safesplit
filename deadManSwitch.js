const express = require("express");
const { readDb, writeDb } = require("../utils/database");
const { addAuditLog } = require("../utils/audit");

const router = express.Router();

function evaluateDeadManSwitch(state) {
  const now = Date.now();
  const lastCheckIn = new Date(state.lastCheckInAt).getTime();
  const elapsedMs = now - lastCheckIn;
  const limitMs = state.inactivityDays * 24 * 60 * 60 * 1000;
  const percentElapsed = Math.min(100, Math.round((elapsedMs / limitMs) * 100));

  return {
    ...state,
    percentElapsed,
    daysLeft: Math.max(0, Math.ceil((limitMs - elapsedMs) / (24 * 60 * 60 * 1000))),
    shouldTrigger: state.enabled && elapsedMs >= limitMs,
  };
}

router.get("/", (_req, res) => {
  const db = readDb();
  res.json(evaluateDeadManSwitch(db.deadManSwitch));
});

router.put("/", (req, res) => {
  const db = readDb();
  db.deadManSwitch = {
    ...db.deadManSwitch,
    ...req.body,
  };
  writeDb(db);
  addAuditLog("Dead Man Switch settings updated", "success", "⏳");
  res.json({
    message: "Dead Man Switch updated successfully",
    deadManSwitch: evaluateDeadManSwitch(db.deadManSwitch),
  });
});

router.post("/check-in", (_req, res) => {
  const db = readDb();
  db.deadManSwitch.lastCheckInAt = new Date().toISOString();
  db.deadManSwitch.triggered = false;
  db.deadManSwitch.triggeredAt = null;
  writeDb(db);
  addAuditLog("Dead Man Switch reset by user activity", "success", "✅");
  res.json({
    message: "Check-in recorded successfully",
    deadManSwitch: evaluateDeadManSwitch(db.deadManSwitch),
  });
});

router.post("/run", (_req, res) => {
  const db = readDb();
  const result = evaluateDeadManSwitch(db.deadManSwitch);

  if (result.shouldTrigger) {
    db.deadManSwitch.triggered = true;
    db.deadManSwitch.triggeredAt = new Date().toISOString();
    writeDb(db);
    addAuditLog(
      `Dead Man Switch triggered. Action: ${db.deadManSwitch.action}`,
      "warn",
      "⚠️"
    );
  }

  res.json({
    message: result.shouldTrigger ? "Dead Man Switch triggered" : "Dead Man Switch still within safe window",
    deadManSwitch: evaluateDeadManSwitch(db.deadManSwitch),
  });
});

module.exports = router;
