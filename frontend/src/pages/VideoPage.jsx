import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";
import VideoPlayer from "../components/VideoPlayer";
import BookmarkForm from "../components/BookmarkForm";
import BookmarkList from "../components/BookmarkList";
import "../styles/VideoPage.css";

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export default function VideoPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const lastSavedAt = useRef(0);
  const hasResumed = useRef(false);

  const [video, setVideo] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [resumeAt, setResumeAt] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [creating, setCreating] = useState(false);
  const [activeBookmarkId, setActiveBookmarkId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    hasResumed.current = false;

    async function load() {
      const [videoRes, bookmarksRes, progressRes] = await Promise.all([
        client.get(`/videos/${id}`),
        client.get(`/bookmarks/${id}`),
        client.get(`/progress/${id}`)
      ]);
      if (cancelled) return;
      setVideo(videoRes.data);
      setBookmarks(bookmarksRes.data);
      setResumeAt(progressRes.data.currentTime || 0);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleLoadedMetadata = useCallback(
    (e) => {
      setDuration(e.target.duration || 0);
      if (!hasResumed.current && resumeAt > 1) {
        e.target.currentTime = resumeAt;
      }
      hasResumed.current = true;
    },
    [resumeAt]
  );

  const handleTimeUpdate = useCallback(
    (e) => {
      const t = e.target.currentTime;
      setCurrentTime(t);

      const near = bookmarks.find((b) => Math.abs(b.timestamp - t) <= 2);
      setActiveBookmarkId(near ? near.id : null);

      const now = Date.now();
      if (now - lastSavedAt.current > 4000) {
        lastSavedAt.current = now;
        client
          .put(`/progress/${id}`, { currentTime: t, duration: e.target.duration || duration })
          .catch(() => {});
      }
    },
    [bookmarks, duration, id]
  );

  const handleCreateBookmark = async (name) => {
    if (!videoRef.current) return;
    setCreating(true);
    try {
      const timestamp = videoRef.current.currentTime;
      const { data } = await client.post("/bookmarks", { videoId: id, timestamp, name });
      setBookmarks((prev) => [...prev, data].sort((a, b) => a.timestamp - b.timestamp));
    } finally {
      setCreating(false);
    }
  };

  const handleJump = (bookmark) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = bookmark.timestamp;
    videoRef.current.play().catch(() => {});
  };

  const handleRename = async (bookmark, name) => {
    const { data } = await client.put(`/bookmarks/${bookmark.id}`, { name });
    setBookmarks((prev) => prev.map((b) => (b.id === bookmark.id ? data : b)));
  };

  const handleDelete = async (bookmark) => {
    await client.delete(`/bookmarks/${bookmark.id}`);
    setBookmarks((prev) => prev.filter((b) => b.id !== bookmark.id));
  };

  if (!video) {
    return (
      <main className="video-page container">
        <p>Loading video…</p>
      </main>
    );
  }

  const progressPercent = duration ? Math.min(100, (currentTime / duration) * 100) : 0;
  const watermarkText = `${user?.name || "Student"} · ${user?.email || ""}`;

  return (
    <main className="video-page container">
      <Link to="/" className="video-page-back">
        ← Back to all lectures
      </Link>

      <div className="video-page-grid">
        <div className="video-main">
          <VideoPlayer
            ref={videoRef}
            src={video.url}
            poster={video.thumbnail}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            watermarkText={watermarkText}
          />

          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="progress-caption">
            {formatClock(currentTime)} / {formatClock(duration)}
          </p>

          <div className="video-meta-row">
            <span className="video-category-pill">{video.category}</span>
          </div>
          <h1>{video.title}</h1>
          <p className="video-description">{video.description}</p>
        </div>

        <aside className="bookmark-sidebar">
          <h2>Bookmarks</h2>
          <p className="bookmark-sidebar-sub">
            Mark moments while you watch, then jump back with one click.
          </p>
          <BookmarkForm
            currentClock={formatClock(currentTime)}
            onCreate={handleCreateBookmark}
            creating={creating}
          />
          <BookmarkList
            bookmarks={bookmarks}
            activeId={activeBookmarkId}
            onJump={handleJump}
            onRename={handleRename}
            onDelete={handleDelete}
          />
        </aside>
      </div>
    </main>
  );
}
