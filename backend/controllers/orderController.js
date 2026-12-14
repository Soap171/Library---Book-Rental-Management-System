import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Book from "../models/Book.js";
import Order from "../models/Order.js";
import { sendRentalConfirmationEmail } from "../utils/sendEmail.js";

export const checkoutOrder = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.book");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Your rental cart is empty" });
    }

    const flatFee = Number(process.env.FLAT_RENTAL_FEE) || 5;
    const rentalDays = Number(process.env.RENTAL_DAYS) || 14;

    // verify stock across all formats before updating db
    const bookCounts = new Map();
    for (const item of cart.items) {
      if (!item.book) {
        return res.status(400).json({ message: "One of the books in your cart no longer exists" });
      }
      const id = item.book._id.toString();
      bookCounts.set(id, (bookCounts.get(id) || 0) + item.quantity);
    }

    for (const [bookId, totalRequested] of bookCounts.entries()) {
      const book = await Book.findById(bookId);
      if (!book || book.availableCopies < totalRequested) {
        return res.status(400).json({
          message: `Not enough copies available for "${book?.title || "book"}"`,
        });
      }
    }

    const orderItems = cart.items.map((item) => ({
      book: item.book._id,
      title: item.book.title,
      author: item.book.author,
      format: item.format,
      quantity: item.quantity,
      feePerCopy: flatFee,
    }));

    const totalFee = orderItems.reduce(
      (sum, item) => sum + item.quantity * item.feePerCopy,
      0
    );

    const orderDate = new Date();
    const dueDate = new Date(orderDate);
    dueDate.setDate(dueDate.getDate() + rentalDays);

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalFee,
      orderDate,
      dueDate,
    });

    for (const [bookId, totalRequested] of bookCounts.entries()) {
      await Book.findByIdAndUpdate(bookId, {
        $inc: { availableCopies: -totalRequested },
      });
    }

    cart.items = [];
    await cart.save();

    // don't fail the order if email sending fails
    let emailInfo = { sent: false };
    try {
      await sendRentalConfirmationEmail({ user: req.user, order });
      emailInfo = { sent: true };
    } catch (emailErr) {
      console.error("Email send failed:", emailErr.message);
    }

    res.status(201).json({
      message: "Rental order placed successfully",
      order,
      email: emailInfo,
    });
  } catch (error) {
    console.error("Checkout error:", error.message);
    res.status(500).json({ message: "Checkout failed" });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    console.error("Get orders error:", error.message);
    res.status(500).json({ message: "Failed to fetch rental orders" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({ order });
  } catch (error) {
    console.error("Get order error:", error.message);
    res.status(500).json({ message: "Failed to fetch order" });
  }
};
