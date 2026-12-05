source("packages.R")
source("ember/fetch_gb_engen_timeseries.R")
source("ember/first_four_energy_standard.R")

# Get updated data
EnGen_GB = fetch_gb_engen_timeseries(
  my_ember_api = "4f2bd523-5eb3-a365-c926-7be773fbae54",
  ember_base_url = "https://api.ember-energy.org/v1", # Base API address
  egy = "/electricity-generation/yearly", # Endpoint for annual generation
  ukcode = "GBR",
  sd = "2000" # Earliest year to retrieve
)

# Create plots for all 4x series
first_four_energy_standard("Renewables")
first_four_energy_standard("Nuclear")
first_four_energy_standard("Net imports")
first_four_energy_standard("Fossil fuels")

