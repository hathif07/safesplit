const fs = require("fs");
const path = require("path");
const { DATA_DIR, DB_PATH } = require("../config");

const defaultDb = {
  assets: [],
  contextRules: {
    location: true,
    time: false,
    device: true,
    mfa: true,
    vpn: false,
    locationVerified: false,
    config: {
      latitude: 28.6139,
      longitude: 77.209,
      radiusMeters: 500,
      locationName: "Home / Office",
      allowedHours: { start: "09:00", end: "18:00" },
      timezone: "Asia/Kolkata",
      trustedDeviceIds: ["primary-device"],
      trustedNetworks: ["office-wifi"]
    }
  },
  nominees: [
    {
      id: "nom-1",
      name: "Sarah Connor",
      email: "sarah@email.com",
      role: "heir",
      trust: 90,
      emoji: "👩",
      addedAt: new Date().toISOString()
    }
  ],
  deadManSwitch: {
    enabled: false,
    inactivityDays: 30,
    action: "share",
    lastCheckInAt: new Date().toISOString(),
    triggered: false,
    triggeredAt: null
  },
  auditLogs: [
    {
      id: "log-1",
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }),
      icon: "🔐",
      text: "System initialized. Encryption engine ready.",
      severity: "success",
      createdAt: new Date().toISOString()
    }
  ]
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(defaultDb, null, 2));
    return structuredClone(defaultDb);
  }

  const raw = fs.readFileSync(DB_PATH, "utf8");
  return { ...defaultDb, ...JSON.parse(raw) };
}

function readDb() {
  return ensureDb();
}

function writeDb(db) {
  if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

module.exports = {
  readDb,
  writeDb,
};
