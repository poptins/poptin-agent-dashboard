(() => {
  "use strict";

  const publicSearchKeywords = ["pop up","pop ups","popup","popups","exit intent","exit pop up","email","newsletter","newsletters","spin the wheel","email pop up","email popup","email marketing","email campaign","email campaigns","email automation","email campaign builder","embedded forms","Shopify email marketing","WooCommerce email marketing","welcome email automation","email segmentation","promotional email campaigns","email signup form","email capture tool","lead generation","email A/B testing","popup generator","website popup builder","exit intent popup","lead capture popup","Shopify popup builder","WordPress popup builder","Wix popup builder","WooCommerce popups","Wix","Poptin","Popup Maker","Popup Builder","conversion rate optimization","welcome email"];
  const poptinPluginKeywords = [...publicSearchKeywords, ...["mcp","marketing","forms","analytics"]];
  const chatwayKeywords = ["Customer support","Customer service","Live chat","WhatsApp","Facebook Messenger","Instagram","AI customer support","Helpdesk","WhatsApp Business","Shared inbox","AI chatbot","AI customer service","Chatbot","AI support agent","WhatsApp customer support","Customer support automation","WhatsApp chatbot","Instagram DMs","Email support","Omnichannel customer support","Customer service automation","Support tickets","Support ticketing system","Website live chat","Live chat widget","WhatsApp shared inbox","Instagram inbox","Facebook Messenger inbox","Shared email inbox","Customer messaging","Email","Shopify customer support","Shopify live chat","WordPress live chat","Ecommerce customer support","Help desk","Free live chat","Wix live chat","Tidio","Intercom","LiveChat","Tawk.to","Crisp","Gorgias","Zendesk","JivoChat","Smartsupp","Respond.io","Freshchat","Help Scout","Website chat","Chat widget","Team inbox","Website chatbot","Shared email","WordPress chatbot","WordPress customer support","Shopify chatbot","WordPress","Shopify","Wix","Wix chatbot","Wix customer support","Tawkto","Formilla","3CX","HubSpot","HelpCrunch","Chatra","Shopify Inbox","Reamaze","Chatty","Willdesk","BestChat","Moose","Chatway","customer support software","live chat software","customer service software","helpdesk software","customer support chatbot","instagram customer support","unified inbox","ticketing system","knowledge base"];
  const poptinPluginImportant = ["Poptin","email marketing","email campaign","email campaigns","email automation","popups","Popup Builder","pop ups","embedded forms","email signup form","email segmentation","Shopify email marketing","Shopify popup builder","exit intent popup","welcome email","lead generation"];
  const chatwayImportant = ["Chatway","Customer support","Live chat","AI customer support","AI support agent","AI chatbot","Helpdesk","Shared inbox","Omnichannel customer support","Customer support automation","WhatsApp customer support","WhatsApp chatbot","Shopify customer support","Shopify live chat","Support ticketing system"];
  const connectors = [
    {
      id: "claude-poptin-directory",
      primaryKeywordCount: 16,
      name: "Poptin - Email Marketing & Pop Ups · Claude connector",
      listing: "https://claude.ai/directory/poptin-email-marketing-pop-ups",
      keywordSource: "https://claude.ai/directory",
      keywords: publicSearchKeywords,
      source: "Public Claude Directory search, signed out, default results. These are positions for the Poptin connector, not the separate Claude plugin or Claude’s overall directory rank.",
      start: "2026-12-04",
    },
    {
      id: "chatgpt-poptin",
      primaryKeywordCount: 16,
      name: "Poptin Email Marketing · ChatGPT plugin",
      listing: "https://chatgpt.com/plugins/plugin_asdk_app_6af4987925088191b9b1d0e197b5476c",
      keywordSource: "https://chatgpt.com/plugins",
      keywords: publicSearchKeywords,
      source: "Public ChatGPT Plugins directory search, signed out. This is the position of the exact Poptin plugin in each search, not an overall popularity ranking.",
      start: "2026-12-04",
    },
    {
      id: "claude-poptin-marketplace",
      importantKeywords: poptinPluginImportant,
      name: "Poptin · Claude plugin",
      listing: "https://claude.ai/customize/plugins/id/938c8ed8-700b-4e9a-ba09-49d3d87e8d85%40anthropic-plugin-directory",
      keywordSource: "https://github.com/Poptin-LTD/Poptin-MCP/blob/main/plugins/claude/.claude-plugin/plugin.json",
      keywords: poptinPluginKeywords,
      source: "Public Claude Directory search for the exact marketplace plugin. Tracks the existing Poptin search terms plus its published plugin manifest keywords.",
      start: "2026-12-05",
    },
    {
      id: "claude-chatway-connector",
      importantKeywords: chatwayImportant,
      name: "Chatway Customer Support · Claude connector",
      listing: "https://claude.ai/directory/chatway",
      keywordSource: "https://mcptop.com/server/openai-chatway-customer-support",
      keywords: chatwayKeywords,
      source: "Public Claude Directory search for the Chatway connector. Queries use the published ChatGPT metadata terms and Chatway Claude plugin manifest, not MCPTop placement.",
      start: "2026-12-05",
    },
    {
      id: "claude-chatway-plugin",
      importantKeywords: chatwayImportant,
      name: "Chatway Customer Support · Claude plugin",
      listing: "https://claude.ai/customize/plugins/id/a599e763-ae43-45bd-8fae-99710ec182dc%40anthropic-plugin-directory",
      keywordSource: "https://github.com/Chatway-app/chatway-mcp-server/blob/main/claude/.claude-plugin/plugin.json",
      keywords: chatwayKeywords,
      source: "Public Claude Directory search for the separate Chatway plugin. Queries use published Chatway keywords from MCPTop and the Claude plugin manifest.",
      start: "2026-12-05",
    },
    {
      id: "chatgpt-chatway",
      importantKeywords: chatwayImportant,
      name: "Chatway Customer Support · ChatGPT plugin",
      listing: "https://chatgpt.com/plugins/plugin_asdk_app_6ac4cc03229c8191a4ee6465d9c514f8",
      keywordSource: "https://mcptop.com/server/openai-chatway-customer-support",
      keywords: chatwayKeywords,
      source: "Public ChatGPT Plugins search for the Chatway plugin. Terms include all 75 MCPTop listing keywords plus distinct Chatway Claude manifest search phrases. These are search positions, not MCPTop placement.",
      start: "2026-12-05",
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
  const sortInput = id("rankingsSort");
  const dateInput = id("rankingsDate");
  const positionInput = id("rankingsPosition");
  const getConnector = () => connectors.find(item => item.id === connectorInput.value) || connectors[0];
  const key = (connector, day, keyword) => connector.id + ":" + day + ":" + keyword;
  const isRank = value => Number.isInteger(value) && value >= 1 && value <= 50;

  const observation = (connector, day, keyword) =>
    window.poptinDirectoryRankings?.[connector.id]?.[day]?.[keyword] ?? records[key(connector, day, keyword)];

  function render() {
    const connector = getConnector();
    const today = dayKey();
    const days = Array.from({ length: 7 }, (_, i) => offsetDay(today, i - 6));
    const sortMode = sortInput.value;
    const terms = connector.keywords;
    const important = connector.importantKeywords?.filter(keyword => terms.includes(keyword)) ??
      terms.slice(0, connector.primaryKeywordCount ?? terms.length);
    const groups = [important.slice(), terms.filter(keyword => !important.includes(keyword))];
    const sortDay = sortMode !== "original" && [...days].reverse().find(day =>
      day >= connector.start && terms.some(keyword => {
        const value = observation(connector, day, keyword);
        return isRank(value) || value === "outside" || value === "absent";
      })
    );
    if (sortDay) {
      const weight = value => isRank(value) ? (sortMode === "worst" ? -value : value) : value === "outside" || value === "absent" ? 51 : 52;
      for (const group of groups) group.sort((a, b) => weight(observation(connector, sortDay, a)) - weight(observation(connector, sortDay, b)));
    }
    id("rankingsSortDate").textContent = sortMode === "original" ? "" : sortDay
      ? "Sorted by " + dayLabel.format(new Date(sortDay + "T00:00:00Z")) + ". Unranked and unmeasured appear last."
      : "No observations to sort in this seven-day window.";
    const header = element("tr", "");
    const keywordHeader = element("th", "Keyword");
    keywordHeader.scope = "col";
    header.append(keywordHeader);
    for (const day of days) {
      const th = element("th", dayLabel.format(new Date(day + "T00:00:00Z")));
      th.scope = "col";
      th.title = day;
      if (day === sortDay) th.setAttribute("aria-sort", sortMode === "best" ? "ascending" : "descending");
      header.append(th);
    }
    id("rankingsDays").replaceChildren(header);
    id("rankingsAdditionalDays").replaceChildren(header.cloneNode(true));
    id("rankingsAdditional").hidden = groups[1].length === 0;
    id("rankingsPrimaryCaption").textContent = "Important keywords (" + groups[0].length + ")";
    id("rankingsAdditionalCaption").textContent = "Less important keywords (" + groups[1].length + ")";
    let recorded = 0;
    const renderRow = keyword => {
      const row = element("tr", "");
      const title = element("th", keyword);
      title.scope = "row";
      row.append(title);
      for (const day of days) {
        const before = day < connector.start;
        const rank = observation(connector, day, keyword);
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
    };
    id("rankingsRows").replaceChildren(...groups[0].map(renderRow));
    id("rankingsAdditionalRows").replaceChildren(...groups[1].map(renderRow));
    id("rankingsListing").href = connector.listing;
    id("rankingsKeywords").href = connector.keywordSource;
    id("rankingsKeywords").textContent = connector.id === "claude-poptin-directory" || connector.id === "chatgpt-poptin" ? "Search source" : "Keyword source";
    id("rankingsSource").textContent = connector.source + " Tracking window begins " + connector.start + ".";
    id("rankingsCoverage").textContent = recorded + " of " + terms.length + " searches measured today. 50+ means not in the first 50 results; Not found means absent from the returned results; — means no observation.";
    dateInput.max = today;
    dateInput.min = connector.start > days[0] ? connector.start : days[0];
  }

  function pickConnector() {
    const connector = getConnector();
    keywordInput.replaceChildren(...connector.keywords.map(word => option(word, word)));
    dateInput.value = dayKey();
    render();
  }

  function rememberRankings(open) {
    if (open ? location.hash === "#rankings" : location.hash !== "#rankings") return;
    const next = new URL(location.href);
    next.hash = open ? "#rankings" : "";
    history.replaceState(history.state, "", next);
  }

  function showRankings(open) {
    if (open && calendarButton.getAttribute("aria-pressed") === "true") calendarButton.click();
    rememberRankings(open);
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

  window.refreshSelectedRanking = async () => {
    const refresh = id("refreshButton");
    const status = id("rankingsRefreshStatus");
    if (!refresh || !status || refresh.disabled || view.hidden) return;
    const target = getConnector();
    const tokenKey = "rankingsGithubToken";
    const repoApi = "https://api.github.com/repos/poptins/poptin-agent-dashboard";
    const workflow = repoApi + "/actions/workflows/refresh-rankings.yml";
    let token = sessionStorage.getItem(tokenKey);
    const authHelp = "Use a fine-grained GitHub token for poptin-agent-dashboard with Actions: Read and write. It stays in this browser session.";
    if (!token) token = window.prompt(authHelp)?.trim();
    if (!token) { status.textContent = "Ranking check not started."; return; }
    const headers = {"Accept":"application/vnd.github+json","Authorization":"Bearer " + token,"X-GitHub-Api-Version":"2022-11-28"};
    const requestId = crypto.randomUUID();
    const expectedTitle = "Ranking " + target.id + " · " + requestId;
    refresh.disabled = true;
    refresh.textContent = "↻ Checking rankings…";
    status.textContent = "Starting a ranking check for " + target.name + "…";
    try {
      const response = await fetch(workflow + "/dispatches", {
        method: "POST", headers: {...headers,"Content-Type":"application/json"},
        body: JSON.stringify({ref:"main",inputs:{connector:target.id,request_id:requestId}})
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) sessionStorage.removeItem(tokenKey);
        throw Error("GitHub did not start the check (" + response.status + "). " + authHelp);
      }
      sessionStorage.setItem(tokenKey, token);
      const fetchRuns = async () => {
        const r = await fetch(workflow + "/runs?event=workflow_dispatch&per_page=15", {headers,cache:"no-store"});
        if (!r.ok) throw Error("GitHub accepted the request, but the run status is unavailable.");
        return (await r.json()).workflow_runs?.find(run => run.display_title === expectedTitle);
      };
      for (let i=0; i<140; i++) {
        const run = await fetchRuns();
        if (run?.status === "completed") {
          if (run.conclusion !== "success") throw Error("Could not complete the check for " + target.name + ". Existing ranks were kept wherever no new measurement was verified.");
          const snapshot = await fetch(repoApi + "/contents/rankings-data.js?ref=main", {headers:{...headers,Accept:"application/vnd.github.raw+json"},cache:"no-store"});
          const prefix = "window.poptinDirectoryRankings = ";
          const data = (await snapshot.text()).trimEnd();
          const start = data.indexOf(prefix);
          if (!snapshot.ok || start < 0 || !data.endsWith(";")) throw Error("The check finished, but the published snapshot couldn’t be loaded.");
          window.poptinDirectoryRankings = JSON.parse(data.slice(start+prefix.length,-1));
          render();
          status.textContent = "Ranking check finished for " + target.name + ". Unverified searches kept their prior observations.";
          return;
        }
        status.textContent = (run?.status === "in_progress" ? "Checking " : "Queued: ") + target.name;
        await new Promise(resolve=>setTimeout(resolve,8000));
      }
      status.textContent = "GitHub accepted the check for " + target.name + "; it may still be running.";
    } catch (error) {
      status.textContent = error.message || "The new ranking check could not be verified.";
    } finally {
      refresh.disabled = false;
      refresh.textContent = "↻ Refresh";
    }
  };

  connectorInput.replaceChildren(...connectors.map(c => option(c.id, c.name)));
  positionInput.replaceChildren(option("", "Choose a result"), ...Array.from({ length: 50 }, (_, i) => option(String(i + 1), "#" + (i + 1))), option("outside", "Not in first 50"));
  connectorInput.addEventListener("change", pickConnector);
  sortInput.addEventListener("change", render);
  button.addEventListener("click", () => showRankings(view.hidden));
  calendarButton.addEventListener("click", () => {
    if (!view.hidden) {
      rememberRankings(false);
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
    if (!connector.keywords.includes(keywordInput.value) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !dateInput.checkValidity() || (!isRank(rank) && rank !== "outside")) return;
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
