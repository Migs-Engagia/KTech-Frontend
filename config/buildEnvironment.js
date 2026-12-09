export function validateBuildEnvironment(env) {
  let url;
  try {
    url = new URL(env.VITE_API_URL);
  } catch {
    throw new Error("Production build requires a valid VITE_API_URL.");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const loopback = host === "localhost" || host.endsWith(".localhost") ||
    /^127\./.test(host) || host === "[::1]" || host === "[::]" ||
    host === "0.0.0.0" || /^\[::ffff:7f[0-9a-f]{2}:/.test(host);
  if (url.protocol !== "https:" || loopback || url.username || url.password || url.search || url.hash) {
    throw new Error("Production VITE_API_URL must be an HTTPS API URL without loopback hosts, credentials, query, or fragment.");
  }
  if (!env.VITE_GOOGLE_CLIENT_ID?.trim()) {
    throw new Error("Production build requires VITE_GOOGLE_CLIENT_ID.");
  }
}