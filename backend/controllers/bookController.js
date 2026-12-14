import mongoose from "mongoose";
import Book, { BOOK_CATEGORIES, BOOK_FORMATS } from "../models/Book.js";
import { getGridFSBucket, uploadToGridFS } from "../config/gridfs.js";
import { getPaginationParams, buildPaginationMeta } from "../utils/paginate.js";

export const getBooks = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      format = "",
      availability = "all",
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ title: regex }, { author: regex }, { description: regex }];
    }

    if (category && BOOK_CATEGORIES.includes(category)) {
      query.category = category;
    }

    if (format && BOOK_FORMATS.includes(format)) {
      query.formats = format;
    }

    if (availability === "available") {
      query.availableCopies = { $gt: 0 };
    }

    const { page, limit, skip } = getPaginationParams(req.query);

    const [books, totalItems] = await Promise.all([
      Book.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Book.countDocuments(query),
    ]);

    res.json({
      books,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (error) {
    console.error("Fetch books error:", error.message);
    res.status(500).json({ message: "Failed to fetch books" });
  }
};

export const getBookCover = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid image ID" });
    }

    const fileId = new mongoose.Types.ObjectId(id);
    const bucket = getGridFSBucket();

    const files = await bucket.find({ _id: fileId }).toArray();
    if (!files.length) {
      return res.status(404).json({ message: "Cover image not found" });
    }

    const file = files[0];
    res.set("Content-Type", file.contentType || "image/png");
    res.set("Cache-Control", "public, max-age=86400");

    const downloadStream = bucket.openDownloadStream(fileId);
    downloadStream.on("error", () => {
      res.status(404).end();
    });
    downloadStream.pipe(res);
  } catch (error) {
    console.error("Stream cover error:", error.message);
    res.status(500).json({ message: "Failed to load cover image" });
  }
};

export const getBookById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid book ID" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.json({ book });
  } catch (error) {
    console.error("Get book error:", error.message);
    res.status(500).json({ message: "Failed to load book details" });
  }
};

export const createBook = async (req, res) => {
  try {
    const { title, author, description, category, formats, availableCopies } = req.body;

    if (!title || !author || !description || !category) {
      return res.status(400).json({ message: "Title, author, description, and category are required" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Cover image file is required" });
    }

    // formats can arrive as comma-separated string ("Hardcover,Paperback") or array
    let parsedFormats = [];
    if (Array.isArray(formats)) {
      parsedFormats = formats;
    } else if (typeof formats === "string") {
      parsedFormats = formats
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);
    }

    if (!parsedFormats.length) {
      return res.status(400).json({ message: "At least one book format is required" });
    }

    const coverImageId = await uploadToGridFS(
      req.file.buffer,
      `${Date.now()}-${req.file.originalname}`,
      req.file.mimetype
    );

    const book = await Book.create({
      title: title.trim(),
      author: author.trim(),
      description: description.trim(),
      category,
      formats: parsedFormats,
      availableCopies: Number(availableCopies) || 0,
      coverImageId,
    });

    res.status(201).json({ book });
  } catch (error) {
    console.error("Create book error:", error.message);
    res.status(400).json({ message: error.message || "Failed to create book" });
  }
};
