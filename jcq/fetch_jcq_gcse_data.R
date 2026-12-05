fetch_jcq_gcse_data = function(jcq_url = "https://www.jcq.org.uk/exam-results-data/") {
  # Remote session
  live = read_html_live(jcq_url)
  Sys.sleep(3)
  
  href = live %>%
    html_elements("a") %>%
    html_attr("href") %>%
    unique() %>%
    str_subset("(?i)table-8.*gcse-miscellaneous.*\\.xlsx$")
  
  b64 = live$session$Runtime$evaluate(
    sprintf("fetch('%s').then(r => r.arrayBuffer()).then(b => btoa(String.fromCharCode(...new Uint8Array(b))))", URLencode(href)),
    awaitPromise = TRUE
  )$result$value
  
  writeBin(base64enc::base64decode(b64), "dist/uk_jcq_gcse_misc.xlsx")
  message("Wrote: dist/uk_jcq_gcse_misc.xlsx")
  
}






