
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const Register = () => {
    const { register, loading } = useAuth();
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        const result = await register(
            name.trim(),
            email.trim(),
            password,
            "developer"
        );

        if (result.success) {
            navigate("/login");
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
                        YOUR WORKSPACE STARTS HERE
                    </span>

                    <h1>
                        Build better
                        <br />
                        work <span>together.</span>
                    </h1>

                    <p>
                        Bring your projects, tasks, and team collaboration
                        together in one organized workspace.
                    </p>

                    <div className="showcase-features">
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Organize your daily work
                        </div>
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Collaborate with your team
                        </div>
                        <div className="showcase-feature">
                            <span className="feature-check">✓</span>
                            Keep projects moving forward
                        </div>
                    </div>
                </div>

                <div className="showcase-bottom">
                    One workspace. Better teamwork.
                </div>
            </section>

            <section className="auth-form-section">
                <div className="auth-card">

                    <div className="mobile-brand">
                        <div className="brand-icon">T</div>
                        <span>TaskForge</span>
                    </div>

                    <div className="auth-heading">
                        <span className="auth-eyebrow">
                            GET STARTED
                        </span>

                        <h2>Create your account</h2>

                        <p>
                            Join TaskForge and start organizing your work.
                        </p>
                    </div>

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="name">Full name</label>
                            <input
                                id="name"
                                type="text"
                                placeholder="Your name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                autoComplete="name"
                                required
                            />
                        </div>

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
                                placeholder="Minimum 8 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="primary-btn"
                            disabled={loading}
                        >
                            {loading ? "Creating account..." : "Create Account"}
                            {!loading && <span>→</span>}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Already have an account?{" "}
                        <Link to="/login">Sign in</Link>
                    </p>

                    <div className="auth-security-note">
                        New accounts are registered with the Developer role.
                    </div>

                </div>
            </section>

        </div>
    );
};

export default Register;
