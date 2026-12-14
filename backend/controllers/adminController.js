import mongoose from "mongoose";
import User from "../models/User.js";
import Book from "../models/Book.js";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import { getPaginationParams, buildPaginationMeta } from "../utils/paginate.js";

export const getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, totalBooks, totalOrders, activeCarts, revenueResult] = await Promise.all([
      User.countDocuments(),
      Book.countDocuments(),
      Order.countDocuments(),
      Cart.countDocuments({ "items.0": { $exists: true } }),
      Order.aggregate([{ $group: { _id: null, total: { $sum: "$totalFee" } } }]),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalBooks,
        totalOrders,
        activeCarts,
        totalRevenue: revenueResult[0]?.total || 0,
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error.message);
    res.status(500).json({ message: "Failed to load admin stats" });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);

    const [users, totalItems] = await Promise.all([
      User.find().select("-password").sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(),
    ]);

    res.json({
      users,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (error) {
    console.error("Admin users error:", error.message);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

export const getUserOverview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const [cart, orders] = await Promise.all([
      Cart.findOne({ user: id }).populate("items.book", "title author category availableCopies"),
      Order.find({ user: id }).sort({ createdAt: -1 }),
    ]);

    res.json({
      user,
      cart: cart ? cart.items : [],
      orders,
    });
  } catch (error) {
    console.error("Admin user overview error:", error.message);
    res.status(500).json({ message: "Failed to fetch user overview" });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);

    const [orders, totalItems] = await Promise.all([
      Order.find()
        .populate("user", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(),
    ]);

    res.json({
      orders,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (error) {
    console.error("Admin orders error:", error.message);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

export const getAllCarts = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const query = { "items.0": { $exists: true } };

    const [carts, totalItems] = await Promise.all([
      Cart.find(query)
        .populate("user", "name email")
        .populate("items.book", "title author category availableCopies")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Cart.countDocuments(query),
    ]);

    res.json({
      carts,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (error) {
    console.error("Admin carts error:", error.message);
    res.status(500).json({ message: "Failed to fetch carts" });
  }
};
