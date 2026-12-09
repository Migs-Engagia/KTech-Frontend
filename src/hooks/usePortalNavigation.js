import { useCallback, useEffect, useRef, useState } from "react";
import axios from "../utils/axiosInstance";
import { parsePortalNavigation } from "../utils/portalNavigation";
export default function usePortalNavigation(pathname) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const controller = useRef(null);
  const load = useCallback(async (clear = false) => {
    controller.current?.abort(); const abort = new AbortController(); controller.current = abort;
    if (clear) setState({ data: null, loading: true, error: "" });
    try {
      const response = await axios.get("/portal-navigation.json", { signal: abort.signal });
      const data = parsePortalNavigation(response.data);
      if (!abort.signal.aborted) setState({ data, loading: false, error: "" });
    } catch (error) {
      if (!abort.signal.aborted) setState({ data: null, loading: false, error: error.response?.data?.message || "Could not verify Portal access. Please try again." });
    }
  }, []);
  const invalidate = useCallback(() => load(true), [load]);
  useEffect(() => {
    load();
    const refresh = () => { if (document.visibilityState === "visible" && navigator.onLine) load(); };
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh); window.addEventListener("online", refresh); document.addEventListener("visibilitychange", refresh);
    return () => { controller.current?.abort(); clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [pathname, load]);
  return { ...state, refresh: invalidate };
}
