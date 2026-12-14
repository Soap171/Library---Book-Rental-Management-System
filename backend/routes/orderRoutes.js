import express from "express";
import protect from "../middleware/auth.js";
import {
  checkoutOrder,
  getMyOrders,
  getOrderById,
} from "../controllers/orderController.js";

const router = express.Router();

router.use(protect);

router.post("/checkout", checkoutOrder);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

export default router;
