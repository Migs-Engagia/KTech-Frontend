import TraceLogs from "./Forms/TraceLogs";
import SubmittedForms from "./Forms/SubmittedForms";
import {
  Box,
  Toolbar,
  AppBar,
  Typography,
  IconButton,
  Stack,
} from "@mui/material";
import TlcOverview from "./Tlc/TlcOverview";
import usePortalNavigation from "../hooks/usePortalNavigation";
import { defaultPortalRoute } from "../utils/portalNavigation";
import LkProductProvider from "./Dashboard/LkProductProvider";
import PetsOutlinedIcon from "@mui/icons-material/PetsOutlined";
import FlutterDashOutlinedIcon from "@mui/icons-material/FlutterDashOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import Button from "@mui/material/Button";
import theme from "../theme";
import Dashboard from "../components/Dashboard/Dashboard";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import PortalNavLink from "./PortalNavLink";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AvailableForms from "./Forms/AvailableForms";
import ManualForm from "./Forms/ManualForm";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import Alert from "@mui/material/Alert";
import { useState } from "react";
import { useLocation } from "react-router-dom";


function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navigation = usePortalNavigation(pathname);
  const [lkBusy, setLkBusy] = useState(false);
  const products = navigation.data?.allowed_lk_products || [];
  const productPage = productLine => navigation.loading ? <CircularProgress aria-label="Checking Portal access" size={24} /> :
    products.includes(productLine) ? <LkProductProvider key={`${productLine}-${navigation.data.access_revision}`} productLine={productLine} onAccessError={navigation.refresh} onBusyChange={setLkBusy}>
      <Dashboard user={user} productLine={productLine} />
    </LkProductProvider> : <Alert severity="info">This product is not available for your account.</Alert>;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/signin");
  };

  const user = JSON.parse(localStorage.getItem("user"));

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="static" elevation={0} sx={{ borderBottom: "1px solid", borderColor: "primary.dark", zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar sx={{ width: "100%", px: { xs: 2, sm: 3, lg: 4 }, minHeight: { xs: 76, sm: 88 }, gap: 2, py: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="div" sx={{ fontSize: { xs: 17, sm: 21 }, fontWeight: 800, letterSpacing: ".035em", lineHeight: 1.3 }}>KTECH PORTAL</Typography>
            <Typography sx={{ fontSize: 11, opacity: .9, mt: .5, display: { xs: "none", sm: "block" } }}>Field intelligence &amp; online forms</Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", ml: "auto", gap: 1, minWidth: 0 }}>
            <AccountCircleOutlinedIcon sx={{ display: { xs: "none", sm: "block" }, opacity: .9 }} />
            <Box sx={{ minWidth: 0, textAlign: { xs: "right", sm: "left" } }}>
              <Typography sx={{ fontSize: 10, textTransform: "uppercase", opacity: .85, letterSpacing: ".04em" }}>{user.district ? `${user.district} District` : "Signed in"}</Typography>
              <Typography sx={{ fontSize: { xs: 11, sm: 13 }, fontWeight: 700, overflowWrap: "anywhere" }}>{user.first_name} {user.last_name}</Typography>
            </Box>
            <IconButton color="inherit" onClick={handleLogout} title="Logout">
              <ExitToAppIcon sx={{ fontSize: 24 }} />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ minWidth: 0, width: "100%", px: { xs: 2, sm: 3, lg: 4 }, pt: { xs: 2.5, sm: 4 }, pb: 10 }}>
        <Stack direction="row" sx={{ mb: 4, p: .75, gap: .5, flexWrap: "wrap", bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 3, boxShadow: "0 1px 2px #10203006" }} component="nav" aria-label="Portal sections">
          {products.includes("Hogs/AH") ? <PortalNavLink to="/hogs" disabled={lkBusy} icon={<AgricultureOutlinedIcon />}>KD360 Hogs</PortalNavLink> : null}
          {products.includes("SGF/PET") ? <PortalNavLink to="/gamefowl" disabled={lkBusy} icon={<FlutterDashOutlinedIcon />}>KD360 Gamefowl</PortalNavLink> : null}
          {navigation.data?.tlc_allowed ? <PortalNavLink to="/tlc" disabled={lkBusy} icon={<PetsOutlinedIcon />}>TLC Dog and Cat</PortalNavLink> : null}
          <PortalNavLink to="/forms" icon={<AssignmentOutlinedIcon />}>Forms &amp; Surveys</PortalNavLink>
          <PortalNavLink to="/submitted-forms" icon={<AssignmentOutlinedIcon />}>Submitted Forms</PortalNavLink>
          <PortalNavLink to="/trace-logs" icon={<AssignmentOutlinedIcon />}>Trace Logs</PortalNavLink>
        </Stack>
        {navigation.error ? <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={navigation.refresh}>Try again</Button>}>{navigation.error}</Alert> : null}
        <Routes>
          <Route path="/" element={navigation.loading ? <CircularProgress aria-label="Checking Portal access" size={24} /> : navigation.data ? <Navigate replace to={defaultPortalRoute(navigation.data)} /> : null} />
          <Route path="/hogs" element={productPage("Hogs/AH")} />
          <Route path="/gamefowl" element={productPage("SGF/PET")} />
          <Route path="/trace-logs" element={<TraceLogs />} />
          <Route path="/trace-logs/:eventId" element={<TraceLogs />} />
          <Route path="/tlc" element={<TlcOverview />} />
          <Route path="/submitted-forms" element={<SubmittedForms />} />
          <Route path="/submitted-forms/:submissionId" element={<SubmittedForms />} />
          <Route path="/forms" element={<AvailableForms />} />
          <Route path="/forms/:formCode" element={<ManualForm />} />
          <Route path="*" element={<Alert severity="info">Page not found.</Alert>} />
        </Routes>
      </Box>
    </Box>
  );
}

export default Layout;
