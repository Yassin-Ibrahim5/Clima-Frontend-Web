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
    role: "super_admin" | "admin" | "staff";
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
    role: "super_admin" | "admin" | "staff";
}

export interface ChangePasswordRequest {
    current_password: string;
    new_password: string;
    confirm_password: string;
}

export interface UploadHistoryEntry {
    id: number;
    uploader_username: string;
    uploader_name: string;
    uploader_role: "super_admin" | "admin" | "staff" | "unknown";
    upload_type: "climate_netcdf" | "risk_geotiff";
    original_filename: string;
    stored_filename: string;
    reference_id: number | null;
    is_replacement: boolean;
    rows_imported: number;
    imported_at: string | null;
    is_imported: boolean;
    is_active: boolean;
    approval_status: "pending" | "approved" | "declined";
}

export interface UploadHistoryResponse {
    total: number;
    page: number;
    page_size: number;
    pages: number;
    results: UploadHistoryEntry[];
}

export interface UploadHistoryRowsResponse {
    upload: {
        id: number;
        upload_type: "climate_netcdf" | "risk_geotiff";
        original_filename: string;
        uploader_username: string;
        uploader_name: string;
        rows_imported: number;
        imported_at: string | null;
        is_replacement: boolean;
        is_pending_approval: boolean;
        approval_status: "pending" | "approved" | "declined";
    };
    columns: Array<{ key: string; label: string }>;
    preview_metadata: Record<string, unknown> | null;
    total: number;
    page: number;
    page_size: number;
    pages: number;
    results: Array<{ row_number: number; [key: string]: string | number | null }>;
}

export interface ApproveUploadResponse {
    message: string;
    upload_id: number;
    is_active: boolean;
    layer_id?: number;
    filename?: string;
    status?: string;
    rows_processed?: number;
}

export interface DeclineUploadResponse {
    message: string;
    upload_id: number;
    is_active: boolean;
    approval_status: "declined";
}
