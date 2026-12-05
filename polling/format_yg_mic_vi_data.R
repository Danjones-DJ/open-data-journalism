yg = read_excel("dist/uk_yougov_voting_intention.xlsx")

names(yg)[1] = "party"

yg_long = yg %>%
  pivot_longer(-party, names_to = "date", values_to = "value") %>%
  mutate(date = as.Date(date))

base = yg_long %>%
  filter(party == "Base") %>%
  select(date, base = value)

yg_counts = yg_long %>%
  filter(!party %in% c("Base", "Unweighted base")) %>%
  left_join(base, by = "date") %>%
  mutate(n = round(value * base))

yg_recent = yg_counts %>% filter(date == max(date))



mic = read_excel("dist/uk_mic_voting_intention.xlsx", sheet="votingintention", skip=4)

names(mic)[1] = "party"

mic_long = mic %>%
  filter(!is.na(party), party != "Weight") %>%
  mutate(across(-party, as.numeric)) %>%
  pivot_longer(-party, names_to = "group", values_to = "value")

base = mic_long %>%
  filter(party == "Unweighted N") %>%
  select(group, base = value)

mic_counts = mic_long %>%
  filter(!party %in% c("Unweighted N", "Weight")) %>%
  left_join(base, by = "group") %>%
  mutate(n = round(value * base))

mic_recent = mic_counts %>% filter(group=="All")

# Most recent data only!
yg_recent2 = yg_recent %>% select(party, "base_yg" = base, "n_yg" = n)
mic_recent2 = mic_recent %>% select(party, "base_mic" = base, "n_mic" = n)

# Clean and join
mic_recent3 = mic_recent2 %>%
  filter(!party %in% c("I would not vote", "Don't know")) %>%
  mutate(party = case_match(party,
                            "Conservative"                        ~ "Con",
                            "Labour"                              ~ "Lab",
                            "Liberal Democrat"                    ~ "Lib Dem",
                            "The Green Party"                     ~ "Green",
                            "Scottish National Party (SNP)"       ~ "SNP",
                            c("Another party/Independent candidate",
                              "Restore Britain")                  ~ "Other",
                            .default = party
  )) %>%
  group_by(party, base_mic) %>%
  summarise(n_mic = sum(n_mic), .groups = "drop")


pooled = left_join(mic_recent3, yg_recent2, by = "party") %>%
  mutate(n = n_mic + n_yg) %>%
  mutate(share = 100* n / sum(n))

pooled


poll_d3 = pooled %>%
  select(party, share) %>%
  arrange(desc(share))

create_polling = function(data) {
  r2d3(
    data   = data,
    script = "polling/d3/std-polling.js",
    options = list(
      title    = "Labour lead by six points",
      subtitle = "Pooled voting intention, % of those naming a party",
      source   = "Source: YouGov, More in Common. Latest poll from each, pooled by respondent count"
    ),
    sizing = htmlwidgets::sizingPolicy(padding = 0, browser.fill = TRUE)
  )
}

p = create_polling(poll_d3)
p