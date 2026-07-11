/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import { api, type ApiError } from "../lib/api.ts";
import toast from "react-hot-toast";

interface UserType {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role: "user" | "admin" | "owner";
}

interface AppContextType {
    user: UserType | null;
    token: string | null;
    loading: boolean;
    isAuthenticated: boolean;
    isAuthModalOpen: boolean;
    setAuthModalOpen: (open: boolean) => void;
    login: (email: string, password: string) => Promise<boolean>;
    register: (name: string, email: string, password: string, phone?: string, role?: string) => Promise<boolean>;
    logout: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

interface Props {
    children: React.ReactNode;
}

export const AppContextProvider = ({ children }: Props) => {
    const [user, setUser] = useState<UserType | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
    const [loading, setLoading] = useState<boolean>(true);
    const [isAuthModalOpen, setAuthModalOpen] = useState<boolean>(false);

    const login = async (email: string, password: string): Promise<boolean> => {
        try {
            const data = await api.post<{ success: true; token: string; user: UserType }>(
                "/auth/login",
                { email, password },
                false,
            );
            setToken(data.token);
            setUser(data.user);
            localStorage.setItem("token", data.token);
            toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
            return true;
        } catch (error) {
            toast.error((error as ApiError)?.response?.data?.message || "Login failed");
            return false;
        }
    };

    const register = async (
        name: string,
        email: string,
        password: string,
        phone?: string,
        role?: string,
    ): Promise<boolean> => {
        try {
            const data = await api.post<{ success: true; token: string; user: UserType }>(
                "/auth/register",
                { name, email, password, phone, role },
                false,
            );
            setToken(data.token);
            setUser(data.user);
            localStorage.setItem("token", data.token);
            toast.success("Account created successfully!");
            return true;
        } catch (error) {
            toast.error((error as ApiError)?.response?.data?.message || "Registration failed");
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        window.location.href = "/";
    };

    useEffect(() => {
        const loadUser = async () => {
            if (token) {
                try {
                    const data = await api.get<{ success: true; user: UserType }>("/auth/me");
                    setUser(data.user);
                } catch {
                    // Token is invalid or expired - clear it silently
                    localStorage.removeItem("token");
                    setToken(null);
                    setUser(null);
                }
            }
            setLoading(false);
        };
        loadUser();
    }, [token]);

    const value: AppContextType = {
        user,
        token,
        loading,
        isAuthenticated: !!user,
        isAuthModalOpen,
        setAuthModalOpen,
        login,
        register,
        logout,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within AppContextProvider");
    }
    return context;
};
