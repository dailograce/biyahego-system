// Backend connection. Set VITE_API_URL (for example https://your-api.example.com/api) to use the real
// backend. Without it the app runs in demo mode with mock data.
const RAW_URL = import.meta.env?.VITE_API_URL || "";
export const API_URL = RAW_URL.replace(/\/+$/, "");
export const isLive = API_URL.length > 0;

export async function apiRequest(path, { token, headers, ...options } = {}) {
  if (!isLive) throw new Error("The backend is not configured.");
  const requestHeaders = new Headers(headers);
  if (options.body && !requestHeaders.has("Content-Type")) requestHeaders.set("Content-Type", "application/json");
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers: requestHeaders });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) throw new Error("Your session has expired. Please sign out and sign in again.");
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return data;
}
