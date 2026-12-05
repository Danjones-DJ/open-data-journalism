# Set-up ------------------------------------------------------------------
source("R/packages.R")

# Parameters --------------------------------------------------------------
my_ember_api = "4f2bd523-5eb3-a365-c926-7be773fbae54"
ember_base_url <- "https://api.ember-energy.org/v1" # Base API address
egy <- "/electricity-generation/yearly" # Endpoint for annual generation
sd <- "2014" # Earliest year to retrieve
ed <- "2025" # Latest year to retrieve
world_geom = st_read("data/geoBoundariesCGAZ_ADM0.geojson")

# Construct and perform API request ----------------------------------------

response <- request(paste0(ember_base_url, egy)) %>% # Combine URL and endpoint
  req_url_query(                                    # Add query parameters
    is_aggregate_entity = "false", # Exclude aggregated regions, e.g. EU
    is_aggregate_series = "false", # Exclude combined energy categories
    start_date = sd,               # Retrieve data from 2015
    end_date = ed,                 # Retrieve data until 2025
    api_key = my_ember_api         # Authenticate the request
  ) %>%
  req_perform()                    # Send the HTTP request to Ember

# Extract response --------------------------------------------------------

# Parse the JSON response into R objects, simplifying arrays where possible
data <- resp_body_json(response, simplifyVector = TRUE)

# Extract metadata describing the API response
ember_stat_output <- data$stats

# Extract the actual electricity generation dataset
ember_data_output <- data$data

# Reshape electricity generation data --------------------------------------

solar_pct = ember_data_output %>%
  filter(series == "Solar") %>%
  pivot_wider(id_cols = c("entity", "entity_code", "date"), names_from = series, values_from = share_of_generation_pct) %>%
  pivot_wider(names_from = date, values_from = Solar) %>% # Use 2024, as 15 NAs compared to 114 for 2025.
  select("shapeID" = entity_code, "solar_pct_gen_2024" = `2024`) %>% drop_na()

# Create classes


# Group solar generation into 10-percentage-point intervals.
table(solar_pct$solar_pct_gen_2024)
classIntervals(solar_pct$solar_pct_gen_2024, "jenks", n=10)

solar_pct$solar_pct_gen_2024_grp = cut(
  solar_pct$solar_pct_gen_2024,                    # Values on the 0–100 scale
  breaks = c(0, 1, 5, 10, 20, 30, 50, 100),
  labels = c("<1%", "1 - 5%", "5 - 10%", "10 - 20%", "20 - 30%", "30 - 50%", "50 - 100%"),
  include.lowest = TRUE                            # First interval is [0,10], next is (10,20]
)


# Join and save

world24_solar = left_join(world_geom, solar_pct) %>% 
  mutate(solar_pct_gen_2024_grp = fct_na_value_to_level(solar_pct_gen_2024_grp, level = "No 2024 data")) %>%
  filter(shapeID != "ATA")

write_csv(world24_solar %>% st_drop_geometry(), "dist/solar_pct.csv")

st_write(world24_solar, "dist/world24_solar.geojson", delete_dsn = TRUE)
