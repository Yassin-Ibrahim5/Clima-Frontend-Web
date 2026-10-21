import {get} from "./client";
import {downloadFile} from "./download";
import type {GovernorateProfile, ProfileExportFormat, ProfileParams, ProfileReference} from "./types";

export const getProfileReference = (signal?: AbortSignal) =>
    get<ProfileReference>("/governorate-profile/reference/", undefined, signal);

export const getGovernorateProfile = (params: ProfileParams, signal?: AbortSignal) =>
    get<GovernorateProfile>("/governorate-profile/", params, signal);

export const downloadGovernorateProfile = (
    params: ProfileParams,
    format: ProfileExportFormat
) =>
    downloadFile(
        `/governorate-profile/export/${format}/`,
        params,
        `governorate-profile-${params.governorate}.${format === "csv" ? "csv" : "xlsx"}`
    );
