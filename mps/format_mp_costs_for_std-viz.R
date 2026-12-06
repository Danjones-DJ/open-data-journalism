format_mp_costs_for_std_viz = function(df = read_csv("dist/uk-mp-costs.csv")) {
  # Highest total spending by MP in each year
  total_spend_df = df %>%
    group_by(Year, MP, party, party_colour) %>%
    summarise(total_spend = sum(`Cost type amount (£)`), .groups = "drop") %>%
    arrange(Year, desc(total_spend))
  
  mp_cis = classInt::classIntervals(total_spend_df$total_spend, style = "quantile", n = 10)
  mp_brks = unique(mp_cis$brks)
  
  # Round the labels only, so the breaks still cover the exact minimum and maximum
  label_brks = formatC(mp_brks, format = "f", digits = 2, big.mark = ",")
  rbs = paste0(head(label_brks, -1), " - ", tail(label_brks, -1))
  
  total_spend_df$spending_decile = cut(
    total_spend_df$total_spend,
    breaks = mp_brks,
    labels = rbs,
    include.lowest = TRUE,
    ordered_result = TRUE
  )
  
  return(total_spend_df)
}



# Make plots
total_spending_mp = format_mp_costs_for_std_viz()


make_mp_costs_beeswarm = function() {
  keep = c("Labour", "Labour (Co-op)", "Conservative", "Liberal Democrat", "Independent", "Reform UK")
  
  df = total_spending_mp %>%
    mutate(
      party        = if_else(party %in% keep, party, "Other"),
      party_colour = if_else(party == "Other", "#CBD1DC", party_colour)
    ) %>%
    select(label = MP, value = total_spend, party, colour = party_colour)
  
  p = r2d3(data = df, script = "mps/d3/uk-std-beeswarm.js",
           options = list(prefix = "£", label_top = 3),
           sizing = htmlwidgets::sizingPolicy(
             browser.fill = TRUE, browser.padding = 0,
             viewer.fill  = TRUE, viewer.padding  = 0
           )
  )
  
  out = "dash-output/standard/uk-std-mp-beeswarm.html"
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
  
}
make_mp_costs_beeswarm()

# make_mp_cost_barchart = function() {
#   # Bar
#   df = total_spending_mp %>%
#     slice_max(total_spend, n = 15) %>%
#     select(label = MP, value = total_spend, colour = party_colour)
#   
#   p = r2d3(
#     data = df,
#     script = "mps/d3/uk-std-mp-bar.js",
#     sizing = htmlwidgets::sizingPolicy(
#       browser.fill = TRUE, browser.padding = 0,
#       viewer.fill  = TRUE, viewer.padding  = 0
#     ))
#   
  # out = "dash-output/standard/uk-std-mp-bar.html"
  # save_d3_html(p, out)
  # unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
#   
#   
# }
# make_mp_cost_barchart()

make_mp_ratio_spending = function() {
  keep = c("Labour", "Labour (Co-op)", "Conservative", "Liberal Democrat", "Independent", "Reform UK")
  
  df = total_spending_mp %>%
    mutate(
      party        = if_else(party %in% keep, party, "Other"),
      party_colour = if_else(party == "Other", "#CBD1DC", party_colour)
    ) %>%
    group_by(party, colour = party_colour) %>%
    summarise(mps = n(), spend = sum(total_spend), .groups = "drop") %>%
    mutate(
      mps_pct   = 100 * mps / sum(mps),
      spend_pct = 100 * spend / sum(spend),
      ratio     = spend_pct / mps_pct
    )
  
  p = r2d3(
    data = df,
    script = "mps/d3/uk-std-mp-ratio-bar.js",
    options = list(decimals = 2),
    sizing = htmlwidgets::sizingPolicy(
      browser.fill = TRUE, browser.padding = 0,
      viewer.fill  = TRUE, viewer.padding  = 0
    ))
  
  out = "dash-output/standard/uk-std-mp-ratio-bar.html"
  save_d3_html(p, out)
  unlink(sub("\\.html$", "_files", out), recursive = TRUE)   # remove leftover folder
  
}
make_mp_ratio_spending ()


