// Member 4: JavaScript, SVG graph and frontend-backend integration

const TOTAL_ROUNDS = 20;

// Shortcut to get an element by its id
const $ = (id) => document.getElementById(id);

let results = [];   // all rounds received from Flask
let events = {};    // congestion events from Flask, by round number
let settings = null;// settings used for the current run
let shown = 0;      // how many rounds are on screen
let timer = null;   // animation timer
let runId = 0;      // changes on Reset, so old replies are ignored

// ---------- 1. Read the form ----------
function readWholeNumber(id, label, min, max) {
    const value = Number($(id).value);
    if ($(id).value.trim() === "" || !Number.isInteger(value) || value < min || value > max) {
        throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
    }
    return value;
}

function readSettings() {
    return {
        rounds: TOTAL_ROUNDS,
        capacity: readWholeNumber("capacity", "Network capacity", 0, 1000),
        initial_ssthresh: readWholeNumber("ssthresh", "Initial ssthresh", 1, 1000),
        loss_round: readWholeNumber("loss-round", "Congestion round", 0, TOTAL_ROUNDS),
        loss_type: $("loss-type").value
    };
}

// ---------- 2. Talk to the backend ----------
async function loadResults() {
    if (results.length) return true;          // already loaded

    let body;
    try {
        body = readSettings();
    } catch (error) {
        setStatus(error.message, true);
        return false;
    }

    const myRun = runId;
    try {
        const response = await fetch("/simulate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (myRun !== runId) return false;    // Reset was pressed meanwhile
        settings = body;
        results = data.simulation.results;
        events = {};
        data.simulation.events.forEach((e) => { events[e.round] = e; });
        return true;
    } catch (error) {
        setStatus(`Could not get data from the server: ${error.message}`, true);
        return false;
    }
}

// ---------- 3. Update the screen ----------
function setStatus(message, isLoss = false) {
    $("status").textContent = message;
    $("status").classList.toggle("status-bar--loss", isLoss);
}

function render() {
    const visible = results.slice(0, shown);
    const last = visible[visible.length - 1];

    const sum = (key) => visible.reduce((total, r) => total + r[key], 0);

    $("stat-round").textContent = last ? last.round : 0;
    $("stat-cwnd").textContent = last ? last.cwnd : 1;
    $("stat-ssthresh").textContent = last ? last.ssthresh : $("ssthresh").value;
    $("stat-state").textContent = last ? (last.event || last.phase) : "Slow Start";
    $("stat-sent").textContent = sum("sent");
    $("stat-delivered").textContent = sum("delivered");
    $("stat-lost").textContent = sum("lost");

    renderTable(visible);
    renderGraph(visible);
}

function renderTable(rows) {
    const styles = { "Slow Start": "state-slow", "Congestion Avoidance": "state-avoid" };
    $("results-body").innerHTML = rows.map((r) => {
        const state = r.event ? `${r.phase} (${r.event})` : r.phase;
        return `<tr class="${r.event ? "row-loss" : ""}">
            <td>${r.round}</td><td>${r.cwnd}</td><td>${r.ssthresh}</td>
            <td class="${r.event ? "" : styles[r.phase] || ""}">${state}</td>
            <td>${r.lost}</td></tr>`;
    }).join("");
    const box = document.querySelector(".table-wrapper");
    box.scrollTop = box.scrollHeight;         // keep the newest row visible
}

// ---------- 4. Draw the SVG graph ----------
function renderGraph(rows) {
    // Scale is based on the full run, so the axes do not jump while animating.
    // A very large ssthresh (e.g. 1000) is not allowed to squash the cwnd line.
    const maxCwnd = Math.max(1, ...results.map((r) => r.cwnd));
    const maxSsthresh = Math.max(1, ...results.map((r) => r.ssthresh));
    const max = Math.max(maxCwnd, Math.min(maxSsthresh, maxCwnd * 2), 8);
    const top = Math.ceil(max / 8) * 8;

    const step = 540 / (TOTAL_ROUNDS - 1);
    const x = (round) => 40 + (round - 1) * step;
    const y = (value) => 240 - (Math.min(value, top) / top) * 220;

    let svg = "";

    // Coloured background for each phase
    rows.forEach((r) => {
        const zone = { "Slow Start": "zone--slow", "Congestion Avoidance": "zone--avoid" }[r.phase];
        if (!zone) return;
        const left = Math.max(40, x(r.round) - step / 2);
        const right = Math.min(580, x(r.round) + step / 2);
        svg += `<rect class="zone ${zone}" x="${left}" y="20" width="${right - left}" height="220"/>`;
    });

    // Axes and labels
    svg += `<line class="axis" x1="40" y1="240" x2="580" y2="240"/>
            <line class="axis" x1="40" y1="20" x2="40" y2="240"/>`;
    [0, top / 2, top].forEach((v) => {
        svg += `<text class="axis-text axis-text--y" x="34" y="${y(v) + 4}">${v}</text>`;
    });
    for (let round = 1; round <= TOTAL_ROUNDS; round++) {
        svg += `<text class="axis-text axis-text--x" x="${x(round)}" y="258">${round}</text>`;
    }
    svg += `<text class="axis-title" x="310" y="282">Round (RTT)</text>`;

    // Network capacity line, if it fits on the graph
    if (settings && settings.capacity > 0 && settings.capacity <= top) {
        const cy = y(settings.capacity);
        svg += `<line x1="40" y1="${cy}" x2="580" y2="${cy}" stroke="#B91C1C"
                 stroke-width="1.5" stroke-dasharray="2 4"/>
                <text x="578" y="${cy - 5}" text-anchor="end" font-size="11"
                 fill="#B91C1C">capacity ${settings.capacity}</text>`;
    }

    // cwnd line, ssthresh line, points and loss markers
    if (rows.length) {
        const cwnd = rows.map((r) => `${x(r.round)},${y(r.cwnd)}`).join(" ");
        const ssthresh = rows.map((r) => `${x(r.round)},${y(r.ssthresh)}`).join(" ");
        svg += `<polyline class="line-ssthresh" points="${ssthresh}"/>
                <polyline class="line-cwnd" points="${cwnd}"/>`;
        rows.forEach((r) => {
            const label = r.event ? `, ${r.event}, ${r.lost} lost` : "";
            svg += `<circle class="${r.event ? "loss-dot" : ""}" fill="#0F766E"
                     cx="${x(r.round)}" cy="${y(r.cwnd)}" r="${r.event ? 7 : 3}">
                     <title>Round ${r.round}: cwnd ${r.cwnd}, ssthresh ${r.ssthresh}${label}</title></circle>`;
        });
    }

    $("graph").querySelector("svg").innerHTML = svg;
}

// ---------- 5. Buttons ----------
function showNextRound() {
    if (shown >= results.length) return pause();
    const r = results[shown++];
    render();
    if (r.event) {
        setStatus(`Round ${r.round}: ${r.lost} segment(s) lost. ${events[r.round].message}`, true);
    } else {
        setStatus(`Round ${r.round}: ${r.phase}, cwnd = ${r.cwnd}.`);
    }
    if (shown >= results.length) pause();
}

function pause() {
    clearInterval(timer);
    timer = null;
}

async function start() {
    if (!(await loadResults()) || timer) return;
    timer = setInterval(showNextRound, Math.max(0, Number($("delay").value) || 0));
}

async function step() {
    pause();
    if (await loadResults()) showNextRound();
}

async function runAll() {
    pause();
    if (!(await loadResults())) return;
    shown = results.length;
    render();
    const lossCount = results.filter((r) => r.event).length;
    setStatus(`Completed ${TOTAL_ROUNDS} rounds with ${lossCount} congestion event(s).`);
}

function reset() {
    pause();
    runId++;
    results = [];
    events = {};
    settings = null;
    shown = 0;
    render();
    setStatus("Ready. Press Start or Step.");
}

$("btn-start").addEventListener("click", start);
$("btn-step").addEventListener("click", step);
$("btn-pause").addEventListener("click", pause);
$("btn-reset").addEventListener("click", reset);
$("btn-run20").addEventListener("click", runAll);

// Changing a setting starts a fresh run
["capacity", "ssthresh", "loss-round", "loss-type"].forEach((id) => {
    $(id).addEventListener("change", reset);
});

reset();   // removes the sample data written in the HTML
