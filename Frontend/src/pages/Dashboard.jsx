
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./Dashboard.css";

const formatDate = (date) => {
    if (!date) return "No deadline";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const Dashboard = () => {
    const { user } = useAuth();

    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const response = await api.get("/dashboard");
                setDashboard(response.data);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load dashboard data."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    const summary = dashboard?.summary;

    const taskStatuses = [
        "Todo",
        "In Progress",
        "Done"
    ];

    const testingStatuses = [
        "Not Tested",
        "Testing",
        "Failed",
        "Passed"
    ];

    const getCount = (items, key, value) => {
        return items?.find(item => item[key] === value)?.count || 0;
    };

    const getPercentage = (count, total) => {
        return total > 0 ? (count / total) * 100 : 0;
    };

    return (
        <div className="app-layout">

            <Sidebar />

            <main className="main-content">

                <header className="topbar">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Overview of your workspace</p>
                    </div>

                    <div className="topbar-user">
                        Welcome, {user?.name || "User"}
                    </div>
                </header>

                {loading && (
                    <div className="dashboard-message">
                        Loading your dashboard...
                    </div>
                )}

                {!loading && error && (
                    <div className="dashboard-error">
                        {error}
                    </div>
                )}

                {!loading && !error && dashboard && (
                    <>
                        <section className="welcome-section">
                            <h2>Good to see you again!</h2>
                            <p>
                                Here's what's happening across your workspace.
                            </p>
                        </section>

                        {/* Summary cards */}
                        <section className="dashboard-stats-grid">

                            <div className="dashboard-stat-card">
                                <span>Total Projects</span>
                                <h2>{summary.total_projects}</h2>
                                <small>Your accessible projects</small>
                            </div>

                            <div className="dashboard-stat-card">
                                <span>Total Tasks</span>
                                <h2>{summary.total_tasks}</h2>
                                <small>Across your projects</small>
                            </div>

                            <div className="dashboard-stat-card">
                                <span>In Progress</span>
                                <h2>{summary.in_progress_tasks}</h2>
                                <small>Currently being worked on</small>
                            </div>

                            <div className="dashboard-stat-card">
                                <span>Completed</span>
                                <h2>{summary.completed_tasks}</h2>
                                <small>Successfully completed</small>
                            </div>

                            <div className="dashboard-stat-card overdue-card">
                                <span>Overdue Tasks</span>
                                <h2>{summary.overdue_tasks}</h2>
                                <small>Past their due date</small>
                            </div>

                        </section>

                        <div className="dashboard-content-grid">

                            {/* Development status */}
                            <section className="dashboard-panel">
                                <h2>Task Status Overview</h2>
                                <p className="panel-description">
                                    Development progress across your projects.
                                </p>

                                {taskStatuses.map(status => {
                                    const count = getCount(
                                        dashboard.taskStatus,
                                        "status",
                                        status
                                    );

                                    const percentage = getPercentage(
                                        count,
                                        summary.total_tasks
                                    );

                                    return (
                                        <div
                                            className="status-row"
                                            key={status}
                                        >
                                            <div className="status-label">
                                                <span>{status}</span>
                                                <strong>{count}</strong>
                                            </div>

                                            <div className="progress-track">
                                                <div
                                                    className={`progress-fill ${
                                                        status === "Todo"
                                                            ? "todo-fill"
                                                            : status === "In Progress"
                                                            ? "progress-fill-blue"
                                                            : "done-fill"
                                                    }`}
                                                    style={{
                                                        width: `${percentage}%`
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </section>

                            {/* Testing status */}
                            <section className="dashboard-panel">
                                <h2>Testing Overview</h2>
                                <p className="panel-description">
                                    Current testing status of project tasks.
                                </p>

                                {testingStatuses.map(status => {
                                    const count = getCount(
                                        dashboard.testingStatus,
                                        "testing_status",
                                        status
                                    );

                                    const percentage = getPercentage(
                                        count,
                                        summary.total_tasks
                                    );

                                    return (
                                        <div
                                            className="status-row"
                                            key={status}
                                        >
                                            <div className="status-label">
                                                <span>{status}</span>
                                                <strong>{count}</strong>
                                            </div>

                                            <div className="progress-track">
                                                <div
                                                    className={`progress-fill testing-${status
                                                        .toLowerCase()
                                                        .replace(" ", "-")}`}
                                                    style={{
                                                        width: `${percentage}%`
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </section>

                        </div>

                        {/* Recent projects */}
                        <section className="dashboard-panel dashboard-section">
                            <h2>Recent Projects</h2>

                            {dashboard.recentProjects.length === 0 ? (
                                <p className="empty-message">
                                    No projects available yet.
                                </p>
                            ) : (
                                <div className="dashboard-list">
                                    {dashboard.recentProjects.map(project => (
                                        <div
                                            className="dashboard-list-item"
                                            key={project.id}
                                        >
                                            <div>
                                                <strong>{project.name}</strong>
                                                <p>
                                                    {project.description ||
                                                        "No description provided"}
                                                </p>
                                            </div>

                                            <div className="list-item-meta">
                                                <strong>
                                                    {project.total_tasks}
                                                </strong>
                                                <small>Tasks</small>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* My assigned tasks */}
                        <section className="dashboard-panel dashboard-section">
                            <h2>My Tasks</h2>

                            {dashboard.myTasks.length === 0 ? (
                                <p className="empty-message">
                                    No tasks are currently assigned to you.
                                </p>
                            ) : (
                                <div className="dashboard-list">
                                    {dashboard.myTasks.map(task => (
                                        <div
                                            className="dashboard-list-item"
                                            key={task.id}
                                        >
                                            <div>
                                                <strong>{task.title}</strong>
                                                <p>{task.project_name}</p>
                                                <small>
                                                    Due: {formatDate(task.due_date)}
                                                </small>
                                            </div>

                                            <div className="task-meta">
                                                <span className={`task-status status-${task.status
                                                    .toLowerCase()
                                                    .replace(" ", "-")}`}>
                                                    {task.status}
                                                </span>

                                                <small>
                                                    {task.priority} Priority
                                                </small>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Recent bug reports */}
                        <section className="dashboard-panel dashboard-section">
                            <h2>Recent Bug Reports</h2>

                            {dashboard.recentBugReports.length === 0 ? (
                                <p className="empty-message">
                                    No bug reports have been submitted yet.
                                </p>
                            ) : (
                                <div className="dashboard-list">
                                    {dashboard.recentBugReports.map(bug => (
                                        <div
                                            className="dashboard-list-item"
                                            key={bug.id}
                                        >
                                            <div>
                                                <strong>{bug.title}</strong>
                                                <p>
                                                    Task: {bug.task_title}
                                                </p>
                                                <small>
                                                    Reported by: {bug.reported_by}
                                                </small>
                                            </div>

                                            <div className="task-meta">
                                                <span className="bug-severity">
                                                    {bug.severity}
                                                </span>
                                                <small>{bug.status}</small>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                    </>
                )}

            </main>
        </div>
    );
};

export default Dashboard;
