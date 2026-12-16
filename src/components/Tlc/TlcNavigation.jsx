import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import PetsOutlinedIcon from "@mui/icons-material/PetsOutlined";
import PortalNavLink from "../PortalNavLink";
import axios from "../../utils/axiosInstance";

export default function TlcNavigation() {
  const [allowed, setAllowed] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const abort = new AbortController();
    axios.get("/tlc/access.json", { signal: abort.signal })
      .then(result => { if (!abort.signal.aborted) setAllowed(result.data?.success === true && result.data?.data?.allowed === true); })
      .catch(() => { if (!abort.signal.aborted) setAllowed(false); });
    return () => abort.abort();
  }, [pathname]);
  return allowed ? <PortalNavLink to="/tlc" icon={<PetsOutlinedIcon />}>TLC Dog and Cat</PortalNavLink> : null;
}
