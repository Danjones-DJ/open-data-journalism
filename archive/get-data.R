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


write_csv(ember_data_output, "data/ember_data_output.csv")
