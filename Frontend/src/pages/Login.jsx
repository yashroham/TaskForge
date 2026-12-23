
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const Login = () => {
    const { login, loading } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const result = await login(email, password);

        if (result.success) {
            navigate("/dashboard");
        } else {
            setError(result.message);
        }
    };

    return (
        <div className="auth-container">

            <section className="auth-showcase">
                <div className="showcase-brand">
                    <div className="brand-icon">T</div>
                    <span>TaskForge</span>
                </div>

                <div className="showcase-content">
                    <span className="showcase-label">
                        PROJECT MANAGEMENT, SIMPLIFIED
                    </span>

                    <h1>
                        Turn teamwork
                        <br />
                        into <span>progress.</span>
                    </h1>

                    <p>
                        Plan projects, organize tasks, collaborate with
                        your team, and keep every milestone on track.
                    </p>

                    <div className="showcase-features">
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Manage projects in one place
                        </div>
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Track tasks and team progress
                        </div>
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Report and resolve bugs
                        </div>
                    </div>
                </div>

                <div className="showcase-bottom">
                    Built for teams that get things done.
                </div>
            </section>

            <section className="auth-form-section">
                <div className="auth-card">

                    <div className="mobile-brand">
                        <div className="brand-icon">T</div>
                        <span>TaskForge</span>
                    </div>

                    <div className="auth-heading">
                        <span className="auth-eyebrow">WELCOME BACK</span>
                        <h2>Sign in to your account</h2>
                        <p>
                            Enter your details to access your workspace.
                        </p>
                    </div>

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="email">Email address</label>
                            <input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="primary-btn"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign In"}
                            {!loading && <span>→</span>}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Don't have an account?{" "}
                        <Link to="/register">Create an account</Link>
                    </p>

                    <div className="auth-security-note">
                        Secure access to your TaskForge workspace
                    </div>

                </div>
            </section>

        </div>
    );
};

export default Login;
