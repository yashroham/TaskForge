
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Sidebar.css";

const Sidebar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const formatRole = (role) => {
        if (!role) return "Team Member";

        return role
            .split("_")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    };

    return (
        <aside className="sidebar">

            <div className="sidebar-brand">
                <div className="brand-icon">T</div>
                <span>TaskForge</span>
            </div>

            <div className="sidebar-divider"></div>

            <p className="menu-label">WORKSPACE</p>

            <nav className="sidebar-nav">
                <NavLink
                    to="/dashboard"
                    className={({ isActive }) =>
                        isActive ? "sidebar-link active" : "sidebar-link"
                    }
                >
                    <span className="nav-icon">▦</span>
                    <span>Dashboard</span>
                </NavLink>

                <NavLink
                    to="/projects"
                    className={({ isActive }) =>
                        isActive ? "sidebar-link active" : "sidebar-link"
                    }
                >
                    <span className="nav-icon">▤</span>
                    <span>Projects</span>
                </NavLink>

                <NavLink
                    to="/tasks"
                    className={({ isActive }) =>
                        isActive ? "sidebar-link active" : "sidebar-link"
                    }
                >
                    <span className="nav-icon">☑</span>
                    <span>My Tasks</span>
                </NavLink>
            </nav>

            <div className="sidebar-bottom">
                <div className="sidebar-divider"></div>

                <div className="user-info">
                    <div className="avatar">
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="user-details">
                        <strong>{user?.name || "User"}</strong>
                        <small>{formatRole(user?.role)}</small>
                    </div>
                </div>

                <button
                    type="button"
                    className="logout-btn"
                    onClick={handleLogout}
                >
                    <span>↪</span>
                    Logout
                </button>
            </div>

        </aside>
    );
};

export default Sidebar;
