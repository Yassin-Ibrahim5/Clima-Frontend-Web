import {get} from "./client";
import {downloadFile} from "./download";
import type {GovernorateProfile, ProfileExportFormat, ProfileParams, ProfileReference} from "./types";

const PROFILE_BASE = "/profiles/governorate-v2/";

export const getProfileReference = (signal?: AbortSignal) =>
    get<ProfileReference>(`${PROFILE_BASE}reference/`, undefined, signal);

export const getGovernorateProfile = (params: ProfileParams, signal?: AbortSignal) =>
    get<GovernorateProfile>(PROFILE_BASE, params, signal);

export const downloadGovernorateProfile = (
    params: ProfileParams,
    format: ProfileExportFormat
) =>
    downloadFile(
        format === "csv"
            ? "/profiles/governorate-v2.csv/"
            : "/profiles/governorate-v2.xlsx/",
        params,
        `governorate-profile-${params.governorate}.${format === "csv" ? "csv" : "xlsx"}`
    );
