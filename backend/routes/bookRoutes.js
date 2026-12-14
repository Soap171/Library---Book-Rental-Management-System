import express from "express";
import upload from "../middleware/upload.js";
import protect, { adminOnly } from "../middleware/auth.js";
import sanitizeInput from "../middleware/sanitizeInput.js";
import {
  getBooks,
  getBookCover,
  getBookById,
  createBook,
} from "../controllers/bookController.js";

const router = express.Router();

router.get("/", getBooks);
router.get("/cover/:id", getBookCover);
router.get("/:id", getBookById);
router.post("/", protect, adminOnly, upload.single("cover"), sanitizeInput, createBook);

export default router;
