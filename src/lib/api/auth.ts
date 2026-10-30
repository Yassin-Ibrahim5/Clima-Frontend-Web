import { get, patch, post } from "./client";
import type {
    CreateUserRequest,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    ManagedUser,
    User,
} from "./types";

export const getCsrfCookie = () => get<{ csrfToken: string }>("/auth/csrf/");

export const login = (credentials: LoginRequest) =>
    post<LoginResponse>("/auth/login/", credentials);

export const logout = () => post<LogoutResponse>("/auth/logout/");

/** 401 when not logged in. */
export const getMe = (signal?: AbortSignal) => get<User>("/auth/me/", undefined, signal);

export const getUsers = (signal?: AbortSignal) =>
    get<ManagedUser[]>("/auth/users/", undefined, signal);

export const createUser = (body: CreateUserRequest) =>
    post<{ message: string; user: User }>("/auth/users/", body);

export const updateUserStatus = (id: number, is_active: boolean) =>
    patch<{ message: string; user: User }>(`/auth/users/${id}/`, { is_active });
