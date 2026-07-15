import { useState } from "react";

export default function BookmarkList({ bookmarks, activeId, onJump, onRename, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");

  if (!bookmarks.length) {
    return (
      <div className="bookmark-empty">
        <p className="eyebrow">No bookmarks yet</p>
        <p>Play the video and hit "Bookmark this moment" to drop your first marker.</p>
      </div>
    );
  }

  const startEdit = (bookmark) => {
    setEditingId(bookmark.id);
    setDraftName(bookmark.name || "");
  };

  const confirmEdit = (bookmark) => {
    onRename(bookmark, draftName.trim());
    setEditingId(null);
  };

  return (
    <ol className="bookmark-rail">
      {bookmarks.map((b) => (
        <li key={b.id} className={`bookmark-tick ${activeId === b.id ? "is-active" : ""}`}>
          <button className="bookmark-tick-jump" onClick={() => onJump(b)} title="Resume from here">
            <span className="bookmark-tick-clock">{b.clock}</span>
          </button>

          <div className="bookmark-tick-body">
            {editingId === b.id ? (
              <div className="bookmark-edit-row">
                <input
                  className="input bookmark-edit-input"
                  value={draftName}
                  autoFocus
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && confirmEdit(b)}
                  maxLength={60}
                />
                <button className="btn btn-ghost bookmark-mini-btn" onClick={() => confirmEdit(b)}>
                  Save
                </button>
              </div>
            ) : (
              <>
                <p className="bookmark-tick-name">{b.name || "Untitled bookmark"}</p>
                <div className="bookmark-tick-actions">
                  <button className="bookmark-mini-link" onClick={() => startEdit(b)}>
                    Edit
                  </button>
                  <button className="bookmark-mini-link bookmark-mini-danger" onClick={() => onDelete(b)}>
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
