# Set-up ------------------------------------------------------------------
source("R/packages.R")

# Parameters --------------------------------------------------------------
world_geom = st_read("data/geoBoundariesCGAZ_ADM0.geojson") %>% ms_simplify(keep = 0.05, keep_shapes = TRUE)
ember_data_output = read_csv("data/ember_data_output.csv")

# Reshape electricity generation data --------------------------------------

change_ember = ember_data_output %>%
  filter(series == "Solar") %>%
  pivot_wider(id_cols = c("entity", "entity_code", "date"), names_from = series, values_from = share_of_generation_pct) %>%
  pivot_wider(names_from = date, values_from = Solar) %>% select(entity:`2024`) %>% drop_na() %>%
  mutate(
    decade_pp_change = `2024` - `2014`) %>% 
  arrange(desc(decade_pp_change))

mean_pp_change = mean(change_ember$decade_pp_change)

change_ember = change_ember %>%
  mutate(direction = case_when(
    decade_pp_change > mean_pp_change ~ "more than mean",
    decade_pp_change == mean_pp_change ~ "equal to mean",
    decade_pp_change < mean_pp_change ~ "less than mean",
  )) %>%
  rename("shapeID" = entity_code)
  



# Join and save
world_change_solar = left_join(world_geom, change_ember, by = join_by(shapeID)) %>%
  drop_na(decade_pp_change) 

st_write(world_change_solar, "dist/world_change_solar.geojson", delete_dsn = TRUE)

write_csv(world_change_solar  %>% st_drop_geometry(),"dist/world_change_solar.csv")