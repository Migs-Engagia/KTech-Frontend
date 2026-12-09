import { createContext, useContext, useEffect, useMemo } from "react";
import axios from "./axiosInstance";
export const LkProductContext = createContext(null);
export function useLkProduct() {
  const context = useContext(LkProductContext);
  if (!context) throw new Error("LK product context is required.");
  return context;
}
export function useLkBusy(busy) {
  const context = useLkProduct();
  useEffect(() => { if (!busy) return; context.begin(); return context.end; }, [busy, context]);
}
export function useLkApi() {
  const context = useLkProduct();
  return useMemo(() => {
    const request = async (method, url, data, config = {}) => {
      const controller = new AbortController(); context.controllers.add(controller);
      const abort = () => controller.abort();
      if (config.signal?.aborted) controller.abort();
      else config.signal?.addEventListener("abort", abort, { once: true });
      const write = /\/(saveDateVisited|saveRecruitmentStatus|saveMonthlyBags|tagAsDuplicate|upload-from-answered-forms)/.test(url) || data?.format === "csv";
      if (write) context.begin();
      try {
        const options = { ...config, signal: controller.signal };
        return await (method === "get" ? axios.get(url, { ...options, params: { ...config.params, product_line: context.productLine } }) :
          axios.post(url, { ...data, product_line: context.productLine }, options));
      } catch (error) {
        if (!controller.signal.aborted && [401, 403].includes(error.response?.status)) context.onAccessError();
        throw error;
      } finally {
        config.signal?.removeEventListener("abort", abort); context.controllers.delete(controller);
        if (write) context.end();
      }
    };
    return { get: (url, config) => request("get", url, null, config), post: (url, data, config) => request("post", url, data, config) };
  }, [context]);
}
