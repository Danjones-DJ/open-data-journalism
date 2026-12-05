fetch_jcq_alevel_data = function(jcq_url = "https://www.jcq.org.uk/exam-results-data/page/2/") {
  live = read_html_live(jcq_url)
  Sys.sleep(3)
  
  href = live %>%
    html_elements("a") %>%
    html_attr("href") %>%
    unique() %>%
    str_subset("(?i)table-3.*gce-miscellaneous.*\\.xlsx$")
  
  b64 = live$session$Runtime$evaluate(
    sprintf("fetch('%s').then(r => r.blob()).then(b => new Promise(res => {
      const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.readAsDataURL(b);
    }))", href[1]),
    awaitPromise = TRUE
  )$result$value
  
  writeBin(base64enc::base64decode(b64), "dist/uk_jcq_gce_misc.xlsx")
  message("Wrote: dist/uk_jcq_gce_misc.xlsx")
}






