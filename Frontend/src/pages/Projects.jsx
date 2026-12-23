
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const Projects = () => {
    const { user } = useAuth();

    const [projects, setProjects] = useState([]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [activeProjectId, setActiveProjectId] = useState(null);
    const [members, setMembers] = useState([]);
    const [availableUsers, setAvailableUsers] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState("");
    const [membersLoading, setMembersLoading] = useState(false);
    const [addingMember, setAddingMember] = useState(false);

    const isProjectManager = user?.role === "project_manager";

    const fetchProjects = async () => {
        try {
            setError("");

            const response = await api.get("/projects");
            setProjects(response.data.projects || []);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to retrieve projects."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const addProject = async (e) => {
        e.preventDefault();

        if (!name.trim()) return;

        setCreating(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.post("/projects", {
                name: name.trim(),
                description: description.trim()
            });

            setProjects(currentProjects => [
                response.data.project,
                ...currentProjects
            ]);

            setName("");
            setDescription("");

            setSuccess("Project created successfully!");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to create project."
            );
        } finally {
            setCreating(false);
        }
    };

    // Open member management for a project
    const openMemberManager = async (projectId) => {
        if (activeProjectId === projectId) {
            setActiveProjectId(null);
            return;
        }

        setActiveProjectId(projectId);
        setMembers([]);
        setAvailableUsers([]);
        setSelectedUserId("");
        setError("");
        setSuccess("");
        setMembersLoading(true);

        try {
            const [membersResponse, usersResponse] = await Promise.all([
                api.get(`/projects/${projectId}/members`),
                api.get(`/projects/${projectId}/available-users`)
            ]);

            setMembers(membersResponse.data.members || []);
            setAvailableUsers(usersResponse.data.users || []);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to retrieve project members."
            );
        } finally {
            setMembersLoading(false);
        }
    };

    // Add a member
    const handleAddMember = async (e) => {
        e.preventDefault();

        if (!selectedUserId || !activeProjectId) return;

        setAddingMember(true);
        setError("");
        setSuccess("");

        try {
            await api.post(
                `/projects/${activeProjectId}/members`,
                {
                    userId: Number(selectedUserId)
                }
            );

            const [membersResponse, usersResponse] = await Promise.all([
                api.get(`/projects/${activeProjectId}/members`),
                api.get(`/projects/${activeProjectId}/available-users`)
            ]);

            setMembers(membersResponse.data.members || []);
            setAvailableUsers(usersResponse.data.users || []);
            setSelectedUserId("");

            setSuccess("Team member added successfully!");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to add team member."
            );
        } finally {
            setAddingMember(false);
        }
    };

    // Remove a member
    const handleRemoveMember = async (projectId, memberId) => {
        const confirmed = window.confirm(
            "Are you sure you want to remove this member?"
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            await api.delete(
                `/projects/${projectId}/members/${memberId}`
            );

            const [membersResponse, usersResponse] = await Promise.all([
                api.get(`/projects/${projectId}/members`),
                api.get(`/projects/${projectId}/available-users`)
            ]);

            setMembers(membersResponse.data.members || []);
            setAvailableUsers(usersResponse.data.users || []);

            setSuccess("Team member removed successfully!");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to remove team member."
            );
        }
    };

    return (
        <div className="app-layout">
            <Sidebar />

            <main className="main-content">

                <header className="topbar">
                    <div>
                        <h1>Projects</h1>
                        <p>Manage all your projects in one place.</p>
                    </div>
                </header>

                {error && (
                    <div className="kanban-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="project-success">
                        {success}
                    </div>
                )}

                {isProjectManager && (
                    <section className="content-card">
                        <h2>Create New Project</h2>

                        <form
                            className="project-form"
                            onSubmit={addProject}
                        >
                            <input
                                placeholder="Project name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />

                            <input
                                placeholder="Project description"
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                            />

                            <button
                                className="primary-btn"
                                type="submit"
                                disabled={creating}
                            >
                                {creating ? "Creating..." : "Add Project"}
                            </button>
                        </form>
                    </section>
                )}

                <section className="projects-grid">
                    {loading ? (
                        <p>Loading projects...</p>
                    ) : projects.length === 0 ? (
                        <p>You don't belong to any projects yet.</p>
                    ) : (
                        projects.map(project => (
                            <div
                                className="project-card"
                                key={project.id}
                            >
                                <div className="project-heading">
                                    <h3>{project.name}</h3>
                                    <span className="status">Project</span>
                                </div>

                                <p>
                                    {project.description ||
                                        "No description provided."}
                                </p>

                                {isProjectManager && (
                                    <button
                                        type="button"
                                        className="primary-btn"
                                        onClick={() =>
                                            openMemberManager(project.id)
                                        }
                                    >
                                        {activeProjectId === project.id
                                            ? "Close Team Members"
                                            : "Manage Team Members"}
                                    </button>
                                )}

                                {activeProjectId === project.id && (
                                    <div className="content-card">
                                        <h3>Team Members</h3>

                                        {membersLoading ? (
                                            <p>Loading members...</p>
                                        ) : (
                                            <>
                                                {members.length === 0 ? (
                                                    <p>No team members found.</p>
                                                ) : (
                                                    members.map(member => (
                                                        <div
                                                            key={member.id}
                                                            className="project-heading"
                                                        >
                                                            <div>
                                                                <strong>
                                                                    {member.name}
                                                                </strong>
                                                                <p>
                                                                    {member.role.replace("_", " ")}
                                                                </p>
                                                            </div>

                                                            {Number(member.id) !== Number(user.id) && (
                                                                <button
                                                                    type="button"
                                                                    className="delete-btn"
                                                                    onClick={() =>
                                                                        handleRemoveMember(
                                                                            project.id,
                                                                            member.id
                                                                        )
                                                                    }
                                                                >
                                                                    Remove
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))
                                                )}

                                                <hr />

                                                <h3>Add Team Member</h3>

                                                {availableUsers.length === 0 ? (
                                                    <p>
                                                        No additional users available to add.
                                                    </p>
                                                ) : (
                                                    <form
                                                        className="project-form"
                                                        onSubmit={handleAddMember}
                                                    >
                                                        <select
                                                            value={selectedUserId}
                                                            onChange={(e) =>
                                                                setSelectedUserId(e.target.value)
                                                            }
                                                            required
                                                        >
                                                            <option value="">
                                                                Select a user
                                                            </option>

                                                            {availableUsers.map(member => (
                                                                <option
                                                                    key={member.id}
                                                                    value={member.id}
                                                                >
                                                                    {member.name} - {member.role.replace("_", " ")}
                                                                </option>
                                                            ))}
                                                        </select>

                                                        <button
                                                            type="submit"
                                                            className="primary-btn"
                                                            disabled={addingMember}
                                                        >
                                                            {addingMember
                                                                ? "Adding..."
                                                                : "Add Member"}
                                                        </button>
                                                    </form>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </section>
            </main>
        </div>
    );
};

export default Projects;
