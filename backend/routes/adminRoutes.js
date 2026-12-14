import express from "express";
import protect, { adminOnly } from "../middleware/auth.js";
import {
  getDashboardStats,
  getAllUsers,
  getUserOverview,
  getAllOrders,
  getAllCarts,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/stats", getDashboardStats);
router.get("/users", getAllUsers);
router.get("/users/:id", getUserOverview);
router.get("/orders", getAllOrders);
router.get("/carts", getAllCarts);

export default router;
