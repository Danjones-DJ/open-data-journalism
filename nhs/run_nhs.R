source("packages.R")
source("nhs/fetch_nhs_ae_data.R")
source("nhs/format-nhs-ae-for-map.R")
source("nhs/create_ae_map.R")

fetch_nhs_ae_data()
format_nhs_ae_for_map()
create_ae_map()