const bcrypt = require("bcryptjs");
const { v4: uuid } = require("uuid");
const db = require("./db");

// A handful of freely embeddable sample lecture videos (public domain / CC
// sample streams) so the portal has real, playable content out of the box.
const sampleVideos = [
  {
    id: uuid(),
    title: "Introduction to Data Structures",
    description:
      "A beginner-friendly walkthrough of arrays, linked lists, stacks and queues with real-world analogies.",
    category: "Computer Science",
    url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    thumbnail: "/thumbnails/data-structures.svg",
    duration: 60
  },
  {
    id: uuid(),
    title: "Understanding React Hooks",
    description:
      "useState, useEffect and custom hooks explained with small, focused examples you can copy into your own app.",
    category: "Web Development",
    url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
    thumbnail: "/thumbnails/react-hooks.svg",
    duration: 55
  },
  {
    id: uuid(),
    title: "Database Normalization Basics",
    description:
      "1NF, 2NF and 3NF explained with a running example so you stop guessing at exam time.",
    category: "Databases",
    url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    thumbnail: "/thumbnails/db-normalization.svg",
    duration: 60
  },
  {
    id: uuid(),
    title: "REST API Design Fundamentals",
    description:
      "Resources, verbs, status codes and versioning - the vocabulary you need before your next backend assignment.",
    category: "Backend Development",
    url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
    thumbnail: "/thumbnails/rest-api.svg",
    duration: 55
  }
];

async function seed() {
  const existingVideos = db.get("videos").value();
  if (!existingVideos || existingVideos.length === 0) {
    db.set("videos", sampleVideos).write();
    console.log(`Seeded ${sampleVideos.length} videos.`);
  } else {
    console.log("Videos already present, skipping video seed.");
  }

  const existingDemo = db.get("users").find({ email: "student@demo.com" }).value();
  if (!existingDemo) {
    const passwordHash = await bcrypt.hash("password123", 10);
    db.get("users")
      .push({
        id: uuid(),
        name: "Demo Student",
        email: "student@demo.com",
        password: passwordHash,
        createdAt: new Date().toISOString()
      })
      .write();
    console.log("Seeded demo user -> student@demo.com / password123");
  } else {
    console.log("Demo user already present, skipping.");
  }
}

seed().then(() => process.exit(0));
