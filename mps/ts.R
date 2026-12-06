# install.packages("arcgislayers")
library(arcgislayers)
library(sf)
library(dplyr)

ons <- "https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/"

constituencies <- arc_read(paste0(
  ons, "Westminster_Parliamentary_Constituencies_July_2024_Boundaries_UK_BUC/FeatureServer/0"
))

lads <- arc_read(paste0(
  ons, "Local_Authority_Districts_May_2026_Boundaries_UK_BUC/FeatureServer/0"
))

# One point per constituency, labelled with the LAD it falls in
constituency_centroids  <- constituencies %>%
  select(Constituency = PCON24NM) %>%
  st_transform(27700) %>%
  st_centroid() %>%
  st_join(
    lads %>% select(LAD26CD, LAD26NM) %>% st_transform(27700),
    join = st_within
  )

st_write(constituency_centroids , "dist/constituency_centroids.geojson")