const express = require("express");
const {
  createAsset,
  listAssets,
  getAsset,
  reconstructAsset,
} = require("../services/assetsService");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({ assets: listAssets() });
});

router.get("/:id", (req, res) => {
  const asset = getAsset(req.params.id);
  if (!asset) {
    return res.status(404).json({ message: "Asset not found" });
  }
  return res.json(asset);
});

router.post("/split", (req, res) => {
  const { name, type = "password", content, total = 5, threshold = 3 } = req.body;

  if (!name || !content) {
    return res.status(400).json({ message: "name and content are required" });
  }

  if (threshold < 2 || total < 3 || threshold > total) {
    return res.status(400).json({ message: "Invalid split configuration" });
  }

  const asset = createAsset({ name, type, content, total, threshold });
  return res.status(201).json({
    message: "Asset encrypted, split, and distributed successfully",
    asset,
  });
});

router.post("/:id/reconstruct", (req, res) => {
  const { fragmentIds = [], context = {} } = req.body;

  try {
    const result = reconstructAsset(
      req.params.id,
      fragmentIds.map(Number),
      context
    );

    return res.json({
      message: "Asset reconstructed successfully",
      ...result,
    });
  } catch (error) {
    const status = error.message === "Asset not found" ? 404 : 400;
    return res.status(status).json({
      message: error.message,
      details: error.details || [],
    });
  }
});

module.exports = router;
