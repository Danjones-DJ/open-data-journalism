format_nhs_ae_for_map = function() {
  # ---- Select ----
  df = read_excel("dist/uk_nhs_ae_monthly.xls", sheet = "Acute Trust Footprint Data", skip = 15)
  
  df = df %>%
    select(Code, Region, Name, pct_all = `Percentage in 4 hours or less (all) before mapping`) %>%
    drop_na() %>%
    filter(Code != "-")   # drop England total
  
  
  # ---- Coordinates ----
  # Trust HQ postcode from NHS ODS
  get_postcode = function(code) {
    request(paste0("https://directory.spineservices.nhs.uk/ORD/2-0-0/organisations/", code)) %>%
      req_perform() %>%
      resp_body_json() %>%
      pluck("Organisation", "GeoLoc", "Location", "PostCode")
  }
  
  df = df %>%
    mutate(postcode = map_chr(Code, get_postcode))
  
  # Postcode -> lat/long via postcodes.io
  coords = map_dfr(df$postcode, \(pc) {
    r = postcode_lookup(pc)
    tibble(postcode = pc, lat = r$latitude, lon = r$longitude)
  })
  
  df = df %>% left_join(coords, by = "postcode")
  
  
  # ---- Join to sf ----
  uk1 = gadm("GBR", level = 1, path = "dist") %>% st_as_sf()
  uk2 = gadm("GBR", level = 2, path = "dist") %>% st_as_sf()
  
  england = uk1 %>% filter(NAME_1 == "England")
  
  eng_lads = uk2 %>% filter(NAME_1 == "England") %>% st_make_valid()
  
  # Fix GADM's cut-off BCP name
  eng_lads$NAME_2[eng_lads$NAME_2 == "Bournemouth, Christchurch and Po"] = "Bournemouth, Christchurch and Poole"
  
  # BCP comes as 2 pieces: put the merged shape in the first row, drop the second
  bcp = which(eng_lads$NAME_2 == "Bournemouth, Christchurch and Poole")
  if (length(bcp) > 1) {
    st_geometry(eng_lads)[bcp[1]] = st_cast(st_union(st_geometry(eng_lads)[bcp]), "MULTIPOLYGON")
    eng_lads = eng_lads[-bcp[-1], ]
  }
  
  df = df %>%
    st_as_sf(coords = c("lon", "lat"), crs = 4326) %>%
    st_intersection(eng_lads %>% select(area_id = GID_2, area = NAME_2))
  
  
  # ---- Choropleth ----
  fmt = \(name, x) paste0(name, ": ", sprintf("%.1f%%", 100 * x))
  
  # Areas with trusts inside: mean of them, plus the full list for the tooltip
  inside = df %>%
    st_drop_geometry() %>%
    group_by(area_id) %>%
    summarise(pct_mean   = mean(pct_all),
              n_trusts   = n(),
              trust_list = paste(fmt(Name, pct_all), collapse = "<br>"))
  
  # Every area: its 3 closest trusts, shown on hover when it has none inside
  dist = st_distance(eng_lads, df)
  nearby = map_chr(seq_len(nrow(eng_lads)), \(i) {
    j = order(dist[i, ])[1:3]
    paste(fmt(df$Name[j], df$pct_all[j]), collapse = "<br>")
  })
  
  areas_out = eng_lads %>%
    transmute(area_id = GID_2, area = NAME_2, nearby = nearby) %>%
    left_join(inside, by = "area_id") %>%   # no trust inside = NA = grey on the map
    st_transform(27700) %>%
    st_simplify(dTolerance = 200, preserveTopology = TRUE) %>%   # lighter file, faster render
    st_transform(4326)
  
  
  # ---- Save for the map ----
  trusts_out = df %>%
    select(code = Code, name = Name, area, pct_all)
  
  # RFC7946 = standard ring order, which the JS then flips for D3
  st_write(areas_out,  "dist/uk_nhs_ae_areas.geojson",  delete_dsn = TRUE, quiet = TRUE, layer_options = "RFC7946=YES")
  st_write(trusts_out, "dist/uk_nhs_ae_trusts.geojson", delete_dsn = TRUE, quiet = TRUE)
}