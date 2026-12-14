import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Book from "../models/Book.js";

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

const populateCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  await cart.populate("items.book", "title author category formats availableCopies coverImageId");

  // remove any items whose book was deleted
  const validItems = cart.items.filter((item) => item.book);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  const flatFee = Number(process.env.FLAT_RENTAL_FEE) || 5;
  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: cart.items,
    totalItems,
    feePerBook: flatFee,
    estimatedTotal: totalItems * flatFee,
  };
};

export const getCart = async (req, res) => {
  try {
    const cartData = await populateCart(req.user._id);
    res.json(cartData);
  } catch (error) {
    console.error("Get cart error:", error.message);
    res.status(500).json({ message: "Failed to load cart" });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { bookId, format, quantity = 1 } = req.body;

    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: "Valid bookId is required" });
    }

    const qty = Math.max(parseInt(quantity, 10) || 1, 1);

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    if (book.availableCopies < 1) {
      return res.status(400).json({ message: "This book is currently out of stock" });
    }

    const selectedFormat = format || book.formats[0];
    if (!book.formats.includes(selectedFormat)) {
      return res.status(400).json({
        message: `Format "${selectedFormat}" is not available for this book`,
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    // check total quantity of this book already in cart across formats
    const currentBookQty = cart.items
      .filter((item) => item.book.toString() === bookId)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (currentBookQty + qty > book.availableCopies) {
      return res.status(400).json({
        message: `Only ${book.availableCopies} copies available for "${book.title}"`,
      });
    }

    const existingItem = cart.items.find(
      (item) => item.book.toString() === bookId && item.format === selectedFormat
    );

    if (existingItem) {
      existingItem.quantity += qty;
    } else {
      cart.items.push({ book: book._id, format: selectedFormat, quantity: qty });
    }

    await cart.save();
    const cartData = await populateCart(req.user._id);
    res.status(200).json(cartData);
  } catch (error) {
    console.error("Add to cart error:", error.message);
    res.status(500).json({ message: "Failed to add item to cart" });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    const qty = parseInt(quantity, 10);
    if (Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1" });
    }

    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.id(itemId);

    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    const book = await Book.findById(item.book);
    if (!book) {
      return res.status(404).json({ message: "Book no longer exists" });
    }

    const otherFormatQty = cart.items
      .filter((i) => i.book.toString() === item.book.toString() && i._id.toString() !== itemId)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (otherFormatQty + qty > book.availableCopies) {
      return res.status(400).json({
        message: `Only ${book.availableCopies} copies available for "${book.title}"`,
      });
    }

    item.quantity = qty;
    await cart.save();

    const cartData = await populateCart(req.user._id);
    res.json(cartData);
  } catch (error) {
    console.error("Update cart item error:", error.message);
    res.status(500).json({ message: "Failed to update cart item" });
  }
};

export const removeCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const cart = await getOrCreateCart(req.user._id);

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    item.deleteOne();
    await cart.save();

    const cartData = await populateCart(req.user._id);
    res.json(cartData);
  } catch (error) {
    console.error("Remove cart item error:", error.message);
    res.status(500).json({ message: "Failed to remove item from cart" });
  }
};

export const mergeGuestCart = async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      const cartData = await populateCart(req.user._id);
      return res.json(cartData);
    }

    const cart = await getOrCreateCart(req.user._id);

    for (const guestItem of items) {
      const { bookId, format, quantity = 1 } = guestItem;
      if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) continue;

      const book = await Book.findById(bookId);
      if (!book || book.availableCopies < 1) continue;

      const selectedFormat = book.formats.includes(format) ? format : book.formats[0];
      const qtyToAdd = Math.max(parseInt(quantity, 10) || 1, 1);

      const currentBookQty = cart.items
        .filter((item) => item.book.toString() === bookId)
        .reduce((sum, item) => sum + item.quantity, 0);

      const allowedAdd = Math.min(qtyToAdd, Math.max(book.availableCopies - currentBookQty, 0));
      if (allowedAdd <= 0) continue;

      const existing = cart.items.find(
        (item) => item.book.toString() === bookId && item.format === selectedFormat
      );

      if (existing) {
        existing.quantity += allowedAdd;
      } else {
        cart.items.push({ book: book._id, format: selectedFormat, quantity: allowedAdd });
      }
    }

    await cart.save();
    const cartData = await populateCart(req.user._id);
    res.json(cartData);
  } catch (error) {
    console.error("Merge cart error:", error.message);
    res.status(500).json({ message: "Failed to merge guest cart" });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();

    const cartData = await populateCart(req.user._id);
    res.json(cartData);
  } catch (error) {
    console.error("Clear cart error:", error.message);
    res.status(500).json({ message: "Failed to clear cart" });
  }
};
