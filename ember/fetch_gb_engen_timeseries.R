fetch_gb_engen_timeseries = function(
    my_ember_api = "4f2bd523-5eb3-a365-c926-7be773fbae54",
    ember_base_url = "https://api.ember-energy.org/v1", # Base API address
    egy = "/electricity-generation/yearly", # Endpoint for annual generation
    ukcode = "GBR",
    sd = "2000" # Earliest year to retrieve
    ) {
    
    # Construct and perform API request ----------------------------------------
    
    response = request(paste0(ember_base_url, egy)) %>%
      req_url_query(
        entity_code = ukcode,
        is_aggregate_entity = "false",
        is_aggregate_series = "false",
        start_date = sd,
        api_key = my_ember_api
      ) %>%
      req_perform()
    
    # Extract response --------------------------------------------------------
    
    # Parse the JSON response into R objects, simplifying arrays where possible
    data = resp_body_json(response, simplifyVector = TRUE)
    
    # # Extract metadata describing the API response
    # gb_ember_stat_output = data$stats
    
    # Extract the actual electricity generation dataset
    gb_ember_data_output = data$data
    
    # Focus for now on the generation as a % for more intuitive reading
    gb_ember_data_output_cleaned = gb_ember_data_output %>%
      mutate(series_group = case_when(
        # Group into 4x for 4x charts!
        series %in% c("Bioenergy", "Hydro", "Other renewables", "Solar", "Wind") ~ "Renewables",
        series %in% c("Coal", "Gas", "Other fossil") ~ "Fossil fuels",
        series == "Nuclear" ~ "Nuclear",
        series == "Net imports" ~ "Net imports"
      )) %>% # Then bring together
      group_by(entity, date, series_group) %>%
      summarise(share_of_uk_generation_pct = sum(share_of_generation_pct)) %>%
      pivot_wider(names_from = series_group,values_from = share_of_uk_generation_pct) %>% # Bosh
      mutate(date = ymd(paste0(date, "-01-01"))) # For plot. 01-01 does not mean that is when this data was true - it is end-of-year!
    
    # Save and return
    message("Wrote: dist/gb_grouped_annual_energy_gen.csv")
    write_csv(gb_ember_data_output_cleaned, "dist/gb_grouped_annual_energy_gen.csv")
    return(gb_ember_data_output_cleaned)
}

  



