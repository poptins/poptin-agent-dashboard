(() => {
  "use strict";

  const connectors = [
    {
      id: "claude-poptin-directory",
      name: "Poptin - Email Marketing & Pop Ups · Claude connector",
      listing: "https://claude.ai/directory/poptin-email-marketing-pop-ups",
      keywordSource: "https://claude.ai/directory",
      keywords: ["poptin", "mcp", "marketing", "popups", "forms", "email", "analytics", "email marketing", "email campaigns", "pop ups", "segments", "pop up", "popup", "exit intent", "exit pop up", "newsletter", "newsletters", "spin the wheel", "email pop up", "email popup", "email automation"],
      competitors: ["Postiz", "Zernio", "Bazzly", "Resend", "Sequenzy", "Claspo", "Klaviyo", "Nitrosend", "Omnisend", "ActiveCampaign", "Mailchimp", "Brevo", "OptinMonster", "Privy", "Wisepops", "MailerLite", "ConvertKit", "GetResponse"],
      source: "Public Claude Directory search, signed out, default results. These are positions for the Poptin connector, not the separate Claude plugin or Claude’s overall directory rank.",
      start: "2026-12-04",
    },
    {
      id: "claude-poptin",
      name: "Poptin · Claude plugin (separate listing)",
      source: "Exact Claude plugin listing. The public connector’s rankings do not apply to this plugin. Keywords come from Poptin’s public plugin manifest.",
      listing: "https://claude.ai/plugins/id/plugin_015ANqwUMshoK3sVCyWH1SiW",
      keywordSource: "https://github.com/Poptin-LTD/Poptin-MCP/blob/main/plugins/claude/.claude-plugin/plugin.json",
      keywords: ["poptin", "mcp", "marketing", "popups", "forms", "email", "analytics"],
      start: "2026-12-04",
    },
  ];
  const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
  const dayLabel = new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "short", day: "numeric" });
  const storageKey = "poptin-connector-rankings-v1";
  const id = name => document.getElementById(name);
  const view = id("rankingsView");
  const button = id("rankingsViewButton");
  const operations = id("operationsView");
  const calendar = id("calendarView");
  const calendarButton = id("calendarViewButton");
  if (!view || !button || !operations || !calendar || !calendarButton) return;

  function dayKey() {
    const parts = Object.fromEntries(dayFormat.formatToParts(new Date()).map(p => [p.type, p.value]));
    return parts.year + "-" + parts.month + "-" + parts.day;
  }

  function offsetDay(day, offset) {
    const date = new Date(day + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function element(tag, content) {
    const node = document.createElement(tag);
    node.textContent = content;
    return node;
  }

  function option(value, label) {
    const node = element("option", label);
    node.value = value;
    return node;
  }

  let records;
  try {
    records = JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {
    records = {};
  }
  if (!records || typeof records !== "object" || Array.isArray(records)) records = {};
  const connectorInput = id("rankingsConnector");
  const keywordInput = id("rankingsKeyword");
  const dateInput = id("rankingsDate");
  const positionInput = id("rankingsPosition");
  const getConnector = () => connectors.find(item => item.id === connectorInput.value) || connectors[0];
  const key = (connector, day, keyword) => connector.id + ":" + day + ":" + keyword;
  const isRank = value => Number.isInteger(value) && value >= 1 && value <= 50;

  const termsFor = connector => [...connector.keywords, ...(connector.competitors || [])];

  function render() {
    const connector = getConnector();
    const today = dayKey();
    const days = Array.from({ length: 7 }, (_, i) => offsetDay(today, i - 6));
    const header = element("tr", "");
    const keywordHeader = element("th", "Keyword");
    keywordHeader.scope = "col";
    header.append(keywordHeader);
    for (const day of days) {
      const th = element("th", dayLabel.format(new Date(day + "T00:00:00Z")));
      th.scope = "col";
      th.title = day;
      header.append(th);
    }
    id("rankingsDays").replaceChildren(header);
    let recorded = 0;
    const terms = termsFor(connector);
    const rows = terms.map(keyword => {
      const row = element("tr", "");
      const title = element("th", keyword);
      title.scope = "row";
      if (connector.competitors?.includes(keyword)) title.title = "Competitor name search: position of Poptin, not the competitor";
      row.append(title);
      for (const day of days) {
        const before = day < connector.start;
        const rank = window.poptinDirectoryRankings?.[connector.id]?.[day]?.[keyword] ?? records[key(connector, day, keyword)];
        const found = !before && isRank(rank);
        const outside = !before && rank === "outside";
        const absent = !before && rank === "absent";
        const label = before ? "Before tracking began" : found ? "Rank " + rank : outside ? "Not in first 50" : absent ? "Not found in the returned results" : "Not measured";
        const cell = element("td", found ? "#" + rank : outside ? "50+" : absent ? "Not found" : "—");
        cell.dataset.status = before ? "before" : found ? "ranked" : outside || absent ? "outside" : "missing";
        cell.title = label;
        cell.setAttribute("aria-label", label);
        if (day === today && (found || outside || absent)) recorded++;
        row.append(cell);
      }
      return row;
    });
    id("rankingsRows").replaceChildren(...rows);
    id("rankingsListing").href = connector.listing;
    id("rankingsKeywords").href = connector.keywordSource;
    id("rankingsKeywords").textContent = connector.id === "claude-poptin-directory" ? "Search source" : "Keyword source";
    id("rankingsSource").textContent = connector.source + " Tracking window begins " + connector.start + ".";
    id("rankingsCoverage").textContent = recorded + " of " + terms.length + " searches measured today. Brand rows show where Poptin appears for that search. 50+ means not in the first 50 results; — means no observation.";
    dateInput.max = today;
    dateInput.min = connector.start > days[0] ? connector.start : days[0];
  }

  function pickConnector() {
    const connector = getConnector();
    keywordInput.replaceChildren(...termsFor(connector).map(word => option(word, word)));
    dateInput.value = dayKey();
    render();
  }

  function showRankings(open) {
    if (open && calendarButton.getAttribute("aria-pressed") === "true") calendarButton.click();
    view.hidden = !open;
    operations.hidden = open || !calendar.hidden;
    button.classList.toggle("active", open);
    button.setAttribute("aria-pressed", String(open));
    if (open) {
      render();
      id("rankingsTitle").focus();
    } else {
      button.focus();
    }
  }

  connectorInput.replaceChildren(...connectors.map(c => option(c.id, c.name)));
  positionInput.replaceChildren(option("", "Choose a result"), ...Array.from({ length: 50 }, (_, i) => option(String(i + 1), "#" + (i + 1))), option("outside", "Not in first 50"));
  connectorInput.addEventListener("change", pickConnector);
  button.addEventListener("click", () => showRankings(view.hidden));
  calendarButton.addEventListener("click", () => {
    if (!view.hidden) {
      view.hidden = true;
      button.classList.remove("active");
      button.setAttribute("aria-pressed", "false");
    }
  });
  document.querySelector(".product-tabs")?.addEventListener("click", event => {
    if (!view.hidden && event.target.closest("[data-product]")) {
      showRankings(false);
      event.target.focus();
    }
  });
  id("rankingsForm").addEventListener("submit", event => {
    event.preventDefault();
    render();
    const connector = getConnector();
    const date = dateInput.value;
    const raw = positionInput.value;
    const rank = raw === "outside" ? raw : Number(raw);
    if (!termsFor(connector).includes(keywordInput.value) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !dateInput.checkValidity() || (!isRank(rank) && rank !== "outside")) return;
    const next = { ...records, [key(connector, date, keywordInput.value)]: rank };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      id("rankingsMessage").textContent = "Could not save in this browser.";
      return;
    }
    records = next;
    render();
    id("rankingsMessage").textContent = "Saved on this browser for " + keywordInput.value + " on " + date + ".";
  });
  pickConnector();
  if (location.hash === "#rankings") showRankings(true);
})();
