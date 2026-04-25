const express = require("express");
const { readDb } = require("../utils/database");

const router = express.Router();

router.get("/", (_req, res) => {
  const db = readDb();
  res.json({ logs: db.auditLogs });
});

module.exports = router;
