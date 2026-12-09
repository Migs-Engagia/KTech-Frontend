import { Grid, Typography, Box } from "@mui/material";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import PlaylistAddCheckIcon from "@mui/icons-material/PlaylistAddCheck";
import MUICard from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { green, blue, orange, red } from "@mui/material/colors";
import LoopIcon from "@mui/icons-material/Loop";
import PersonIcon from "@mui/icons-material/Person";
import PropTypes from "prop-types";

const MetricCard = ({ title, value, Icon, color }) => {
  return (
    <MUICard
      sx={{
        minWidth: 0,
        borderRadius: 3,
        boxShadow: "0 1px 3px #10203004",
        border: "1px solid #e5eaf0",
        borderLeft: `4px solid ${color}`,
        backgroundColor: "#fff",
        height: "100%",
        minHeight: 130,
      }}
    >
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" gap={2}>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography color="text.secondary" sx={{ fontSize: 10.5, fontWeight: 700, lineHeight: 1.45, textTransform: "uppercase", letterSpacing: ".025em", mb: 1.2 }}>
              {title}
            </Typography>
            <Typography sx={{ fontSize: 30, lineHeight: 1.15, fontWeight: 750, fontVariantNumeric: "tabular-nums" }}>
              {value.toLocaleString()}
            </Typography>
          </Box>
          <Box color={color} sx={{ flexShrink: 0, bgcolor: `${color}0d`, p: 1.1, borderRadius: 2, display: "flex" }}>
            <Icon sx={{ fontSize: 26 }} />
          </Box>
        </Box>
      </CardContent>
    </MUICard>
  );
};

// Final dashboard component
const RecruitmentDashboardGuide = ({ metrics }) => {
  return (
    <Box sx={{ pb: 3 }}>
      <Typography component="h1" sx={{ fontSize: 21, fontWeight: 750, letterSpacing: "-.025em" }}>
        Recruitment Progress Overview
      </Typography>
      <Typography color="text.secondary" sx={{ fontSize: 12, mt: .5, mb: 2 }}>Field activity and raiser registrations.</Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="No. of Quality Raisers"
            value={metrics.qualityRaisers}
            Icon={PlaylistAddCheckIcon}
            color={blue[500]}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="No. of Store Activity - Work in Progress"
            value={metrics.wip}
            Icon={LoopIcon}
            color={orange[500]}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="No. of Store Activity - Recruited"
            value={metrics.recruited}
            Icon={GroupAddIcon}
            color={green[500]}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="No. of Store Activity - Raisers"
            value={metrics.totalRaisers}
            Icon={PersonIcon}
            color={red[500]}
          />
        </Grid>
      </Grid>
    </Box>
  );
};

export default RecruitmentDashboardGuide;

MetricCard.propTypes = { title: PropTypes.string.isRequired, value: PropTypes.number.isRequired, Icon: PropTypes.elementType.isRequired, color: PropTypes.string.isRequired };
RecruitmentDashboardGuide.propTypes = { metrics: PropTypes.shape({ qualityRaisers: PropTypes.number.isRequired, wip: PropTypes.number.isRequired, recruited: PropTypes.number.isRequired, totalRaisers: PropTypes.number.isRequired }).isRequired };
