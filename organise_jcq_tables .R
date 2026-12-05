# organise_jcq_tables 

# # Inspect to confirm row names
# read_excel("dist/uk_jcq_gcse_misc.xlsx", sheet=4) 
# # First 1-4 cols refer to `7/A and above %`

table8 = read_excel("dist/uk_jcq_gcse_misc.xlsx", sheet=4, skip=1)

clean_table8d = table8 %>% 
  select(region = 1, current = 3, year_change = 4) %>%
  clean_names() %>%
  drop_na() 

gcse_plots = function(name) {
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

  # invisible(p)
  p
}

gcse_plots(current)
gcse_plots(year_change)

