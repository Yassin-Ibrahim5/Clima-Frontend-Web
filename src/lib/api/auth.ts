import { get, post } from "./client";
import type { LoginRequest, LoginResponse, LogoutResponse, User } from "./types";

export const login = (credentials: LoginRequest) =>
    post<LoginResponse>("/auth/login/", credentials);

export const logout = () => post<LogoutResponse>("/auth/logout/");

/** 401 when not logged in. */
export const getMe = (signal?: AbortSignal) => get<User>("/auth/me/", undefined, signal);
