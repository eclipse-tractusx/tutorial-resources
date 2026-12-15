// Copyright (c) 2026 Catena-X Automotive Network e.V.
// Copyright (c) 2026 Contributors to the Eclipse Foundation
//
// See the NOTICE file(s) distributed with this work for additional
// information regarding copyright ownership.
//
// This program and the accompanying materials are made available under the
// terms of the Apache License, Version 2.0 which is available at
// https://www.apache.org/licenses/LICENSE-2.0.
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
// WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
// License for the specific language governing permissions and limitations
// under the License.
//
// AI Disclosure: This file was entirely AI-generated.
// The AI-generated portions are made available under CC0-1.0 and not subject
// to the project's license. The human contributor has reviewed and verified
// that the code is correct.
//
// SPDX-License-Identifier: Apache-2.0 AND CC0-1.0
// Assisted-By: Claude Code (claude-opus-5-5)

// The page: live when all four connectors answer, a replay of measured
// numbers otherwise (or with ?replay=1). ?run=1 starts the race on load.
// Without a server, on a static host, it shows a recorded run
// (js/recorded.js) as it looked live, and the buttons play it back.
//
// Live, the buttons ask the server to run an act and the page draws the
// act from the event stream (/api/events); in replay the same parts are
// driven by js/replay.js.

import { Bars } from './js/bars.js';
import { CallBook, totalsOf } from './js/calls.js';
import { CallDetail } from './js/calldetail.js';
import { CallList } from './js/calllist.js';
import { el, formatMiB, formatMs, formatRatio } from './js/dom.js';
import { Lanes } from './js/lanes.js';
import { FullView } from './js/fullview.js';
import { DataspaceMap } from './js/map.js';
import { dataURL, findRecording, isRecorded, recordingMeta, recordingsAvailable, runOf, shownRecording } from './js/recorded.js';
import { footprint, footprintKindName, playBoot, playRace, races, replayKindName } from './js/replay.js';
import { Resources } from './js/resources.js';
import { SpaceView } from './js/spaceview.js';
import { historyTable, raceTable, table } from './js/tables.js';
import { WalkthroughView } from './js/walkthrough.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const forcedReplay = params.get('replay') === '1';
const liveKindName = { go: 'Go connector', edc: 'Tractus-X EDC' };

const view = {
  map: new DataspaceMap($('map')),
  lanes: new Lanes($('lanes'), { onSelect: () => drawLaneCalls() }),
  boot: new Bars($('boot')),
  provision: new Bars($('provision')),
  resources: new Resources($('resources')),
  walk: new WalkthroughView({ list: $('walk-steps'), pane: $('walk-call'), reset: $('walk-reset'), tracks: $('walk-tracks'), status: $('walk-status'),
    onSend: (step) => walkthroughStep(step), onTrack: (track) => walkthroughStep('reset', { track }) }),
};

// playing: 'race' or 'boot' while a replay plays, else false.
const page = { server: null, mode: null, busy: null, playing: false, sending: false, flows: null, booting: new Set() };

// The calls between the programs, as the dashboard's capture reports them.
const book = new CallBook();
const calls = { detail: null, lanes: new Map(), drawing: false, space: null, full: null };

// --- talking to the server ----------------------------------------------------

// post sends an action; the header is what the server asks of its own page.
function post(path, body = {}) {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-speed-demo': '1' },
    body: JSON.stringify(body),
  }).catch(() => null);
}

// startAct keeps the buttons off until the server has answered, so a double
// click sends one request.
async function startAct(path, body = {}) {
  page.sending = true;
  chrome();
  const res = await post(path, body);
  page.sending = false;
  chrome();
  if (!res) return say('The dashboard does not answer.');
  if (res.status === 409) return say('Something is already running: wait until it is done.');
  if (!res.ok) return say(`The dashboard refused: ${(await res.json().catch(() => ({}))).error ?? res.status}`);
  return say('');
}

// walkthroughStep asks the server to run one step (or 'reset', with the
// track to start over on) and draws the walkthrough as the server then has it.
async function walkthroughStep(step, body = {}) {
  if (isRecorded()) return view.walk.problem('This is a recorded run, so it sends no calls. Run the demo on your machine to send them yourself.');
  view.walk.setSending(true, step === 'reset' ? null : step);
  const res = await post(`/api/walkthrough/${encodeURIComponent(step)}`, body);
  const answer = res ? await res.json().catch(() => null) : null;
  view.walk.sending = false;
  if (res?.ok && answer) return view.walk.show(answer);
  view.walk.draw();
  return view.walk.problem(answer?.error ?? (res ? `The dashboard refused: ${res.status}` : 'The dashboard does not answer.'));
}

// startRace runs the race with the settings at the top of the page, or
// plays the measured one back.
function startRace() {
  if (page.mode === 'replay') return replayRace();
  if (isRecorded()) return playRecordedRace();
  page.flows = chosenFlows();
  return startAct('/api/race', { flows: page.flows, sequential: $('sequential').checked });
}

// The choices the page offers; anything else (a changed page) falls back.
const flowChoices = [1, 3, 5];
function chosenFlows() {
  const flows = Number($('flows').value);
  return flowChoices.includes(flows) ? flows : 3;
}

function say(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

// performance.now() at the moment the server stamped an event.
const sinceServer = (at) => performance.now() - Math.max(0, Date.now() - at);

// --- modes ------------------------------------------------------------------

const readyCount = () => Object.values(page.server.connectors).filter((c) => c.ready).length;
const allReady = () => readyCount() === Object.keys(page.server.connectors).length;

function setupFor(mode) {
  const kindName = mode === 'replay' ? replayKindName : liveKindName;
  const { connectors } = page.server;
  const pairings = page.server.pairings.map((p) => ({
    ...p, label: `${kindName[connectors[p.consumer].kind]} → ${kindName[connectors[p.provider].kind]}`,
  }));
  return { connectors, pairings, kindName };
}

// inContact tells whether the page has a live dataspace to show: a
// connector answers, or the stack has run a race or a cold start. Measured
// numbers are for a dashboard that runs on its own. A stack that is
// starting, or a connector that is away for a moment, is still live:
// measured numbers must never show up between two live ones.
function inContact() {
  const { history, lastBoot } = page.server;
  return page.mode === 'live' || readyCount() > 0 || history.length > 0 || Boolean(lastBoot);
}

const wantedMode = () => (forcedReplay || !inContact() ? 'replay' : 'live');

function reconsiderMode() {
  if (page.busy || page.playing) return;
  if (wantedMode() !== page.mode) setMode(wantedMode());
}

function setMode(mode) {
  page.mode = mode;
  page.setup = setupFor(mode);
  view.lanes.configure(page.setup);
  buildLaneCalls();
  // The cards name the connectors' kinds, which differ between the modes.
  view.resources.configure(page.setup);
  if (mode === 'replay') showReplay();
  else showLive();
  chrome();
}

// replayRun is the measured race the replay plays.
function replayRun() {
  return races.default;
}

// showReplay puts the measured results up at once; the buttons play them.
function showReplay() {
  const run = replayRun();
  view.lanes.reset(null, { replay: true });
  view.map.clearLinks();
  for (const pairing of page.setup.pairings) {
    view.lanes.laneDone(pairing.id, run.lanes[pairing.id]);
    view.map.linkDone(pairing.id, run.lanes[pairing.id].total);
  }
  results();
  $('boot-note').textContent = 'From starting the process until it serves requests, measured: two processes each.';
  view.boot.set(['go', 'edc'].map((kind) => ({ key: kind, kind, label: footprintKindName[kind], sub: 'consumer and provider', value: footprint[kind].startMs })));
  $('prov-note').textContent = 'The provider\'s time to publish the race\'s offers, policies included.';
  view.provision.clear('Per provider this is measured live only. Per offer, see Data provisioning in the race.');
  $('res-note').textContent = 'The benchmark\'s footprint. Live, the numbers Docker reports for each container, every second (100 % CPU is one full core).';
  view.resources.replay();
  tables();
}

function showLive() {
  const { server } = page;
  view.lanes.reset();
  view.map.clearLinks();
  const last = server.history[0];
  if (last) showRace(last);
  results();
  $('boot-note').textContent = 'From starting the container until the connector serves its management API.';
  if (server.lastBoot) view.boot.set(bootRows(server.lastBoot));
  else view.boot.clear(server.docker ? 'Press Cold start: the four connectors are stopped and started together.' : 'The cold start needs the Docker socket (README.md).');
  $('prov-note').textContent = 'The provider\'s time to publish the race\'s offers, policies included.';
  if (last) view.provision.set(provisionRows(last.provisioning));
  else view.provision.clear('Each race publishes new offers first; their times show here.');
  $('res-note').textContent = 'What Docker reports for each connector\'s container, every second. 100 % CPU is one full core.';
  view.resources.live(server.samples);
  tables();
}

function showRace(race) {
  view.lanes.reset(race.flows);
  for (const lane of race.lanes) {
    for (const timing of lane.timings) view.lanes.flowDone(lane.pairing, timing);
    if (lane.error) view.lanes.laneFailed(lane.pairing, lane.error);
    else {
      view.lanes.laneDone(lane.pairing, lane);
      view.map.linkDone(lane.pairing, lane.total);
    }
  }
}

const connectorRow = (name, value, extra = {}) => {
  const c = page.server.connectors[name];
  return { key: name, kind: c.kind, label: c.label, sub: liveKindName[c.kind], value, ...extra };
};
const bootRows = (boot) => Object.values(boot).map((b) => connectorRow(b.name, b.ms));
const provisionRows = (provisioning) => Object.values(provisioning).map((p) => connectorRow(p.name, p.ms, { sub: `${liveKindName[p.kind]}, ${p.count} offers` }));

function modeText(live) {
  if (isRecorded()) return `Recorded run · ${recordingMeta().date}`;
  return live ? `Live · ${readyCount()} of 4 ready` : 'Replay · measured numbers';
}

// chrome: the mode chip, the notices, which controls apply.
function chrome() {
  const live = page.mode === 'live';
  const running = Boolean(page.busy) || page.playing || page.sending;
  $('mode').textContent = modeText(live);
  $('mode').classList.toggle('mode--live', live);
  // The race starts from the top of the page, from the lanes and from the
  // dataspace view: the same button in three places.
  const raced = live && page.server.history.length > 0;
  for (const button of document.querySelectorAll('[data-act="race"]')) {
    // A live race needs all four connectors.
    button.disabled = running || (live && !allReady());
    button.textContent = page.busy === 'race' || page.playing === 'race' ? 'The race is running…' : (raced ? 'Run the race again' : 'Start the race');
  }
  // The dataspace view shows calls, and a replay makes none.
  $('space-race').hidden = !live;
  $('coldstart').disabled = running || (live && !page.server.docker);
  // A setting that does not apply is hidden, not greyed out: replay has
  // fixed medians, so no flow count; live runs this stack's settings.
  $('flows-field').hidden = !live;
  $('flows').disabled = running;
  $('sequential').disabled = running;
  if (!running) {
    if (live && !allReady()) say(`${readyCount()} of 4 connectors are ready. The race starts when all four are.`);
    else if (live) say(page.server.docker ? '' : 'No Docker socket: the cold start and the CPU and memory readings are off.');
    else if (forcedReplay) say('Replay, as asked for in the address (?replay=1).');
    else say('No connector answers, so the page plays back measured numbers. Start the stack with: docker compose -f deploy/speed-demo/compose.yaml up --build');
  }
  $('conditions').textContent = live
    ? 'Live on this machine: the containers of deploy/speed-demo, with real DCP through the shared IdentityHub. One machine and localhost, so compare the ratios, not the absolute numbers.'
    : `Replay. Race: ${replayRun().conditions} Source: ${replayRun().source}. Start-up, memory and CPU: ${footprint.conditions} Source: ${footprint.source}.`;
}

// results says what the lanes show in words: the verdict above them, and
// each pairing's time in the dataspace view.
function results() {
  verdict();
  calls.space?.setTimes(Object.fromEntries(page.setup.pairings.map((p) => [p.id, view.lanes.result(p.id)?.total ?? null])));
}

// verdict compares the two same-vendor pairings, the fairest pair.
function verdict() {
  const fast = view.lanes.shownTotal('go-go');
  const slow = view.lanes.shownTotal('edc-edc');
  const target = $('verdict');
  if (!(fast > 0) || !(slow > 0)) return target.replaceChildren();
  const edc = page.setup.kindName.edc;
  const did = raceViews[view.lanes.view].did;
  return target.replaceChildren(
    page.mode === 'replay' ? 'Measured: ' : 'This run: ',
    `Go → Go ${did} in ${formatMs(fast)}, ${edc} → ${edc} in ${formatMs(slow)}. `,
    el('strong', { text: `${formatRatio(slow / fast)} sooner` }), `, ${edcSetting()}.`);
}

// edcSetting says which TX-EDC settings the numbers come from: the ratio
// depends on them (its state machines wait 1000 ms by default, 10 ms tuned).
function edcSetting() {
  const tuned = page.mode === 'replay' ? false : page.server?.edcTuned;
  return tuned ? 'with TX-EDC tuned (EDC_TUNED=true)' : 'with TX-EDC on its default settings';
}

// What the race's lanes can count, in the page's words. Providing data and
// consuming it happen at different times, so they are counted apart unless
// asked for together.
const raceViews = {
  consumption: {
    eyebrow: 'Consumption', title: 'Time to data', did: 'had its data',
    note: 'What a consumer\'s application does: ask the provider\'s catalog for the offer, get access (contract and transfer), and read the data from the provider\'s data plane. The time counts all of it, as the median of the flows. Each flow uses a new dataset, so no contract is reused. Publishing the offer is not counted: the provider did that before, at another time.',
  },
  provisioning: {
    eyebrow: 'Provisioning', title: 'Time to publish an offer', did: 'had its offer published',
    note: 'What a provider does before anyone can ask: publish one dataset with its access and usage policy. One call at the Go connector, four at Tractus-X EDC (asset, two policies, contract definition). The median of the race\'s datasets.',
  },
  both: {
    eyebrow: 'Provisioning and consumption', title: 'From publishing to data', did: 'went from publishing to data',
    note: 'Both sides added up: the provider publishes the dataset, then the consumer finds it in the catalog, gets access and reads the data. In a real dataspace the two happen at different times.',
  },
};

function showRaceView(chosen) {
  view.lanes.setView(chosen);
  const words = raceViews[view.lanes.view];
  $('race-eyebrow').textContent = words.eyebrow;
  $('race-title').textContent = words.title;
  $('race-note').textContent = words.note;
  for (const button of $('lanes-view').querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view.lanes.view));
  results();
  drawLaneCalls();
}

// showTab shows one test or view and hides the others. The address keeps
// the choice, so a tab can be linked and survives a reload.
const firstTab = 'race';
const tabInAddress = () => location.hash.replace(/^#tab-/, '');
function showTab(wanted) {
  const tabs = [...$('tabs').querySelectorAll('[data-tab]')];
  const tab = tabs.some((link) => link.dataset.tab === wanted) ? wanted : firstTab;
  for (const link of tabs) {
    if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const panel of document.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== tab;
  if (tab === 'numbers') { $('tables-details').open = true; tables(); }
}

function tables() {
  const barsTable = (caption, bars, format) => table(caption, ['Connector', 'Value'],
    [...bars.rows.values()].filter((r) => r.value !== undefined).map((r) => [`${r.label}${r.sub ? ` (${r.sub})` : ''}`, format(r.value)]));
  $('tables').replaceChildren(...[
    raceTable('Time to data, median', page.setup.pairings, (id) => view.lanes.result(id)),
    barsTable('Cold start', view.boot, formatMs),
    barsTable('Publishing offers', view.provision, formatMs),
    barsTable(view.resources.memoryTitle.textContent, view.resources.memory, formatMiB),
    barsTable(view.resources.cpuTitle.textContent, view.resources.cpu, formatMs),
    page.mode === 'live' ? historyTable(page.server.history, page.setup.pairings) : null,
  ].filter(Boolean));
}

// --- replay -------------------------------------------------------------------

// The lanes plus the map: what the live event stream moves together.
const stage = {
  flowStarted: (id, index, provision) => { view.lanes.flowStarted(id, index, provision); view.map.linkActive(id, true); },
  phase: (id, phase, ms) => view.lanes.phase(id, phase, ms),
  laneDone: (id, result) => { view.lanes.laneDone(id, result); view.map.linkDone(id, result.total); results(); },
};

function replayRace() {
  page.playing = 'race';
  chrome();
  view.lanes.reset(null, { replay: true });
  view.map.clearLinks();
  results();
  playRace({
    lanes: stage, pairings: page.setup.pairings, run: replayRun(), sequential: $('sequential').checked,
    onDone: () => { page.playing = false; results(); tables(); chrome(); },
  });
}

// A recorded run plays back as it ran: its race, then its cold start.
function playRecordedRace() {
  const race = page.server.history[0];
  page.playing = 'race';
  chrome();
  view.lanes.reset(null, { replay: true });
  view.map.clearLinks();
  results();
  playRace({
    lanes: stage, pairings: page.setup.pairings, run: runOf(race), sequential: race.sequential,
    onDone: () => { page.playing = false; showLive(); chrome(); },
  });
}

function playRecordedBoot() {
  const started = performance.now();
  const rows = bootRows(page.server.lastBoot).map((row) => ({ ...row, startedAt: started, finalMs: row.value }));
  page.playing = 'boot';
  chrome();
  view.boot.play(rows, () => { page.playing = false; tables(); chrome(); });
}

function replayBoot() {
  page.playing = 'boot';
  chrome();
  playBoot({ bars: view.boot, onDone: () => { page.playing = false; tables(); chrome(); } });
}

// --- the calls behind each flow -------------------------------------------------

// buildLaneCalls gives each lane a list for its calls; the lanes are built
// anew with every change of mode.
function buildLaneCalls() {
  calls.detail ??= new CallDetail({ programs: page.server.programs, since: page.server.callsSince });
  calls.lanes.clear();
  for (const pairing of page.setup.pairings) {
    const list = new CallList({ programs: page.server.programs, onOpen: (id) => calls.detail.open(id) });
    view.lanes.callsOf(pairing.id).body.replaceChildren(list.node);
    calls.lanes.set(pairing.id, list);
  }
  drawLaneCalls();
}

// callInView tells whether a call belongs to what the lanes count: the
// provider publishing the flow's dataset, the consumer getting the data,
// or both.
function callInView(call, chosen) {
  if (chosen === 'both') return true;
  return (call.step === 'publish') === (chosen === 'provisioning');
}
const callsTitle = { consumption: 'The calls', provisioning: 'The calls to publish the dataset', both: 'The calls, publishing included,' };

// drawLaneCalls puts under each lane the calls of the flow it shows, of the
// last race. Calls come in by the hundred: one drawing per frame is enough.
function drawLaneCalls() {
  if (calls.drawing) return;
  calls.drawing = true;
  requestAnimationFrame(() => {
    calls.drawing = false;
    const race = book.lastRace();
    const all = book.all();
    for (const [id, list] of calls.lanes) {
      const host = view.lanes.callsOf(id);
      const flow = view.lanes.flowShown(id);
      const own = page.mode === 'live' && race > 0 && flow !== null
        ? all.filter((call) => call.race === race && call.lane === id && call.flow === flow && callInView(call, view.lanes.view)) : [];
      host.details.hidden = own.length === 0;
      list.show(own);
      const { different, requests } = totalsOf(own);
      host.title.textContent = `${callsTitle[view.lanes.view]} of flow ${flow + 1}`;
      host.count.textContent = `${different} different calls, ${requests} requests on the wire. Press one to see what was sent and what came back.`;
    }
  });
}

// --- live events --------------------------------------------------------------

const handlers = {
  status({ name, ready }) {
    page.server.connectors[name].ready = ready;
    if (name === 'alice' || name === 'bob') view.walk.setReady(page.server.connectors.alice.ready && page.server.connectors.bob.ready);
    if (!page.booting.has(name)) view.map.setState(name, ready ? 'ready' : 'off');
    reconsiderMode();
    if (page.mode === 'live') chrome();
  },
  stats({ stats }) {
    for (const [name, reading] of Object.entries(stats)) view.map.setMetrics(name, reading);
    view.resources.stats(stats);
  },
  act(event) {
    if (event.state === 'started') actStarted(event.act);
    else actEnded(event);
    view.walk.setBlocked(page.busy);
    chrome();
  },
  boot({ name, phase, ms, at }) {
    if (page.mode !== 'live') return;
    page.booting.add(name);
    if (phase === 'ready') {
      page.booting.delete(name);
      view.map.setUpTime(name, ms);
      view.map.setState(name, 'ready');
      view.boot.update(name, connectorRow(name, ms, { startedAt: undefined }));
      return;
    }
    view.map.setState(name, phase);
    if (phase === 'starting') view.boot.update(name, connectorRow(name, undefined, { startedAt: sinceServer(at) }));
  },
  provision({ name, phase, ms, count, kind, at }) {
    if (page.mode !== 'live') return;
    const sub = `${liveKindName[page.server.connectors[name].kind]}, ${count} offers`;
    if (phase === 'started') view.provision.update(name, connectorRow(name, undefined, { sub, startedAt: sinceServer(at) }));
    else view.provision.update(name, connectorRow(name, ms, { sub, startedAt: undefined, kind: kind ?? page.server.connectors[name].kind }));
  },
  flow({ pairing, phase, index, ms, timing, provision, error }) {
    if (page.mode !== 'live') return;
    if (phase === 'requested') stage.flowStarted(pairing, index, provision);
    else if (phase === 'failed') { view.lanes.laneFailed(pairing, error); view.map.linkActive(pairing, false); }
    else {
      stage.phase(pairing, phase, ms);
      if (phase === 'firstByte') view.lanes.flowDone(pairing, timing);
    }
    drawLaneCalls();
  },
  lane(lane) {
    if (page.mode === 'live') stage.laneDone(lane.pairing, lane);
    drawLaneCalls();
  },
  calls({ calls: told }) {
    book.take(told);
  },
};

function actStarted(act) {
  page.busy = act;
  if (page.mode !== 'live') return;
  if (act === 'race') {
    view.lanes.reset(page.flows);
    view.map.clearLinks();
    results();
    view.provision.clear('Publishing the offers…');
    view.resources.raceStarted();
  }
  if (act === 'coldStart') view.boot.clear('Stopping the four connectors…');
}

function actEnded({ act, state, result, error, at }) {
  page.busy = null;
  page.booting.clear();
  if (state === 'failed') say(`The ${act === 'race' ? 'race' : 'cold start'} failed: ${error}`);
  if (state === 'finished' && act === 'race') {
    page.server.history.unshift({ at, ...result });
    view.resources.raceFinished();
    results();
  }
  if (state === 'finished' && act === 'coldStart') page.server.lastBoot = result;
  tables();
  reconsiderMode();
}

// startSpace builds the dataspace view of the calls. Without a capture
// (the dashboard on its own, without Docker) it says why it stays empty.
function startSpace() {
  calls.detail ??= new CallDetail({ programs: page.server.programs, since: page.server.callsSince });
  const space = calls.space = new SpaceView({
    parts: { scene: $('space-scene'), side: $('space-side'), chips: $('space-lanes'), caption: $('space-caption'), scope: $('space-scope'), others: $('space-others') },
    programs: page.server.programs,
    pairings: page.server.pairings,
    connectors: page.server.connectors,
    book,
    onOpen: (id) => calls.detail.open(id),
  });
  const { problem } = page.server.capture;
  $('space-note').hidden = !problem;
  $('space-note').textContent = problem ? `The calls are not captured here: ${problem}. Start the demo with Docker Compose to see them.` : '';
  $('space-in').addEventListener('click', () => space.space?.zoom(0.85));
  $('space-out').addEventListener('click', () => space.space?.zoom(1.18));
  $('space-reset').addEventListener('click', () => space.space?.reset());
  // In the full view there is no page to scroll, so the wheel zooms.
  calls.full = new FullView({ box: $('space'), button: $('space-full'), onChange: (open) => { if (space.space) space.space.wheelZooms = open; } });
  space.start();
}

// showCalls shows or hides the calls under the lanes, and remembers it.
function showCalls(shown) {
  $('lanes').classList.toggle('is-quiet', !shown);
  try {
    localStorage.setItem('speed-demo-calls', shown ? 'shown' : 'hidden');
  } catch {
    // No storage (private window): the choice lasts as long as the page.
  }
}

function recallShowCalls() {
  let hidden = false;
  try {
    hidden = localStorage.getItem('speed-demo-calls') === 'hidden';
  } catch {
    // As above.
  }
  $('show-calls').checked = !hidden;
  $('lanes').classList.toggle('is-quiet', hidden);
}

function listen() {
  const events = new EventSource('/api/events');
  events.onmessage = (message) => {
    const event = JSON.parse(message.data);
    handlers[event.type]?.(event);
  };
}

// --- start ------------------------------------------------------------------

function wire() {
  for (const button of document.querySelectorAll('[data-act="race"]')) button.addEventListener('click', startRace);
  view.walk.wire();
  $('walk-reset').addEventListener('click', () => walkthroughStep('reset'));
  $('coldstart').addEventListener('click', coldStart);
  $('tables-details').addEventListener('toggle', tables);
  $('lanes-view').addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (button) showRaceView(button.dataset.view);
  });
  window.addEventListener('hashchange', () => showTab(tabInAddress()));
  $('show-calls').addEventListener('change', () => showCalls($('show-calls').checked));
  book.onChange(drawLaneCalls);
  $('logo').addEventListener('error', () => { $('logo').hidden = true; $('brand-text').hidden = false; });
}

function coldStart() {
  if (page.mode === 'replay') return replayBoot();
  if (isRecorded()) return page.server.lastBoot ? playRecordedBoot() : null;
  return startAct('/api/coldstart');
}

// readState asks the server, and without one looks for a recorded run.
async function readState() {
  const res = await fetch('/api/state', { cache: 'no-store' }).catch(() => null);
  if (res?.ok) return res.json();
  if (!(await findRecording())) return null;
  const recorded = await fetch(dataURL('/api/state'), { cache: 'no-store' }).catch(() => null);
  return recorded?.ok ? recorded.json() : null;
}

// showRecordingSwitch offers the other recording, when both were recorded:
// TX-EDC on its default settings and TX-EDC tuned.
function showRecordingSwitch() {
  if (recordingsAvailable().length < 2) return;
  for (const link of document.querySelectorAll('#recording-switch [data-recording]')) {
    const name = link.dataset.recording;
    link.href = `${name === 'tuned' ? '?edc=tuned' : '?'}${location.hash}`;
    if (name === shownRecording()) link.setAttribute('aria-current', 'true');
  }
  $('recording-switch').hidden = false;
}

async function main() {
  wire();
  page.server = await readState();
  if (!page.server) {
    say('The dashboard\'s server does not answer: start it with node server.mjs.');
    return;
  }
  if (isRecorded()) {
    say(`A recorded run, not a live one. ${recordingMeta().conditions}`);
    showRecordingSwitch();
  }
  page.busy = page.server.busy;
  view.map.configure(setupFor('live'));
  for (const { name, ms } of Object.values(page.server.lastBoot ?? {})) view.map.setUpTime(name, ms);
  recallShowCalls();
  startSpace();
  setMode(wantedMode());
  showRaceView(view.lanes.view);
  showTab(tabInAddress());
  const walk = await fetch(dataURL('/api/walkthrough'), { cache: 'no-store' }).catch(() => null);
  if (walk?.ok) {
    view.walk.setBlocked(page.busy);
    view.walk.show(await walk.json());
  }
  const kept = await fetch(dataURL('/api/calls'), { cache: 'no-store' }).catch(() => null);
  if (kept?.ok) book.take((await kept.json()).calls);
  if (!isRecorded()) listen();
  if (params.get('run') === '1') setTimeout(() => $('race').click(), 800);
}

main();
