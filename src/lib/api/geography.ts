import { get } from "./client";
import type { Governorate, ProtectedArea } from "./types";

export const getGovernorates = (signal?: AbortSignal) =>
    get<Governorate[]>("/governorates/", undefined, signal);

export const getProtectedAreas = (signal?: AbortSignal) =>
    get<ProtectedArea[]>("/protected-areas/", undefined, signal);
