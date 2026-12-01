import { api, get, patch, post } from "./client";
import type {
    CreateUserRequest,
    ChangePasswordRequest,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    ManagedUser,
    User,
    UploadHistoryResponse,
    UploadHistoryRowsResponse,
    ApproveUploadResponse,
    DeclineUploadResponse,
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

export const changePassword = (body: ChangePasswordRequest) =>
    post<{ message: string }>("/auth/password/change/", body);

export const getUploadHistory = (page = 1, signal?: AbortSignal) =>
    get<UploadHistoryResponse>("/auth/uploads/", { page }, signal);

export const getUploadHistoryRows = (uploadId: number, page = 1, signal?: AbortSignal) =>
    get<UploadHistoryRowsResponse>(`/auth/uploads/${uploadId}/rows/`, { page }, signal);

export const getUploadHistoryRasterPreview = (uploadId: number, signal?: AbortSignal) =>
    api.get<Blob>(`/auth/uploads/${uploadId}/preview.png`, { responseType: "blob", signal }).then((response) => response.data);

export const approveUploadHistory = (uploadId: number) =>
    post<ApproveUploadResponse>(`/auth/uploads/${uploadId}/approve/`);

export const declineUploadHistory = (uploadId: number) =>
    post<DeclineUploadResponse>(`/auth/uploads/${uploadId}/decline/`);
