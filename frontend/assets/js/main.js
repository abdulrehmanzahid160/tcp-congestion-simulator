// Member 4: JavaScript, SVG graph and frontend-backend integration

const TOTAL_ROUNDS = 20;
const INITIAL_SSTHRESH = 16;   // fixed in the backend for now

// Shortcut to get an element by its id
const $ = (id) => document.getElementById(id);

let results = [];   // all rounds received from Flask
let shown = 0;      // how many rounds are on screen
let timer = null;   // animation timer
let runId = 0;      // changes on Reset, so old replies are ignored

// ---------- 1. Talk to the backend ----------
async function loadResults() {
    if (results.length) return true;          // already loaded

    const lossRound = Number($("loss-round").value);
    if (!Number.isInteger(lossRound) || lossRound < 0 || lossRound > TOTAL_ROUNDS) {
        setStatus(`Congestion round must be a whole number from 0 to ${TOTAL_ROUNDS}.`, true);
        return false;
    }

    // The backend always needs a loss round. For "0 = off" we ask for one
    // extra round, put the loss there, and then throw that round away.
    const body = lossRound === 0
        ? { rounds: TOTAL_ROUNDS + 1, loss_round: TOTAL_ROUNDS + 1 }
        : { rounds: TOTAL_ROUNDS, loss_round: lossRound };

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
        results = data.simulation.results.slice(0, TOTAL_ROUNDS);
        return true;
    } catch (error) {
        setStatus(`Could not get data from the server: ${error.message}`, true);
        return false;
    }
}

// ---------- 2. Update the screen ----------
function setStatus(message, isLoss = false) {
    $("status").textContent = message;
    $("status").classList.toggle("status-bar--loss", isLoss);
}

function render() {
    const visible = results.slice(0, shown);
    const last = visible[visible.length - 1];

    // Simple model: cwnd segments are sent each round, 1 is lost on congestion
    const sent = visible.reduce((sum, r) => sum + r.cwnd, 0);
    const lost = visible.filter((r) => r.phase === "Packet Loss").length;

    $("stat-round").textContent = last ? last.round : 0;
    $("stat-cwnd").textContent = last ? last.cwnd : 1;
    $("stat-ssthresh").textContent = last ? last.ssthresh : INITIAL_SSTHRESH;
    $("stat-state").textContent = last ? last.phase : "Slow Start";
    $("stat-sent").textContent = sent;
    $("stat-delivered").textContent = sent - lost;
    $("stat-lost").textContent = lost;

    renderTable(visible);
    renderGraph(visible);
}

function renderTable(rows) {
    const styles = { "Slow Start": "state-slow", "Congestion Avoidance": "state-avoid" };
    $("results-body").innerHTML = rows.map((r) => {
        const isLoss = r.phase === "Packet Loss";
        return `<tr class="${isLoss ? "row-loss" : ""}">
            <td>${r.round}</td><td>${r.cwnd}</td><td>${r.ssthresh}</td>
            <td class="${styles[r.phase] || ""}">${r.phase}</td>
            <td>${isLoss ? 1 : 0}</td></tr>`;
    }).join("");
    const box = document.querySelector(".table-wrapper");
    box.scrollTop = box.scrollHeight;         // keep the newest row visible
}

// ---------- 3. Draw the SVG graph ----------
function renderGraph(rows) {
    // Scale is based on the full run, so the axes do not jump while animating
    const max = Math.max(INITIAL_SSTHRESH, ...results.map((r) => Math.max(r.cwnd, r.ssthresh)));
    const top = Math.ceil(max / 8) * 8;

    const step = 540 / (TOTAL_ROUNDS - 1);
    const x = (round) => 40 + (round - 1) * step;
    const y = (value) => 240 - (value / top) * 220;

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

    // cwnd line, ssthresh line, points and loss marker
    if (rows.length) {
        const cwnd = rows.map((r) => `${x(r.round)},${y(r.cwnd)}`).join(" ");
        const ssthresh = rows.map((r) => `${x(r.round)},${y(r.ssthresh)}`).join(" ");
        svg += `<polyline class="line-ssthresh" points="${ssthresh}"/>
                <polyline class="line-cwnd" points="${cwnd}"/>`;
        rows.forEach((r) => {
            const isLoss = r.phase === "Packet Loss";
            svg += `<circle class="${isLoss ? "loss-dot" : ""}" fill="#0F766E"
                     cx="${x(r.round)}" cy="${y(r.cwnd)}" r="${isLoss ? 7 : 3}">
                     <title>Round ${r.round}: cwnd ${r.cwnd}, ssthresh ${r.ssthresh}</title></circle>`;
        });
    }

    $("graph").querySelector("svg").innerHTML = svg;
}

// ---------- 4. Buttons ----------
function showNextRound() {
    if (shown >= results.length) return pause();
    const r = results[shown++];
    render();
    const isLoss = r.phase === "Packet Loss";
    setStatus(isLoss
        ? `Round ${r.round}: Packet loss. cwnd reset to ${r.cwnd}, ssthresh is now ${r.ssthresh}.`
        : `Round ${r.round}: ${r.phase}, cwnd = ${r.cwnd}.`, isLoss);
    if (shown >= results.length) pause();
}

function pause() {
    clearInterval(timer);
    timer = null;
}

async function start() {
    if (!(await loadResults()) || timer) return;
    timer = setInterval(showNextRound, Math.max(0, Number($("delay").value)));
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
    setStatus(`Completed ${TOTAL_ROUNDS} rounds.`);
}

function reset() {
    pause();
    runId++;
    results = [];
    shown = 0;
    render();
    setStatus("Ready. Press Start or Step.");
}

$("btn-start").addEventListener("click", start);
$("btn-step").addEventListener("click", step);
$("btn-pause").addEventListener("click", pause);
$("btn-reset").addEventListener("click", reset);
$("btn-run20").addEventListener("click", runAll);
$("loss-round").addEventListener("change", reset);

// The backend does not support these settings yet, so lock them
["capacity", "ssthresh", "loss-type"].forEach((id) => {
    $(id).disabled = true;
    $(id).title = "Not supported by the backend yet";
});

reset();   // removes the sample data written in the HTML
