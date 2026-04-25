const crypto = require("crypto");
const { readDb, writeDb } = require("../utils/database");
const { addAuditLog } = require("../utils/audit");
const { verifyContext } = require("../utils/context");
const {
  splitSecret,
  reconstructSecret,
  encryptText,
  decryptText,
  unwrapDataKey,
  hashShare,
} = require("../utils/crypto");

const STORAGE_LOCATIONS = [
  { label: "☁️ Cloud A", key: "cloud_a" },
  { label: "📱 Device", key: "device" },
  { label: "👤 Trusted #1", key: "trusted_1" },
  { label: "☁️ Cloud B", key: "cloud_b" },
  { label: "👤 Trusted #2", key: "trusted_2" },
];

function normalizeAsset(asset) {
  return {
    id: asset.id,
    name: asset.name,
    type: asset.type,
    total: asset.total,
    threshold: asset.threshold,
    createdAt: asset.createdAt,
    fragments: asset.fragments.map((fragment) => ({
      id: fragment.id,
      hash: fragment.hash,
      size: fragment.size,
      location: fragment.location,
      locationKey: fragment.locationKey,
      encrypted: true,
      assetName: asset.name,
      threshold: asset.threshold,
    })),
  };
}

function createAsset({ name, type, content, total, threshold }) {
  const db = readDb();

  const encrypted = encryptText(content);
  const shares = splitSecret(encrypted.plainDataKey, total, threshold);
  const assetId = `asset-${Date.now()}`;

  const fragments = shares.map((share, index) => {
    const location = STORAGE_LOCATIONS[index % STORAGE_LOCATIONS.length];
    const serializedShare = Buffer.from(JSON.stringify(share));

    return {
      id: share.x,
      x: share.x,
      y: share.y,
      hash: hashShare(share),
      size: `${Math.max(20, Math.ceil(serializedShare.byteLength / 8))}KB`,
      location: location.label,
      locationKey: location.key,
    };
  });

  const asset = {
    id: assetId,
    name,
    type,
    total,
    threshold,
    createdAt: new Date().toISOString(),
    encryptedPayload: encrypted.encryptedPayload,
    wrappedKey: encrypted.wrappedKey,
    fragments,
  };

  db.assets.push(asset);
  writeDb(db);
  addAuditLog(`Asset "${name}" split into ${total} fragments (threshold: ${threshold})`, "success", "🔐");

  return normalizeAsset(asset);
}

function listAssets() {
  const db = readDb();
  return db.assets.map(normalizeAsset);
}

function getAsset(assetId) {
  const db = readDb();
  const asset = db.assets.find((item) => item.id === assetId);
  return asset ? normalizeAsset(asset) : null;
}

function reconstructAsset(assetId, fragmentIds, contextAttempt) {
  const db = readDb();
  const asset = db.assets.find((item) => item.id === assetId);
  if (!asset) {
    throw new Error("Asset not found");
  }

  const contextResult = verifyContext(db.contextRules, contextAttempt);
  db.contextRules.locationVerified = contextResult.locationVerified;
  writeDb(db);

  if (!contextResult.passed) {
    addAuditLog(`Reconstruction blocked for "${asset.name}": ${contextResult.failures.join(", ")}`, "error", "📍");
    const error = new Error("Context verification failed");
    error.details = contextResult.failures;
    throw error;
  }

  const selected = asset.fragments.filter((fragment) => fragmentIds.includes(fragment.id));
  if (selected.length < asset.threshold) {
    throw new Error(`Need at least ${asset.threshold} fragments to reconstruct`);
  }

  const unwrappedKey = unwrapDataKey(asset.wrappedKey);
  const restoredKey = reconstructSecret(
    selected.map((fragment) => ({ x: fragment.x, y: fragment.y })),
    asset.threshold
  );

  if (!crypto.timingSafeEqual(unwrappedKey, restoredKey)) {
    throw new Error("Fragments did not reconstruct a valid key");
  }

  const content = decryptText(asset.encryptedPayload, restoredKey);
  addAuditLog(`Asset "${asset.name}" reconstructed successfully using ${selected.length} fragments`, "success", "🔓");

  return {
    asset: normalizeAsset(asset),
    content,
    fragmentIds: selected.map((fragment) => fragment.id),
  };
}

module.exports = {
  createAsset,
  listAssets,
  getAsset,
  reconstructAsset,
};
