import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import useAuthStore from "../store/authStore";

function OrdersPage() {
  const user = useAuthStore((state) => state.user);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchOrders = async () => {
      try {
        const data = await apiRequest("/orders");
        setOrders(data.orders);
      } catch (err) {
        toast.error(err.message || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  if (!user) {
    return (
      <div className="card">
        <p style={{ marginBottom: "10px" }}>Please log in to view your rental orders.</p>
        <Link to="/login" className="btn btn-primary">
          Login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h2>My Rental Orders</h2>
      </div>

      {loading ? (
        <p className="muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ marginBottom: "12px" }}>
            You haven&apos;t rented any books yet.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Books
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {orders.map((order) => (
            <div key={order._id} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <strong>Order ID:</strong> <code>{order._id}</code>
                </div>
                <div>
                  <strong>Order Date:</strong> {new Date(order.orderDate).toDateString()} |{" "}
                  <strong>Due Date:</strong> {new Date(order.dueDate).toDateString()}
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Book Title</th>
                      <th>Format</th>
                      <th>Qty</th>
                      <th>Fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.title}</td>
                        <td>{item.format}</td>
                        <td>{item.quantity}</td>
                        <td>${(item.feePerCopy * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ textAlign: "right", marginTop: "10px" }}>
                <strong>Total Rental Fee: ${order.totalFee.toFixed(2)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
