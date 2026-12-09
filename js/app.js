/* =============================================================================
   app.js — state, filter wiring, render orchestration
   ========================================================================== */

(() => {

  /* --------------------------------------------------------------- state */

  const state = {
    hazard: CRVA_CONFIG.defaults.hazard,
    sector: CRVA_CONFIG.defaults.sector,
    subsector: CRVA_CONFIG.defaults.subsector,
    component: CRVA_CONFIG.defaults.component,
    showHazard: true,
    showAssets: true,
    showIndex: true,
    showBounds: false,
    indexOpacity: 0.8,
    classFilter: "all",
    basemap: "streets",
    focusParent: null,           // sublocation the asset layer is filtered to
    data: {
      index: null,               // index polygon GeoJSON
      assets: null,              // asset point GeoJSON
      hazard: null,              // hazard polygon GeoJSON (fallback, may stay null)
      hazardRaster: null         // parsed hazard GeoTIFF (preferred, may stay null)
    },
    schemes: {},                 // classification per component
    assetStats: null,
    lastStats: null              // rankings + distribution as last rendered
  };

  const $ = id => document.getElementById(id);

  /* --------------------------------------------------------- config access */

  function subsectorCfg() {
    const sector = CRVA_CONFIG.sectors[state.sector];
    if (!sector) return null;
    const sub = sector.subsectors[state.subsector];
    return sub || null;
  }

  /** Subsectors of a sector that belong to the active hazard and are enabled. */
  function subsectorsForHazard(sectorKey) {
    const sector = CRVA_CONFIG.sectors[sectorKey];
    if (!sector) return {};
    const out = {};
    Object.entries(sector.subsectors).forEach(([k, ss]) => {
      if (ss.enabled && ss.hazard === state.hazard) out[k] = ss;
    });
    return out;
  }

  /** Sectors that have at least one subsector for the active hazard. */
  function sectorsForHazard() {
    const out = {};
    Object.entries(CRVA_CONFIG.sectors).forEach(([k, sec]) => {
      if (sec.enabled && Object.keys(subsectorsForHazard(k)).length > 0) out[k] = sec;
    });
    return out;
  }

  function selectionEnabled() {
    const h = CRVA_CONFIG.hazards[state.hazard];
    const s = CRVA_CONFIG.sectors[state.sector];
    const ss = subsectorCfg();
    return !!(h && h.enabled && s && s.enabled && ss && ss.enabled &&
              ss.indexLayer && ss.hazard === state.hazard);
  }

  /* -------------------------------------------------------------- filters */

  /** Populate a <select> from a registry object of { key: {label, enabled} }. */
  function fillSelect(el, entries, selected) {
    el.innerHTML = "";
    Object.entries(entries).forEach(([key, node]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = node.enabled ? node.label : `${node.label} — coming soon`;
      opt.disabled = !node.enabled;
      if (!node.enabled) opt.title = "Coming soon";
      if (key === selected) opt.selected = true;
      el.appendChild(opt);
    });
  }

  function buildFilters() {
    fillSelect($("hazardSelect"), CRVA_CONFIG.hazards, state.hazard);

    // Sector select — only sectors that have subsectors for the active hazard,
    // plus a leading "None" so the user can view the hazard surface alone.
    const secEl = $("sectorSelect");
    secEl.innerHTML = "";
    const noneOpt = document.createElement("option");
    noneOpt.value = "__none__";
    noneOpt.textContent = "None — hazard only";
    if (state.sector === "__none__") noneOpt.selected = true;
    secEl.appendChild(noneOpt);

    const avail = sectorsForHazard();
    // If the current sector has nothing for this hazard, fall back to first available.
    if (state.sector !== "__none__" && !avail[state.sector]) {
      const first = Object.keys(avail)[0];
      state.sector = first || "__none__";
    }
    Object.entries(avail).forEach(([key, node]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = node.label;
      if (key === state.sector) opt.selected = true;
      secEl.appendChild(opt);
    });

    fillSubsectors();
    buildComponentRadios();
  }

  function buildComponentRadios() {
    const wrap = $("componentGroup");
    wrap.innerHTML = "";
    if (state.sector === "__none__") return;   // no components in hazard-only mode
    const comps = DataService.componentsFor(subsectorCfg());
    if (!comps.some(c => c.key === state.component)) {
      state.component = comps[0] ? comps[0].key : state.component;
    }

    // Dropdown selector for the CRVA component (Exposure / Vulnerability /
    // Risk / Impact / …). Only the components this subsector actually has.
    const sel = document.createElement("select");
    sel.id = "componentSelect";
    comps.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.key;
      opt.textContent = c.label;
      if (c.key === state.component) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => {
      state.component = sel.value;
      renderAll({ restyleOnly: true });
      buildComponentRadios();   // refresh the inverted-note under the dropdown
    });
    wrap.appendChild(sel);

    // Note when the active component is inverted (high = good, ramp reversed).
    const active = comps.find(c => c.key === state.component);
    if (active && active.inverted) {
      const note = document.createElement("p");
      note.className = "rail-hint";
      note.textContent = "High is a good outcome — the colour ramp is reversed so dark still marks the worst areas.";
      wrap.appendChild(note);
    }
  }

  function fillSubsectors() {
    const subEl = $("subsectorSelect");
    if (state.sector === "__none__") {
      subEl.innerHTML = '<option>—</option>';
      subEl.disabled = true;
      return;
    }
    subEl.disabled = false;
    const subs = subsectorsForHazard(state.sector);   // hazard-filtered
    const keys = Object.keys(subs);
    if (!keys.includes(state.subsector)) {
      state.subsector = keys[0];
    }
    fillSelect(subEl, subs, state.subsector);
  }

  function wireFilters() {
    $("hazardSelect").addEventListener("change", e => {
      state.hazard = e.target.value;
      // Land on the hazard's own surface first: selecting a hazard shows that
      // hazard layer (sector = none). The user can then drill into a subsector.
      state.sector = "__none__";
      // Rebuild the sector, subsector and component menus so only this hazard's
      // linked layers are offered, then load.
      buildFilters();
      loadAndRender();
    });

    $("sectorSelect").addEventListener("change", e => {
      state.sector = e.target.value;
      fillSubsectors();
      buildComponentRadios();
      loadAndRender();
    });

    $("subsectorSelect").addEventListener("change", e => {
      state.subsector = e.target.value;
      state.classFilter = "all";
      const cf = $("classFilter"); if (cf) cf.value = "all";
      loadAndRender();
    });

    $("classFilter").addEventListener("change", e => {
      state.classFilter = e.target.value;
      if (subsectorCfg()) {
        MapView.setClassFilter(state.classFilter, subsectorCfg(), state.component, state.schemes);
      }
    });

    $("colorScheme").addEventListener("change", e => {
      CRVA_CONFIG.activeScheme = e.target.value;
      renderAll({ restyleOnly: true });
    });

    $("resetView").addEventListener("click", () => {
      clearFocus();
      MapView.resetView();
    });

    $("clearFocus").addEventListener("click", clearFocus);

    $("downloadCsv").addEventListener("click", () => {
      const ss = subsectorCfg();
      if (!ss || !state.data.index) return;
      const csv = Stats.toCSV(state.data.index.features, ss, state.schemes, state.assetStats);
      const name = `crva_${state.hazard}_${state.sector}_${state.subsector}.csv`;
      Stats.downloadCSV(csv, name);
    });

    // Per-chart PNG buttons in each panel header
    document.querySelectorAll(".btn-png").forEach(btn => {
      btn.addEventListener("click", () => downloadChart(btn.dataset.chart));
    });

    $("downloadPdf").addEventListener("click", downloadReport);
  }

  /* ------------------------------------------------------------- loading */

  /** Layer list for the on-canvas panel — built from config, not hard-coded. */
  function buildControlPanel(ss, haveHazard, hazardPath) {
    const layers = [];
    if (ss) {
      layers.push({ key: "index", label: "Sublocations", checked: state.showIndex });
      layers.push({ key: "bounds", label: "Sublocation boundaries", checked: state.showBounds,
        title: "Area outlines only, for context" });
    }
    layers.push({ key: "hazard", label: CRVA_CONFIG.hazards[state.hazard].label,
      checked: state.showHazard && haveHazard,
      disabled: !haveHazard,
      title: haveHazard ? "" : `Add ${hazardPath} to switch this layer on` });
    // Asset toggle only for subsectors that have a point layer
    if (ss && ss.assetLayer) {
      layers.push({ key: "assets", label: ss.assetLabel || "Assets",
        checked: state.showAssets && !!state.data.assets,
        disabled: !state.data.assets });
    }

    MapView.addControlPanel(layers, {
      onBasemap: key => {
        state.basemap = key;
        MapView.setBasemap(key);
      },
      onLayer: (key, on) => {
        if (key === "index")  { state.showIndex = on;  MapView.toggleIndex(on); }
        if (key === "bounds") { state.showBounds = on; MapView.toggleBounds(on); }
        if (key === "hazard") { state.showHazard = on; MapView.toggleHazard(on);
          if (subsectorCfg()) MapView.restyleIndexLayer(subsectorCfg(), state.component, state.schemes); }
        if (key === "assets") { state.showAssets = on; MapView.toggleAssets(on); }
      },
      onOpacity: v => {
        state.indexOpacity = v;
        if (subsectorCfg()) MapView.setIndexOpacity(v, subsectorCfg(), state.component, state.schemes);
      }
    }, state.basemap, !ss);   // hideOpacity when no choropleth
  }

  function setStatus(kind, message) {
    const el = $("statusBar");
    el.className = `status status-${kind}`;
    el.innerHTML = message;
    el.style.display = message ? "flex" : "none";
  }

  function showEmptyState(show) {
    $("emptyState").style.display = show ? "flex" : "none";
    $("map").style.visibility = show ? "hidden" : "visible";
    $("statsContent").style.display = show ? "none" : "block";
    $("statsEmpty").style.display = show ? "block" : "none";
  }

  async function loadAndRender() {
    MapView.clearAll();
    Charts.destroyAll();
    state.focusParent = null;

    // ---- Hazard-only mode (sector = None): show just the hazard surface ----
    if (state.sector === "__none__") {
      const hz = CRVA_CONFIG.hazards[state.hazard] || {};
      if (!hz.enabled) { showEmptyState(true); setStatus("", ""); return; }
      showEmptyState(false);
      setStatus("loading", '<span class="spinner"></span> Loading hazard…');
      try {
        state.data.index = null;
        state.data.assets = null;
        state.data.hazardRaster = hz.hazardRaster
          ? await DataService.loadRaster(hz.hazardRaster) : null;
        state.data.hazard = (!state.data.hazardRaster && hz.hazardLayer)
          ? await DataService.loadGeoJSON(hz.hazardLayer, { optional: true }) : null;

        const haveHazard = !!(state.data.hazardRaster || state.data.hazard);
        const hzCfg = { ...hz, __id: state.hazard };
        if (state.data.hazardRaster) MapView.renderHazardRaster(state.data.hazardRaster, hzCfg);
        else MapView.renderHazardLayer(state.data.hazard, hzCfg);
        if (haveHazard) MapView.toggleHazard(true);
        MapView.fitToData();

        buildControlPanel(null, haveHazard, hz.hazardRaster || hz.hazardLayer);
        renderHazardOnlyStats(hz);
        MapView.renderHazardLegend(hzCfg);   // legend shows hazard classes
        setStatus(haveHazard ? "" : "warn",
          haveHazard ? "" : "Hazard surface not loaded for this hazard.");
      } catch (err) {
        console.error(err);
        setStatus("error", `Could not load the hazard. ${err.message}`);
        MapView.clearAll();
      }
      return;
    }

    const ss = subsectorCfg();
    if (!selectionEnabled()) {
      showEmptyState(true);
      setStatus("", "");
      return;
    }

    // Guard: if the active component isn't offered by this subsector (e.g. moving
    // to AQ Sports, which has no "risk"), fall back to its first component before
    // any classification or render runs — otherwise schemes[component] is
    // undefined and classOf() throws.
    const avail = DataService.componentsFor(ss);
    if (!avail.some(c => c.key === state.component)) {
      state.component = avail[0] ? avail[0].key : state.component;
    }

    showEmptyState(false);
    setStatus("loading", '<span class="spinner"></span> Loading layers…');

    try {
      // Index layer (required)
      state.data.index = await DataService.loadGeoJSON(ss.indexLayer);

      // Asset layer (optional per subsector)
      state.data.assets = ss.assetLayer
        ? await DataService.loadGeoJSON(ss.assetLayer, { optional: true })
        : null;

      // Hazard surface (optional). A GeoTIFF is preferred; a polygonised
      // GeoJSON is the fallback. Whichever is present wins, raster first.
      const hz = CRVA_CONFIG.hazards[state.hazard] || {};
      state.data.hazardRaster = hz.hazardRaster
        ? await DataService.loadRaster(hz.hazardRaster)
        : null;
      state.data.hazard = (!state.data.hazardRaster && hz.hazardLayer)
        ? await DataService.loadGeoJSON(hz.hazardLayer, { optional: true })
        : null;

      // Spatial join: stamp every asset with its parent polygon name
      if (state.data.assets) {
        DataService.joinPointsToPolygons(
          state.data.assets, state.data.index, ss.nameField
        );
      }

      // Classification for every component this subsector exposes
      state.schemes = {};
      DataService.componentsFor(ss).forEach(c => {
        state.schemes[c.key] = DataService.buildClassification(
          state.data.index.features, ss, c.key
        );
      });

      state.assetStats = Stats.assetSummary(state.data.assets, ss);

      renderAll({ fit: true });

      // On-canvas layer + basemap panel
      const haveHazard = !!(state.data.hazardRaster || state.data.hazard);
      const hazardPath = hz.hazardRaster || hz.hazardLayer;
      buildControlPanel(ss, haveHazard, hazardPath);

      if (!haveHazard) {
        state.showHazard = false;
        setStatus("warn",
          `${CRVA_CONFIG.hazards[state.hazard].label} surface not loaded. Drop it at ` +
          `<code>${hazardPath}</code> and reload — no code changes needed.`);
      } else {
        setStatus("", "");
      }

    } catch (err) {
      console.error(err);
      showEmptyState(false);
      setStatus("error", `Could not load the data. ${err.message}`);
      MapView.clearAll();
    }
  }

  /** Minimal stats panel for hazard-only mode. */
  function renderHazardOnlyStats(hz) {
    $("statsContent").style.display = "none";
    $("statsEmpty").style.display = "block";
    $("statsEmpty").innerHTML =
      `Showing the <strong>${hz.label}</strong> surface only. ` +
      `Choose a sector to overlay a subsector assessment.`;
  }

  /* ------------------------------------------------------------ rendering */

  function renderAll({ fit = false, restyleOnly = false } = {}) {
    const ss = subsectorCfg();
    if (!ss || !state.data.index) return;

    if (restyleOnly) {
      MapView.restyleIndexLayer(ss, state.component, state.schemes);
      MapView.restyleHazard();   // recolour the hazard surface with the new theme
    } else {
      const hzCfg = CRVA_CONFIG.hazards[state.hazard] || {};
      hzCfg.__id = state.hazard;
      if (state.data.hazardRaster) {
        MapView.renderHazardRaster(state.data.hazardRaster, hzCfg);
      } else {
        MapView.renderHazardLayer(state.data.hazard, hzCfg);
      }
      const haveHaz = !!(state.data.hazardRaster || state.data.hazard);
      if (haveHaz && state.showHazard) MapView.toggleHazard(true);

      MapView.renderIndexLayer(state.data.index, ss, state.component, state.schemes);
      // Keep the on-map layer in sync with the Sublocations toggle (on by default).
      MapView.toggleIndex(state.showIndex);
      // Outlines-only context layer (off by default, user toggles it on).
      MapView.renderBoundsLayer(state.data.index);
      MapView.toggleBounds(state.showBounds);

      MapView.renderAssetLayer(state.data.assets, ss);
      if (state.data.assets && state.showAssets) MapView.toggleAssets(true);

      if (fit) MapView.fitToData();
    }

    renderStats(ss);
  }

  function renderStats(ss) {
    const features = state.data.index.features;
    const scheme = state.schemes[state.component];
    const unitLabel = ss.unitLabel || "Sublocations";
    const unitOne = ss.unitLabelOne || "sublocation";
    const hasAssets = !!ss.assetLayer && !!state.data.assets;

    // Distribution of the index polygons across the active component's classes
    const dist = Stats.classDistribution(features, ss, state.component, scheme);

    // --- KPI cards ------------------------------------------------------
    // KPIs always describe the SELECTED COMPONENT's class distribution, so they
    // change with every dropdown. When the subsector also has an asset (point)
    // layer, the asset totals are shown as extra context, not as the main KPIs.
    {
      const vhigh = dist.dist[5] || 0;
      const high = dist.dist[4] || 0;
      const classified = features.length - dist.noData;
      const pct = n => (classified ? ((n / classified) * 100).toFixed(1) : "0.0");
      // KPI cards removed from the UI; figures are still computed for the PDF report.
      state.lastStats = { kpis: {
        units: features.length,
        assets: hasAssets ? Stats.kpis(features, state.assetStats).assets : classified,
        veryHigh: vhigh, veryHighPct: pct(vhigh),
        highPlus: high + vhigh, highPlusPct: pct(high + vhigh)
      } };
    }

    // --- Chart A: selected component's class distribution (always responds) --
    {
      const barStats = { byClass: dist.dist };
      $("chartATitle").textContent =
        `${unitLabel} by ${DataService.componentLabel(state.component).toLowerCase()} class`;
      Charts.renderAssetRiskChart("chartAssets", barStats, unitLabel, state.component);
    }

    // --- Chart B (class donut) -----------------------------------------
    $("chartBTitle").textContent =
      `${unitLabel} by ${DataService.componentLabel(state.component).toLowerCase()} class`;
    Charts.renderClassDonut("chartClasses", dist, state.component);
    state.lastStats.dist = dist;

    // --- Top 5 by component --------------------------------------------
    const inverted = DataService.isInverted(state.component);
    $("topComponentTitle").textContent = inverted
      ? `Top 5 ${unitLabel.toLowerCase()} with the lowest ${DataService.componentLabel(state.component).toLowerCase()}`
      : `Top 5 ${unitLabel.toLowerCase()} by ${DataService.componentLabel(state.component).toLowerCase()}`;

    const topA = Stats.topByComponent(features, ss, state.component, scheme);
    state.lastStats.topA = topA;
    $("topComponentList").innerHTML = topA.length ? topA.map((r, i) => `
      <li class="rank-row" data-name="${r.name}">
        <span class="rank-n">${i + 1}</span>
        <span class="rank-name">${r.name}</span>
        <span class="rank-val">${r.value.toFixed(r.value >= 100 ? 0 : 4)}</span>
        <span class="rank-chip" style="background:${DataService.classColors(r.cls, state.component).bg};color:${DataService.classColors(r.cls, state.component).fg}">
          ${DataService.classLabel(r.cls)}</span>
      </li>`).join("") : `<li class="rank-empty">No values available for this component.</li>`;

    $("topComponentList").querySelectorAll(".rank-row").forEach(row => {
      row.addEventListener("click", () => MapView.zoomToFeatureByName(row.dataset.name));
    });

    // --- Second ranking -------------------------------------------------
    if (hasAssets) {
      const topB = Stats.topByAssetRisk(features, ss, state.assetStats);
      state.lastStats.topB = topB;
      $("topAssetTitle").textContent =
        `Top 5 ${unitOne}s by very-high-risk ${ss.assetLabel.toLowerCase()}`;
      $("topAssetList").innerHTML = topB.length ? topB.map((r, i) => `
        <li class="rank-row" data-name="${r.name}">
          <span class="rank-n">${i + 1}</span>
          <span class="rank-name">${r.name}</span>
          <span class="rank-val strong">${r.value} of ${r.total}</span>
          <span class="rank-chip" style="background:${DataService.classColors(5, "risk").bg};color:${DataService.classColors(5, "risk").fg}">Very High</span>
        </li>`).join("") : `<li class="rank-empty">No ${ss.assetLabel.toLowerCase()} in the highest risk class.</li>`;
      $("topAssetList").querySelectorAll(".rank-row").forEach(row => {
        row.addEventListener("click", () => focusOnParent(row.dataset.name, ss));
      });
    } else {
      // No assets: second panel ranks by the subsector's secondary component
      // (e.g. Exposure) if one exists, else hides.
      const comps = DataService.componentsFor(ss);
      const secondary = comps.find(c => c.key !== state.component);
      if (secondary) {
        const sScheme = state.schemes[secondary.key];
        const topB2 = Stats.topByComponent(features, ss, secondary.key, sScheme);
        state.lastStats.topB = topB2.map(r => ({ name: r.name, value: r.value, total: null }));
        $("topAssetTitle").textContent =
          `Top 5 ${unitLabel.toLowerCase()} by ${secondary.label.toLowerCase()}`;
        $("topAssetList").innerHTML = topB2.length ? topB2.map((r, i) => `
          <li class="rank-row" data-name="${r.name}">
            <span class="rank-n">${i + 1}</span>
            <span class="rank-name">${r.name}</span>
            <span class="rank-val">${r.value.toFixed(r.value >= 100 ? 0 : 4)}</span>
            <span class="rank-chip" style="background:${DataService.classColors(r.cls, secondary.key).bg};color:${DataService.classColors(r.cls, secondary.key).fg}">
              ${DataService.classLabel(r.cls)}</span>
          </li>`).join("") : `<li class="rank-empty">No values available.</li>`;
        $("topAssetList").querySelectorAll(".rank-row").forEach(row => {
          row.addEventListener("click", () => MapView.zoomToFeatureByName(row.dataset.name));
        });
      } else {
        state.lastStats.topB = [];
        $("topAssetTitle").textContent = "";
        $("topAssetList").innerHTML = "";
      }
    }
  }

  /* ---------------------------------------------------------------- export */

  /** Filename-safe slug for the current selection. */
  function slug(extra) {
    return `Nairobi_CRVA_${state.subsector}_${extra}`
      .replace(/[^a-z0-9_]+/gi, "_");
  }

  function downloadChart(key) {
    const sizes = {
      assets:  { width: 780, height: 340, scale: 3 },   // -> 2340 x 1020 px
      classes: { width: 780, height: 340, scale: 3 }
    };
    const label = key === "assets" ? "facilities_by_risk_zone"
                                   : `sublocations_by_${state.component}`;
    const ok = Charts.downloadChart(key, `${slug(label)}.png`, sizes[key]);
    if (!ok) {
      setStatus("error", "Could not export that chart. See the browser console for details.");
    }
  }

  /** Assemble everything the report needs from current state and build the PDF. */
  async function downloadReport() {
    const ss = subsectorCfg();
    if (!ss || !state.data.index || !state.lastStats) return;

    const btn = $("downloadPdf");
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Building report…";

    try {
      const secondaryComp = DataService.componentsFor(ss).find(c => c.key !== state.component);
      await Report.build({
        hazardLabel:    CRVA_CONFIG.hazards[state.hazard].label,
        sectorLabel:    CRVA_CONFIG.sectors[state.sector].label,
        subsectorLabel: ss.label,
        hasAssets:      !!ss.assetLayer && !!state.data.assets,
        assetLabel:     ss.assetLabel || "Assets",
        unitLabel:      ss.unitLabel || "Sublocations",
        unitLabelOne:   ss.unitLabelOne || "sublocation",
        secondaryLabel: secondaryComp ? secondaryComp.label : null,
        componentKey:   state.component,
        componentLabel: DataService.componentLabel(state.component),
        inverted:       DataService.isInverted(state.component),
        subsector:      ss,
        features:       state.data.index.features,
        schemes:        state.schemes,
        assetStats:     state.assetStats,
        kpis:           state.lastStats.kpis,
        classDist:      state.lastStats.dist,
        topComponent:   state.lastStats.topA,
        topAssets:      state.lastStats.topB
      });
    } catch (err) {
      console.error(err);
      setStatus("error", err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  /* --------------------------------------------------- focus / drill-down */

  function focusOnParent(name, ss) {
    state.focusParent = name;
    MapView.filterAssetsByParent(name, state.data.assets, ss, state.showAssets);
    MapView.zoomToFeatureByName(name, false);
    $("focusBar").style.display = "flex";
    $("focusName").textContent = name;
  }

  function clearFocus() {
    const ss = subsectorCfg();
    if (!ss || !state.data.assets) { $("focusBar").style.display = "none"; return; }
    state.focusParent = null;
    MapView.filterAssetsByParent(null, state.data.assets, ss, state.showAssets);
    $("focusBar").style.display = "none";
  }

  /* ------------------------------------------------------------------ boot */

  function boot() {
    $("footerYear").textContent = CRVA_CONFIG.meta.year;
    $("footerSource").textContent = CRVA_CONFIG.meta.source;

    MapView.init("map");
    MapView.setFeatureClickHandler(() => {});
    buildFilters();
    wireFilters();
    loadAndRender();

    window.addEventListener("resize", () => MapView.invalidate());
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
