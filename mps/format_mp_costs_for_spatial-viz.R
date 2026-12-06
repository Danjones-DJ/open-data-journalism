source("packages.R")

# Read data
df = read_csv("dist/uk-mp-costs.csv")

# Get centroids
cc = st_read("dist/constituency_centroids.geojson") %>%
  st_transform(27700)

# Match constituency names across the two datasets
clean_name = function(x) {
  x = sub(" (BC|CC)$", "", x)
  x = stringi::stri_trans_general(x, "Latin-ASCII")
  tolower(x)
}

df = df %>% mutate(join_name = clean_name(Constituency))
cc = cc %>% mutate(join_name = clean_name(Constituency))

# Load 2026 LAD polygons
lads = arcgislayers::arc_read(paste0(
  "https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/",
  "Local_Authority_Districts_May_2026_Boundaries_UK_BUC/FeatureServer/0"
)) %>%
  st_transform(27700) %>%
  select(LAD26CD, LAD26NM)

# Fill missing LADs using the nearest district
missing_lad = which(is.na(cc$LAD26CD))
cc$nearest_lad_km = NA_real_

if (length(missing_lad) > 0) {
  missing_centroids = cc[missing_lad, ]
  nearest = st_nearest_feature(missing_centroids, lads)
  nearest_lads = lads[nearest, ]
  
  cc$LAD26CD[missing_lad] = nearest_lads$LAD26CD
  cc$LAD26NM[missing_lad] = nearest_lads$LAD26NM
  
  distance_m = st_distance(missing_centroids, nearest_lads, by_element = TRUE)
  cc$nearest_lad_km[missing_lad] = as.numeric(distance_m) / 1000
}

# Expenses data with a LAD for each matched constituency
df_with_lad = df %>%
  left_join(
    cc %>%
      st_drop_geometry() %>%
      select(join_name, LAD26CD, LAD26NM),
    by = "join_name",
    relationship = "many-to-one"
  )


spending = df_with_lad %>% select(MP, Constituency, Category, `Cost Type`, `Cost type amount (£)`, LAD26CD, LAD26NM)


# Join spending to LAD polygons
lad_map = lads %>% left_join(spending, by = "LAD26CD")


lad_map %>%
  filter()

# Map spending by LAD
ggplot(lad_map) +
  geom_sf(aes(fill = total_spend), colour = NA) +
  scale_fill_viridis_c(
    name = "Total spending",
    labels = scales::label_currency(prefix = "£", accuracy = 1),
    na.value = "grey85"
  ) +
  labs(
    title = paste("MP spending by local authority district,", latest_year),
    subtitle = "Each constituency’s spending is assigned to one LAD using its centroid.",
    caption = "Grey indicates no spending total available."
  ) +
  theme_void()