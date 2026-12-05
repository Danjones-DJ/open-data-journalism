source("packages.R")
source("jcq/fetch_jcq_data.R")
source("jcq/organise_jcq_tables.R")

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