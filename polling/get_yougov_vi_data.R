source("packages.R")

yg_url = "https://yougov.com/en-gb/trackers/voting-intention"

# Remote session
live = read_html_live(yg_url)
Sys.sleep(3)

href = live %>%
  html_elements("a") %>%
  html_attr("href") %>%
  unique() %>%
  str_subset("(?i)voting-intention/download")

download.file(href, "dist/uk_yougov_voting_intention.xlsx", mode = "wb")
message("Wrote: dist/uk_yougov_voting_intention.xlsx")



