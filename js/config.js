/* =============================================================================
   config.js — CRVA taxonomy registry (full build)
   Edit THIS file to add/change data. Drop WGS84 GeoJSON into /data, then point
   a subsector at it. Nothing in the other JS files needs to change.
   Classification defaults to Jenks; override per component via
   `classify: { key: "quantile" | "jenks" }`. Colours are cool graduated ramps.
   ========================================================================== */

const CRVA_CONFIG = {

  defaultClassify: "jenks",

  hazards: {
    flood: {
      label: "Flood Hazard", enabled: true,
      hazardRaster: null, hazardLayer: "data/flood_hazard.geojson",
      hazardClassField: "gridcode", hazardNoData: [0]
    },
    airquality: {
      label: "Air Quality Hazard", enabled: true,
      hazardRaster: null, hazardLayer: "data/airquality_hazard.geojson",
      hazardClassField: "gridcode", hazardNoData: [0]
    },
    coldheat: {
      label: "Cold and Heat Hazard", enabled: true,
      hazardRaster: null, hazardLayer: "data/coldheat_hazard.geojson",
      hazardClassField: "hazardValue", hazardContinuous: true
    },
    waterstress: {
      label: "Water Stress Hazard", enabled: true,
      hazardRaster: null, hazardLayer: "data/waterstress_hazard.geojson",
      hazardClassField: "gridcode", hazardNoData: [0]
    },
    heat: {
      label: "Heat Hazard", enabled: true,
      hazardRaster: null, hazardLayer: "data/heat_hazard.geojson",
      hazardClassField: "gridcode", hazardNoData: [0]
    },
  },

  sectors: {

    social: {
      label: "Social Sector", enabled: true,
      subsectors: {
        health: {
          label: "Health (Flood)", enabled: true, hazard: "flood",
          indexLayer: "data/flood_health.geojson", nameField: "Name",
          components: ["risk", "impact", "exposure", "vulnerability"],
          indices: { risk: "risk", impact: "impact", exposure: "exposure", vulnerability: "vulnerability" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ],
          // The health facility points remain available as an optional overlay.
          assetLayer: "data/health_facilities.geojson",
          assetLabel: "Health Facilities", assetLabelOne: "health facility",
          assetNameField: "Facility_N", assetRiskField: "RiskZone",
          assetClassField: "RiskClass", assetTypeField: "Type", assetOwnerField: "Owner"
        },
        floodEducation: {
          label: "Education (Flood)", enabled: true, hazard: "flood",
          indexLayer: "data/flood_education.geojson", nameField: "Name",
          components: ["risk", "impact", "exposure", "vulnerability"],
          indices: { risk: "risk", impact: "impact", exposure: "exposure", vulnerability: "vulnerability" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ]
        },
        floodVulnerable: {
          label: "Vulnerable Population (Flood)", enabled: true, hazard: "flood",
          indexLayer: "data/flood_vulnerable.geojson", nameField: "Name",
          components: ["risk", "impact", "exposure", "vulnerability"],
          indices: { risk: "risk", impact: "impact", exposure: "exposure", vulnerability: "vulnerability" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ]
        },
        aqHealth: {
          hazard: "airquality",
          label: "Health (Air Quality)", enabled: true,
          indexLayer: "data/aq_health.geojson", nameField: "Name",
          components: ["risk", "exposure", "vulnerability", "hazardZone"],
          indices: { risk: "risk", exposure: "exposure", vulnerability: "vulnerability", hazardZone: "hazardZone" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                         { field: "riskRank", label: "Risk rank", format: "int" } ]
        },
        aqEducation: {
          hazard: "airquality",
          label: "Education (Air Quality)", enabled: true,
          indexLayer: "data/aq_education.geojson", nameField: "Name",
          components: ["risk", "exposure", "vulnerability", "hazardZone"],
          indices: { risk: "risk", exposure: "exposure", vulnerability: "vulnerability", hazardZone: "hazardZone" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                         { field: "riskRank", label: "Risk rank", format: "int" } ]
        },
        aqPopulation: {
          hazard: "airquality",
          label: "Population (Air Quality)", enabled: true,
          indexLayer: "data/aq_population.geojson", nameField: "Name",
          components: ["risk", "exposure", "vulnerability", "hazardZone"],
          indices: { risk: "risk", exposure: "exposure", vulnerability: "vulnerability", hazardZone: "hazardZone" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                         { field: "riskRank", label: "Risk rank", format: "int" } ]
        },
        aqOverall: {
          hazard: "airquality",
          label: "Socioeconomic Overall (Air Quality)", enabled: true,
          indexLayer: "data/aq_overall.geojson", nameField: "Name",
          components: ["risk", "impact", "hazardZone"],
          indices: { risk: "risk", impact: "impact", hazardZone: "hazardZone" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                         { field: "riskRank", label: "Risk rank", format: "int" } ]
        },
        aqSports: {
          hazard: "airquality",
          label: "Sports & Recreation (Air Quality)", enabled: true,
          indexLayer: "data/aq_sports.geojson", nameField: "Name",
          components: ["vulnerability", "sensitivity", "adaptiveCap", "hazardZone"],
          indices: { vulnerability: "vulnerability", sensitivity: "sensitivity",
                     adaptiveCap: "adaptiveCap", hazardZone: "hazardZone" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                         { field: "greenPct", label: "Green space %", format: "num" } ]
        },
        heatHealth: {
          label: "Health (Heat)", enabled: true, hazard: "heat",
          indexLayer: "data/heat_health.geojson", nameField: "Name",
          components: ["risk", "impact", "sensitivity", "vulnerability", "adaptiveCap"],
          indices: { risk: "risk", impact: "impact", sensitivity: "sensitivity",
            vulnerability: "vulnerability", adaptiveCap: "adaptiveCap" },
          unitLabel: "Areas", unitLabelOne: "area",
          extraFields: [ { field: "hazardMean", label: "Heat hazard (mean)", format: "num" } ]
        },
        ...makeWaterStressSocio()
      }
    },

    infrastructure: {
      label: "Infrastructure", enabled: true,
      subsectors: makeFloodInfra()
    },

    finance: {
      label: "Finance and Production", enabled: true,
      subsectors: { ...makeColdHeatFinance(), ...makeFloodFinance() }
    },

    environment: {
      label: "Environment and Natural Resources", enabled: true,
      subsectors: { climate: { label: "Environment and Climate Change", enabled: false } }
    },

    governance: {
      label: "Governance", enabled: true,
      subsectors: { sublocations: { label: "Sublocations", enabled: false } }
    }
  },

  components: [
    { key: "risk",             label: "Risk" },
    { key: "impact",           label: "Impact" },
    { key: "exposure",         label: "Exposure" },
    { key: "sensitivity",      label: "Sensitivity" },
    { key: "vulnerability",    label: "Vulnerability" },
    { key: "adaptiveCapacity", label: "Adaptive Capacity", inverted: true },
    { key: "adaptiveCap",      label: "Adaptive Capacity", inverted: true },
    { key: "hazardZone",       label: "Hazard Zone" },
    { key: "hazardMean",       label: "Hazard (mean)" },
    { key: "facTotal",         label: "Health Facilities (total)" },
    { key: "facHighPlus",      label: "Facilities in High + Very High Risk" },
    { key: "facVeryHigh",      label: "Facilities in Very High Risk" }
  ],

  classes: [
    { value: 1, label: "Very Low"  },
    { value: 2, label: "Low"       },
    { value: 3, label: "Moderate"  },
    { value: 4, label: "High"      },
    { value: 5, label: "Very High" }
  ],

  ramp:         ["#edf8fb", "#b2e2e2", "#66c2a4", "#2ca25f", "#006d2c"],
  rampInverted: ["#006d2c", "#2ca25f", "#66c2a4", "#b2e2e2", "#edf8fb"],
  floodRamp:    ["#deebf7", "#9ecae1", "#4292c6", "#2171b5", "#08306b"],
  noDataColor:  "#c9d1d9",

  /* Selectable colour schemes (user picks in the left rail). Each is a 5-class
     sequential ramp, low → high. The inverted twin is used for Adaptive
     Capacity so dark always marks the worst outcome. */
  colorSchemes: {
    teal:          ["#edf8fb", "#b2e2e2", "#66c2a4", "#2ca25f", "#006d2c"],
    blue:          ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"],
    viridis:       ["#fde725", "#5ec962", "#21918c", "#3b528b", "#440154"],
    plasma:        ["#f0f921", "#fca636", "#e16462", "#b12a90", "#0d0887"],
    redyellowgreen:["#1a9641", "#a6d96a", "#ffffbf", "#fdae61", "#d7191c"],
    purple:        ["#f2f0f7", "#cbc9e2", "#9e9ac8", "#756bb1", "#54278f"]
  },
  activeScheme: "teal",

  hazardRamps: {
    flood:      ["#deebf7", "#9ecae1", "#4292c6", "#2171b5", "#08306b"],
    airquality: ["#e0ecf4", "#9ebcda", "#8c96c6", "#8856a7", "#810f7c"],
    coldheat:   ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"],
    waterstress:["#f7fcf0", "#bae4bc", "#7bccc4", "#2b8cbe", "#08589e"],
    heat:       ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"]
  },

  defaults: {
    hazard: "flood", sector: "social", subsector: "health", component: "risk",
    center: [-1.286, 36.855], zoom: 11
  },

  meta: {
    year: 2026,
    source: "Nairobi CRVA (NCARP) — flood, air-quality, cold/heat & water-stress hazards; " +
            "infrastructure, socioeconomic & finance sector assessments"
  }
};

function makeFloodInfra() {
  // One subsector per flood Infrastructure dataset, grouped the same clean way
  // as Air Quality: hazard named in each label, same 5 CRVA components in the
  // same order, 147 KNBS areas, classified to the 5-class legend.
  const defs = {
    housing:     "Housing (Flood)",
    wash:        "WASH (Flood)",
    sports:      "Sports & Recreation (Flood)",
    energy:      "Energy (Flood)",
    ict:         "ICT (Flood)",
    publicworks: "Public Works (Flood)",
    transport:   "Transport (Flood)"
  };
  const subs = {};
  for (const [key, label] of Object.entries(defs)) {
    subs[key] = {
      label, enabled: true, hazard: "flood",
      indexLayer: `data/flood_${key}.geojson`, nameField: "Name",
      components: ["risk", "impact", "exposure", "sensitivity", "vulnerability", "adaptiveCap"],
      indices: { risk: "risk", impact: "impact", exposure: "exposure",
        sensitivity: "sensitivity", vulnerability: "vulnerability", adaptiveCap: "adaptiveCap" },
      unitLabel: "Areas", unitLabelOne: "area",
      extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ]
    };
  }
  // Overall Infrastructure aggregate (combined across all subsectors): the
  // inventory's "Infrastructure Impact" and "Infrastructure Risk", plus the
  // combined exposure index.
  subs.infrastructure = {
    label: "Infrastructure Overall (Flood)", enabled: true, hazard: "flood",
    indexLayer: "data/flood_infrastructure.geojson", nameField: "Name",
    components: ["risk", "impact", "exposure"],
    indices: { risk: "risk", impact: "impact", exposure: "exposure" },
    unitLabel: "Areas", unitLabelOne: "area",
    extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ]
  };
  return subs;
}

function makeColdHeatFinance() {
  const defs = { agriculture: "Agriculture", finance: "Financial Services",
    manufacturing: "Manufacturing", trade: "Trade & Markets" };
  const subs = {};
  for (const [key, label] of Object.entries(defs)) {
    subs[key] = {
      label, enabled: true, hazard: "coldheat",
      indexLayer: `data/coldheat_${key}.geojson`, nameField: "Name",
      components: ["impact", "exposure", "sensitivity", "vulnerability", "adaptiveCap"],
      indices: { impact: "impact", exposure: "exposure", sensitivity: "sensitivity",
        vulnerability: "vulnerability", adaptiveCap: "adaptiveCap" },
      noData: { field: "dataStatus", equals: "NO_DATA",
        appliesTo: ["impact", "exposure", "sensitivity", "vulnerability", "adaptiveCap"] },
      unitLabel: "Areas", unitLabelOne: "area",
      extraFields: [ { field: "division", label: "Division", format: "text" },
                     { field: "dataStatus", label: "Data status", format: "text" } ]
    };
  }
  return subs;
}

function makeWaterStressSocio() {
  const defs = {
    wsHealth:    { label: "Health (Water Stress)",                file: "wshealth" },
    wsEducation: { label: "Education (Water Stress)",             file: "wseducation" },
    wsCommunity: { label: "Community Centres (Water Stress)",     file: "wscommunity" },
    wsSports:    { label: "Sports, Culture & Arts (Water Stress)",file: "wssports" },
    wsOverall:   { label: "Socioeconomic Overall (Water Stress)", file: "wsoverall" }
  };
  const subs = {};
  for (const [key, d] of Object.entries(defs)) {
    subs[key] = {
      label: d.label, enabled: true, hazard: "waterstress",
      indexLayer: `data/${d.file}.geojson`, nameField: "Name",
      components: ["risk", "impact", "exposure", "hazardZone"],
      indices: { risk: "risk", impact: "impact", exposure: "exposure", hazardZone: "hazardZone" },
      unitLabel: "Areas", unitLabelOne: "area",
      extraFields: [ { field: "zoneLabel", label: "Hazard zone", format: "text" },
                     { field: "totalPop", label: "Total population", format: "int" } ]
    };
  }
  return subs;
}

function makeFloodFinance() {
  // Flood-hazard Finance & Production subsectors (147 KNBS areas). Each carries
  // exposure, a per-domain sensitivity, an area adaptive capacity and a
  // normalised risk; the Overall layer adds a combined vulnerability.
  const defs = {
    floodfinFinance:     { label: "Finance (Flood)",            file: "floodfin_finance" },
    floodfinAgriculture: { label: "Agriculture (Flood)",        file: "floodfin_agriculture" },
    floodfinIndustrial:  { label: "Industrial (Flood)",         file: "floodfin_industrial" },
    floodfinTrade:       { label: "Trade & Markets (Flood)",    file: "floodfin_trade" },
    floodfinOverall:     { label: "Overall Finance & Production (Flood)", file: "floodfin_overall",
                           overall: true }
  };
  const subs = {};
  for (const [key, d] of Object.entries(defs)) {
    const comps = d.overall
      ? ["risk", "exposure", "sensitivity", "vulnerability", "adaptiveCap"]
      : ["risk", "exposure", "sensitivity", "adaptiveCap"];
    const idx = { risk: "risk", exposure: "exposure", sensitivity: "sensitivity", adaptiveCap: "adaptiveCap" };
    if (d.overall) idx.vulnerability = "vulnerability";
    subs[key] = {
      label: d.label, enabled: true, hazard: "flood",
      indexLayer: `data/${d.file}.geojson`, nameField: "Name",
      components: comps,
      indices: idx,
      unitLabel: "Areas", unitLabelOne: "area",
      extraFields: [ { field: "hazardMean", label: "Flood hazard (mean)", format: "num" } ]
    };
  }
  return subs;
}
