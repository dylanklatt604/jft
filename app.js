/* ==========================================================================
   Tyler's Jobs — Application Logic
   Zero dependencies, localStorage tracker & theme, accessible modals/drawers
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    theme: 'mv_teen_jobs_theme',
    tracker: 'mv_teen_jobs_tracker_v1'
  };

  const COMMUTE_STORAGE_KEY = 'mv_teen_jobs_commute_v1';
  const SNAKE_BEST_KEY = 'mv_snake_best';

  // Local Metro Vancouver station/hub fallback if geocoder is offline
  const LOCAL_METRO_VAN_STOPS = [
    { key: 'metrotown', label: 'Metrotown Station, Burnaby', lat: 49.2256, lng: -123.0036 },
    { key: 'king george', label: 'King George Station, Surrey', lat: 49.1828, lng: -122.8447 },
    { key: 'surrey central', label: 'Surrey Central Station, Surrey', lat: 49.1895, lng: -122.8479 },
    { key: 'guildford', label: 'Guildford Town Centre, Surrey', lat: 49.1895, lng: -122.8012 },
    { key: 'lougheed', label: 'Lougheed Town Centre Station', lat: 49.2485, lng: -122.8970 },
    { key: 'brentwood', label: 'Brentwood Town Centre Station, Burnaby', lat: 49.2664, lng: -123.0016 },
    { key: 'edmonds', label: 'Edmonds Station, Burnaby', lat: 49.2121, lng: -122.9592 },
    { key: 'richmond brighouse', label: 'Richmond–Brighouse Station', lat: 49.1682, lng: -123.1364 },
    { key: 'brighouse', label: 'Richmond–Brighouse Station', lat: 49.1682, lng: -123.1364 },
    { key: 'oakridge', label: 'Oakridge–41st Ave Station, Vancouver', lat: 49.2335, lng: -123.1166 },
    { key: 'lonsdale quay', label: 'Lonsdale Quay SeaBus, North Vancouver', lat: 49.3106, lng: -123.0837 },
    { key: 'waterfront', label: 'Waterfront Station, Downtown Vancouver', lat: 49.2858, lng: -123.1118 },
    { key: 'commercial broadway', label: 'Commercial–Broadway Station, Vancouver', lat: 49.2625, lng: -123.0692 },
    { key: 'coquitlam central', label: 'Coquitlam Central Station', lat: 49.2739, lng: -122.8000 },
    { key: 'new westminster', label: 'New Westminster Station', lat: 49.2015, lng: -122.9127 },
    { key: 'main street', label: 'Main Street–Science World Station', lat: 49.2734, lng: -123.1003 },
    { key: 'yaletown', label: 'Yaletown–Roundhouse Station, Vancouver', lat: 49.2745, lng: -123.1219 },
    { key: 'willowbrook', label: 'Willowbrook Mall, Langley', lat: 49.1128, lng: -122.6716 },
    { key: 'joyce', label: 'Joyce–Collingwood Station, Vancouver', lat: 49.2383, lng: -123.0318 },
    { key: 'ladner', label: 'Ladner Exchange, Delta', lat: 49.0897, lng: -123.0825 }
  ];

  const TRACKER_STATUSES = ['Saved', 'Applied', 'Interview', 'Follow Up'];

  const VERIFICATION_META = {
    confirmed: {
      label: 'Confirmed with store manager',
      shortLabel: 'Manager Confirmed',
      rank: 3,
      className: 'trust-confirmed',
      description: 'Minimum hiring age and teen shift policy were confirmed directly with a local manager.'
    },
    official: {
      label: 'Official career posting',
      shortLabel: 'Official Posting',
      rank: 2,
      className: 'trust-official',
      description: 'Sourced directly from the employer’s official Canadian hiring portal.'
    },
    community: {
      label: 'Community-reported',
      shortLabel: 'Community Reported',
      rank: 1,
      className: 'trust-community',
      description: 'Reported by a Metro Vancouver teen or parent—double-check current store openings when applying.'
    }
  };

  const TRANSIT_MATCHERS = {
    malls: {
      label: 'Malls',
      pattern: /\b(metrotown|guildford|lougheed|brentwood|coquitlam town centre|willowbrook|mall|richmond[–-]brighouse)\b/i
    },
    downtown: {
      label: 'Downtown',
      pattern: /\b(downtown|yaletown|false creek|library square|waterfront|lonsdale quay|south granville)\b/i
    },
    'parks-rec': {
      label: 'Parks & Rec',
      pattern: /\b(parks|rec|recreation|camp|lifeguard|soccer|fields|pne|playland|gardens)\b/i
    },
    'town-centres': {
      label: 'Town Centres',
      pattern: /\b(town centre|city centre|metrotown|uptown new west|brentwood|lougheed|guildford|lower lonsdale)\b/i
    }
  };

  const METRO_VAN_CENTER = [49.246, -122.99];
  const METRO_VAN_ZOOM = 11;

  // Coordinates mapped client-side so data/jobs.json remains untouched
  const JOB_COORDS = {
    'mcd-metrotown-crew': [49.2256, -123.0036],
    'cineplex-guildford-cast': [49.1895, -122.8012],
    'bby-rec-camp-leader': [49.2121, -122.9592],
    'timhortons-kinggeorge-team': [49.1828, -122.8447],
    'saveon-lougheed-clerk': [49.2485, -122.8970],
    'vancouver-soccer-ref': [49.2335, -123.1166],
    'whitespot-richmond-busser': [49.1682, -123.1364],
    'londondrugs-brentwood-merch': [49.2664, -123.0016],
    'starbucks-lonsdale-barista': [49.3106, -123.0837],
    'nvrc-delbrook-lifeguard': [49.3422, -123.0744],
    'pne-hastings-games': [49.2819, -123.0398],
    'purdys-coquitlam-sales': [49.2804, -122.7945],
    'vpl-central-page': [49.2797, -123.1156],
    'dq-newwest-chill': [49.2124, -122.9225],
    'indigo-kits-bookseller': [49.2634, -123.1384],
    'scienceworld-explainer': [49.2734, -123.1038],
    'sportchek-langley-advisor': [49.1128, -122.6716],
    'ikea-coquitlam-warehouse': [49.2345, -122.8510],
    'earls-commercial-server': [49.2745, -123.1219],
    'delta-parks-gardens': [49.0897, -123.0825]
  };

  const CITY_COORDS = {
    Vancouver: [49.2606, -123.1140],
    Burnaby: [49.2488, -122.9805],
    Surrey: [49.1890, -122.8490],
    Richmond: [49.1666, -123.1336],
    Coquitlam: [49.2838, -122.7932],
    'North Vancouver': [49.3200, -123.0724],
    'New Westminster': [49.2057, -122.9110],
    Langley: [49.1044, -122.6604],
    Delta: [49.0847, -123.0586]
  };

  const mapState = {
    map: null,
    tileLayer: null,
    markerLayer: null,
    homeLayer: null,
    markersByJobId: {},
    currentJobs: [],
    selectedJobId: null,
    tilesLoaded: 0,
    tileErrorCount: 0,
    lastTileError: ''
  };

  // Application State
  const state = {
    jobs: [],
    view: 'browse', // 'browse' | 'tracker'
    filters: {
      age: 'all', // 'all' | '14' | '15' | '16' | '17' | '18'
      search: '',
      city: 'all',
      transit: 'all',
      category: 'all',
      trust: 'all',
      sort: 'freshest'
    },
    commute: loadCommute(),
    trackerStatusFilter: 'all',
    tracker: loadTracker(),
    activePrepJobId: null,
    lastFocusedElement: null
  };

  const SNAKE_GRID = 20;
  const SNAKE_STEP_MS = 125;

  const SNAKE_VECTORS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const snakeState = {
    body: [],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 14, y: 10 },
    score: 0,
    best: loadSnakeBest(),
    running: false,
    started: false,
    gameOver: false,
    rafId: null,
    lastFrameTs: 0,
    accumulator: 0
  };

  // Cached DOM references
  const dom = {};
  var initialized = false;

  function on(el, event, handler) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener(event, handler);
    }
  }

  function startApp() {
    if (initialized) return;
    initialized = true;
    init();
  }

  function init() {
    cacheDom();
    try { syncThemeButton(); } catch (e) { /* safe fallback */ }
    try { syncCommuteControls(); } catch (e) { /* safe fallback */ }
    try { bindEvents(); } catch (e) { /* safe fallback */ }
    try { updateTrackerBadge(); } catch (e) { /* safe fallback */ }
    try { initSnake(); } catch (e) { /* safe fallback */ }
    initMap();
    loadJobs();
  }

  function cacheDom() {
    dom.brandHome = document.getElementById('brand-home');
    dom.tabBrowse = document.getElementById('tab-browse');
    dom.tabTracker = document.getElementById('tab-tracker');
    dom.tabSnake = document.getElementById('tab-snake');
    dom.trackerCount = document.getElementById('tracker-count');
    dom.themeToggle = document.getElementById('theme-toggle');

    dom.browseView = document.getElementById('browse-view');
    dom.trackerView = document.getElementById('tracker-view');
    dom.snakeView = document.getElementById('snake-view');

    dom.agePills = Array.from(document.querySelectorAll('.age-pill'));
    dom.resultsCount = document.getElementById('results-count');
    dom.mobileFilterToggle = document.getElementById('mobile-filter-toggle');
    dom.mobileFilterDot = document.getElementById('mobile-filter-dot');
    dom.filtersPanel = document.getElementById('filters-panel');

    dom.searchInput = document.getElementById('search-input');
    dom.citySelect = document.getElementById('city-select');
    dom.categorySelect = document.getElementById('category-select');
    dom.trustSelect = document.getElementById('trust-select');
    dom.sortSelect = document.getElementById('sort-select');
    dom.transitChips = Array.from(document.querySelectorAll('.transit-chip[data-transit]'));
    dom.commuteTimeChips = Array.from(document.querySelectorAll('.commute-time-chip[data-commute-max]'));

    dom.activeFiltersBar = document.getElementById('active-filters-bar');
    dom.activeFiltersList = document.getElementById('active-filters-list');
    dom.clearFiltersInline = document.getElementById('clear-filters-inline');

    dom.commuteForm = document.getElementById('commute-form');
    dom.commuteInput = document.getElementById('commute-input');
    dom.commuteSubmitBtn = document.getElementById('commute-submit-btn');
    dom.commuteMaxSelect = document.getElementById('commute-max-select');
    dom.commuteClearBtn = document.getElementById('commute-clear-btn');
    dom.commuteStatus = document.getElementById('commute-status');

    dom.jobsGrid = document.getElementById('jobs-grid');
    dom.emptyState = document.getElementById('empty-state');
    dom.emptyStateHint = document.getElementById('empty-state-hint');
    dom.resetFiltersBtn = document.getElementById('reset-filters-btn');
    dom.errorState = document.getElementById('error-state');
    dom.retryLoadBtn = document.getElementById('retry-load-btn');

    dom.mapPane = document.getElementById('map-pane');
    dom.jobsMap = document.getElementById('jobs-map');
    dom.mapPinCount = document.getElementById('map-pin-count');
    dom.mapFitHomeBtn = document.getElementById('map-fit-home-btn');
    dom.mapResetBtn = document.getElementById('map-reset-btn');
    dom.mapFallback = document.getElementById('map-fallback');
    dom.mapFallbackError = document.getElementById('map-fallback-error');
    dom.mapRetryBtn = document.getElementById('map-retry-btn');

    dom.backToBrowseBtn = document.getElementById('back-to-browse-btn');
    dom.trackerStatusPills = Array.from(document.querySelectorAll('.status-filter-pill'));
    dom.trackerList = document.getElementById('tracker-list');
    dom.trackerEmpty = document.getElementById('tracker-empty');
    dom.trackerEmptyTitle = document.getElementById('tracker-empty-title');
    dom.trackerEmptyText = document.getElementById('tracker-empty-text');
    dom.trackerBrowseBtn = document.getElementById('tracker-browse-btn');

    dom.prepModal = document.getElementById('prep-modal');
    dom.prepBadges = document.getElementById('prep-badges');
    dom.prepTitle = document.getElementById('prep-modal-title');
    dom.prepEmployer = document.getElementById('prep-modal-employer');
    dom.prepBody = document.getElementById('prep-modal-body');
    dom.prepFooter = document.getElementById('prep-modal-footer');

    dom.rulesDrawer = document.getElementById('rules-drawer');
    dom.toast = document.getElementById('toast');

    dom.snakeBackBtn = document.getElementById('snake-back-btn');
    dom.snakeScore = document.getElementById('snake-score');
    dom.snakeBest = document.getElementById('snake-best');
    dom.snakePauseBtn = document.getElementById('snake-pause-btn');
    dom.snakeRestartBtn = document.getElementById('snake-restart-btn');
    dom.snakeCanvas = document.getElementById('snake-canvas');
    dom.snakeStatus = document.getElementById('snake-status');
    dom.snakeDpadBtns = Array.from(document.querySelectorAll('.dpad-btn[data-snake-dir]'));
  }

  function bindEvents() {
    // View switching
    on(dom.tabBrowse, 'click', function () {
      switchView('browse');
    });
    on(dom.tabTracker, 'click', function () {
      switchView('tracker');
    });
    on(dom.tabSnake, 'click', function () {
      switchView('snake');
    });
    on(dom.brandHome, 'click', function (e) {
      e.preventDefault();
      switchView('browse');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    on(dom.backToBrowseBtn, 'click', function () {
      switchView('browse');
    });
    on(dom.trackerBrowseBtn, 'click', function () {
      switchView('browse');
    });
    on(dom.snakeBackBtn, 'click', function () {
      switchView('browse');
    });

    // Snake controls
    on(dom.snakePauseBtn, 'click', function () {
      if (dom.snakePauseBtn && typeof dom.snakePauseBtn.blur === 'function') dom.snakePauseBtn.blur();
      toggleSnakePause();
    });
    on(dom.snakeRestartBtn, 'click', function () {
      if (dom.snakeRestartBtn && typeof dom.snakeRestartBtn.blur === 'function') dom.snakeRestartBtn.blur();
      resetSnake(true);
    });
    (dom.snakeDpadBtns || []).forEach(function (btn) {
      on(btn, 'click', function () {
        handleSnakeDirectionInput(btn.getAttribute('data-snake-dir'));
      });
    });
    on(document, 'visibilitychange', function () {
      if (document.hidden && snakeState.running) {
        pauseSnake('Paused while tab is inactive.');
      }
    });

    // Theme toggle
    on(dom.themeToggle, 'click', toggleTheme);

    // BC Youth Work Rules Drawer triggers (delegated so dynamic buttons inside Prep Modal also work)
    on(document, 'click', function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest('.rules-trigger') : null;
      if (trigger) {
        openOverlay('rules-drawer', trigger);
        return;
      }

      var closeTarget = e.target && e.target.closest ? e.target.closest('[data-close-overlay]') : null;
      if (closeTarget) {
        closeOverlay(closeTarget.getAttribute('data-close-overlay'));
      }
    });

    // Escape key closes open modal/drawer; guarded Snake steering when in Snake view
    on(document, 'keydown', function (e) {
      if (e.key === 'Escape') {
        if (dom.rulesDrawer && !dom.rulesDrawer.hidden) {
          closeOverlay('rules-drawer');
          return;
        } else if (dom.prepModal && !dom.prepModal.hidden) {
          closeOverlay('prep-modal');
          return;
        }
      }

      handleSnakeKeydown(e);
    });

    // Age Selector pills
    (dom.agePills || []).forEach(function (btn) {
      on(btn, 'click', function () {
        state.filters.age = btn.getAttribute('data-age');
        syncAgePills();
        renderBrowse();
      });
    });

    // Mobile filter panel toggle
    on(dom.mobileFilterToggle, 'click', function () {
      if (!dom.filtersPanel) return;
      var isOpen = dom.filtersPanel.classList.toggle('is-open');
      dom.mobileFilterToggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Filter inputs
    on(dom.searchInput, 'input', function () {
      state.filters.search = dom.searchInput.value.trim();
      renderBrowse();
    });

    on(dom.citySelect, 'change', function () {
      state.filters.city = dom.citySelect.value;
      renderBrowse();
    });

    (dom.transitChips || []).forEach(function (chip) {
      on(chip, 'click', function () {
        state.filters.transit = chip.getAttribute('data-transit');
        syncTransitControls();
        renderBrowse();
      });
    });

    (dom.commuteTimeChips || []).forEach(function (chip) {
      on(chip, 'click', function () {
        setCommuteMaxMinutes(chip.getAttribute('data-commute-max'));
      });
    });

    on(dom.categorySelect, 'change', function () {
      state.filters.category = dom.categorySelect.value;
      renderBrowse();
    });

    on(dom.trustSelect, 'change', function () {
      state.filters.trust = dom.trustSelect.value;
      renderBrowse();
    });

    on(dom.sortSelect, 'change', function () {
      state.filters.sort = dom.sortSelect.value;
      renderBrowse();
    });

    // Reset filters
    on(dom.clearFiltersInline, 'click', resetAllFilters);
    on(dom.resetFiltersBtn, 'click', resetAllFilters);
    on(dom.retryLoadBtn, 'click', loadJobs);

    // Optional My Commute address filter
    on(dom.commuteForm, 'submit', function (e) {
      e.preventDefault();
      handleCommuteSubmit();
    });

    on(dom.commuteMaxSelect, 'change', function () {
      setCommuteMaxMinutes(dom.commuteMaxSelect.value);
    });

    on(dom.commuteClearBtn, 'click', function () {
      clearCommute(true);
    });

    // Active filter chip removal
    on(dom.activeFiltersList, 'click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-clear-filter]') : null;
      if (!btn) return;
      var key = btn.getAttribute('data-clear-filter');
      if (key === 'age') state.filters.age = 'all';
      if (key === 'search') state.filters.search = '';
      if (key === 'city') state.filters.city = 'all';
      if (key === 'transit') state.filters.transit = 'all';
      if (key === 'category') state.filters.category = 'all';
      if (key === 'trust') state.filters.trust = 'all';
      if (key === 'commute') {
        state.commute.maxMinutes = 'all';
        persistCommute();
        syncCommuteControls();
      }
      syncAllFilterControls();
      renderBrowse();
    });

    // Job grid delegated actions (Quick Prep & Bookmark)
    on(dom.jobsGrid, 'click', function (e) {
      var bookmarkBtn = e.target && e.target.closest ? e.target.closest('[data-toggle-save]') : null;
      if (bookmarkBtn) {
        var saveJobId = bookmarkBtn.getAttribute('data-toggle-save');
        toggleSaveJob(saveJobId);
        return;
      }

      var prepBtn = e.target && e.target.closest ? e.target.closest('[data-open-prep]') : null;
      if (prepBtn) {
        var prepJobId = prepBtn.getAttribute('data-open-prep');
        openPrepModal(prepJobId, prepBtn);
      }
    });

    // Job card hover / focus syncs with map pins
    on(dom.jobsGrid, 'mouseover', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.job-card') : null;
      if (card) {
        highlightMapJob(card.getAttribute('data-job-id'));
      }
    });

    on(dom.jobsGrid, 'mouseout', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.job-card') : null;
      if (card && !card.contains(e.relatedTarget)) {
        highlightMapJob(null);
      }
    });

    on(dom.jobsGrid, 'focusin', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.job-card') : null;
      if (card) {
        highlightMapJob(card.getAttribute('data-job-id'));
      }
    });

    on(dom.jobsGrid, 'focusout', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.job-card') : null;
      if (card && !card.contains(e.relatedTarget)) {
        highlightMapJob(null);
      }
    });

    // Map controls & popup delegated Quick Prep button
    on(dom.mapFitHomeBtn, 'click', function () {
      fitMapToHomeAndJobs(true);
    });

    on(dom.mapResetBtn, 'click', function () {
      fitMapToVisibleJobs(true);
    });

    on(dom.mapRetryBtn, 'click', function () {
      retryMapInit();
    });

    on(dom.jobsMap, 'click', function (e) {
      var prepBtn = e.target && e.target.closest ? e.target.closest('[data-open-prep]') : null;
      if (prepBtn) {
        openPrepModal(prepBtn.getAttribute('data-open-prep'), prepBtn);
      }
    });

    // Tracker status filter pills
    (dom.trackerStatusPills || []).forEach(function (pill) {
      on(pill, 'click', function () {
        state.trackerStatusFilter = pill.getAttribute('data-status-filter');
        dom.trackerStatusPills.forEach(function (p) {
          var active = p === pill;
          p.classList.toggle('is-active', active);
          p.setAttribute('aria-pressed', String(active));
        });
        renderTracker();
      });
    });

    // Tracker list delegated clicks & notes input
    on(dom.trackerList, 'click', function (e) {
      var stageBtn = e.target && e.target.closest ? e.target.closest('[data-set-status]') : null;
      if (stageBtn) {
        var jobId = stageBtn.getAttribute('data-job-id');
        var newStatus = stageBtn.getAttribute('data-set-status');
        updateTrackedStatus(jobId, newStatus);
        return;
      }

      var removeBtn = e.target && e.target.closest ? e.target.closest('[data-remove-tracked]') : null;
      if (removeBtn) {
        removeTrackedJob(removeBtn.getAttribute('data-remove-tracked'));
        return;
      }

      var prepBtn = e.target && e.target.closest ? e.target.closest('[data-open-prep]') : null;
      if (prepBtn) {
        openPrepModal(prepBtn.getAttribute('data-open-prep'), prepBtn);
      }
    });

    on(dom.trackerList, 'input', function (e) {
      var textarea = e.target && e.target.closest ? e.target.closest('[data-notes-job]') : null;
      if (!textarea) return;
      var jobId = textarea.getAttribute('data-notes-job');
      updateTrackedNotes(jobId, textarea.value);
      var hint = dom.trackerList.querySelector('[data-notes-saved="' + cssEscape(jobId) + '"]');
      if (hint) {
        hint.textContent = 'Saved locally';
      }
    });

    // Prep modal delegated tracker controls
    on(dom.prepModal, 'click', function (e) {
      var saveBtn = e.target && e.target.closest ? e.target.closest('[data-prep-toggle-save]') : null;
      if (saveBtn) {
        var jobId = saveBtn.getAttribute('data-prep-toggle-save');
        toggleSaveJob(jobId);
        renderPrepModalContent(jobId);
        return;
      }

      var stageBtn = e.target && e.target.closest ? e.target.closest('[data-prep-status]') : null;
      if (stageBtn) {
        var sJobId = stageBtn.getAttribute('data-job-id');
        var nextStatus = stageBtn.getAttribute('data-prep-status');
        updateTrackedStatus(sJobId, nextStatus);
        renderPrepModalContent(sJobId);
      }
    });

    on(dom.prepModal, 'input', function (e) {
      var textarea = e.target && e.target.closest ? e.target.closest('[data-prep-notes-job]') : null;
      if (!textarea) return;
      var jobId = textarea.getAttribute('data-prep-notes-job');
      updateTrackedNotes(jobId, textarea.value);
      var hint = dom.prepModal.querySelector('[data-prep-notes-saved]');
      if (hint) {
        hint.textContent = 'Saved locally';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Data Loading & Population
     ------------------------------------------------------------------------ */

  async function loadJobs() {
    if (dom.errorState) dom.errorState.hidden = true;
    if (dom.resultsCount) dom.resultsCount.textContent = 'Loading jobs...';

    try {
      var response = await fetch('data/jobs.json', { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      var data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Invalid jobs payload');
      }

      state.jobs = data;
      populateDropdowns(data);

      // Re-initialize Leaflet if needed so pins render on the OpenStreetMap layer after jobs load
      if (!mapState.map && dom.jobsMap && typeof window.L !== 'undefined') {
        initMap();
      }

      renderBrowse();
      if (mapState.map) {
        mapState.map.invalidateSize();
        syncMapToJobs(getFilteredJobs(), true);
      }
      updateTrackerBadge();
      if (state.view === 'tracker') {
        renderTracker();
      }
    } catch (err) {
      if (dom.jobsGrid) dom.jobsGrid.innerHTML = '';
      if (dom.emptyState) dom.emptyState.hidden = true;
      if (dom.errorState) dom.errorState.hidden = false;
      if (dom.resultsCount) dom.resultsCount.textContent = '0 jobs loaded';
    }
  }

  function populateDropdowns(jobs) {
    var cities = Array.from(new Set(jobs.map(function (j) { return j.city; }))).sort();
    var categories = Array.from(new Set(jobs.map(function (j) { return j.category; }))).sort();

    if (dom.citySelect) {
      dom.citySelect.innerHTML = '<option value="all">All Metro Vancouver</option>' +
        cities.map(function (city) {
          return '<option value="' + escapeHtml(city) + '">' + escapeHtml(city) + '</option>';
        }).join('');
    }

    if (dom.categorySelect) {
      dom.categorySelect.innerHTML = '<option value="all">All Categories</option>' +
        categories.map(function (cat) {
          return '<option value="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</option>';
        }).join('');
    }
  }

  /* ------------------------------------------------------------------------
     Freshness, Verification & Transit Helpers
     ------------------------------------------------------------------------ */

  function getDaysSince(isoDate) {
    if (!isoDate) return 999;
    var parts = String(isoDate).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return 999;
    var checked = new Date(parts[0], parts[1] - 1, parts[2]);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var diffMs = today.getTime() - checked.getTime();
    return Math.max(0, Math.floor(diffMs / 86400000));
  }

  function getFreshnessInfo(isoDate) {
    var days = getDaysSince(isoDate);
    var formatted = formatDate(isoDate);

    if (days < 7) {
      return {
        tier: 'new',
        days: days,
        label: 'Checked < 7 days ago',
        className: 'freshness-new',
        title: 'Last verified ' + formatted
      };
    }
    if (days <= 30) {
      return {
        tier: 'month',
        days: days,
        label: 'Checked this month',
        className: 'freshness-month',
        title: 'Last verified ' + formatted
      };
    }
    return {
      tier: 'stale',
      days: days,
      label: 'Needs re-check',
      className: 'freshness-stale',
      title: 'Last verified ' + formatted + ' (' + days + ' days ago)'
    };
  }

  function formatDate(isoDate) {
    if (!isoDate) return 'Unknown date';
    var parts = String(isoDate).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getVerificationInfo(type) {
    return VERIFICATION_META[type] || VERIFICATION_META.community;
  }

  function matchesTransit(job, area) {
    if (area === 'all') return true;
    if (Array.isArray(job.areaTags)) {
      return job.areaTags.indexOf(area) !== -1;
    }
    var matcher = TRANSIT_MATCHERS[area];
    if (!matcher) return true;
    var haystack = [job.transitNote, job.neighborhood, job.city, job.category, job.employer].join(' ');
    return matcher.pattern.test(haystack);
  }

  function extractBasePay(payRange) {
    var match = String(payRange || '').match(/\$(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : 0;
  }

  function formatAgeBadge(minAge) {
    return minAge >= 18 ? '18+' : minAge + '+';
  }

  function getAgeBadgeClass(minAge) {
    if (minAge <= 14) return 'age-badge-14';
    if (minAge === 15) return 'age-badge-15';
    if (minAge === 16) return 'age-badge-16';
    if (minAge === 17) return 'age-badge-17';
    return 'age-badge-18';
  }

  function getStatusClass(status) {
    return 'status-' + String(status || 'Saved').replace(/\s+/g, '');
  }

  /* ------------------------------------------------------------------------
     Filtering, Sorting & Rendering Browse View
     ------------------------------------------------------------------------ */

  function getFilteredJobs() {
    var f = state.filters;
    var query = f.search.toLowerCase();

    var filtered = state.jobs.filter(function (job) {
      // Age eligibility: selecting age 15 shows all jobs hiring 15-year-olds (minAge <= 15)
      if (f.age !== 'all') {
        var selectedAge = parseInt(f.age, 10);
        if (job.minAge > selectedAge) return false;
      }

      if (f.city !== 'all' && job.city !== f.city) return false;
      if (f.category !== 'all' && job.category !== f.category) return false;
      if (!matchesTransit(job, f.transit)) return false;

      if (f.trust === 'confirmed' && job.verificationType !== 'confirmed') return false;
      if (f.trust === 'high' && job.verificationType === 'community') return false;
      if (f.trust === 'fresh' && getDaysSince(job.lastChecked) >= 7) return false;

      if (hasHomeOrigin() && state.commute.maxMinutes !== 'all') {
        var maxMins = parseInt(state.commute.maxMinutes, 10);
        var estimate = getJobCommuteEstimate(job);
        if (estimate && estimate.minutes > maxMins) return false;
      }

      if (query) {
        var searchable = [
          job.title,
          job.employer,
          job.city,
          job.neighborhood,
          job.transitNote,
          job.category,
          job.shifts,
          job.payRange
        ].join(' ').toLowerCase();
        if (searchable.indexOf(query) === -1) return false;
      }

      return true;
    });

    // Sort
    filtered.sort(function (a, b) {
      if (f.sort === 'trust') {
        var rankDiff = getVerificationInfo(b.verificationType).rank - getVerificationInfo(a.verificationType).rank;
        if (rankDiff !== 0) return rankDiff;
        return getDaysSince(a.lastChecked) - getDaysSince(b.lastChecked);
      }
      if (f.sort === 'age-asc') {
        if (a.minAge !== b.minAge) return a.minAge - b.minAge;
        return getDaysSince(a.lastChecked) - getDaysSince(b.lastChecked);
      }
      if (f.sort === 'pay-desc') {
        var payDiff = extractBasePay(b.payRange) - extractBasePay(a.payRange);
        if (payDiff !== 0) return payDiff;
        return getDaysSince(a.lastChecked) - getDaysSince(b.lastChecked);
      }
      // Default: freshest first, then highest confidence
      var daysDiff = getDaysSince(a.lastChecked) - getDaysSince(b.lastChecked);
      if (daysDiff !== 0) return daysDiff;
      return getVerificationInfo(b.verificationType).rank - getVerificationInfo(a.verificationType).rank;
    });

    return filtered;
  }

  function renderBrowse() {
    var jobs = getFilteredJobs();
    updateResultsCounter(jobs);
    renderActiveFilters();

    if (jobs.length === 0) {
      dom.jobsGrid.innerHTML = '';
      dom.emptyState.hidden = false;
      updateEmptyStateHint();
      syncMapToJobs([], true);
      return;
    }

    dom.emptyState.hidden = true;
    dom.jobsGrid.innerHTML = jobs.map(renderJobCard).join('');
    if (mapState.selectedJobId) {
      applySelectedCardHighlight(mapState.selectedJobId);
    }
    syncMapToJobs(jobs, true);
  }

  function updateResultsCounter(jobs) {
    var count = jobs.length;
    var noun = count === 1 ? 'job' : 'jobs';
    var age = state.filters.age;

    if (age === 'all') {
      dom.resultsCount.textContent = count + ' ' + noun + ' (all ages)';
      return;
    }
    if (age === '18') {
      var exclusiveCount = jobs.filter(function (j) { return j.minAge >= 18; }).length;
      dom.resultsCount.textContent = exclusiveCount > 0
        ? count + ' ' + noun + ' for 18+ (' + exclusiveCount + ' 18+ only)'
        : count + ' ' + noun + ' for 18+';
      return;
    }
    dom.resultsCount.textContent = count + ' ' + noun + ' for ' + age + '-year-olds';
  }

  function renderActiveFilters() {
    var f = state.filters;
    var chips = [];

    if (f.age !== 'all') {
      chips.push({ key: 'age', label: 'Age: ' + (f.age === '18' ? '18+' : f.age) });
    }
    if (f.search) {
      chips.push({ key: 'search', label: 'Search: "' + f.search + '"' });
    }
    if (f.city !== 'all') {
      chips.push({ key: 'city', label: 'City: ' + f.city });
    }
    if (f.transit !== 'all') {
      var tLabel = TRANSIT_MATCHERS[f.transit] ? TRANSIT_MATCHERS[f.transit].label : f.transit;
      chips.push({ key: 'transit', label: 'Area: ' + tLabel });
    }
    if (f.category !== 'all') {
      chips.push({ key: 'category', label: 'Category: ' + f.category });
    }
    if (f.trust !== 'all') {
      var trustLabels = {
        confirmed: 'Manager Confirmed Only',
        high: 'Confirmed + Official',
        fresh: 'Checked < 7 Days'
      };
      chips.push({ key: 'trust', label: trustLabels[f.trust] || f.trust });
    }
    if (hasHomeOrigin() && state.commute.maxMinutes !== 'all') {
      chips.push({ key: 'commute', label: 'Commute: \u2264 ' + state.commute.maxMinutes + 'm' });
    }

    // Indicator dot on mobile Filters button when non-age filters are active
    var hasSecondary = chips.some(function (c) { return c.key !== 'age'; });
    dom.mobileFilterDot.hidden = !hasSecondary;

    if (chips.length === 0) {
      dom.activeFiltersBar.hidden = true;
      dom.activeFiltersList.innerHTML = '';
      return;
    }

    dom.activeFiltersBar.hidden = false;
    dom.activeFiltersList.innerHTML = chips.map(function (chip) {
      return (
        '<span class="active-chip">' +
          escapeHtml(chip.label) +
          '<button type="button" data-clear-filter="' + escapeHtml(chip.key) + '" aria-label="Remove ' + escapeHtml(chip.label) + '">&times;</button>' +
        '</span>'
      );
    }).join('');
  }

  function updateEmptyStateHint() {
    var parts = [];
    if (state.filters.age !== 'all') {
      parts.push('age ' + (state.filters.age === '18' ? '18+' : state.filters.age));
    }
    if (state.filters.city !== 'all') {
      parts.push(state.filters.city);
    }
    if (state.filters.transit !== 'all' && TRANSIT_MATCHERS[state.filters.transit]) {
      parts.push(TRANSIT_MATCHERS[state.filters.transit].label);
    }
    if (state.filters.search) {
      parts.push('"' + state.filters.search + '"');
    }
    if (hasHomeOrigin() && state.commute.maxMinutes !== 'all') {
      parts.push('\u2264 ' + state.commute.maxMinutes + 'm est. commute');
    }

    if (parts.length > 0) {
      dom.emptyStateHint.textContent =
        'No current listings match ' + parts.join(' + ') + '. Reset filters to explore all nearby Metro Vancouver teen jobs.';
    } else {
      dom.emptyStateHint.textContent =
        'Try broadening your transit corridor or resetting filters to see all eligible teen roles.';
    }
  }

  function renderJobCard(job) {
    var fresh = getFreshnessInfo(job.lastChecked);
    var trust = getVerificationInfo(job.verificationType);
    var tracked = state.tracker[job.id];
    var isSaved = Boolean(tracked);
    var safeUrl = sanitizeUrl(job.applyUrl);
    var commuteEst = getJobCommuteEstimate(job);
    var routeUrl = buildTransitRouteUrl(job);

    return (
      '<article class="job-card" data-job-id="' + escapeHtml(job.id) + '">' +
        '<div class="card-top">' +
          '<div class="card-top-badges">' +
            '<span class="age-badge ' + getAgeBadgeClass(job.minAge) + '">Hires ' + escapeHtml(formatAgeBadge(job.minAge)) + '</span>' +
            '<span class="freshness-pill ' + fresh.className + '" title="' + escapeHtml(fresh.title) + '">' +
              escapeHtml(fresh.label) +
            '</span>' +
          '</div>' +
          '<button type="button" class="bookmark-btn' + (isSaved ? ' is-saved' : '') + '" ' +
            'data-toggle-save="' + escapeHtml(job.id) + '" ' +
            'aria-pressed="' + String(isSaved) + '" ' +
            'aria-label="' + (isSaved ? 'Remove ' : 'Save ') + escapeHtml(job.title) + ' in tracker" ' +
            'title="' + (isSaved ? 'Saved in My Tracker' : 'Save to My Tracker') + '">' +
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>' +
            '</svg>' +
          '</button>' +
        '</div>' +

        '<div class="card-title-group">' +
          '<h3 class="card-title">' +
            '<button type="button" class="card-title-btn" data-open-prep="' + escapeHtml(job.id) + '">' +
              escapeHtml(job.title) +
            '</button>' +
          '</h3>' +
          '<div class="card-employer-row">' +
            '<span>' + escapeHtml(job.employer) + '</span>' +
            '<span class="card-category">' + escapeHtml(job.category) + '</span>' +
          '</div>' +
        '</div>' +

        '<div class="transit-box">' +
          '<div class="transit-location">' + escapeHtml(job.neighborhood) + ' \u2022 ' + escapeHtml(job.city) + '</div>' +
          '<div class="transit-note">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<rect x="4" y="3" width="16" height="14" rx="3"></rect>' +
              '<path d="M4 11h16"></path>' +
              '<path d="m8 17-2 4"></path>' +
              '<path d="m16 17 2 4"></path>' +
            '</svg>' +
            '<span>' + escapeHtml(job.transitNote) + '</span>' +
          '</div>' +
          '<div class="commute-row">' +
            (commuteEst
              ? '<span class="commute-estimate">' + escapeHtml(commuteEst.label) + '</span>'
              : '<span></span>') +
            '<a href="' + escapeHtml(routeUrl) + '" target="_blank" rel="noopener noreferrer" class="transit-route-link">Transit route \u2197</a>' +
          '</div>' +
        '</div>' +

        '<div class="card-meta-list">' +
          '<div class="trust-row">' +
            '<span class="trust-badge ' + trust.className + '">' +
              renderTrustIcon(job.verificationType) +
              escapeHtml(trust.label) +
            '</span>' +
            (tracked
              ? '<span class="card-tracked-pill ' + getStatusClass(tracked.status) + '">' + escapeHtml(tracked.status) + '</span>'
              : '') +
          '</div>' +
          '<div class="card-pay">' + escapeHtml(job.payRange) + '</div>' +
          '<div class="card-shifts">' + escapeHtml(job.shifts) + '</div>' +
        '</div>' +

        '<div class="card-footer">' +
          '<button type="button" class="btn btn-subtle btn-sm" data-open-prep="' + escapeHtml(job.id) + '">' +
            'Quick Prep &amp; Tips' +
          '</button>' +
          '<a href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">' +
            'Apply ↗' +
          '</a>' +
        '</div>' +
      '</article>'
    );
  }

  function renderTrustIcon(type) {
    if (type === 'confirmed') {
      return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path><path d="m9 12 2 2 4-4"></path></svg>';
    }
    if (type === 'official') {
      return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="m9 15 2 2 4-4"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';
  }

  function resetAllFilters() {
    state.filters.age = 'all';
    state.filters.search = '';
    state.filters.city = 'all';
    state.filters.transit = 'all';
    state.filters.category = 'all';
    state.filters.trust = 'all';
    state.filters.sort = 'freshest';
    state.commute.maxMinutes = 'all';
    persistCommute();
    syncCommuteControls();
    syncAllFilterControls();
    renderBrowse();
    showToast('Filters reset');
  }

  function syncAllFilterControls() {
    syncAgePills();
    if (dom.searchInput) dom.searchInput.value = state.filters.search;
    if (dom.citySelect) dom.citySelect.value = state.filters.city;
    if (dom.categorySelect) dom.categorySelect.value = state.filters.category;
    if (dom.trustSelect) dom.trustSelect.value = state.filters.trust;
    if (dom.sortSelect) dom.sortSelect.value = state.filters.sort;
    syncTransitControls();
  }

  function syncAgePills() {
    (dom.agePills || []).forEach(function (pill) {
      var active = pill.getAttribute('data-age') === state.filters.age;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', String(active));
    });
  }

  function syncTransitControls() {
    (dom.transitChips || []).forEach(function (chip) {
      var active = chip.getAttribute('data-transit') === state.filters.transit;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
  }

  /* ------------------------------------------------------------------------
     Quick Prep Modal
     ------------------------------------------------------------------------ */

  function openPrepModal(jobId, triggerEl) {
    state.activePrepJobId = jobId;
    renderPrepModalContent(jobId);
    openOverlay('prep-modal', triggerEl);
  }

  function renderPrepModalContent(jobId) {
    var job = state.jobs.find(function (j) { return j.id === jobId; });
    if (!job) return;

    var fresh = getFreshnessInfo(job.lastChecked);
    var trust = getVerificationInfo(job.verificationType);
    var tracked = state.tracker[job.id];
    var isSaved = Boolean(tracked);
    var certs = Array.isArray(job.certsRequired) ? job.certsRequired : [String(job.certsRequired || 'None specified')];
    var tips = Array.isArray(job.prepTips) ? job.prepTips : [String(job.prepTips || '')];
    var safeUrl = sanitizeUrl(job.applyUrl);
    var commuteEst = getJobCommuteEstimate(job);
    var routeUrl = buildTransitRouteUrl(job);

    dom.prepBadges.innerHTML =
      '<span class="age-badge ' + getAgeBadgeClass(job.minAge) + '">Hires ' + escapeHtml(formatAgeBadge(job.minAge)) + '</span>' +
      '<span class="freshness-pill ' + fresh.className + '">' +
        escapeHtml(fresh.label) + ' · ' + escapeHtml(formatDate(job.lastChecked)) +
      '</span>' +
      '<span class="trust-badge ' + trust.className + '">' +
        renderTrustIcon(job.verificationType) +
        escapeHtml(trust.label) +
      '</span>';

    dom.prepTitle.textContent = job.title;
    dom.prepEmployer.textContent = job.employer + ' • ' + job.category;

    var youthBannerHtml = job.minAge <= 15
      ? '<div class="prep-rules-banner">' +
          '<span><strong>Hiring at ' + job.minAge + '+ in BC:</strong> Requires written parent/guardian consent on file (no government permit needed for light work).</span>' +
          '<button type="button" class="btn btn-outline btn-sm rules-trigger">Check BC Rules</button>' +
        '</div>'
      : '';

    var trackerControlsHtml =
      '<div class="prep-tracker-panel">' +
        '<div class="notes-header">' +
          '<span class="prep-label">Your Private Application Tracker</span>' +
          '<span class="notes-saved-hint" data-prep-notes-saved>' + (isSaved ? 'Saved on this device' : 'Not saved yet') + '</span>' +
        '</div>' +
        '<div class="tracker-stage-pills" role="group" aria-label="Application status">' +
          TRACKER_STATUSES.map(function (status) {
            var active = tracked && tracked.status === status;
            return (
              '<button type="button" class="stage-pill' + (active ? ' is-active' : '') + '" ' +
                'data-prep-status="' + escapeHtml(status) + '" ' +
                'data-job-id="' + escapeHtml(job.id) + '" ' +
                'aria-pressed="' + String(Boolean(active)) + '">' +
                escapeHtml(status) +
              '</button>'
            );
          }).join('') +
        '</div>' +
        '<textarea class="notes-textarea" data-prep-notes-job="' + escapeHtml(job.id) + '" ' +
          'placeholder="Jot down private notes (e.g., Dropped off resume on Tuesday, asked for manager Maya)...">' +
          escapeHtml(tracked ? tracked.notes : '') +
        '</textarea>' +
      '</div>';

    dom.prepBody.innerHTML =
      '<div class="transit-box">' +
        '<div class="transit-location">' + escapeHtml(job.neighborhood) + ', ' + escapeHtml(job.city) + '</div>' +
        '<div class="transit-note">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<rect x="4" y="3" width="16" height="14" rx="3"></rect>' +
            '<path d="M4 11h16"></path>' +
            '<path d="m8 17-2 4"></path>' +
            '<path d="m16 17 2 4"></path>' +
          '</svg>' +
          '<span>' + escapeHtml(job.transitNote) + '</span>' +
        '</div>' +
        '<div class="commute-row">' +
          (commuteEst
            ? '<span class="commute-estimate">' + escapeHtml(commuteEst.label) + '</span>'
            : '<span></span>') +
          '<a href="' + escapeHtml(routeUrl) + '" target="_blank" rel="noopener noreferrer" class="transit-route-link">Transit route \u2197</a>' +
        '</div>' +
      '</div>' +

      '<div class="prep-grid">' +
        '<div class="prep-box">' +
          '<span class="prep-label">Realistic Starting Pay</span>' +
          '<span class="prep-value">' + escapeHtml(job.payRange) + '</span>' +
          '<span class="prep-subnote">BC general minimum wage is <strong>$18.25/hr</strong> (no lower student or training wage).</span>' +
        '</div>' +
        '<div class="prep-box">' +
          '<span class="prep-label">Typical Teen Shift Hours</span>' +
          '<span class="prep-value">' + escapeHtml(job.shifts) + '</span>' +
          '<span class="prep-subnote">' + escapeHtml(trust.description) + '</span>' +
        '</div>' +
        '<div class="prep-box prep-box-full">' +
          '<span class="prep-label">Resume &amp; Certifications Checklist</span>' +
          '<ul class="prep-list">' +
            certs.map(function (item) {
              return '<li>' + escapeHtml(item) + '</li>';
            }).join('') +
          '</ul>' +
        '</div>' +
      '</div>' +

      '<div class="prep-tips-box">' +
        '<div class="prep-label">Quick Prep: How to Stand Out at ' + escapeHtml(job.employer) + '</div>' +
        '<ul class="prep-list">' +
          tips.map(function (tip) {
            return '<li>' + escapeHtml(tip) + '</li>';
          }).join('') +
        '</ul>' +
      '</div>' +

      youthBannerHtml +
      trackerControlsHtml;

    dom.prepFooter.innerHTML =
      '<button type="button" class="btn ' + (isSaved ? 'btn-outline' : 'btn-subtle') + '" data-prep-toggle-save="' + escapeHtml(job.id) + '">' +
        (isSaved ? '✓ Saved in My Tracker' : '+ Save to My Tracker') +
      '</button>' +
      '<a href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">' +
        'Apply on ' + escapeHtml(job.employer) + ' ↗' +
      '</a>';
  }

  /* ------------------------------------------------------------------------
     Zero-Account Application Tracker (localStorage)
     ------------------------------------------------------------------------ */

  function loadTracker() {
    try {
      var raw = localStorage.getItem(STORAGE_KEYS.tracker);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function persistTracker() {
    try {
      localStorage.setItem(STORAGE_KEYS.tracker, JSON.stringify(state.tracker));
    } catch (e) {
      // Ignore storage quota errors gracefully
    }
    updateTrackerBadge();
  }

  function toggleSaveJob(jobId) {
    if (state.tracker[jobId]) {
      delete state.tracker[jobId];
      persistTracker();
      showToast('Removed from My Tracker');
    } else {
      state.tracker[jobId] = {
        status: 'Saved',
        notes: '',
        updatedAt: new Date().toISOString()
      };
      persistTracker();
      showToast('Saved to My Tracker');
    }

    renderBrowse();
    if (state.view === 'tracker') {
      renderTracker();
    }
  }

  function updateTrackedStatus(jobId, status) {
    if (TRACKER_STATUSES.indexOf(status) === -1) return;
    var existing = state.tracker[jobId] || { status: 'Saved', notes: '' };
    state.tracker[jobId] = {
      status: status,
      notes: existing.notes || '',
      updatedAt: new Date().toISOString()
    };
    persistTracker();
    showToast('Status updated to ' + status);
    renderBrowse();
    if (state.view === 'tracker') {
      renderTracker();
    }
  }

  function updateTrackedNotes(jobId, notes) {
    var existing = state.tracker[jobId] || { status: 'Saved', notes: '' };
    state.tracker[jobId] = {
      status: existing.status || 'Saved',
      notes: notes,
      updatedAt: new Date().toISOString()
    };
    persistTracker();
  }

  function removeTrackedJob(jobId) {
    if (!state.tracker[jobId]) return;
    delete state.tracker[jobId];
    persistTracker();
    showToast('Removed from My Tracker');
    renderBrowse();
    renderTracker();
  }

  function getTrackedJobsList() {
    return Object.keys(state.tracker)
      .map(function (jobId) {
        var job = state.jobs.find(function (j) { return j.id === jobId; });
        if (!job) return null;
        return {
          job: job,
          entry: state.tracker[jobId]
        };
      })
      .filter(Boolean)
      .sort(function (a, b) {
        return String(b.entry.updatedAt || '').localeCompare(String(a.entry.updatedAt || ''));
      });
  }

  function updateTrackerBadge() {
    var validIds = state.jobs.length > 0
      ? Object.keys(state.tracker).filter(function (id) {
          return state.jobs.some(function (j) { return j.id === id; });
        })
      : Object.keys(state.tracker);

    var count = validIds.length;
    dom.trackerCount.textContent = String(count);
    dom.trackerCount.setAttribute('aria-label', count + ' saved jobs');
  }

  function renderTracker() {
    var allTracked = getTrackedJobsList();

    // Update status pill counts
    var counts = { all: allTracked.length, Saved: 0, Applied: 0, Interview: 0, 'Follow Up': 0 };
    allTracked.forEach(function (item) {
      if (counts[item.entry.status] !== undefined) {
        counts[item.entry.status] += 1;
      }
    });

    Object.keys(counts).forEach(function (key) {
      var el = document.getElementById('count-status-' + key);
      if (el) el.textContent = String(counts[key]);
    });

    var visible = state.trackerStatusFilter === 'all'
      ? allTracked
      : allTracked.filter(function (item) { return item.entry.status === state.trackerStatusFilter; });

    if (visible.length === 0) {
      dom.trackerList.innerHTML = '';
      dom.trackerEmpty.hidden = false;
      if (allTracked.length === 0) {
        dom.trackerEmptyTitle.textContent = 'Your application tracker is empty';
        dom.trackerEmptyText.textContent = 'Tap the bookmark icon on any job card to save it here, track statuses (Saved → Applied → Interview → Follow Up), and keep private notes.';
      } else {
        dom.trackerEmptyTitle.textContent = 'No jobs marked "' + state.trackerStatusFilter + '"';
        dom.trackerEmptyText.textContent = 'Switch status tabs above or update one of your saved roles as you progress.';
      }
      return;
    }

    dom.trackerEmpty.hidden = true;
    dom.trackerList.innerHTML = visible.map(function (item) {
      var job = item.job;
      var entry = item.entry;
      var fresh = getFreshnessInfo(job.lastChecked);
      var safeUrl = sanitizeUrl(job.applyUrl);

      return (
        '<article class="tracker-card">' +
          '<div class="tracker-job-info">' +
            '<div class="card-top-badges">' +
              '<span class="age-badge ' + getAgeBadgeClass(job.minAge) + '">Hires ' + escapeHtml(formatAgeBadge(job.minAge)) + '</span>' +
              '<span class="card-tracked-pill ' + getStatusClass(entry.status) + '">' + escapeHtml(entry.status) + '</span>' +
              '<span class="freshness-pill ' + fresh.className + '">' + escapeHtml(fresh.label) + '</span>' +
            '</div>' +
            '<div>' +
              '<h2 class="card-title">' +
                '<button type="button" class="card-title-btn" data-open-prep="' + escapeHtml(job.id) + '">' +
                  escapeHtml(job.title) +
                '</button>' +
              '</h2>' +
              '<div class="card-employer-row">' +
                '<span>' + escapeHtml(job.employer) + '</span>' +
                '<span class="card-category">' + escapeHtml(job.neighborhood) + ', ' + escapeHtml(job.city) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="transit-note">' +
              '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<rect x="4" y="3" width="16" height="14" rx="3"></rect>' +
                '<path d="M4 11h16"></path>' +
              '</svg>' +
              '<span>' + escapeHtml(job.transitNote) + '</span>' +
            '</div>' +
            '<div class="card-pay">' + escapeHtml(job.payRange) + '</div>' +
            '<div class="tracker-card-actions">' +
              '<button type="button" class="btn btn-subtle btn-sm" data-open-prep="' + escapeHtml(job.id) + '">Quick Prep</button>' +
              '<a href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Apply ↗</a>' +
              '<button type="button" class="btn btn-danger-ghost btn-sm" data-remove-tracked="' + escapeHtml(job.id) + '">Remove</button>' +
            '</div>' +
          '</div>' +

          '<div class="tracker-controls">' +
            '<div>' +
              '<div class="notes-header" style="margin-bottom: 6px;"><span>Application Stage</span></div>' +
              '<div class="tracker-stage-pills" role="group" aria-label="Set stage for ' + escapeHtml(job.title) + '">' +
                TRACKER_STATUSES.map(function (st) {
                  var active = entry.status === st;
                  return (
                    '<button type="button" class="stage-pill' + (active ? ' is-active' : '') + '" ' +
                      'data-set-status="' + escapeHtml(st) + '" ' +
                      'data-job-id="' + escapeHtml(job.id) + '" ' +
                      'aria-pressed="' + String(active) + '">' +
                      escapeHtml(st) +
                    '</button>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="notes-field">' +
              '<div class="notes-header">' +
                '<label for="notes-' + escapeHtml(job.id) + '">Private Notes</label>' +
                '<span class="notes-saved-hint" data-notes-saved="' + escapeHtml(job.id) + '">Auto-saved locally</span>' +
              '</div>' +
              '<textarea id="notes-' + escapeHtml(job.id) + '" class="notes-textarea" data-notes-job="' + escapeHtml(job.id) + '" ' +
                'placeholder="e.g., Dropped off resume on Tuesday, call back Friday at 3 pm...">' +
                escapeHtml(entry.notes || '') +
              '</textarea>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     View Switching, Theme & Overlays
     ------------------------------------------------------------------------ */

  function switchView(nextView) {
    var prevView = state.view;
    state.view = nextView;
    var isBrowse = nextView === 'browse';
    var isTracker = nextView === 'tracker';
    var isSnake = nextView === 'snake';

    if (prevView === 'snake' && !isSnake && snakeState.running) {
      pauseSnake('Paused — press Space or Resume to continue.');
    }

    if (dom.browseView) dom.browseView.hidden = !isBrowse;
    if (dom.trackerView) dom.trackerView.hidden = !isTracker;
    if (dom.snakeView) dom.snakeView.hidden = !isSnake;

    if (dom.tabBrowse) {
      dom.tabBrowse.classList.toggle('is-active', isBrowse);
      dom.tabBrowse.setAttribute('aria-pressed', String(isBrowse));
    }
    if (dom.tabTracker) {
      dom.tabTracker.classList.toggle('is-active', isTracker);
      dom.tabTracker.setAttribute('aria-pressed', String(isTracker));
    }
    if (dom.tabSnake) {
      dom.tabSnake.classList.toggle('is-active', isSnake);
      dom.tabSnake.setAttribute('aria-pressed', String(isSnake));
    }

    if (isTracker) {
      renderTracker();
    } else if (isSnake) {
      if (!snakeState.started || snakeState.body.length === 0 || snakeState.gameOver) {
        resetSnake(true);
      } else {
        drawSnakeBoard();
        if (!snakeState.running) {
          startSnakeLoop();
        }
      }
    } else {
      renderBrowse();
      if (mapState.map) {
        setTimeout(function () {
          if (mapState.map) {
            mapState.map.invalidateSize();
            renderMapMarkers(mapState.currentJobs);
          }
        }, 60);
      }
    }
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch (e) {
      // Ignore storage restrictions
    }
    syncThemeButton();
    if (state.view === 'snake') {
      drawSnakeBoard();
    }
  }

  function syncThemeButton() {
    if (!dom.themeToggle) return;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    dom.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    dom.themeToggle.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }

  function openOverlay(overlayId, triggerEl) {
    var overlay = document.getElementById(overlayId);
    if (!overlay) return;
    if (snakeState.running) {
      pauseSnake('Paused — press Space or Resume to continue.');
    }
    if (triggerEl) {
      state.lastFocusedElement = triggerEl;
    }
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';

    var focusTarget = overlay.querySelector('.modal-sheet, .drawer-panel');
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeOverlay(overlayId) {
    var overlay = document.getElementById(overlayId);
    if (!overlay) return;
    overlay.hidden = true;

    if (dom.prepModal.hidden && dom.rulesDrawer.hidden) {
      document.body.style.overflow = '';
    }

    if (overlayId === 'prep-modal') {
      state.activePrepJobId = null;
    }

    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
    }
  }

  var toastTimer = null;
  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.hidden = true;
    }, 2200);
  }

  /* ------------------------------------------------------------------------
     Interactive Metro Vancouver Map (Leaflet + Clusters + Fallback Card)
     ------------------------------------------------------------------------ */

  function initMap() {
    if (!dom.jobsMap) return;
    hideMapFallback();
    mapState.tilesLoaded = 0;
    mapState.tileErrorCount = 0;
    mapState.lastTileError = '';

    try {
      if (typeof window.L === 'undefined' || !window.L || typeof window.L.map !== 'function') {
        throw new Error('Leaflet failed to load (window.L is undefined). Check network/CDN access.');
      }

      if (mapState.map) {
        mapState.map.remove();
        mapState.map = null;
      }

      var map = window.L.map(dom.jobsMap, {
        center: METRO_VAN_CENTER,
        zoom: METRO_VAN_ZOOM,
        zoomControl: true,
        scrollWheelZoom: true
      });

      var tileLayer = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      });

      tileLayer.on('tileload', function () {
        mapState.tilesLoaded += 1;
      });

      tileLayer.on('tileerror', function (evt) {
        mapState.tileErrorCount += 1;
        var tileUrl = evt && evt.tile && evt.tile.src ? evt.tile.src : 'map tile request';
        mapState.lastTileError = 'Map tiles failed to load (' + tileUrl + ').';
        if (mapState.tilesLoaded === 0 && mapState.tileErrorCount >= 2) {
          showMapFallback(mapState.lastTileError);
        } else if (mapState.tilesLoaded === 0 && mapState.tileErrorCount === 1) {
          setTimeout(function () {
            if (mapState.tilesLoaded === 0 && mapState.tileErrorCount > 0) {
              showMapFallback(mapState.lastTileError);
            }
          }, 1500);
        }
      });

      tileLayer.addTo(map);

      var markerLayer = window.L.layerGroup().addTo(map);
      var homeLayer = window.L.layerGroup().addTo(map);
      map.on('zoomend', function () {
        renderMapMarkers(mapState.currentJobs);
      });

      mapState.map = map;
      mapState.tileLayer = tileLayer;
      mapState.markerLayer = markerLayer;
      mapState.homeLayer = homeLayer;
      renderHomeMarker();

      setTimeout(function () {
        if (mapState.map) {
          mapState.map.invalidateSize();
          if (mapState.currentJobs.length > 0) {
            renderMapMarkers(mapState.currentJobs);
          }
        }
      }, 120);
    } catch (err) {
      var msg = err && err.message ? err.message : String(err || 'Unknown map initialization error.');
      showMapFallback(msg);
    }
  }

  function retryMapInit() {
    initMap();
    if (mapState.map) {
      syncMapToJobs(mapState.currentJobs, true);
    }
  }

  function showMapFallback(errorMessage) {
    if (!dom.mapFallback || !dom.mapFallbackError) return;
    dom.mapFallbackError.textContent = String(errorMessage || 'Unknown map error.');
    dom.mapFallback.hidden = false;
  }

  function hideMapFallback() {
    if (!dom.mapFallback) return;
    dom.mapFallback.hidden = true;
  }

  function resolveJobCoords(job) {
    if (!job) return null;
    var pair = JOB_COORDS[job.id] || CITY_COORDS[job.city];
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    var lat = Number(pair[0]);
    var lng = Number(pair[1]);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return null;
    }
    return [lat, lng];
  }

  function syncMapToJobs(jobs, shouldFitBounds) {
    mapState.currentJobs = Array.isArray(jobs) ? jobs.slice() : [];
    updateMapPinCounter(mapState.currentJobs.length);

    if (!mapState.map || !mapState.markerLayer) return;

    try {
      var invalidIds = [];
      mapState.currentJobs.forEach(function (job) {
        if (!resolveJobCoords(job)) {
          invalidIds.push(job.id || job.title || 'unknown');
        }
      });

      if (mapState.currentJobs.length > 0 && invalidIds.length === mapState.currentJobs.length) {
        throw new Error('Coordinate lookup failed for visible jobs: ' + invalidIds.join(', '));
      }

      if (shouldFitBounds) {
        fitMapToVisibleJobs(false);
      }
      renderMapMarkers(mapState.currentJobs);
    } catch (err) {
      var msg = err && err.message ? err.message : String(err || 'Coordinate rendering error.');
      showMapFallback(msg);
    }
  }

  function updateMapPinCounter(count) {
    if (!dom.mapPinCount) return;
    dom.mapPinCount.textContent = count + (count === 1 ? ' pin' : ' pins');
  }

  function fitMapToVisibleJobs(animate) {
    if (!mapState.map || typeof window.L === 'undefined') return;
    var points = mapState.currentJobs.map(resolveJobCoords).filter(Boolean);

    if (points.length === 0) {
      mapState.map.setView(METRO_VAN_CENTER, METRO_VAN_ZOOM, { animate: Boolean(animate) });
      return;
    }

    if (points.length === 1) {
      mapState.map.setView(points[0], 13, { animate: Boolean(animate) });
      return;
    }

    var bounds = window.L.latLngBounds(points);
    mapState.map.fitBounds(bounds, {
      padding: [36, 36],
      maxZoom: 13,
      animate: Boolean(animate)
    });
  }

  function renderMapMarkers(jobs) {
    if (!mapState.map || !mapState.markerLayer || typeof window.L === 'undefined') return;

    mapState.markerLayer.clearLayers();
    mapState.markersByJobId = {};

    var items = (jobs || [])
      .map(function (job) {
        var coords = resolveJobCoords(job);
        return coords ? { job: job, coords: coords } : null;
      })
      .filter(Boolean);

    if (items.length === 0) return;

    var zoom = mapState.map.getZoom();
    var clusterRadiusPx = zoom >= 14 ? 0 : 44;
    var clusters = [];

    items.forEach(function (item) {
      var pt = mapState.map.latLngToContainerPoint(item.coords);
      var targetCluster = null;

      if (clusterRadiusPx > 0) {
        for (var i = 0; i < clusters.length; i += 1) {
          var dx = clusters[i].point.x - pt.x;
          var dy = clusters[i].point.y - pt.y;
          if (Math.sqrt(dx * dx + dy * dy) <= clusterRadiusPx) {
            targetCluster = clusters[i];
            break;
          }
        }
      }

      if (targetCluster) {
        targetCluster.items.push(item);
      } else {
        clusters.push({ point: pt, items: [item] });
      }
    });

    clusters.forEach(function (cluster) {
      if (cluster.items.length === 1) {
        var single = cluster.items[0];
        var job = single.job;
        var pinClass = 'mv-pin mv-pin-' + (VERIFICATION_META[job.verificationType] ? job.verificationType : 'community');
        var icon = window.L.divIcon({
          className: 'mv-pin-icon',
          html: '<div class="' + pinClass + '" data-pin-job="' + escapeHtml(job.id) + '"><span>' + escapeHtml(formatAgeBadge(job.minAge)) + '</span></div>',
          iconSize: [40, 34],
          iconAnchor: [20, 34],
          popupAnchor: [0, -32]
        });

        var marker = window.L.marker(single.coords, { icon: icon });
        marker.bindPopup(renderMapPopup(job), { maxWidth: 270 });
        marker.on('click', function () {
          selectJobCardFromMap(job.id);
        });
        marker.addTo(mapState.markerLayer);
        mapState.markersByJobId[job.id] = { marker: marker, isCluster: false };
      } else {
        var sumLat = 0;
        var sumLng = 0;
        var groupCoords = [];
        cluster.items.forEach(function (it) {
          sumLat += it.coords[0];
          sumLng += it.coords[1];
          groupCoords.push(it.coords);
        });
        var center = [sumLat / cluster.items.length, sumLng / cluster.items.length];
        var clusterId = cluster.items.map(function (it) { return it.job.id; }).join(',');

        var clusterIcon = window.L.divIcon({
          className: 'mv-cluster-icon',
          html: '<div class="mv-cluster" data-cluster-jobs="' + escapeHtml(clusterId) + '">' + cluster.items.length + '</div>',
          iconSize: [38, 38],
          iconAnchor: [19, 19]
        });

        var clusterMarker = window.L.marker(center, { icon: clusterIcon });
        clusterMarker.on('click', function () {
          var b = window.L.latLngBounds(groupCoords);
          mapState.map.fitBounds(b, { padding: [48, 48], maxZoom: 14 });
        });
        clusterMarker.addTo(mapState.markerLayer);

        cluster.items.forEach(function (it) {
          mapState.markersByJobId[it.job.id] = { marker: clusterMarker, isCluster: true };
        });
      }
    });
  }

  function renderMapPopup(job) {
    var trust = getVerificationInfo(job.verificationType);
    var safeUrl = sanitizeUrl(job.applyUrl);
    return (
      '<div class="map-popup">' +
        '<div class="map-popup-badges">' +
          '<span class="age-badge ' + getAgeBadgeClass(job.minAge) + '">Hires ' + escapeHtml(formatAgeBadge(job.minAge)) + '</span>' +
          '<span class="trust-badge ' + trust.className + '">' + escapeHtml(trust.shortLabel) + '</span>' +
        '</div>' +
        '<div class="map-popup-title">' + escapeHtml(job.title) + '</div>' +
        '<div class="map-popup-meta">' + escapeHtml(job.employer) + ' • ' + escapeHtml(job.neighborhood) + '</div>' +
        '<div class="map-popup-transit">' + escapeHtml(job.transitNote) + '</div>' +
        '<div class="map-popup-actions">' +
          '<button type="button" class="btn btn-subtle btn-sm" data-open-prep="' + escapeHtml(job.id) + '">Quick Prep</button>' +
          '<a href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Apply ↗</a>' +
        '</div>' +
      '</div>'
    );
  }

  function highlightMapJob(jobId) {
    if (!dom.jobsMap) return;
    var activeEls = dom.jobsMap.querySelectorAll('.mv-pin.is-highlighted, .mv-cluster.is-highlighted');
    activeEls.forEach(function (el) {
      el.classList.remove('is-highlighted');
    });

    if (!jobId) return;

    var pinEl = dom.jobsMap.querySelector('[data-pin-job="' + cssEscape(jobId) + '"]');
    if (pinEl) {
      pinEl.classList.add('is-highlighted');
      return;
    }

    var clusterEls = dom.jobsMap.querySelectorAll('[data-cluster-jobs]');
    clusterEls.forEach(function (el) {
      var ids = String(el.getAttribute('data-cluster-jobs') || '').split(',');
      if (ids.indexOf(jobId) !== -1) {
        el.classList.add('is-highlighted');
      }
    });
  }

  function selectJobCardFromMap(jobId) {
    mapState.selectedJobId = jobId;
    applySelectedCardHighlight(jobId);

    var card = dom.jobsGrid.querySelector('.job-card[data-job-id="' + cssEscape(jobId) + '"]');
    if (card && typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function applySelectedCardHighlight(jobId) {
    var prev = dom.jobsGrid.querySelectorAll('.job-card.is-map-selected');
    prev.forEach(function (el) {
      el.classList.remove('is-map-selected');
    });
    if (!jobId) return;
    var target = dom.jobsGrid.querySelector('.job-card[data-job-id="' + cssEscape(jobId) + '"]');
    if (target) {
      target.classList.add('is-map-selected');
    }
  }

  /* ------------------------------------------------------------------------
     Optional "My Commute" Address Geocoding, Proxy Estimator & Home Pin
     ------------------------------------------------------------------------ */

  function loadCommute() {
    var empty = { query: '', label: '', lat: null, lng: null, maxMinutes: 'all' };
    try {
      var raw = localStorage.getItem(COMMUTE_STORAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      var lat = parsed.lat !== null && parsed.lat !== undefined ? Number(parsed.lat) : null;
      var lng = parsed.lng !== null && parsed.lng !== undefined ? Number(parsed.lng) : null;
      var validCoords = lat !== null && lng !== null && isFinite(lat) && isFinite(lng);
      var allowedMax = ['all', '15', '30', '45', '60'];
      var maxMinutes = allowedMax.indexOf(String(parsed.maxMinutes)) !== -1 ? String(parsed.maxMinutes) : 'all';
      return {
        query: String(parsed.query || ''),
        label: String(parsed.label || ''),
        lat: validCoords ? lat : null,
        lng: validCoords ? lng : null,
        maxMinutes: maxMinutes
      };
    } catch (e) {
      return empty;
    }
  }

  function persistCommute() {
    try {
      if (!hasHomeOrigin() && state.commute.maxMinutes === 'all' && !state.commute.query) {
        localStorage.removeItem(COMMUTE_STORAGE_KEY);
        return;
      }
      localStorage.setItem(COMMUTE_STORAGE_KEY, JSON.stringify(state.commute));
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  function hasHomeOrigin() {
    return (
      typeof state.commute.lat === 'number' &&
      typeof state.commute.lng === 'number' &&
      isFinite(state.commute.lat) &&
      isFinite(state.commute.lng)
    );
  }

  function setCommuteMaxMinutes(nextValue) {
    var allowed = ['all', '15', '30', '45', '60'];
    state.commute.maxMinutes = allowed.indexOf(String(nextValue)) !== -1 ? String(nextValue) : 'all';
    persistCommute();
    syncCommuteControls();
    if (!hasHomeOrigin() && state.commute.maxMinutes !== 'all') {
      setCommuteStatus('Enter a home address or nearby stop to filter by est. public transit time.', false);
    }
    renderBrowse();
  }

  function syncCommuteControls() {
    if (dom.commuteInput) {
      dom.commuteInput.value = state.commute.query || '';
    }
    if (dom.commuteMaxSelect) {
      dom.commuteMaxSelect.value = state.commute.maxMinutes || 'all';
    }
    if (dom.commuteTimeChips) {
      dom.commuteTimeChips.forEach(function (chip) {
        var active = chip.getAttribute('data-commute-max') === (state.commute.maxMinutes || 'all');
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
    }
    if (dom.mapFitHomeBtn) {
      dom.mapFitHomeBtn.hidden = !hasHomeOrigin();
    }
    if (hasHomeOrigin()) {
      setCommuteStatus('Origin: ' + (state.commute.label || state.commute.query) + ' (est. public transit proxy).', false);
    } else {
      setCommuteStatus('', false);
    }
  }

  function setCommuteStatus(message, isError) {
    if (!dom.commuteStatus) return;
    if (!message) {
      dom.commuteStatus.textContent = '';
      dom.commuteStatus.hidden = true;
      dom.commuteStatus.classList.remove('is-error');
      return;
    }
    dom.commuteStatus.textContent = message;
    dom.commuteStatus.hidden = false;
    dom.commuteStatus.classList.toggle('is-error', Boolean(isError));
  }

  function findLocalMetroVanStop(query) {
    var normalized = String(query || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (normalized.length < 4) return null;
    for (var i = 0; i < LOCAL_METRO_VAN_STOPS.length; i += 1) {
      var stop = LOCAL_METRO_VAN_STOPS[i];
      if (normalized.indexOf(stop.key) !== -1 || stop.key.indexOf(normalized) !== -1) {
        return stop;
      }
    }
    return null;
  }

  async function geocodeAddress(rawQuery) {
    var query = String(rawQuery || '').trim();
    if (!query) {
      throw new Error('Enter a home address or nearby stop first.');
    }

    var searchQuery = /\b(bc|british columbia|vancouver|burnaby|surrey|richmond|coquitlam|langley|delta|new westminster)\b/i.test(query)
      ? query
      : query + ', Metro Vancouver, BC, Canada';

    var url =
      'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ca' +
      '&viewbox=-123.35,49.45,-122.45,48.98&bounded=1&q=' +
      encodeURIComponent(searchQuery);

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeoutId = controller
      ? setTimeout(function () { controller.abort(); }, 7000)
      : null;

    try {
      var res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined
      });
      if (timeoutId) clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error('Geocoding service returned HTTP ' + res.status + '.');
      }

      var results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        var top = results[0];
        var lat = parseFloat(top.lat);
        var lng = parseFloat(top.lon);
        if (!isFinite(lat) || !isFinite(lng)) {
          throw new Error('Geocoder returned invalid coordinates.');
        }
        var shortLabel = String(top.display_name || query).split(',').slice(0, 2).join(',').trim();
        return { lat: lat, lng: lng, label: shortLabel || query, source: 'nominatim' };
      }

      var localMatch = findLocalMetroVanStop(query);
      if (localMatch) {
        return { lat: localMatch.lat, lng: localMatch.lng, label: localMatch.label, source: 'local-stop' };
      }

      throw new Error('No matching Metro Vancouver address or stop found for "' + query + '".');
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);

      // If request failed due to offline/network, allow local SkyTrain station fallback
      var isNotFound = err && err.message && err.message.indexOf('No matching Metro Vancouver') === 0;
      if (!isNotFound) {
        var offlineStop = findLocalMetroVanStop(query);
        if (offlineStop) {
          return { lat: offlineStop.lat, lng: offlineStop.lng, label: offlineStop.label + ' (offline stop match)', source: 'offline-stop' };
        }
        throw new Error('Geocoding unavailable (offline or network error). Try again or enter a SkyTrain station name.');
      }
      throw err;
    }
  }

  async function handleCommuteSubmit() {
    if (!dom.commuteInput) return;
    var query = dom.commuteInput.value.trim();

    if (!query) {
      setCommuteStatus('Enter a home address or nearby stop first.', true);
      return;
    }

    if (dom.commuteSubmitBtn) {
      dom.commuteSubmitBtn.disabled = true;
      dom.commuteSubmitBtn.textContent = '...';
    }
    setCommuteStatus('Looking up "' + query + '"...', false);

    try {
      var result = await geocodeAddress(query);
      state.commute.query = query;
      state.commute.label = result.label;
      state.commute.lat = result.lat;
      state.commute.lng = result.lng;
      persistCommute();
      syncCommuteControls();
      renderHomeMarker();
      renderBrowse();
      fitMapToHomeAndJobs(true);
    } catch (err) {
      setCommuteStatus(err && err.message ? err.message : 'Could not geocode that address.', true);
    } finally {
      if (dom.commuteSubmitBtn) {
        dom.commuteSubmitBtn.disabled = false;
        dom.commuteSubmitBtn.textContent = 'Set';
      }
    }
  }

  function clearCommute(notify) {
    state.commute = { query: '', label: '', lat: null, lng: null, maxMinutes: 'all' };
    persistCommute();
    syncCommuteControls();
    renderHomeMarker();
    renderBrowse();
    if (notify) {
      showToast('Commute filter cleared');
    }
  }

  function haversineKm(a, b) {
    var toRad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * toRad;
    var dLng = (b[1] - a[1]) * toRad;
    var lat1 = a[0] * toRad;
    var lat2 = b[0] * toRad;
    var h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function getJobCommuteEstimate(job) {
    if (!hasHomeOrigin()) return null;
    var jobCoords = resolveJobCoords(job);
    if (!jobCoords) return null;
    var distKm = haversineKm([state.commute.lat, state.commute.lng], jobCoords);
    var minutes = distKm <= 1.2
      ? Math.max(4, Math.round((distKm * 1.25 / 4.8) * 60))
      : Math.max(10, Math.round(8 + distKm * 3.3));
    return {
      minutes: minutes,
      distKm: distKm,
      label: 'Est. public transit ~' + minutes + ' min (straight-line/stop proxy)'
    };
  }

  function buildTransitRouteUrl(job) {
    var destination = [job.employer, job.neighborhood, job.city, 'BC'].filter(Boolean).join(', ');
    var base = 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + encodeURIComponent(destination);
    if (hasHomeOrigin()) {
      var origin = state.commute.query || (state.commute.lat + ',' + state.commute.lng);
      return base + '&origin=' + encodeURIComponent(origin);
    }
    return base;
  }

  function renderHomeMarker() {
    if (dom.mapFitHomeBtn) {
      dom.mapFitHomeBtn.hidden = !hasHomeOrigin();
    }
    if (!mapState.map || !mapState.homeLayer || typeof window.L === 'undefined') return;

    mapState.homeLayer.clearLayers();
    if (!hasHomeOrigin()) return;

    var homeIcon = window.L.divIcon({
      className: 'mv-home-icon',
      html:
        '<div class="mv-home-pin" title="' + escapeHtml(state.commute.label || 'Home') + '">' +
          '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>' +
            '<polyline points="9 22 9 12 15 12 15 22"></polyline>' +
          '</svg>' +
          '<span>Home</span>' +
        '</div>',
      iconSize: [68, 28],
      iconAnchor: [34, 14],
      popupAnchor: [0, -16]
    });

    var marker = window.L.marker([state.commute.lat, state.commute.lng], {
      icon: homeIcon,
      zIndexOffset: 1000
    });
    marker.bindPopup(
      '<div class="map-popup">' +
        '<div class="map-popup-title">Home origin</div>' +
        '<div class="map-popup-meta">' + escapeHtml(state.commute.label || state.commute.query) + '</div>' +
      '</div>',
      { maxWidth: 240 }
    );
    marker.addTo(mapState.homeLayer);
  }

  function fitMapToHomeAndJobs(animate) {
    if (!mapState.map || typeof window.L === 'undefined') return;
    var points = mapState.currentJobs.map(resolveJobCoords).filter(Boolean);
    if (hasHomeOrigin()) {
      points.push([state.commute.lat, state.commute.lng]);
    }
    if (points.length === 0) {
      mapState.map.setView(METRO_VAN_CENTER, METRO_VAN_ZOOM, { animate: Boolean(animate) });
      return;
    }
    if (points.length === 1) {
      mapState.map.setView(points[0], 13, { animate: Boolean(animate) });
      return;
    }
    var bounds = window.L.latLngBounds(points);
    mapState.map.fitBounds(bounds, {
      padding: [38, 38],
      maxZoom: 13,
      animate: Boolean(animate)
    });
  }

  /* ------------------------------------------------------------------------
     Snake Break Mini-Game (Fixed-Timestep HTML5 Canvas)
     ------------------------------------------------------------------------ */

  function loadSnakeBest() {
    try {
      var raw = localStorage.getItem(SNAKE_BEST_KEY);
      var parsed = parseInt(raw, 10);
      return isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (e) {
      return 0;
    }
  }

  function persistSnakeBest(val) {
    try {
      localStorage.setItem(SNAKE_BEST_KEY, String(val));
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  function initSnake() {
    resetSnake(false);
  }

  function resetSnake(autoStart) {
    stopSnakeLoop();
    snakeState.body = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 }
    ];
    snakeState.dir = { x: 1, y: 0 };
    snakeState.nextDir = { x: 1, y: 0 };
    snakeState.score = 0;
    snakeState.gameOver = false;
    snakeState.started = Boolean(autoStart);
    snakeState.running = false;
    snakeState.accumulator = 0;
    snakeState.lastFrameTs = 0;
    snakeState.food = spawnSnakeFood(snakeState.body);

    syncSnakeHud();
    drawSnakeBoard();

    if (autoStart) {
      startSnakeLoop();
    } else {
      setSnakeStatus('Press an arrow key, WASD, or Start to play.');
    }
  }

  function spawnSnakeFood(body) {
    var occupied = {};
    body.forEach(function (seg) {
      occupied[seg.x + ',' + seg.y] = true;
    });
    var free = [];
    for (var y = 0; y < SNAKE_GRID; y += 1) {
      for (var x = 0; x < SNAKE_GRID; x += 1) {
        if (!occupied[x + ',' + y]) {
          free.push({ x: x, y: y });
        }
      }
    }
    if (free.length === 0) return { x: 0, y: 0 };
    return free[Math.floor(Math.random() * free.length)];
  }

  function isOppositeDir(a, b) {
    return a.x + b.x === 0 && a.y + b.y === 0;
  }

  function handleSnakeDirectionInput(dirName) {
    var vec = SNAKE_VECTORS[dirName];
    if (!vec) return;
    if (snakeState.gameOver) return;

    // Prevent 180-degree self-reversal against last applied movement direction
    if (!isOppositeDir(snakeState.dir, vec)) {
      snakeState.nextDir = { x: vec.x, y: vec.y };
    }

    if (!snakeState.running) {
      snakeState.started = true;
      startSnakeLoop();
    }
  }

  function isEditableTarget(target) {
    if (!target) return false;
    var tag = target.tagName ? String(target.tagName).toUpperCase() : '';
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
  }

  function handleSnakeKeydown(e) {
    if (state.view !== 'snake') return;
    if (dom.rulesDrawer && !dom.rulesDrawer.hidden) return;
    if (dom.prepModal && !dom.prepModal.hidden) return;
    if (isEditableTarget(e.target)) return;

    var key = e.key;
    var dirMap = {
      ArrowUp: 'up',
      w: 'up',
      W: 'up',
      ArrowDown: 'down',
      s: 'down',
      S: 'down',
      ArrowLeft: 'left',
      a: 'left',
      A: 'left',
      ArrowRight: 'right',
      d: 'right',
      D: 'right'
    };

    if (dirMap[key]) {
      e.preventDefault();
      handleSnakeDirectionInput(dirMap[key]);
      return;
    }

    if (key === ' ' || key === 'Spacebar') {
      e.preventDefault();
      if (snakeState.gameOver) {
        resetSnake(true);
      } else {
        toggleSnakePause();
      }
    }
  }

  function toggleSnakePause() {
    if (snakeState.gameOver) {
      resetSnake(true);
      return;
    }
    if (snakeState.running) {
      pauseSnake('Paused — press Space or Resume to continue.');
    } else {
      snakeState.started = true;
      startSnakeLoop();
    }
  }

  function startSnakeLoop() {
    if (snakeState.running || snakeState.gameOver) return;
    snakeState.running = true;
    snakeState.lastFrameTs = 0;
    snakeState.accumulator = 0;
    syncSnakeHud();
    setSnakeStatus('Playing — collect food, avoid walls and yourself.');

    var raf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function (cb) { return setTimeout(function () { cb(Date.now()); }, 16); };

    function frame(ts) {
      if (!snakeState.running) return;
      if (state.view !== 'snake') {
        pauseSnake('Paused — press Space or Resume to continue.');
        return;
      }
      if (!snakeState.lastFrameTs) {
        snakeState.lastFrameTs = ts;
      }
      var delta = Math.min(250, Math.max(0, ts - snakeState.lastFrameTs));
      snakeState.lastFrameTs = ts;
      snakeState.accumulator += delta;

      while (snakeState.accumulator >= SNAKE_STEP_MS && snakeState.running) {
        stepSnake();
        snakeState.accumulator -= SNAKE_STEP_MS;
      }

      drawSnakeBoard();
      if (snakeState.running) {
        snakeState.rafId = raf(frame);
      }
    }

    snakeState.rafId = raf(frame);
  }

  function pauseSnake(message) {
    stopSnakeLoop();
    snakeState.running = false;
    syncSnakeHud();
    if (!snakeState.gameOver && message) {
      setSnakeStatus(message);
    }
    drawSnakeBoard();
  }

  function stopSnakeLoop() {
    if (snakeState.rafId !== null) {
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(snakeState.rafId);
      } else {
        clearTimeout(snakeState.rafId);
      }
      snakeState.rafId = null;
    }
  }

  function stepSnake() {
    if (snakeState.gameOver) return;
    if (!snakeState.body || snakeState.body.length === 0) {
      resetSnake(true);
      return;
    }

    if (!isOppositeDir(snakeState.dir, snakeState.nextDir)) {
      snakeState.dir = { x: snakeState.nextDir.x, y: snakeState.nextDir.y };
    }

    var head = snakeState.body[0];
    var nextHead = {
      x: head.x + snakeState.dir.x,
      y: head.y + snakeState.dir.y
    };

    // Wall collision
    if (nextHead.x < 0 || nextHead.x >= SNAKE_GRID || nextHead.y < 0 || nextHead.y >= SNAKE_GRID) {
      endSnakeGame();
      return;
    }

    var willEat = nextHead.x === snakeState.food.x && nextHead.y === snakeState.food.y;
    var checkLength = willEat ? snakeState.body.length : snakeState.body.length - 1;

    // Self collision
    for (var i = 0; i < checkLength; i += 1) {
      if (snakeState.body[i].x === nextHead.x && snakeState.body[i].y === nextHead.y) {
        endSnakeGame();
        return;
      }
    }

    snakeState.body.unshift(nextHead);
    if (willEat) {
      snakeState.score += 1;
      if (snakeState.score > snakeState.best) {
        snakeState.best = snakeState.score;
        persistSnakeBest(snakeState.best);
      }
      snakeState.food = spawnSnakeFood(snakeState.body);
      syncSnakeHud();
    } else {
      snakeState.body.pop();
    }
  }

  function endSnakeGame() {
    stopSnakeLoop();
    snakeState.running = false;
    snakeState.gameOver = true;
    syncSnakeHud();
    setSnakeStatus('Game over (score ' + snakeState.score + ') — press Space or Restart to play again.');
  }

  function syncSnakeHud() {
    if (dom.snakeScore) dom.snakeScore.textContent = String(snakeState.score);
    if (dom.snakeBest) dom.snakeBest.textContent = String(snakeState.best);
    if (dom.snakePauseBtn) {
      if (snakeState.running) {
        dom.snakePauseBtn.textContent = 'Pause';
      } else if (snakeState.gameOver || !snakeState.started) {
        dom.snakePauseBtn.textContent = 'Start';
      } else {
        dom.snakePauseBtn.textContent = 'Resume';
      }
    }
  }

  function setSnakeStatus(text) {
    if (dom.snakeStatus) {
      dom.snakeStatus.textContent = text;
    }
  }

  function drawSnakeBoard() {
    if (!dom.snakeCanvas || typeof dom.snakeCanvas.getContext !== 'function') return;
    var ctx = dom.snakeCanvas.getContext('2d');
    if (!ctx) return;

    var w = dom.snakeCanvas.width || 400;
    var h = dom.snakeCanvas.height || 400;
    var cell = w / SNAKE_GRID;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    var bgColor = isDark ? '#131615' : '#faf9f6';
    var gridColor = isDark ? '#232826' : '#e8e6df';
    var headColor = isDark ? '#6ee7b7' : '#142e27';
    var bodyColor = isDark ? '#34d399' : '#1e463b';
    var eyeColor = isDark ? '#0f1714' : '#ffffff';
    var foodColor = isDark ? '#fb923c' : '#c2410c';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle hairline grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (var i = 1; i < SNAKE_GRID; i += 1) {
      var pos = Math.round(i * cell) + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(w, pos);
      ctx.stroke();
    }

    // Food
    ctx.fillStyle = foodColor;
    ctx.beginPath();
    ctx.arc(
      snakeState.food.x * cell + cell / 2,
      snakeState.food.y * cell + cell / 2,
      cell * 0.34,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Snake segments
    snakeState.body.forEach(function (seg, idx) {
      ctx.fillStyle = idx === 0 ? headColor : bodyColor;
      var pad = idx === 0 ? 1.5 : 2;
      ctx.fillRect(
        seg.x * cell + pad,
        seg.y * cell + pad,
        cell - pad * 2,
        cell - pad * 2
      );

      // Subtle directional eyes on the head so facing direction is obvious
      if (idx === 0) {
        ctx.fillStyle = eyeColor;
        var cx = seg.x * cell + cell / 2;
        var cy = seg.y * cell + cell / 2;
        var dx = snakeState.dir.x;
        var dy = snakeState.dir.y;
        var e1x = cx + dx * 3.5 - dy * 3.2;
        var e1y = cy + dy * 3.5 + dx * 3.2;
        var e2x = cx + dx * 3.5 + dy * 3.2;
        var e2y = cy + dy * 3.5 - dx * 3.2;
        ctx.fillRect(e1x - 1.3, e1y - 1.3, 2.6, 2.6);
        ctx.fillRect(e2x - 1.3, e2y - 1.3, 2.6, 2.6);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    var trimmed = String(url || '').trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return '#';
  }

  function cssEscape(value) {
    return String(value).replace(/["\\]/g, '\\$&');
  }

  // Boot after all const/state declarations are initialized (avoids TDZ when defer runs at readyState === 'interactive')
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
  } else {
    startApp();
  }

  // If Leaflet finishes loading after DOMContentLoaded, ensure map initializes cleanly
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('load', function () {
      if (!mapState.map && dom.jobsMap && typeof window.L !== 'undefined') {
        initMap();
        if (state.jobs.length > 0) {
          syncMapToJobs(getFilteredJobs(), true);
        }
      }
    });
  }
})();
