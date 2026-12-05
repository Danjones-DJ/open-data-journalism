source("R/packages.R")


original   <- "dist/world24_solar.geojson"
simplified <- "dist/world24_solar_simple.geojson"

# Simplify once; skipped on later runs because the file already exists
if (!file.exists(simplified)) {
  world_sf <- st_read(original, quiet = TRUE)
  
  world_simple <- ms_simplify(world_sf, keep = 0.05, keep_shapes = TRUE)
  
  st_write(world_simple, simplified,
           delete_dsn = TRUE,
           layer_options = "COORDINATE_PRECISION=3",
           quiet = TRUE)
}

# Compare the file sizes (MB)
round(file.size(original) / 1e6, 2)
round(file.size(simplified) / 1e6, 2)

world <- paste(readLines(simplified), collapse = "\n")

# r2d3(data = world, script = "D3/map.js")
map = r2d3(data = world, script = "D3/map-chat.js")

# Save map as html
save_d3_html(map, "website/map2024.html")