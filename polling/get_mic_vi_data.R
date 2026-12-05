source("packages.R")

mic_url = "https://www.moreincommon.org.uk/polling-tables/"

# Remote session
live = read_html_live(mic_url)
Sys.sleep(3)

href = live %>%
  html_elements("a") %>%
  html_attr("href") %>%
  unique() %>%
  str_subset("(?i)voting-?intention.*\\.xlsx$") %>%
  first()

download.file(href, "dist/uk_mic_voting_intention.xlsx", mode = "wb")
message("Wrote: dist/uk_mic_voting_intention.xlsx")