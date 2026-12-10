import axios from "axios";
import httpClient, { getApiErrorMessage } from "@/core/api/httpClient";

const fetchPdfBlob = async (endpoint: string, postPayload?: unknown): Promise<Blob> => {
  try {
    const response = postPayload
      ? await httpClient.post<Blob>(endpoint, postPayload, { responseType: "blob" })
      : await httpClient.get<Blob>(endpoint, { responseType: "blob" });
    return new Blob([response.data], { type: "application/pdf" });
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text) as { message?: string; error?: string };
        if (parsed.message || parsed.error) {
          throw new Error(parsed.message || parsed.error, { cause: err });
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message && !(parseErr instanceof SyntaxError)) {
          throw parseErr;
        }
      }
    }
    throw new Error(getApiErrorMessage(err), { cause: err });
  }
};

export const triggerPdfDownload = async (
  endpoint: string,
  filename: string,
  postPayload?: unknown
): Promise<void> => {
  const blob = await fetchPdfBlob(endpoint, postPayload);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export const triggerPdfPrint = async (endpoint: string, postPayload?: unknown): Promise<void> => {
  const blob = await fetchPdfBlob(endpoint, postPayload);
  const blobUrl = URL.createObjectURL(blob);
  const printWindow = window.open(blobUrl, "_blank", "noopener");

  if (printWindow) {
    printWindow.addEventListener("load", () => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch {
        // Fallback: browser native PDF viewer handles print shortcut
      }
    });
  } else {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = blobUrl;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 60000);
    };
  }

  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
};
