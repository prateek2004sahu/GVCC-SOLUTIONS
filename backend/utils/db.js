const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");
const fs = require("fs");

const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "db.json");
const adapter = new FileSync(dbPath);
const db = low(adapter);

// Default schema. lowdb keeps everything in one JSON file which is perfectly
// fine for an assignment/demo. Swap this file for a Mongo/Postgres connector
// in production without touching the route files (see README "Swapping the
// database" section).
db.defaults({
  users: [],
  videos: [],
  bookmarks: [],
  progress: []
}).write();

module.exports = db;
