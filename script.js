"use strict";

const $ = id => document.getElementById(id);

const pageInfo = {
  dashboard: ["Dashboard", "Your performance and learning overview."],
  sports: ["Sports Centre", "Review available historical team performance."],
  probability: ["Probability Lab", "Explore data and understand statistics."],
  learning: ["Learning Hub", "Build your understanding of uncertainty."],
  settings: ["Settings", "Personalise your HOLICK workspace."]
};

// ---------------- PAGE NAVIGATION ----------------

function showPage(page) {
  if (!pageInfo[page]) page = "dashboard";

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active-page", section.id === page);
  });

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  $("page-title").textContent = pageInfo[page][0];
  $("page-subtitle").textContent = pageInfo[page][1];

  if (location.hash !== "#" + page) {
    history.replaceState(null, "", "#" + page);
  }

  $("sidebar").classList.remove("sidebar-open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

window.addEventListener("hashchange", () => {
  showPage(location.hash.slice(1));
});


// MOBILE MENU

document.addEventListener("DOMContentLoaded", function () {
  const mobileMenu = document.getElementById("mobile-menu");
  const sidebar = document.getElementById("sidebar");

  if (!mobileMenu || !sidebar) {
    console.log("Mobile menu or sidebar not found.");
    return;
  }

  mobileMenu.onclick = function () {
    sidebar.classList.toggle("sidebar-open");
    console.log("Menu clicked!");
  };
});


// ---------------- SAFE LOCAL STORAGE ----------------

function getSaved(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    console.warn("Browser storage is unavailable.");
  }
}

function removeSaved(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    console.warn("Browser storage is unavailable.");
  }
}

// ---------------- PROBABILITY LAB ----------------

const datasets = {
  sampleA: [1.2, 1.5, 2, 2.5, 3, 3.5, 4],
  sampleB: [2, 2.2, 2.4, 2.6, 3, 5, 8],
  custom: []
};

let currentDataset = "sampleA";
let observations = [...datasets.sampleA];

function mean(data) {
  if (!data.length) return null;
  return data.reduce((sum, value) => sum + value, 0) / data.length;
}

function median(data) {
  if (!data.length) return null;

  const sorted = [...data].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function standardDeviation(data) {
  if (!data.length) return null;

  const average = mean(data);
  const variance = data.reduce(
    (sum, value) => sum + (value - average) ** 2,
    0
  ) / data.length;

  return Math.sqrt(variance);
}

function format(value) {
  return value === null ? "—" : value.toFixed(2);
}

function loadCustomDataset() {
  try {
    const saved = JSON.parse(getSaved("holick_custom_data", "[]"));

    if (Array.isArray(saved)) {
      datasets.custom = saved
        .filter(value => typeof value === "number" && Number.isFinite(value))
        .slice(0, 5000);
    }
  } catch {
    datasets.custom = [];
  }
}

function saveCustomDataset() {
  save("holick_custom_data", JSON.stringify(datasets.custom));
}

function updateLab() {
  $("lab-count").textContent = observations.length;
  $("lab-mean").textContent = format(mean(observations));
  $("lab-median").textContent = format(median(observations));
  $("lab-deviation").textContent = format(standardDeviation(observations));
  $("dash-count").textContent = observations.length;

  if (observations.length === 0) {
  showEmpty(
    $("lab-message"),
    "Your dataset is empty. Add a number or choose a sample dataset to begin."
  );
}

  renderDistribution();
  renderHistory();
}

function renderDistribution() {
  const container = $("lab-distribution");
  container.replaceChildren();

  if (!observations.length) {
    container.textContent = "No values yet. Add some data to see the distribution.";
    return;
  }

  const min = Math.min(...observations);
  const max = Math.max(...observations);
  const binCount = Math.min(5, observations.length);
  const range = max - min || 1;
  const binWidth = range / binCount;

  const bins = Array.from({ length: binCount }, (_, index) => ({
    count: 0,
    label: min === max
      ? format(min)
      : `${format(min + index * binWidth)} – ${format(
          index === binCount - 1 ? max : min + (index + 1) * binWidth
        )}`
  }));

  observations.forEach(value => {
    const index = min === max
      ? 0
      : Math.min(binCount - 1, Math.floor((value - min) / binWidth));

    bins[index].count++;
  });

  bins.forEach(bin => {
    const row = document.createElement("div");
    row.className = "bar-row";

    const label = document.createElement("span");
    label.textContent = bin.label;

    const track = document.createElement("div");
    track.className = "bar-track";

    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(bin.count / observations.length) * 100}%`;

    const count = document.createElement("strong");
    count.textContent = bin.count;

    track.append(fill);
    row.append(label, track, count);
    container.append(row);
  });
}

function renderHistory() {
  const container = $("lab-history");
  container.replaceChildren();

  if (!observations.length) {
    container.textContent = "No values have been added.";
    return;
  }

  observations.slice(-10).reverse().forEach((value, index) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const name = document.createElement("span");
    name.textContent = `Value ${Math.min(10, observations.length) - index}`;

    const number = document.createElement("strong");
    number.textContent = String(value);

    row.append(name, number);
    container.append(row);
  });
}

$("dataset-select").addEventListener("change", event => {
  currentDataset = event.target.value;
  observations = [...datasets[currentDataset]];

  $("lab-message").textContent = currentDataset === "custom"
    ? "Your saved dataset is selected."
    : "Sample dataset loaded.";

  updateLab();
});

function addValue() {
  const input = $("lab-input");
  const raw = input.value.trim();
  const value = Number(raw);

  if (!raw || !Number.isFinite(value)) {
    showError(
  $("lab-message"),
  "Please enter a valid number. Letters and empty values are not accepted."
);
    input.focus();
    return;
  }

  if (currentDataset !== "custom") {
    currentDataset = "custom";
    $("dataset-select").value = "custom";
    observations = [...datasets.custom];
  }

  if (observations.length >= 5000) {
 showError(
  $("lab-message"),
  "Your dataset has reached the 5,000-value limit. Clear some values before adding more."
);
    return;
  }

  observations.push(value);
  datasets.custom = [...observations];
  saveCustomDataset();

  input.value = "";
  showSuccess($("lab-message"), "Your value has been added successfully.");
  updateLab();
}

$("lab-add").addEventListener("click", addValue);

$("lab-input").addEventListener("keydown", event => {
  if (event.key === "Enter") addValue();
});

$("lab-clear").addEventListener("click", () => {
  if (currentDataset !== "custom") {
    $("lab-message").textContent = "Select My own dataset before clearing it.";
    return;
  }

  if (!confirm("Clear your saved dataset?")) return;

  observations = [];
  datasets.custom = [];
  saveCustomDataset();

 showSuccess($("lab-message"), "Your saved dataset has been cleared.");
  updateLab();
});

$("calculateProbability").addEventListener("click", () => {
  const successRaw = $("successfulOutcomes").value.trim();
  const totalRaw = $("totalOutcomes").value.trim();

  const success = Number(successRaw);
  const total = Number(totalRaw);
  const result = $("probabilityResult");

  if (
    !successRaw || !totalRaw ||
    !Number.isInteger(success) ||
    !Number.isInteger(total) ||
    success < 0 || total <= 0 || success > total
  ) {
 showError(
  result,
  "Enter valid whole numbers. The total must be greater than zero, and successful outcomes cannot exceed the total."
);
    return;
  }

  const percentage = (success / total) * 100;
  result.replaceChildren();

  result.classList.remove(
  "status-error",
  "status-empty",
  "status-loading"
);

  const heading = document.createElement("h2");
  heading.textContent = `${percentage.toFixed(2)}%`;

  const explanation = document.createElement("p");
  explanation.textContent =
    `${success} out of ${total} observations. This describes the data entered, not a guarantee about a future event.`;

  result.append(heading, explanation);
});

$("export-data").addEventListener("click", () => {
  if (!observations.length) {
   showEmpty($("lab-message"), "There are no values to export. Add data first.");
    return;
  }

  const rows = [
    ["Observation", "Value"],
    ...observations.map((value, index) => [index + 1, value])
  ];

  const csv = rows.map(row => row.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "holick-report.csv";
  document.body.append(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
});

// ---------------- SPORTS CENTRE ----------------

// These are selected clubs from each league, not a complete league roster.

const leagues = {
  football: {
    England: {
      "Premier League": [
        "Arsenal", "Aston Villa", "Bournemouth", "Brentford",
        "Brighton", "Chelsea", "Crystal Palace", "Everton",
        "Fulham", "Liverpool"
      ],
      Championship: [
        "Blackburn Rovers", "Bristol City", "Burnley", "Cardiff City",
        "Coventry City", "Derby County", "Hull City", "Leeds United",
        "Middlesbrough", "Norwich City"
      ]
    },
    Spain: {
      "La Liga": [
        "Real Madrid", "Barcelona", "Atletico Madrid",
        "Athletic Bilbao", "Real Sociedad", "Real Betis",
        "Villarreal", "Valencia", "Sevilla", "Girona"
      ]
    },
    Germany: {
      Bundesliga: [
        "Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen",
        "RB Leipzig", "Eintracht Frankfurt", "VfB Stuttgart",
        "Wolfsburg", "Werder Bremen", "SC Freiburg", "Mainz"
      ]
    },
    Italy: {
      "Serie A": [
        "Inter", "AC Milan", "Juventus", "Napoli", "Roma",
        "Lazio", "Atalanta", "Fiorentina", "Bologna", "Torino"
      ]
    },
    France: {
      "Ligue 1": [
        "Paris Saint-Germain", "Marseille", "Monaco", "Lyon",
        "Lille", "Nice", "Lens", "Rennes", "Strasbourg", "Toulouse"
      ]
    },
    Netherlands: {
      Eredivisie: [
        "Ajax", "PSV Eindhoven", "Feyenoord", "AZ Alkmaar",
        "FC Twente", "Utrecht", "Heerenveen", "NEC Nijmegen",
        "Sparta Rotterdam", "Groningen"
      ]
    },
    Portugal: {
      "Primeira Liga": [
        "Benfica", "Porto", "Sporting CP", "Braga",
        "Vitoria Guimaraes", "Famalicao", "Moreirense",
        "Rio Ave", "Boavista", "Estoril"
      ]
    }
  },

  basketball: {
    USA: {
      NBA: [
        "Atlanta Hawks", "Boston Celtics", "Brooklyn Nets",
        "Charlotte Hornets", "Chicago Bulls", "Cleveland Cavaliers",
        "Dallas Mavericks", "Denver Nuggets", "Golden State Warriors",
        "Houston Rockets", "Los Angeles Clippers", "Los Angeles Lakers",
        "Miami Heat", "Milwaukee Bucks", "New York Knicks",
        "Oklahoma City Thunder", "Philadelphia 76ers",
        "Phoenix Suns", "Toronto Raptors"
      ]
    }
  }
};


const SPORTS_API = "https://www.thesportsdb.com/api/v1/json/123";


function fillCountryOptions() {
  const sport = $("sports-type").value;
  const countrySelect = $("sports-country");

  countrySelect.replaceChildren();

  const countries = Object.keys(leagues[sport] || {});

  countries.forEach(country => {
    const option = document.createElement("option");
    option.value = country;
    option.textContent = country;
    countrySelect.append(option);
  });

  fillLeagueOptions();
}

function fillLeagueOptions() {
  const sport = $("sports-type").value;
  const country = $("sports-country").value;
  const leagueSelect = $("sports-league");

  leagueSelect.replaceChildren();

  const availableLeagues = Object.keys(
    leagues[sport]?.[country] || {}
  );

  availableLeagues.forEach(league => {
    const option = document.createElement("option");
    option.value = league;
    option.textContent = league;
    leagueSelect.append(option);
  });

  fillTeamOptions();
}

function fillTeamOptions() {
  const sport = $("sports-type").value;
  const country = $("sports-country").value;
  const league = $("sports-league").value;
  const teamSelect = $("sports-team");

  teamSelect.replaceChildren();

  const teams = leagues[sport]?.[country]?.[league] || [];

  teams.forEach(team => {
    const option = document.createElement("option");
    option.value = team;
    option.textContent = team;
    teamSelect.append(option);
  });
}

$("sports-type").addEventListener("change", fillCountryOptions);
$("sports-country").addEventListener("change", fillLeagueOptions);
$("sports-league").addEventListener("change", fillTeamOptions);


function setSportsMessage(message, type = "info") {
  setStatus($("sports-message"), message, type);
}


function resetSportsResults() {
  ["match-count", "team-wins", "team-draws", "team-losses"].forEach(id => {
    $(id).textContent = "—";
  });

  $("sports-summary").textContent = "No performance summary loaded.";
  $("sports-history").textContent = "No match records loaded yet.";
}

function safeScore(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function createMatchRow(event, selectedTeam) {
  const home = event.strHomeTeam || "Home team";
  const away = event.strAwayTeam || "Away team";
  const homeScore = safeScore(event.intHomeScore);
  const awayScore = safeScore(event.intAwayScore);

  const row = document.createElement("div");
  row.className = "history-item match-item";

  const details = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = `${home} vs ${away}`;

  const date = document.createElement("small");
  date.textContent = event.dateEvent || "Date not supplied";

  details.append(title, date);

  const score = document.createElement("strong");
  score.textContent = homeScore === null || awayScore === null
    ? "Score unavailable"
    : `${homeScore} – ${awayScore}`;

  row.append(details, score);
  return row;
}


async function analyseTeam() {
  const sport = $("sports-type").value;
  const teamName = $("sports-team").value;
  const country = $("sports-country").value;
  const league = $("sports-league").value;

  const isBasketball = sport === "basketball";
  const scoreUnit = isBasketball ? "points" : "goals";

  resetSportsResults();
  $("sports-team-title").textContent = teamName;
 showLoading(
  $("sports-message"),
  `Retrieving historical records for ${teamName}...`
);

  const button = $("analyse-team");
  button.disabled = true;
  button.textContent = "Loading…";

  try {
    const searchUrl =
      `${SPORTS_API}/searchteams.php?t=${encodeURIComponent(teamName)}`;

    const searchResponse = await fetch(searchUrl);

    if (!searchResponse.ok) {
      throw new Error("The sports data provider did not respond.");
    }

    const searchData = await searchResponse.json();
    const teams = searchData.teams || [];

    const matchedTeam = teams.find(team =>
      (team.strTeam || "").trim().toLowerCase() ===
      teamName.trim().toLowerCase()
    );

    if (!matchedTeam) {
  showEmpty(
    $("sports-message"),
    `We couldn't find historical records for ${teamName}. Please check the selected team or try another one.`
  );
  return;
}

    const historyUrl =
      `${SPORTS_API}/eventslast.php?id=${encodeURIComponent(matchedTeam.idTeam)}`;

    const historyResponse = await fetch(historyUrl);

    if (!historyResponse.ok) {
      throw new Error("Past match records could not be retrieved.");
    }

    const historyData = await historyResponse.json();

    const events = (historyData.results || historyData.events || [])
      .filter(event => event.strHomeTeam && event.strAwayTeam);

    if (!events.length) {
  showEmpty(
    $("sports-message"),
    `No past match records are currently available for ${teamName}. Try another team or check again later.`
  );
  return;
}

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let scored = 0;
    let conceded = 0;
    let counted = 0;

    const teamId = String(matchedTeam.idTeam);
    const verifiedEvents = [];

    events.forEach(event => {
      const homeScore = safeScore(event.intHomeScore);
      const awayScore = safeScore(event.intAwayScore);

      if (homeScore === null || awayScore === null) return;

      const isHome = String(event.idHomeTeam) === teamId;
      const isAway = String(event.idAwayTeam) === teamId;

      if (!isHome && !isAway) return;

      verifiedEvents.push(event);

      const teamScore = isHome ? homeScore : awayScore;
      const opponentScore = isHome ? awayScore : homeScore;

      scored += teamScore;
      conceded += opponentScore;
      counted++;

      if (teamScore > opponentScore) wins++;
      else if (teamScore === opponentScore) draws++;
      else losses++;
    });

    if (!counted) {
  showEmpty(
    $("sports-message"),
    `Match records were found, but they did not contain enough verified scores to analyse ${teamName}.`
  );
  return;
}

    const metricCards = document.querySelectorAll(
  "#sports-metrics .stat-card"
);

const metricLabels = isBasketball
  ? ["Games found", "Wins", "Losses", "Average points"]
  : ["Matches found", "Wins", "Draws", "Losses"];

const metricValues = isBasketball
  ? [
      counted,
      wins,
      losses,
      (scored / counted).toFixed(1)
    ]
  : [counted, wins, draws, losses];

metricCards.forEach((card, index) => {
  card.querySelector("p").textContent = metricLabels[index];
  card.querySelector("strong").textContent = metricValues[index];
  card.querySelector("small").textContent = isBasketball
    ? "Based on available historical records"
    : "In returned records";
});

$("sports-summary").replaceChildren();

const winPercentage = (wins / counted) * 100;

const recentForm = verifiedEvents
  .slice(0, 5)
  .map(event => {
    const isHome = String(event.idHomeTeam) === teamId;
    const teamScore = safeScore(
      isHome ? event.intHomeScore : event.intAwayScore
    );
    const opponentScore = safeScore(
      isHome ? event.intAwayScore : event.intHomeScore
    );

    if (teamScore === null || opponentScore === null) return null;

    if (teamScore > opponentScore) return "W";
    if (teamScore < opponentScore) return "L";
    return "D";
  })
  .filter(Boolean)
  .join(" · ");

    const summaryLines = [
      `Sport: ${isBasketball ? "Basketball" : "Football"}`,
      `Country: ${country}`,
      `League: ${league}`,
      `Matches with usable scores: ${counted}`,
      `Win percentage: ${winPercentage.toFixed(1)}%`,
      `Recent form (latest returned records): ${recentForm || "Unavailable"}`,
      `${isBasketball ? "Points" : "Goals"} scored: ${scored}`,
      `${isBasketball ? "Points" : "Goals"} allowed: ${conceded}`,
      `Score difference: ${scored - conceded}`,
      `Average ${scoreUnit} scored per match: ${(scored / counted).toFixed(2)}`,
      `Average ${scoreUnit} allowed per match: ${(conceded / counted).toFixed(2)}`
    ];

    summaryLines.forEach(line => {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      $("sports-summary").append(paragraph);
    });


const averageScored = scored / counted;
const averageConceded = conceded / counted;
const highestAverage = Math.max(
  averageScored,
  averageConceded,
  1
);

const chart = document.createElement("div");
chart.className = "performance-chart";

const chartTitle = document.createElement("h4");
chartTitle.textContent = "Scoring Performance";

chart.append(chartTitle);

[
  {
    label: "Average scored",
    value: averageScored
  },
  {
    label: "Average allowed",
    value: averageConceded
  }
].forEach(item => {
  const row = document.createElement("div");
  row.className = "performance-bar-row";

  const label = document.createElement("span");
  label.textContent = item.label;

  const track = document.createElement("div");
  track.className = "performance-bar-track";

  const fill = document.createElement("div");
  fill.className = "performance-bar-fill";
  fill.style.width =
    `${(item.value / highestAverage) * 100}%`;

  const value = document.createElement("strong");
  value.textContent = item.value.toFixed(1);

  track.append(fill);
  row.append(label, track, value);
  chart.append(row);
});

$("sports-summary").append(chart);


    $("sports-history").replaceChildren();

    verifiedEvents.forEach(event => {
      $("sports-history").append(
        createMatchRow(event, teamName)
      );
    });

    setSportsMessage(
  `Historical analysis loaded for ${teamName}. ` +
  `These are the available records returned by the provider, ` +
  `not a complete season report or a prediction.`,
  "success"
);

  } catch (error) {
    showError(
  $("sports-message"),
  error.message || "We couldn't retrieve the sports data. Please try again."
);

    $("sports-summary").textContent =
      "No verified performance summary is available. No figures have been invented.";

    $("sports-history").textContent =
      "No verified past results available.";

  } finally {
    button.disabled = false;
    button.textContent = "Analyse past performance";
  }
}


$("analyse-team").addEventListener("click", analyseTeam);

// ---------------- LEARNING HUB TABS ----------------


document.querySelectorAll("[data-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".learning-tab").forEach(panel => {
      panel.classList.toggle(
        "active-tab",
        panel.id === button.dataset.tab
      );
    });
  });
});

// FIX: Keep lesson links inside the Learning Hub
document.querySelectorAll("#learning .lesson-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();

    const targetId = link.getAttribute("href").substring(1);
    const target = document.getElementById(targetId);

    if (!target) return;

    const learningTab = target.closest(".learning-tab");

    if (learningTab) {
      document.querySelectorAll(".learning-tab").forEach(panel => {
        panel.classList.toggle("active-tab", panel === learningTab);
      });

      document.querySelectorAll("[data-tab]").forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.tab === learningTab.id
        );
      });
    }

    history.replaceState(null, "", "#" + targetId);

    setTimeout(() => {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 50);
  });
});

// ---------------- KNOWLEDGE CHECKS ----------------

document.querySelectorAll("[data-quiz]").forEach(button => {
  button.addEventListener("click", () => {
    $("flyx-quiz-feedback").textContent =
      button.dataset.quiz === "no"
        ? "Correct. Past observations do not prove what an independent future result will be."
        : "Not quite. A short sequence does not establish what the next independent result will be.";
  });
});

document.querySelectorAll("[data-aviator-quiz]").forEach(button => {
  button.addEventListener("click", () => {
    $("aviator-quiz-feedback").textContent =
      button.dataset.aviatorQuiz === "no"
        ? "Correct. An independent event is not guaranteed to produce the opposite result."
        : "Not quite. Independent events do not guarantee an opposite result.";
  });
});

// ---------------- HOLICK MENTOR ----------------


// ---------------- HOLICK MENTOR ----------------

function mentorReply(question) {
  const q = question.toLowerCase();

  if (q.includes("mean") || q.includes("average")) {
    return "The mean is the average. Add all values together and divide by the number of values.";
  }

  if (q.includes("median")) {
    return "The median is the middle value after sorting numbers from smallest to largest.";
  }

  if (q.includes("standard deviation") || q.includes("spread")) {
    return "Standard deviation describes how spread out values are around their average.";
  }

  if (q.includes("probability") || q.includes("chance")) {
    return "Probability describes how likely an event is. It ranges from 0% to 100%.";
  }

  if (q.includes("random") || q.includes("independent") || q.includes("streak")) {
    return "Randomness means an outcome is uncertain. A streak does not prove what happens next.";
  }

  if (q.includes("dataset") || q.includes("my data")) {
    return `Your current dataset contains ${observations.length} values. Its mean is ${format(mean(observations))}.`;
  }

  return "I can explain probability, mean, median, standard deviation, randomness and datasets. Try asking about one of these topics.";
}

function addChatMessage(message, role) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role}`;
  bubble.textContent = message;

  $("chatMessages").append(bubble);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

function sendMentorQuestion(question) {
  if (!question.trim()) return;

  addChatMessage(question, "user");
  addChatMessage(mentorReply(question), "assistant");
}

$("mentorForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("mentorInput");
  const question = input.value.trim();

  if (!question) return;

  sendMentorQuestion(question);
  input.value = "";
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    sendMentorQuestion(button.textContent);
  });
});

// ---------------- SETTINGS ----------------

function loadSettings() {
  const savedName = getSaved("holick_display_name", "");

  if (savedName) {
    $("display-name").value = savedName;
    $("profile-name").textContent = savedName.toUpperCase();
  }

  const darkMode = getSaved("holick_dark_mode", "true") === "true";
  $("theme-toggle").checked = darkMode;
  document.body.classList.toggle("light-theme", !darkMode);

  const notifications = getSaved("holick_notifications", "false") === "true";
  $("notification-toggle").checked = notifications;
}

$("save-settings").addEventListener("click", () => {
  const name = $("display-name").value.trim();

  if (!name) {
    $("settings-message").textContent = "Please enter a display name.";
    return;
  }

  save("holick_display_name", name);
  $("profile-name").textContent = name.toUpperCase();
  $("settings-message").textContent = "Your display name has been saved.";
});

$("reset-settings").addEventListener("click", () => {
  removeSaved("holick_display_name");
  $("display-name").value = "";
  $("profile-name").textContent = "HOLICK USER";
  $("settings-message").textContent = "Your display name has been reset.";
});

$("theme-toggle").addEventListener("change", event => {
  const darkMode = event.target.checked;
  document.body.classList.toggle("light-theme", !darkMode);
  save("holick_dark_mode", String(darkMode));
});

$("notification-toggle").addEventListener("change", async event => {
  const toggle = event.target;

  if (!toggle.checked) {
    save("holick_notifications", "false");
    $("notification-message").textContent = "Learning reminders are off.";
    return;
  }

  if (!("Notification" in window)) {
    toggle.checked = false;
    $("notification-message").textContent =
      "This browser does not support notifications.";
    return;
  }

  try {
    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      save("holick_notifications", "true");
      $("notification-message").textContent =
        "Browser permission granted. HOLICK can request notifications when a reminder feature is configured.";
    } else {
      toggle.checked = false;
      save("holick_notifications", "false");
      $("notification-message").textContent =
        "Permission was not granted. Notifications remain off.";
    }
  } catch {
    toggle.checked = false;
    $("notification-message").textContent =
      "Your browser could not enable notifications.";
  }
});

// ---------------- STARTUP ----------------

function startHOLICK() {
  loadCustomDataset();
  loadSettings();

  observations = [...datasets.sampleA];
  currentDataset = "sampleA";
  $("dataset-select").value = "sampleA";

  updateLab();
  fillCountryOptions();

  showPage(location.hash.replace("#", "") || "dashboard");

  console.info("HOLICK is ready.");
}

startHOLICK();

// ---------------- PROBABILITY DEMONSTRATION ----------------

const runProbabilityDemo = $("runProbabilityDemo");

if (runProbabilityDemo) {
  runProbabilityDemo.addEventListener("click", () => {
    let outcomeA = 0;
    let outcomeB = 0;

    const totalEvents = 100;

    for (let i = 0; i < totalEvents; i++) {
      if (Math.random() < 0.5) {
        outcomeA++;
      } else {
        outcomeB++;
      }
    }

    const result = $("probabilityDemoResult");

    result.replaceChildren();

    const heading = document.createElement("strong");
    heading.textContent = "100 sample events completed";

    const first = document.createElement("p");
    first.textContent = `Outcome A: ${outcomeA}`;

    const second = document.createElement("p");
    second.textContent = `Outcome B: ${outcomeB}`;

    const explanation = document.createElement("p");
    explanation.textContent =
      "These are randomly generated educational results. " +
      "The proportions can change each time, and they do not predict real game outcomes.";

    result.append(heading, first, second, explanation);
  });
}


// ---------------- LANDING PAGE NAVIGATION ----------------

const landingPage = document.getElementById("landing-page");
const appShell = document.querySelector(".app-shell");

const enterButtons = [
  document.getElementById("enterHolick"),
  document.getElementById("enterHolickTop")
];

enterButtons.forEach(button => {
  if (!button || !landingPage || !appShell) return;

  button.addEventListener("click", event => {
    event.preventDefault();

    landingPage.classList.add("landing-hidden");
    appShell.classList.add("holick-app-visible");

    showPage("dashboard");
  });
});


// ===================================
// HOLICK - SYSTEM FEEDBACK FUNCTIONS
// ===================================

function setStatus(container, message, type = "info") {
  if (!container) return;

  container.textContent = message;

  container.classList.remove(
    "status-loading",
    "status-empty",
    "status-error",
    "status-success"
  );

  if (type !== "info") {
    container.classList.add(`status-${type}`);
  }

  if (type === "error") {
    container.setAttribute("role", "alert");
  } else {
    container.setAttribute("role", "status");
  }

  container.setAttribute("aria-live", "polite");
}

function showLoading(container, message = "Loading information. Please wait.") {
  setStatus(container, message, "loading");
}

function showEmpty(container, message = "There is no information to display yet.") {
  setStatus(container, message, "empty");
}

function showError(container, message = "Something went wrong. Please try again.") {
  setStatus(container, message, "error");
}

function showSuccess(container, message) {
  setStatus(container, message, "success");
}
