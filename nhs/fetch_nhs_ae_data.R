fetch_nhs_ae_data = function(nhs_url = "https://www.england.nhs.uk/statistics/statistical-work-areas/ae-waiting-times-and-activity/ae-attendances-and-emergency-admissions-2026-27/") {
  links = read_html(nhs_url) %>%
    html_elements("a")
  
  href = links[str_detect(html_text2(links), "^Monthly A&E .*\\(XLS")] %>%
    html_attr("href") %>%
    first()
  
  download.file(href, "dist/uk_nhs_ae_monthly.xls", mode = "wb")
  message("Wrote: dist/uk_nhs_ae_monthly.xls")
}
