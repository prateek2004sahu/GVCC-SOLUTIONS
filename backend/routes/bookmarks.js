const express = require("express");
const { v4: uuid } = require("uuid");
const db = require("../utils/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

function toClockString(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

// GET /api/bookmarks/:videoId - all bookmarks for a video, belonging to the
// logged-in user, sorted chronologically by timestamp
router.get("/:videoId", (req, res) => {
  const bookmarks = db
    .get("bookmarks")
    .filter({ userId: req.user.id, videoId: req.params.videoId })
    .sortBy("timestamp")
    .value()
    .map((b) => ({ ...b, clock: toClockString(b.timestamp) }));

  res.json(bookmarks);
});

// POST /api/bookmarks - create a bookmark { videoId, timestamp, name }
router.post("/", (req, res) => {
  const { videoId, timestamp, name } = req.body;

  if (!videoId || timestamp === undefined || timestamp === null) {
    return res.status(400).json({ message: "videoId and timestamp are required." });
  }
  const video = db.get("videos").find({ id: videoId }).value();
  if (!video) return res.status(404).json({ message: "Video not found." });
  if (typeof timestamp !== "number" || timestamp < 0) {
    return res.status(400).json({ message: "timestamp must be a non-negative number of seconds." });
  }

  const bookmark = {
    id: uuid(),
    userId: req.user.id,
    videoId,
    name: (name && name.trim()) || "",
    timestamp,
    createdAt: new Date().toISOString()
  };

  db.get("bookmarks").push(bookmark).write();
  res.status(201).json({ ...bookmark, clock: toClockString(bookmark.timestamp) });
});

// PUT /api/bookmarks/:id - edit a bookmark's name and/or timestamp
router.put("/:id", (req, res) => {
  const existing = db.get("bookmarks").find({ id: req.params.id, userId: req.user.id }).value();
  if (!existing) return res.status(404).json({ message: "Bookmark not found." });

  const { name, timestamp } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (timestamp !== undefined) {
    if (typeof timestamp !== "number" || timestamp < 0) {
      return res.status(400).json({ message: "timestamp must be a non-negative number of seconds." });
    }
    updates.timestamp = timestamp;
  }

  db.get("bookmarks").find({ id: req.params.id }).assign(updates).write();
  const updated = db.get("bookmarks").find({ id: req.params.id }).value();
  res.json({ ...updated, clock: toClockString(updated.timestamp) });
});

// DELETE /api/bookmarks/:id
router.delete("/:id", (req, res) => {
  const existing = db.get("bookmarks").find({ id: req.params.id, userId: req.user.id }).value();
  if (!existing) return res.status(404).json({ message: "Bookmark not found." });

  db.get("bookmarks").remove({ id: req.params.id }).write();
  res.status(204).send();
});

module.exports = router;
