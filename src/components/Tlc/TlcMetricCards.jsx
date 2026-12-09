import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

const GROUPS = [
  { title: "Pet owners, dealers and animal counts", color: "#075985", columns: 4,
    cards: [["pet_owners", "Pet Owners"], ["pet_dealers", "Pet Dealers"], ["adult_dogs", "Adult Dogs"], ["adult_cats", "Adult Cats"]] },
  { title: "Store activity", color: "#0f766e", columns: 2,
    cards: [["recruited", "Store Activity Recruited"], ["wip", "Store Activity Work in Progress"]] },
];

export default function TlcMetricCards({ overview }) {
  return <Box component="section" aria-label="TLC overview metrics" sx={{ my: 3 }}>
    {GROUPS.map(group => <Box key={group.title} sx={{ mb: 3 }}>
      <Typography component="h2" sx={{ fontSize: 12, textTransform: "uppercase", fontWeight: 750, color: group.color, mb: 1 }}>{group.title}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: `repeat(${group.columns}, minmax(0, 1fr))` }, gap: 1.5 }}>
        {group.cards.map(([key, label]) => <Paper key={key} component="article" aria-label={label} variant="outlined" sx={{ borderRadius: 3, p: 2, minWidth: 0 }}>
          <Typography component="h3" sx={{ fontWeight: 700, fontSize: 15 }}>{label}</Typography>
          <Typography sx={{ color: group.color, fontWeight: 750, fontSize: overview[key].value === null ? 21 : 28, my: .75 }}>
            {overview[key].value === null ? "Not available" : overview[key].value.toLocaleString()}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>{overview[key].description}</Typography>
        </Paper>)}
      </Box>
    </Box>)}
  </Box>;
}

TlcMetricCards.propTypes = {
  overview(props, key) {
    return props[key] && typeof props[key] === "object" ? null : new Error("TLC overview metrics are required.");
  },
};
