
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Tasks.css";

const STATUSES = ["Todo", "In Progress", "Done"];

const TESTING_STATUSES = [
    "Not Tested",
    "Testing",
    "Failed",
    "Passed"
];

const Tasks = () => {
    const { user } = useAuth();

    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState("");
    const [tasks, setTasks] = useState([]);
    const [members, setMembers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [membersLoading, setMembersLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [draggedTask, setDraggedTask] = useState(null);
    const [updatingTask, setUpdatingTask] = useState(null);

    // Create task
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [creatingTask, setCreatingTask] = useState(false);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState("Medium");
    const [assignedTo, setAssignedTo] = useState("");
    const [testerId, setTesterId] = useState("");
    const [dueDate, setDueDate] = useState("");

    // Bug reports
    const [showBugForm, setShowBugForm] = useState(null);
    const [viewingBugs, setViewingBugs] = useState(null);

    const [bugTitle, setBugTitle] = useState("");
    const [bugDescription, setBugDescription] = useState("");
    const [bugSeverity, setBugSeverity] = useState("Medium");

    const [bugReports, setBugReports] = useState({});
    const [loadingBugs, setLoadingBugs] = useState(false);
    const [submittingBug, setSubmittingBug] = useState(false);

    const canManageAll =
        user?.role === "project_manager" ||
        user?.role === "team_lead";

    const isTester = user?.role === "tester";

    const canMoveTask = (task) => {
        if (canManageAll) return true;

        return (
            user?.role === "developer" &&
            Number(task.assigned_to) === Number(user.id)
        );
    };

    const canMoveTestingTask = (task) => {
        return (
            isTester &&
            Number(task.tester_id) === Number(user.id)
        );
    };

    const developers = members.filter(
        member => member.role === "developer"
    );

    const testers = members.filter(
        member => member.role === "tester"
    );

    // Fetch projects
    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const response = await api.get("/projects");

                const projectList = response.data.projects || [];

                setProjects(projectList);

                if (projectList.length > 0) {
                    setSelectedProject(String(projectList[0].id));
                }
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to retrieve projects."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProjects();
    }, []);

    // Fetch tasks
    useEffect(() => {
        if (!selectedProject) {
            setTasks([]);
            return;
        }

        const fetchTasks = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get(
                    `/tasks/${selectedProject}`
                );

                setTasks(response.data.tasks || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to retrieve tasks."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchTasks();
    }, [selectedProject]);

    // Fetch project members
    useEffect(() => {
        if (!selectedProject) {
            setMembers([]);
            return;
        }

        const fetchMembers = async () => {
            setMembersLoading(true);

            try {
                const response = await api.get(
                    `/projects/${selectedProject}/members`
                );

                setMembers(response.data.members || []);
            } catch (error) {
                setMembers([]);

                setError(
                    error.response?.data?.message ||
                    "Unable to retrieve project members."
                );
            } finally {
                setMembersLoading(false);
            }
        };

        fetchMembers();
    }, [selectedProject]);

    // Create task
    const handleCreateTask = async (event) => {
        event.preventDefault();

        if (!title.trim()) {
            setError("Task title is required.");
            return;
        }

        setCreatingTask(true);
        setError("");
        setSuccess("");

        try {
            await api.post("/tasks", {
                projectId: Number(selectedProject),
                title: title.trim(),
                description: description.trim(),
                priority,
                assignedTo: assignedTo ? Number(assignedTo) : null,
                testerId: testerId ? Number(testerId) : null,
                dueDate: dueDate || null
            });

            const response = await api.get(
                `/tasks/${selectedProject}`
            );

            setTasks(response.data.tasks || []);

            setTitle("");
            setDescription("");
            setPriority("Medium");
            setAssignedTo("");
            setTesterId("");
            setDueDate("");

            setShowCreateForm(false);
            setSuccess("Task created successfully.");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to create task."
            );
        } finally {
            setCreatingTask(false);
        }
    };

    // Development drag and drop
    const handleDragStart = (event, task) => {
        if (!canMoveTask(task)) {
            event.preventDefault();
            return;
        }

        setDraggedTask(task.id);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(task.id));
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
    };

    const handleDrop = async (event, newStatus) => {
        event.preventDefault();

        const taskId = Number(
            event.dataTransfer.getData("text/plain")
        );

        const task = tasks.find(
            item => Number(item.id) === taskId
        );

        setDraggedTask(null);

        if (!task || task.status === newStatus) return;
        if (!canMoveTask(task)) return;
        if (updatingTask !== null) return;

        const previousStatus = task.status;

        setTasks(currentTasks =>
            currentTasks.map(item =>
                Number(item.id) === taskId
                    ? { ...item, status: newStatus }
                    : item
            )
        );

        setUpdatingTask(taskId);
        setError("");
        setSuccess("");

        try {
            await api.put(`/tasks/${taskId}`, {
                status: newStatus
            });

            setSuccess("Development status updated.");

        } catch (error) {
            setTasks(currentTasks =>
                currentTasks.map(item =>
                    Number(item.id) === taskId
                        ? { ...item, status: previousStatus }
                        : item
                )
            );

            setError(
                error.response?.data?.message ||
                "Unable to update task status."
            );
        } finally {
            setUpdatingTask(null);
        }
    };

    // Testing drag and drop
    const handleTestingDrop = async (event, newStatus) => {
        event.preventDefault();

        const taskId = Number(
            event.dataTransfer.getData("text/plain")
        );

        const task = tasks.find(
            item => Number(item.id) === taskId
        );

        if (!task || task.testing_status === newStatus) return;
        if (!canMoveTestingTask(task)) return;
        if (updatingTask !== null) return;

        const previousStatus = task.testing_status || "Not Tested";

        setTasks(currentTasks =>
            currentTasks.map(item =>
                Number(item.id) === taskId
                    ? { ...item, testing_status: newStatus }
                    : item
            )
        );

        setUpdatingTask(taskId);
        setError("");
        setSuccess("");

        try {
            await api.put(`/tasks/${taskId}`, {
                testingStatus: newStatus
            });

            setSuccess("Testing status updated successfully.");

        } catch (error) {
            setTasks(currentTasks =>
                currentTasks.map(item =>
                    Number(item.id) === taskId
                        ? {
                            ...item,
                            testing_status: previousStatus
                        }
                        : item
                )
            );

            setError(
                error.response?.data?.message ||
                "Unable to update testing status."
            );
        } finally {
            setUpdatingTask(null);
        }
    };

    // Submit bug report
    const handleSubmitBug = async (event, taskId) => {
        event.preventDefault();

        if (!bugTitle.trim() || !bugDescription.trim()) {
            setError("Bug title and description are required.");
            return;
        }

        setSubmittingBug(true);
        setError("");
        setSuccess("");

        try {
            await api.post(`/tasks/${taskId}/bugs`, {
                title: bugTitle.trim(),
                description: bugDescription.trim(),
                severity: bugSeverity
            });

            setBugTitle("");
            setBugDescription("");
            setBugSeverity("Medium");
            setShowBugForm(null);

            // Refresh reports if this task's reports are currently open
            if (viewingBugs === taskId) {
                const response = await api.get(
                    `/tasks/${taskId}/bugs`
                );

                setBugReports(current => ({
                    ...current,
                    [taskId]: response.data.bugs || []
                }));
            }

            setSuccess("Bug report submitted successfully.");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to submit bug report."
            );
        } finally {
            setSubmittingBug(false);
        }
    };

    // View bug reports
    const handleViewBugs = async (taskId) => {
        if (viewingBugs === taskId) {
            setViewingBugs(null);
            return;
        }

        setViewingBugs(taskId);
        setLoadingBugs(true);
        setError("");

        try {
            const response = await api.get(
                `/tasks/${taskId}/bugs`
            );

            setBugReports(current => ({
                ...current,
                [taskId]: response.data.bugs || []
            }));

        } catch (error) {
            setViewingBugs(null);

            setError(
                error.response?.data?.message ||
                "Unable to retrieve bug reports."
            );
        } finally {
            setLoadingBugs(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "No deadline";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    // Reusable bug report section
    const renderBugReports = (taskId) => {
        if (viewingBugs !== taskId) return null;

        const reports = bugReports[taskId] || [];

        return (
            <div className="project-form">
                <h4>Reported Bugs</h4>

                <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setViewingBugs(null)}
                >
                    Close Reports
                </button>

                {loadingBugs ? (
                    <p>Loading bug reports...</p>
                ) : reports.length === 0 ? (
                    <p>No bug reports have been submitted for this task.</p>
                ) : (
                    reports.map(bug => (
                        <div key={bug.id}>
                            <h4>{bug.title}</h4>

                            <p>{bug.description}</p>

                            <p>
                                <strong>Severity:</strong>{" "}
                                {bug.severity}
                            </p>

                            <p>
                                <strong>Reported by:</strong>{" "}
                                {bug.reporter_name}
                            </p>
                        </div>
                    ))
                )}
            </div>
        );
    };

    return (
        <div className="app-layout">
            <Sidebar />

            <main className="main-content">

                <header className="topbar">
                    <div>
                        <h1>Task Board</h1>
                        <p>
                            {isTester
                                ? "Track testing progress and report bugs."
                                : "Organize and track project tasks."}
                        </p>
                    </div>
                </header>

                <section className="kanban-toolbar">
                    <div>
                        <h2>
                            {isTester ? "Testing Workspace" : "Project Board"}
                        </h2>

                        <p>
                            {isTester
                                ? "Manage the testing status of your assigned tasks."
                                : "Move tasks between stages to track progress."}
                        </p>
                    </div>

                    <select
                        value={selectedProject}
                        onChange={(event) => {
                            setSelectedProject(event.target.value);
                            setError("");
                            setSuccess("");
                            setShowCreateForm(false);
                            setShowBugForm(null);
                            setViewingBugs(null);
                        }}
                        disabled={projects.length === 0}
                    >
                        {projects.length === 0 && (
                            <option value="">No projects available</option>
                        )}

                        {projects.map(project => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>
                </section>

                {error && (
                    <div className="kanban-error">{error}</div>
                )}

                {success && (
                    <p>{success}</p>
                )}

                {loading ? (
                    <div className="kanban-empty">
                        Loading tasks...
                    </div>
                ) : projects.length === 0 ? (
                    <div className="kanban-empty">
                        You don't belong to any projects yet.
                    </div>
                ) : isTester ? (

                    /* =========================
                       TESTING BOARD
                    ========================= */

                    <section>
                        <div className="kanban-toolbar">
                            <div>
                                <h2>Testing Board</h2>
                                <p>
                                    Test your assigned tasks and report bugs.
                                </p>
                            </div>
                        </div>

                        <section className="kanban-board">
                            {TESTING_STATUSES.map(status => {
                                const columnTasks = tasks.filter(
                                    task =>
                                        (task.testing_status || "Not Tested") === status
                                );

                                return (
                                    <div
                                        className="kanban-column"
                                        key={status}
                                        onDragOver={handleDragOver}
                                        onDrop={event =>
                                            handleTestingDrop(event, status)
                                        }
                                    >
                                        <div className="kanban-column-header">
                                            <h3>{status}</h3>
                                            <span>{columnTasks.length}</span>
                                        </div>

                                        <div className="kanban-task-list">
                                            {columnTasks.map(task => (
                                                <div
                                                    className={`kanban-task-card ${
                                                        draggedTask === task.id
                                                            ? "dragging"
                                                            : ""
                                                    } ${
                                                        canMoveTestingTask(task)
                                                            ? "draggable"
                                                            : ""
                                                    }`}
                                                    key={task.id}
                                                    draggable={canMoveTestingTask(task)}
                                                    onDragStart={event => {
                                                        if (!canMoveTestingTask(task)) {
                                                            event.preventDefault();
                                                            return;
                                                        }

                                                        setDraggedTask(task.id);

                                                        event.dataTransfer.setData(
                                                            "text/plain",
                                                            String(task.id)
                                                        );

                                                        event.dataTransfer.effectAllowed = "move";
                                                    }}
                                                    onDragEnd={() =>
                                                        setDraggedTask(null)
                                                    }
                                                >
                                                    <div className="kanban-card-top">
                                                        <span
                                                            className={`priority-tag priority-${task.priority?.toLowerCase()}`}
                                                        >
                                                            {task.priority || "Medium"} Priority
                                                        </span>

                                                        {updatingTask === task.id && (
                                                            <small>Saving...</small>
                                                        )}
                                                    </div>

                                                    <h4>{task.title}</h4>

                                                    <p className="kanban-description">
                                                        {task.description || "No description"}
                                                    </p>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Development:</strong>{" "}
                                                            {task.status}
                                                        </span>
                                                    </div>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Due:</strong>{" "}
                                                            {formatDate(task.due_date)}
                                                        </span>
                                                    </div>

                                                    {showBugForm === task.id ? (
                                                        <form
                                                            className="project-form"
                                                            onSubmit={event =>
                                                                handleSubmitBug(event, task.id)
                                                            }
                                                        >
                                                            <h4>Submit Bug Report</h4>

                                                            <input
                                                                type="text"
                                                                placeholder="Bug title"
                                                                value={bugTitle}
                                                                onChange={event =>
                                                                    setBugTitle(event.target.value)
                                                                }
                                                                required
                                                            />

                                                            <textarea
                                                                placeholder="Describe the bug and steps to reproduce it"
                                                                value={bugDescription}
                                                                onChange={event =>
                                                                    setBugDescription(event.target.value)
                                                                }
                                                                rows="4"
                                                                required
                                                            />

                                                            <label>Severity</label>

                                                            <select
                                                                value={bugSeverity}
                                                                onChange={event =>
                                                                    setBugSeverity(event.target.value)
                                                                }
                                                            >
                                                                <option value="Low">Low</option>
                                                                <option value="Medium">Medium</option>
                                                                <option value="High">High</option>
                                                                <option value="Critical">Critical</option>
                                                            </select>

                                                            <button
                                                                type="submit"
                                                                className="primary-btn"
                                                                disabled={submittingBug}
                                                            >
                                                                {submittingBug
                                                                    ? "Submitting..."
                                                                    : "Submit Bug"}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => setShowBugForm(null)}
                                                            >
                                                                Cancel
                                                            </button>
                                                        </form>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="primary-btn"
                                                            onClick={() => {
                                                                setShowBugForm(task.id);
                                                                setBugTitle("");
                                                                setBugDescription("");
                                                                setBugSeverity("Medium");
                                                                setError("");
                                                            }}
                                                        >
                                                            + Report Bug
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        className="primary-btn"
                                                        onClick={() =>
                                                            handleViewBugs(task.id)
                                                        }
                                                    >
                                                        {viewingBugs === task.id
                                                            ? "Hide Bug Reports"
                                                            : "View Bug Reports"}
                                                    </button>

                                                    {renderBugReports(task.id)}
                                                </div>
                                            ))}

                                            {columnTasks.length === 0 && (
                                                <div className="kanban-column-empty">
                                                    No tasks in this stage
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </section>
                    </section>

                ) : (

                    /* =========================
                       DEVELOPMENT BOARD
                    ========================= */

                    <>
                        {canManageAll && selectedProject && (
                            <section className="content-card">
                                <button
                                    type="button"
                                    className="primary-btn"
                                    onClick={() => {
                                        setShowCreateForm(!showCreateForm);
                                        setError("");
                                        setSuccess("");
                                    }}
                                >
                                    {showCreateForm ? "Cancel" : "+ Create Task"}
                                </button>

                                {showCreateForm && (
                                    <form
                                        className="project-form"
                                        onSubmit={handleCreateTask}
                                    >
                                        <h3>Create New Task</h3>

                                        <input
                                            type="text"
                                            placeholder="Task title"
                                            value={title}
                                            onChange={event => setTitle(event.target.value)}
                                            required
                                        />

                                        <textarea
                                            placeholder="Task description"
                                            value={description}
                                            onChange={event => setDescription(event.target.value)}
                                            rows="3"
                                        />

                                        <label>Priority</label>

                                        <select
                                            value={priority}
                                            onChange={event => setPriority(event.target.value)}
                                        >
                                            <option value="Low">Low</option>
                                            <option value="Medium">Medium</option>
                                            <option value="High">High</option>
                                        </select>

                                        <label>Assign Developer</label>

                                        <select
                                            value={assignedTo}
                                            onChange={event => setAssignedTo(event.target.value)}
                                            disabled={membersLoading}
                                        >
                                            <option value="">Unassigned</option>

                                            {developers.map(member => (
                                                <option key={member.id} value={member.id}>
                                                    {member.name}
                                                </option>
                                            ))}
                                        </select>

                                        <label>Assign Tester</label>

                                        <select
                                            value={testerId}
                                            onChange={event => setTesterId(event.target.value)}
                                            disabled={membersLoading}
                                        >
                                            <option value="">Unassigned</option>

                                            {testers.map(member => (
                                                <option key={member.id} value={member.id}>
                                                    {member.name}
                                                </option>
                                            ))}
                                        </select>

                                        <label>Due date</label>

                                        <input
                                            type="date"
                                            value={dueDate}
                                            onChange={event => setDueDate(event.target.value)}
                                        />

                                        <button
                                            type="submit"
                                            className="primary-btn"
                                            disabled={creatingTask || membersLoading}
                                        >
                                            {creatingTask
                                                ? "Creating..."
                                                : "Create Task"}
                                        </button>
                                    </form>
                                )}
                            </section>
                        )}

                        <section className="kanban-board">
                            {STATUSES.map(status => {
                                const columnTasks = tasks.filter(
                                    task => task.status === status
                                );

                                return (
                                    <div
                                        className="kanban-column"
                                        key={status}
                                        onDragOver={handleDragOver}
                                        onDrop={event =>
                                            handleDrop(event, status)
                                        }
                                    >
                                        <div className="kanban-column-header">
                                            <h3>{status}</h3>
                                            <span>{columnTasks.length}</span>
                                        </div>

                                        <div className="kanban-task-list">
                                            {columnTasks.map(task => (
                                                <div
                                                    className={`kanban-task-card ${
                                                        draggedTask === task.id
                                                            ? "dragging"
                                                            : ""
                                                    } ${
                                                        canMoveTask(task)
                                                            ? "draggable"
                                                            : ""
                                                    }`}
                                                    key={task.id}
                                                    draggable={canMoveTask(task)}
                                                    onDragStart={event =>
                                                        handleDragStart(event, task)
                                                    }
                                                    onDragEnd={() =>
                                                        setDraggedTask(null)
                                                    }
                                                >
                                                    <div className="kanban-card-top">
                                                        <span
                                                            className={`priority-tag priority-${task.priority?.toLowerCase()}`}
                                                        >
                                                            {task.priority || "Medium"} Priority
                                                        </span>

                                                        {updatingTask === task.id && (
                                                            <small>Saving...</small>
                                                        )}
                                                    </div>

                                                    <h4>{task.title}</h4>

                                                    <p className="kanban-description">
                                                        {task.description || "No description"}
                                                    </p>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Due:</strong>{" "}
                                                            {formatDate(task.due_date)}
                                                        </span>
                                                    </div>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Developer:</strong>{" "}
                                                            {task.assigned_to_name || "Unassigned"}
                                                        </span>
                                                    </div>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Tester:</strong>{" "}
                                                            {task.tester_name || "Unassigned"}
                                                        </span>
                                                    </div>

                                                    <div className="kanban-card-footer">
                                                        <span>
                                                            <strong>Testing:</strong>{" "}
                                                            {task.testing_status || "Not Tested"}
                                                        </span>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        className="primary-btn"
                                                        onClick={() =>
                                                            handleViewBugs(task.id)
                                                        }
                                                    >
                                                        {viewingBugs === task.id
                                                            ? "Hide Bug Reports"
                                                            : "View Bug Reports"}
                                                    </button>

                                                    {renderBugReports(task.id)}

                                                    {!canMoveTask(task) && (
                                                        <small className="drag-hint">
                                                            View only
                                                        </small>
                                                    )}
                                                </div>
                                            ))}

                                            {columnTasks.length === 0 && (
                                                <div className="kanban-column-empty">
                                                    Drop tasks here
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default Tasks;
