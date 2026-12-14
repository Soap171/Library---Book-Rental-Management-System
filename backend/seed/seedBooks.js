import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { getGridFSBucket, uploadToGridFS } from "../config/gridfs.js";
import Book from "../models/Book.js";
import demoBooks from "./demoBooks.js";

dotenv.config();

const categoryColors = {
  Fiction: { bg: "#1e3a5f", accent: "#60a5fa" },
  "Non-Fiction": { bg: "#14532d", accent: "#4ade80" },
  Academic: { bg: "#4c1d95", accent: "#c084fc" },
  Comics: { bg: "#7f1d1d", accent: "#f87171" },
};

const escapeXml = (str) =>
  str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// generates a simple book cover SVG buffer to store in MongoDB GridFS
const createCoverSvgBuffer = (book) => {
  const palette = categoryColors[book.category] || { bg: "#334155", accent: "#94a3b8" };
  const safeTitle = escapeXml(book.title);
  const safeAuthor = escapeXml(book.author);
  const safeCategory = escapeXml(book.category.toUpperCase());

  // split long titles into up to 3 short lines so they fit nicely on the cover
  const words = safeTitle.split(" ");
  const lines = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length > 18 && lines.length < 2) {
      lines.push(currentLine.trim());
      currentLine = word;
    } else {
      currentLine = (currentLine + " " + word).trim();
    }
  }
  if (currentLine) lines.push(currentLine);

  const titleSvg = lines
    .map(
      (line, idx) =>
        `<text x="150" y="${155 + idx * 30}" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="22" font-weight="bold">${line}</text>`
    )
    .join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">
      <rect width="300" height="420" rx="12" fill="${palette.bg}" />
      <rect x="16" y="16" width="268" height="388" rx="8" fill="none" stroke="${palette.accent}" stroke-width="2" opacity="0.6" />
      <rect x="75" y="45" width="150" height="28" rx="14" fill="${palette.accent}" opacity="0.22" />
      <text x="150" y="64" text-anchor="middle" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="12" font-weight="bold">${safeCategory}</text>
      ${titleSvg}
      <line x1="70" y1="280" x2="230" y2="280" stroke="${palette.accent}" stroke-width="1.5" opacity="0.5" />
      <text x="150" y="315" text-anchor="middle" fill="#e2e8f0" font-family="Arial, sans-serif" font-size="15">${safeAuthor}</text>
      <text x="150" y="380" text-anchor="middle" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="11" opacity="0.85">LIBRARY CATALOG</text>
    </svg>
  `.trim();

  return Buffer.from(svg, "utf-8");
};

const seedBooks = async () => {
  try {
    await connectDB();

    // clear existing books and GridFS cover files so re-seeding stays clean
    await Book.deleteMany({});
    const bucket = getGridFSBucket();
    const existingFiles = await bucket.find({}).toArray();
    for (const file of existingFiles) {
      await bucket.delete(file._id);
    }

    console.log("Cleared old books and cover images.");

    for (const item of demoBooks) {
      const coverBuffer = createCoverSvgBuffer(item);
      const filename = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
      const coverImageId = await uploadToGridFS(coverBuffer, filename, "image/svg+xml");

      await Book.create({
        ...item,
        coverImageId,
      });
    }

    console.log(`Seeded ${demoBooks.length} books with GridFS cover images.`);
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedBooks();
