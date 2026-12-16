import Button from "@mui/material/Button";
import { Link, useLocation } from "react-router-dom";
import PropTypes from "prop-types";

export default function PortalNavLink({ to, icon, children, disabled = false }) {
  const { pathname } = useLocation();
  const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
  return <Button disabled={disabled} component={Link} to={to} startIcon={icon} aria-current={active ? "page" : undefined}
    variant={active ? "contained" : "text"} color={active ? "primary" : "inherit"}
    sx={{ px: 2, py: 1.1, minHeight: 42, borderRadius: 2, whiteSpace: "nowrap", fontSize: 13, color: active ? "primary.contrastText" : "text.secondary" }}>
    {children}
  </Button>;
}

PortalNavLink.propTypes = { to: PropTypes.string.isRequired, icon: PropTypes.node, children: PropTypes.node.isRequired, disabled: PropTypes.bool };
