import mongoose from "mongoose";

export const BOOK_CATEGORIES = ["Fiction", "Non-Fiction", "Academic", "Comics"];
export const BOOK_FORMATS = ["Hardcover", "Paperback", "E-Book"];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    // GridFS file _id stored in covers.files
    coverImageId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    category: {
      type: String,
      enum: BOOK_CATEGORIES,
      required: true,
    },
    // supports one or multiple available formats per book
    formats: {
      type: [String],
      enum: BOOK_FORMATS,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one format is required",
      },
      required: true,
    },
    availableCopies: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
  },
  { timestamps: true }
);

const Book = mongoose.model("Book", bookSchema);
export default Book;
