import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import useAuthStore from "../store/authStore";
import useCartStore from "../store/cartStore";
import ConfirmModal from "../components/ConfirmModal";

function CartPage() {
  const user = useAuthStore((state) => state.user);
  const { items, feePerBook, estimatedTotal, updateQuantity, removeItem, clearCart, resetAfterCheckout } =
    useCartStore();

  const [modalState, setModalState] = useState({ type: null, item: null });
  const [busy, setBusy] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const navigate = useNavigate();

  const handleQtyChange = async (item, delta) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) {
      setModalState({ type: "remove", item });
      return;
    }

    try {
      await updateQuantity(item._id, nextQty);
    } catch (err) {
      toast.error(err.message || "Could not update quantity");
    }
  };

  const handleModalConfirm = async () => {
    setBusy(true);
    try {
      if (modalState.type === "remove" && modalState.item) {
        await removeItem(modalState.item._id);
        toast.success("Item removed from cart");
      } else if (modalState.type === "clear") {
        await clearCart();
        toast.success("Cart cleared");
      } else if (modalState.type === "checkout") {
        const data = await apiRequest("/orders/checkout", { method: "POST" });
        resetAfterCheckout();
        setLastOrder(data);
        toast.success("Rental order confirmed! Check your email.");
      }
      setModalState({ type: null, item: null });
    } catch (err) {
      toast.error(err.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  const handleCheckoutClick = () => {
    if (!user) {
      toast("Please log in to complete checkout");
      navigate("/login");
      return;
    }
    setModalState({ type: "checkout", item: null });
  };

  return (
    <div>
      <div className="page-header">
        <h2>Rental Cart</h2>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setModalState({ type: "clear", item: null })}
          >
            Clear Cart
          </button>
        )}
      </div>

      {lastOrder && (
        <div className="notice-box">
          <strong>Order Confirmed!</strong> Order ID: <code>{lastOrder.order._id}</code> | Due
          Date: <strong>{new Date(lastOrder.order.dueDate).toDateString()}</strong> | Total:{" "}
          <strong>${lastOrder.order.totalFee.toFixed(2)}</strong>
          <div style={{ marginTop: "6px" }}>
            <Link to="/orders">View My Orders</Link>
          </div>
        </div>
      )}

      {!user && items.length > 0 && (
        <div className="notice-box">
          You are browsing as a guest. Your cart is saved locally and will merge automatically when
          you <Link to="/login">log in</Link> or <Link to="/register">register</Link>.
        </div>
      )}

      {items.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ marginBottom: "12px" }}>
            Your rental cart is empty.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Format</th>
                  <th>Quantity</th>
                  <th>Fee</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <Link to={`/books/${item.book._id}`}>{item.book.title}</Link>
                      <div className="muted">{item.book.author}</div>
                    </td>
                    <td>{item.format}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleQtyChange(item, -1)}
                        >
                          -
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleQtyChange(item, 1)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td>${(item.quantity * feePerBook).toFixed(2)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setModalState({ type: "remove", item })}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "18px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <strong>Total Rental Fee: ${estimatedTotal.toFixed(2)}</strong>
              <p className="muted">14-day rental period. No online payment required.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={handleCheckoutClick}>
              {user ? "Complete Rental Checkout" : "Login to Checkout"}
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(modalState.type)}
        title={
          modalState.type === "checkout"
            ? "Confirm Rental Checkout"
            : modalState.type === "clear"
            ? "Clear Rental Cart"
            : "Remove Item"
        }
        message={
          modalState.type === "checkout"
            ? `Place rental order for $${estimatedTotal.toFixed(2)}? A confirmation email will be sent to ${user?.email}.`
            : modalState.type === "clear"
            ? "Are you sure you want to remove all books from your cart?"
            : `Remove "${modalState.item?.book?.title}" (${modalState.item?.format}) from your cart?`
        }
        confirmText={
          modalState.type === "checkout"
            ? "Confirm Rental"
            : modalState.type === "clear"
            ? "Clear All"
            : "Remove"
        }
        danger={modalState.type !== "checkout"}
        loading={busy}
        onConfirm={handleModalConfirm}
        onCancel={() => setModalState({ type: null, item: null })}
      />
    </div>
  );
}

export default CartPage;
