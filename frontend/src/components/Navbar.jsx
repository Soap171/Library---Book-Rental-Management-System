import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuthStore from "../store/authStore";
import useCartStore from "../store/cartStore";
import ConfirmModal from "./ConfirmModal";

function Navbar() {
  const { user, logout } = useAuthStore();
  const totalItems = useCartStore((state) => state.totalItems);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.success("Logged out successfully");
      setShowLogoutModal(false);
      navigate("/");
    } catch (err) {
      toast.error(err.message || "Logout failed");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand">
            Library Rental
          </Link>

          <nav className="nav-links">
            <Link to="/">Catalog</Link>
            <Link to="/cart">Cart ({totalItems})</Link>

            {user ? (
              <>
                <Link to="/orders">My Orders</Link>
                {user.role === "admin" && (
                  <>
                    <Link to="/add-book">Add Book</Link>
                    <Link to="/admin">Admin</Link>
                  </>
                )}
                <span className="nav-user">Hi, {user.name}</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowLogoutModal(true)}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <ConfirmModal
        isOpen={showLogoutModal}
        title="Confirm Logout"
        message="Are you sure you want to log out of your account?"
        confirmText="Logout"
        danger
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </>
  );
}

export default Navbar;
