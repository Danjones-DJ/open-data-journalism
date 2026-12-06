# Goal; Extract IPSA MP business costs 
source("packages.R")

fetch_annual_mp_spending = function(ipsa_url = "https://www.theipsa.org.uk/mp-staffing-business-costs/annual-publications") {
  # Grab every link from the publications page
  links <- read_html(ipsa_url) |>
    html_elements("a[href]") |>
    html_attr("href")
  
  # Keep the individual costs
  downloads <- unique(links[grepl("type=individualBusinessCosts&year=[0-9]{2}_[0-9]{2}$", links)])
  
  # Error message if not there
  if (length(downloads) == 0) {stop("No individual business costs downloads found on IPSA's page.")}
  
  # Pull year codes / filter to newest 
  years     <- sub(".*year=", "", downloads)
  year_code <- years[which.max(as.integer(substr(years, 1, 2)))]
  
  # Make full download url then download and read
  url <- xml2::url_absolute(downloads[years == year_code][1], ipsa_url)
  snapshot <- paste0("ipsa_claim_lines_", year_code, "_", Sys.Date(), ".csv")
  download.file(url, snapshot, mode = "wb", quiet = TRUE)
  
  claims <- read_csv(snapshot, col_types = cols(
    .default        = col_character(),
    `Amount Paid`   = col_double(),
    `Amount Repaid` = col_double()
  ))
  
  # Now create 1 row per mp per cost for given year
  # step 1: net amount for each cost type (in pennies)
  costs <- claims |>
    group_by(Year, `Parliamentary ID`, Category, `Cost Type`) |>
    summarise(
      MP           = first(Name),
      Constituency = first(Constituency),
      pennies      = sum(round(100 * `Amount Paid`) - round(100 * `Amount Repaid`)),
      .groups = "drop"
    )
  
  # step 2: add the category total (sum of its cost types) and convert to pounds
  costs <- costs |>
    group_by(`Parliamentary ID`, Category) |>
    mutate(
      `Category total (£)`   = sum(pennies) / 100,
      `Cost type amount (£)` = pennies / 100
    ) |>
    ungroup() |>
    arrange(MP, Category, `Cost Type`) |>
    select(Year, `Parliamentary ID`, MP, Constituency, Category,
           `Category total (£)`, `Cost Type`, `Cost type amount (£)`)
  
  return(costs)
}

costs <- fetch_annual_mp_spending()

# Attach Parties
fetch_mp_parties = function() {
  pages = seq(0, 670, by = 20)   # API returns 20 MPs per page
  
  map_dfr(pages, function(skip) {
    resp = request("https://members-api.parliament.uk/api/Members/Search") %>%
      req_url_query(House = 1, IsCurrentMember = "true", skip = skip, take = 20) %>%
      req_perform() %>%
      resp_body_json()
    
    map_dfr(resp$items, function(x) tibble(
      parliamentary_id = as.character(x$value$id),
      party            = x$value$latestParty$name,
      party_colour     = paste0("#", x$value$latestParty$backgroundColour)
    ))
  })
}

parties = fetch_mp_parties()

# MPs in costs who've left (not in the current-MP search)
missing_ids = costs %>%
  anti_join(parties, by = c("Parliamentary ID" = "parliamentary_id")) %>%
  distinct(`Parliamentary ID`) %>%
  pull()

missing_parties = map_dfr(missing_ids, function(id) {
  x = request(paste0("https://members-api.parliament.uk/api/Members/", id)) %>%
    req_perform() %>%
    resp_body_json()
  
  tibble(
    parliamentary_id = id,
    party            = x$value$latestParty$name,
    party_colour     = paste0("#", x$value$latestParty$backgroundColour)
  )
})

parties = bind_rows(parties, missing_parties)

# Join once, with everyone
costs = costs %>%
  left_join(parties, by = c("Parliamentary ID" = "parliamentary_id"))

costs %>% filter(is.na(party))   # should be empty

write_csv(costs, "dist/uk-mp-costs.csv")