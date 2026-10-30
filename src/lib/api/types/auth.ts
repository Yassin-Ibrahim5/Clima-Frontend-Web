export interface User {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    role: "super_admin" | "admin" | "staff";
    can_upload: boolean;
    can_manage_users: boolean;
    is_active: boolean;
    date_joined: string;
}

export interface ManagedUser {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    role: "admin" | "staff";
    is_active: boolean;
    date_joined: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface LoginResponse {
    message: string;
    user: User;
}

export interface LogoutResponse {
    message: string;
}

export interface CreateUserRequest {
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    role: "admin" | "staff";
}
