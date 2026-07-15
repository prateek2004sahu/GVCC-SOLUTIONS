import { useState } from "react";

export default function BookmarkForm({ currentClock, onCreate, creating }) {
  const [name, setName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate(name.trim());
    setName("");
  };

  return (
    <form className="bookmark-form" onSubmit={handleSubmit}>
      <div className="bookmark-form-row">
        <span className="bookmark-form-clock">{currentClock}</span>
        <input
          className="input"
          type="text"
          placeholder="Bookmark name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
        />
      </div>
      <button type="submit" className="btn btn-accent bookmark-form-submit" disabled={creating}>
        {creating ? "Saving…" : "+ Bookmark this moment"}
      </button>
    </form>
  );
}
