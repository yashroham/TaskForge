
import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        const savedUser = sessionStorage.getItem("user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [loading, setLoading] = useState(false);

    const login = async (email, password) => {
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email,
                password
            });

            const { token, user } = response.data;

            sessionStorage.setItem("token", token);
            sessionStorage.setItem("user", JSON.stringify(user));

            setUser(user);

            return { success: true };

        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || "Login failed"
            };
        } finally {
            setLoading(false);
        }
    };

const register = async (name, email, password, role) => {
    setLoading(true);

    try {
        await api.post("/auth/register", {
            name,
            email,
            password,
            role
        });

        return { success: true };

    } catch (error) {
        return {
            success: false,
            message: error.response?.data?.message || "Registration failed"
        };
    } finally {
        setLoading(false);
    }
};

    const logout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{ user, login, register, logout, loading }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
