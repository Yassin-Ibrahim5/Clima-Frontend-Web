import { api } from "./client";

function filenameFromHeader(header?: string): string | undefined {
    const match = header?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    return match ? decodeURIComponent(match[1]) : undefined;
}

/** GET a file as a blob and trigger a browser download. */
export async function downloadFile(
    url: string,
    params?: object,
    fallbackName = "download"
): Promise<void> {
    const res = await api.get<Blob>(url, { params, responseType: "blob" });
    const name =
        filenameFromHeader(res.headers["content-disposition"] as string | undefined) ??
        fallbackName;

    const objectUrl = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
}
