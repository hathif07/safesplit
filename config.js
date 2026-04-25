const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

module.exports = {
  PORT: process.env.PORT || 4000,
  MASTER_KEY: process.env.MASTER_KEY || "safesplit-dev-master-key-change-this",
  DATA_DIR,
  DB_PATH,
};
