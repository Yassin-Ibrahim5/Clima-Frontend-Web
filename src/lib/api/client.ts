import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import type { ApiErrorBody } from "./types/common";

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        public body?: unknown
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL ?? "/api/v1",
    withCredentials: true, // sends the Django session cookie
    xsrfCookieName: "csrftoken", // Django defaults, in case POSTs need CSRF
    xsrfHeaderName: "X-CSRFToken",
});

// Drop empty filter values (e.g. a cleared select) so `?year=` isn't sent.
api.interceptors.request.use((config) => {
    if (config.params) {
        config.params = Object.fromEntries(
            Object.entries(config.params).filter(([, v]) => v !== "" && v != null)
        );
    }
    return config;
});

// Normalise the documented error shapes into one ApiError.
api.interceptors.response.use(
    (res) => res,
    async (error: AxiosError<ApiErrorBody | Blob>) => {
        if (axios.isCancel(error)) return Promise.reject(error);

        let body: ApiErrorBody | undefined;
        const data = error.response?.data;
        if (typeof Blob !== "undefined" && data instanceof Blob) {
            // responseType: "blob" requests deliver errors as a Blob too.
            try {
                body = JSON.parse(await data.text()) as ApiErrorBody;
            } catch {
                body = undefined;
            }
        } else {
            body = data as ApiErrorBody | undefined;
        }

        const errorDetail = body?.error;
        const message = typeof errorDetail === "string"
            ? errorDetail
            : errorDetail?.message ?? body?.message ?? error.message;

        return Promise.reject(new ApiError(error.response?.status ?? 0, message, body));
    }
);

/** GET and return the response body. */
export const get = <T>(url: string, params?: object, signal?: AbortSignal) =>
    api.get<T>(url, { params, signal }).then((r) => r.data);

/** POST and return the response body. */
export const post = <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    api.post<T>(url, data, config).then((r) => r.data);

/** PATCH and return the response body. */
export const patch = <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    api.patch<T>(url, data, config).then((r) => r.data);

/** DELETE and return the response body. */
export const remove = <T>(url: string) => api.delete<T>(url).then((r) => r.data);
