import { useEffect, useState } from "react";
import { useLkApi } from "../../utils/lkProduct";
import { requireQualityResults } from "../../utils/qualityResults";

export default function useQualityResults(user) {
  const axios = useLkApi();
  const [state, setState] = useState({ checking: true, export_allowed: false, error: "" });
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true; let timer; let controller;
    const load = async () => {
      clearTimeout(timer); controller?.abort();
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const current = new AbortController(); controller = current;
      try {
        const response = await axios.get("/dashboard/qualityResultsStatus.json", { signal: current.signal, timeout: 15000 });
        const data = requireQualityResults(response.data);
        if (active && !current.signal.aborted) setState({ ...data, checking: false, error: "" });
      } catch (error) {
        if (active && !current.signal.aborted) setState({ checking: false, export_allowed: false, error: error.response?.data?.message || "Could not verify current results. Please try again." });
      } finally {
        if (active && !current.signal.aborted) timer = setTimeout(load, 5000);
      }
    };
    load();
    window.addEventListener("focus", load); window.addEventListener("online", load);
    document.addEventListener("visibilitychange", load);
    return () => { active = false; clearTimeout(timer); controller?.abort(); window.removeEventListener("focus", load); window.removeEventListener("online", load); document.removeEventListener("visibilitychange", load); };
  }, [user.id, axios, refresh]);
  return { ...state, refresh: () => setRefresh(n => n + 1) };
}
