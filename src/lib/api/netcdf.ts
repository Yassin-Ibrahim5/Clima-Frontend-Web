import { post } from "./client";
import type {
    ImportNetcdfRequest,
    ImportNetcdfResponse,
    UploadNetcdfResponse,
} from "./types";

/** Admin only. Uploads and inspects a NetCDF file; does NOT import it. */
export const uploadNetcdf = (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return post<UploadNetcdfResponse>("/upload-netcdf/", form);
};

/** Admin only. Use `dry_run: true` first to preview the plan. */
export const importNetcdf = (body: ImportNetcdfRequest) =>
    post<ImportNetcdfResponse>("/import-netcdf/", body);
