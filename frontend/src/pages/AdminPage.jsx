import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import useAuthStore from "../store/authStore";
import Pagination from "../components/Pagination";

function AdminPage() {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("users");
  const [page, setPage] = useState(1);
  const [listData, setListData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [selectedUserOverview, setSelectedUserOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;

    apiRequest("/admin/stats")
      .then((data) => setStats(data.stats))
      .catch((err) => toast.error(err.message));
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;

    const loadTab = async () => {
      setLoading(true);
      setSelectedUserOverview(null);
      try {
        const data = await apiRequest(`/admin/${tab}?page=${page}&limit=10`);
        setListData(data[tab] || []);
        setPagination(data.pagination);
      } catch (err) {
        toast.error(err.message || "Failed to load admin data");
      } finally {
        setLoading(false);
      }
    };

    loadTab();
  }, [user, tab, page]);

  const handleInspectUser = async (userId) => {
    try {
      const data = await apiRequest(`/admin/users/${userId}`);
      setSelectedUserOverview(data);
    } catch (err) {
      toast.error(err.message || "Failed to load user details");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="card">
        <h3>Admin Access Required</h3>
        <p className="muted" style={{ marginTop: "6px" }}>
          You need an admin account to view this dashboard.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h2>Super Admin Overview</h2>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="card">
            <div className="muted">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="card">
            <div className="muted">Total Books</div>
            <div className="stat-value">{stats.totalBooks}</div>
          </div>
          <div className="card">
            <div className="muted">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="card">
            <div className="muted">Active Carts</div>
            <div className="stat-value">{stats.activeCarts}</div>
          </div>
          <div className="card">
            <div className="muted">Total Revenue</div>
            <div className="stat-value">${stats.totalRevenue.toFixed(2)}</div>
          </div>
        </div>
      )}

      <div className="tabs">
        {["users", "orders", "carts"].map((name) => (
          <button
            key={name}
            type="button"
            className={`btn ${tab === name ? "btn-primary" : "btn-secondary"}`}
            onClick={() => {
              setListData([]);
              setLoading(true);
              setTab(name);
              setPage(1);
            }}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {selectedUserOverview && (
        <div className="card" style={{ marginBottom: "16px" }}>
          <div className="page-header" style={{ marginBottom: "8px" }}>
            <h3>
              User Details: {selectedUserOverview.user.name} ({selectedUserOverview.user.email})
            </h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedUserOverview(null)}
            >
              Close
            </button>
          </div>
          <p className="muted">
            Active Cart Items: {selectedUserOverview.cart.length} | Total Orders:{" "}
            {selectedUserOverview.orders.length}
          </p>
        </div>
      )}

      <div className="card">
        {loading ? (
          <p className="muted">Loading {tab}...</p>
        ) : listData.length === 0 ? (
          <p className="muted">No {tab} found.</p>
        ) : (
          <div className="table-wrap">
            {tab === "users" && (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {listData.map((u) => (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className="badge">{u.role}</span>
                      </td>
                      <td>{new Date(u.createdAt).toDateString()}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleInspectUser(u._id)}
                        >
                          View Activity
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "orders" && (
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>User</th>
                    <th>Items</th>
                    <th>Total Fee</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {listData.map((o) => (
                    <tr key={o._id}>
                      <td>
                        <code>{o._id}</code>
                      </td>
                      <td>
                        {o.user?.name || "Deleted User"}
                        <div className="muted">{o.user?.email}</div>
                      </td>
                      <td>
                        {(o.items || []).map((i, idx) => (
                          <div key={idx}>
                            {i.title} ({i.format}) x{i.quantity}
                          </div>
                        ))}
                      </td>
                      <td>${o.totalFee.toFixed(2)}</td>
                      <td>{new Date(o.dueDate).toDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "carts" && (
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Items in Cart</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {listData.map((c) => (
                    <tr key={c._id}>
                      <td>
                        {c.user?.name || "Unknown"}
                        <div className="muted">{c.user?.email}</div>
                      </td>
                      <td>
                        {(c.items || []).map((i) => (
                          <div key={i._id}>
                            {i.book?.title || "Book"} ({i.format}) x{i.quantity}
                          </div>
                        ))}
                      </td>
                      <td>{new Date(c.updatedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}

export default AdminPage;
