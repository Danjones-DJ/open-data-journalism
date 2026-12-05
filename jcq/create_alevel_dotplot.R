create_alevel_dotplot = function() {
  df = read_excel("dist/uk_jcq_gce_misc.xlsx", sheet = 4, skip = 3, col_names = c("region", "astar_2025", "astar_2026", "astar_change", "a_2025",     "a_2026",     "a_change", "e_2025",     "e_2026",     "e_change"))
  
  df = df %>%
    mutate(a_only_change = a_change - astar_change) %>%
    select(region, first = astar_change, second = a_only_change)
  
  p = r2d3(
    data = df,
    script = "jcq/d3/uk-std-dot.js",
    options = list(labels = c("A*", "A"), unit = " pp", decimals = 2),
    sizing = htmlwidgets::sizingPolicy(
      browser.fill = TRUE, browser.padding = 0,
      viewer.fill  = TRUE, viewer.padding  = 0
    )
  )
  
  out = "dash-output/standard/gb-std-alevel-topband-changes.html"
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
}
