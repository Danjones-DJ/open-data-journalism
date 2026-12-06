// Paths are relative to dash-output/index.html.
// Each chart: title and src are required. unit, value, change and source are optional
// and appear on the card around the chart.
window.atlasPlots = {
  standard: {
    Education: [
      {
        title: "A level top grades: A* vs A",
        unit: "Change in share of A level entries at each grade since 2025 (pp)",
        src: "./standard/gb-std-alevel-topband-changes.html",
        source: "JCQ"
      },
      {
        title: "GCSE grades 7 and above",
        unit: "Share of GCSE entries graded 7 or above, English regions, 2026 (%)",
        src: "./standard/uk-std-current-gcse-7-and-above.html",
        source: "JCQ"
      },
      {
        title: "Change in GCSE grades 7 and above",
        unit: "Change in share of entries graded 7 or above since 2025 (pp)",
        src: "./standard/uk-std-year-change-gcse-7-and-above.html",
        source: "JCQ"
      }
    ],
    Energy: [
      {
        title: "Renewables",
        unit: "Share of UK generation (%)",
        value: "51.83%",
        change: "+1.13 pp vs 2024",
        src: "./standard/gb-std-renewables.html",
        source: "Ember"
      },
      {
        title: "Fossil fuels",
        unit: "Share of UK generation (%)",
        value: "35.78%",
        change: "+0.74 pp vs 2024",
        src: "./standard/gb-std-fossil-fuels.html",
        source: "Ember"
      },
      {
        title: "Nuclear",
        unit: "Share of UK generation (%)",
        value: "12.39%",
        change: "-1.88 pp vs 2024",
        src: "./standard/gb-std-nuclear.html",
        source: "Ember"
      },
      {
        title: "Net imports",
        unit: "Share of UK generation (%)",
        value: "6.10%",
        change: "-1.73 pp vs 2024",
        src: "./standard/gb-std-net-imports.html",
        source: "Ember"
      }
    ],
    Government: [
      {
        title: "Total business costs of Members of Parliament",
        unit: "Net business costs per MP, 2026-27 (£)",
        value: "£5,338",
        change: "Median reported across 652 MPs",
        src: "./standard/uk-std-mp-beeswarm.html",
        source: "IPSA"
      },
      {
        title: "Spending vs share of MPs",
        unit: "Share of business costs ÷ share of MPs, by party, 2026-27 so far (×)",
        value: "1.36×",
        change: "Reform UK, highest of any party",
        src: "./standard/uk-std-mp-ratio-bar.html",
        source: "IPSA"
      }
    ]
  },
  spatial: {
    Government: [
      {
        title: "A&E waits",
        unit: "Share of A&E patients seen within 4 hours, acute trusts in England, October 2026 (%)",
        value: "74.0%",
        change: "England only",
        src: "./spatial/eng-std-ae-4hr-map.html",
        source: "NHS England, NHS ODS, postcodes.io, GADM"
      }
    ]
  }
};