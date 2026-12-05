first_four_energy_standard = function(name) {
  
  col  = rlang::as_name(rlang::enquo(name))
  slug = gsub("[^a-z0-9]+", "-", tolower(col))   # "Fossil fuels" -> "fossil-fuels"
  
  df = EnGen_GB %>% ungroup() %>% select(date, value = {{ name }})
  
  p = r2d3(
    data = df,
    script = "ember/d3/gb-std-line.js",
    sizing = htmlwidgets::sizingPolicy(
      browser.fill = TRUE, browser.padding = 0,
      viewer.fill  = TRUE, viewer.padding  = 0
    )
  )
  
  out = paste0("dash-output/standard/gb-std-", slug, ".html")
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
  
  invisible(p)
}