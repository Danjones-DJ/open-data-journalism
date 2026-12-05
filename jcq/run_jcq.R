source("packages.R")
# GCSEs -------------------------------------------------------------------
source("jcq/fetch_jcq_gcse_data.R")
source("jcq/organise_jcq_gcse_plots.R")

# Get data
d = fetch_jcq_gcse_data()
# Load data
table8 = read_excel("dist/uk_jcq_gcse_misc.xlsx", sheet=4, skip=1)

# Clean data
clean_table8d = table8 %>% 
  select(region = 1, current = 3, year_change = 4) %>%
  clean_names() %>%
  drop_na() 

# Run
organise_jcq_gcse_plots(current)
organise_jcq_gcse_plots(year_change)

# A Levels ----------------------------------------------------------------
source("jcq/fetch-jcq-alevel-data.R")
source("jcq/create_alevel_dotplot.R")

fetch_jcq_alevel_data()
create_alevel_dotplot()

