/**
 * Minimal fetch-based API client for the QuickDine backend.
 *
 * Existing components already write error handling like:
 *   catch (error: any) { toast.error(error?.response?.data?.message || error?.message) }
 * (an axios-shaped pattern). To avoid touching every catch block, request()
 * throws an Error whose `.response.data` mirrors that shape.
 */

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export interface ApiError extends Error {
    response?: { status: number; data: { success: false; message: string } };
}

async function request<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
    };

    if (auth) {
        const token = localStorage.getItem("token");
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

    let body: unknown = null;
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        body = await res.json().catch(() => null);
    }

    if (!res.ok) {
        let message = `Request failed with status ${res.status}`;
        if (body && typeof body === "object" && "message" in body) {
            const bodyMessage = (body as { message: unknown }).message;
            if (typeof bodyMessage === "string" && bodyMessage) {
                message = bodyMessage;
            }
        }
        const error: ApiError = new Error(message);
        error.response = { status: res.status, data: { success: false, message } };
        throw error;
    }

    return body as T;
}

export const api = {
    get: <T>(path: string, auth = true) => request<T>(path, { method: "GET" }, auth),
    post: <T>(path: string, data?: unknown, auth = true) =>
        request<T>(path, { method: "POST", body: data !== undefined ? JSON.stringify(data) : undefined }, auth),
    put: <T>(path: string, data?: unknown, auth = true) =>
        request<T>(path, { method: "PUT", body: data !== undefined ? JSON.stringify(data) : undefined }, auth),
    patch: <T>(path: string, data?: unknown, auth = true) =>
        request<T>(path, { method: "PATCH", body: data !== undefined ? JSON.stringify(data) : undefined }, auth),
    del: <T>(path: string, auth = true) => request<T>(path, { method: "DELETE" }, auth),
};

/** Reads a File as a base64 data URL (used for the simple image-upload flow). */
export function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read image file"));
        reader.readAsDataURL(file);
    });
}
