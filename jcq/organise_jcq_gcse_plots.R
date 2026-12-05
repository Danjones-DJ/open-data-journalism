organise_jcq_gcse_plots = function(name) {
  # Name formating
  col  = rlang::as_name(rlang::enquo(name))
  slug = paste0(gsub("[^a-z0-9]+", "-", tolower(col)), "-gcse-7-and-above")
  # Select for bar
  df = clean_table8d %>% select(region, value = {{name}})

  # Make plot
  p = r2d3(
    data = df,
    script = "jcq/d3/uk-std-bar.js",
    sizing = htmlwidgets::sizingPolicy(
      browser.fill = TRUE, browser.padding = 0,
      viewer.fill  = TRUE, viewer.padding  = 0
    )
  )

  out = paste0("dash-output/standard/uk-std-", slug, ".html")
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder

  invisible(p)
}


