create_ae_map = function() {

  p = r2d3(
    # Pass the GeoJSON as raw text; the JS parses it (avoids R -> JSON conversion mangling it)
    data = list(
      areas   = paste(readLines("dist/uk_nhs_ae_areas.geojson"), collapse = ""),
      trusts  = paste(readLines("dist/uk_nhs_ae_trusts.geojson"), collapse = "")
    ),
    script = "nhs/d3/eng-std-ae-map.js",
    options = list(title = "A&E patients seen within 4 hours, October 2026", target = 0.76),
    sizing = htmlwidgets::sizingPolicy(
      browser.fill = TRUE, browser.padding = 0,
      viewer.fill  = TRUE, viewer.padding  = 0
    )
  )
  
  out = "dash-output/spatial/eng-std-ae-4hr-map.html"
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
}