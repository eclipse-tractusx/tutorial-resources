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
// Assisted-By: Claude Code (claude-fable-5-2)

// The dataspace in three dimensions: every program a shape of its kind on
// its company's ground (a connector two: its control plane over its data
// plane), every connection a curved line from the one that calls to the one
// that answers, as thick as it is busy. Where an answer brought a
// provider's data, an orange line shows its way back. Drag to turn it, press a program or
// a connection to choose it. Drawn with three.js (vendor/three, see
// NOTICE.md); the names and numbers are page elements over it
// (spacelabels.js).
//
// The page turns the view itself (a drag, the arrow keys) instead of using
// three.js's OrbitControls: that add-on is loaded through an import map,
// which the page's Content Security Policy does not allow.

import * as THREE from '../vendor/three/three.module.js';
import { prefersLessMotion } from './dom.js';
import { Labels } from './spacelabels.js';
import { arrowhead, bow, ground, groundOf, grounds, outline, padGlow, placeOf, program, reach, sharedShapes, sizes, thinTube, titleCorners, tube, unknownProgram } from './spaceparts.js';

const start = { azimuth: 0.4, polar: 1.04, zoom: 1 };
const limits = { polar: [0.35, 1.45], zoom: [0.45, 1.8] };
// Where along its line a connection's number may stand, best first.
const numberSpots = [0.5, 0.4, 0.6, 0.3, 0.7];
// A scene this wide has room for every program's second line.
const roomyFrom = 900;
// The colour of data on its way back: the page's orange.
const dataColour = 0xfaa023;
// Room around the dataspace, as a part of the camera's distance.
const margin = 1.06;
const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value));
// The direction from the middle of the dataspace to the camera.
const towards = ({ azimuth, polar }) => new THREE.Vector3(Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth));

export class Space {
  // host: the element the scene fills; programs: {name: {label, sub, kind,
  // plane}}, a connector's two planes being two of them; onPick({link} or
  // {program} or null) when one is pressed, or the empty space.
  constructor(host, { programs, onPick }) {
    Object.assign(this, { host, programs: { ...programs }, onPick });
    this.view = { ...start };
    this.goal = { ...start };
    this.nodes = new Map(); // program → {block, pad, extras, colour, tone, kind, place, shown}
    this.links = new Map(); // "from>to" → {from, to, count, curve, line, head, hit, material, back}
    this.floors = new Map(); // ground → its shape
    this.pulses = [];
    this.chosen = { link: null, program: null }; // pressed
    this.pointed = null; // under the pointer, or pointed at in the list
    this.wheelZooms = false;
    this.stale = { picture: true, labels: true };
    this.shapes = sharedShapes();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 2, 0.1, 200);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.ray = new THREE.Raycaster();
    this.linkGroup = new THREE.Group();
    this.light();
    this.labels = new Labels(host);
    for (const [key, floor] of Object.entries(grounds)) {
      this.floors.set(key, ground(floor));
      this.scene.add(this.floors.get(key));
      this.labels.title(floor.title);
    }
    // The view turns around the middle of everything drawn.
    this.points = outline();
    this.middle = new THREE.Box3().setFromPoints(this.points).getCenter(new THREE.Vector3());
    for (const name of Object.keys(programs)) this.addProgram(name);

    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'The programs and their connections in three dimensions. Arrow keys turn the view, plus and minus zoom. The list beside it holds every connection.');
    host.prepend(canvas);
    this.listen(canvas);
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.frame();
  }

  light() {
    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(6, 12, 9);
    this.scene.add(this.linkGroup, new THREE.HemisphereLight(0xffffff, 0x161616, 1.5), sun);
  }

  addProgram(name) {
    const { kind, plane } = this.programs[name];
    const place = placeOf(name, kind);
    if (!place || this.nodes.has(name)) return;
    const node = program(this.shapes, { kind, plane }, place);
    node.block.userData.pick = { program: name };
    this.scene.add(node.block, ...node.extras);
    this.nodes.set(name, { ...node, kind, place: new THREE.Vector3(...place), shown: true });
    // A connector has one name, over its control plane, and each plane a
    // small label that says which it is.
    if (plane !== 'data') this.labels.name(name, this.programs[name]);
    if (plane) this.labels.tag(name, `${plane} plane`);
  }

  // show takes a test that says which programs show; the others, and a
  // ground nothing shows on, are taken out of the picture.
  show(shows) {
    for (const [name, node] of this.nodes) {
      node.shown = shows(name);
      for (const part of [node.block, ...node.extras]) part.visible = node.shown;
    }
    for (const [key, floor] of this.floors) floor.visible = [...this.nodes].some(([name, node]) => node.shown && groundOf(name) === key);
    this.stale = { picture: true, labels: true };
  }

  // setLinks takes the connections as they are now: [{key, from, to, count,
  // back}]; back: an answer with a provider's data came back on it.
  setLinks(links) {
    // A sender the capture could not name gets a block only once it calls.
    if (links.some((link) => link.from === 'unknown')) {
      this.programs.unknown ??= unknownProgram;
      this.addProgram('unknown');
    }
    const drawn = links.filter(({ from, to }) => this.nodes.has(from) && this.nodes.has(to) && from !== to);
    const keys = new Set(drawn.map((link) => link.key));
    for (const [key, link] of this.links) {
      if (keys.has(key)) continue;
      this.removeLink(link);
      this.links.delete(key);
    }
    for (const { key, from, to, count, back } of drawn) {
      const link = this.links.get(key) ?? this.makeLink(key, from, to);
      if (link.count !== count) {
        link.line.geometry?.dispose();
        link.line.geometry = tube(link.curve, count);
        link.count = count;
      }
      if (back && !link.back) this.addWayBack(link);
      this.links.set(key, link);
    }
    if (this.chosen.link && !this.links.has(this.chosen.link)) this.chosen.link = null;
    this.paint();
  }

  makeLink(key, from, to) {
    const curve = bow(this.nodes.get(from).place.toArray(), this.nodes.get(to).place.toArray());
    const material = new THREE.MeshBasicMaterial({ color: this.nodes.get(from).colour, transparent: true });
    const line = new THREE.Mesh(undefined, material);
    const head = arrowhead(this.shapes, material, curve);
    const hit = new THREE.Mesh(reach(curve), this.shapes.unseen);
    hit.userData.pick = { link: key };
    this.linkGroup.add(line, head, hit);
    return { from, to, count: null, curve, line, head, hit, material };
  }

  // addWayBack draws the way an answer with data takes: from the one that
  // answered back to the one that asked, beside the line of the request.
  addWayBack(link) {
    const curve = bow(this.nodes.get(link.to).place.toArray(), this.nodes.get(link.from).place.toArray());
    const material = new THREE.MeshBasicMaterial({ color: dataColour, transparent: true });
    const line = new THREE.Mesh(thinTube(curve), material);
    const head = arrowhead(this.shapes, material, curve);
    this.linkGroup.add(line, head);
    link.back = { curve, line, head, material };
  }

  removeLink({ line, head, hit, material, back }) {
    this.linkGroup.remove(line, head, hit);
    line.geometry?.dispose();
    hit.geometry.dispose();
    material.dispose();
    if (!back) return;
    this.linkGroup.remove(back.line, back.head);
    back.line.geometry.dispose();
    back.material.dispose();
  }

  // lit is what stands out: the connection under the pointer or the chosen
  // one, or every connection of the program under the pointer or the chosen
  // one. Null when nothing is picked: then everything shows alike.
  lit() {
    const { link, program: name } = this.pointed ?? this.chosen;
    if (link && this.links.has(link)) return { links: new Set([link]), programs: new Set([this.links.get(link).from, this.links.get(link).to]), one: link };
    if (!name || !this.nodes.has(name)) return null;
    const own = [...this.links].filter(([, l]) => l.from === name || l.to === name);
    return { links: new Set(own.map(([key]) => key)), programs: new Set([name, ...own.flatMap(([, l]) => [l.from, l.to])]), one: null };
  }

  // paint dims everything but what is lit, so one line stands out among
  // thirty.
  paint() {
    const lit = this.lit();
    for (const [key, link] of this.links) {
      link.material.opacity = !lit ? 0.6 : (lit.links.has(key) ? 1 : 0.06);
      if (link.back) link.back.material.opacity = !lit ? 0.9 : (lit.links.has(key) ? 1 : 0.06);
    }
    for (const [name, node] of this.nodes) {
      const dim = lit !== null && !lit.programs.has(name);
      node.block.material.color.set(node.tone).multiplyScalar(dim ? 0.3 : 1);
      node.block.material.emissiveIntensity = dim ? 0.05 : 0.22;
      if (node.pad) node.pad.material.opacity = dim ? 0.05 : padGlow;
      if (node.trace) node.trace.opacity = dim ? 0.25 : 1;
    }
    this.stale = { picture: true, labels: true };
  }

  // select and focus are what the panel beside the view has chosen; point
  // is what its list is pointing at for a moment.
  select(key) {
    this.chosen.link = key !== null && this.links.has(key) ? key : null;
    this.paint();
  }

  focus(name) {
    this.chosen.program = name;
    this.paint();
  }

  point(pick) {
    this.pointed = pick;
    this.paint();
  }

  // pulse sends a dot along a connection: a call just went that way. With
  // back, a larger orange one the other way: its answer brought data.
  pulse(key, { back = false } = {}) {
    const link = this.links.get(key);
    if (!link || (back && !link.back) || this.pulses.length > 80) return;
    const dot = new THREE.Sprite(back ? this.shapes.dataDot : this.shapes.dot);
    dot.scale.setScalar(back ? 1.2 : 0.7);
    this.linkGroup.add(dot);
    this.pulses.push({ dot, curve: back ? link.back.curve : link.curve, since: performance.now(), lasts: back ? 1100 : 700 });
  }

  movePulses() {
    const now = performance.now();
    this.pulses = this.pulses.filter((pulse) => {
      const travelled = (now - pulse.since) / pulse.lasts;
      if (travelled < 1) {
        pulse.dot.position.copy(pulse.curve.getPoint(travelled));
        return true;
      }
      this.linkGroup.remove(pulse.dot);
      return false;
    });
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.fit = this.fitDistance();
    this.labels.setRoomy(width >= roomyFrom);
    this.stale = { picture: true, labels: true };
  }

  // turn changes the view by an angle sideways and an angle up or down;
  // zoom by a factor of distance.
  turn(sideways, upwards) {
    this.goal.azimuth += sideways;
    this.goal.polar = clamp(this.goal.polar + upwards, limits.polar);
  }

  zoom(factor) {
    this.goal.zoom = clamp(this.goal.zoom * factor, limits.zoom);
  }

  reset() {
    // The short way round, after many turns.
    this.view.azimuth = Math.atan2(Math.sin(this.view.azimuth), Math.cos(this.view.azimuth));
    this.goal = { ...start };
  }

  // approach moves the view a part of the way to where it was asked to be,
  // so a turn ends softly. It says whether the view still moves.
  approach() {
    const part = prefersLessMotion() ? 1 : 0.22;
    let moving = false;
    for (const key of Object.keys(this.goal)) {
      const left = this.goal[key] - this.view[key];
      if (left === 0) continue;
      this.view[key] = Math.abs(left) < 0.0004 ? this.goal[key] : this.view[key] + left * part;
      moving = true;
    }
    return moving;
  }

  // fitDistance is how far away the camera shows all of the dataspace from
  // where the view starts. Turning the view keeps that distance, so nothing
  // comes nearer or goes farther while it turns.
  fitDistance() {
    const tall = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const wide = tall * this.camera.aspect;
    const toCamera = towards(start);
    const right = new THREE.Vector3(0, 1, 0).cross(toCamera).normalize();
    const upward = toCamera.clone().cross(right);
    const needed = this.points.map((point) => point.clone().sub(this.middle))
      .map((point) => point.dot(toCamera) + Math.max(Math.abs(point.dot(right)) / wide, Math.abs(point.dot(upward)) / tall));
    return Math.max(...needed) * margin;
  }

  frame() {
    requestAnimationFrame(() => this.frame());
    const moving = this.approach();
    if (this.pulses.length > 0) this.movePulses();
    this.labels.step();
    if (moving || this.pulses.length > 0 || this.stale.picture) this.draw();
    const area = { width: this.host.clientWidth, height: this.host.clientHeight };
    // A scene that is not shown has no size, and nothing can be placed in it.
    if (area.width === 0 || area.height === 0) return;
    if (moving || this.stale.labels) this.labels.place(this.onScreen(), area);
    this.stale = { picture: false, labels: false };
  }

  draw() {
    this.camera.position.copy(towards(this.view)).multiplyScalar(this.fit * this.view.zoom).add(this.middle);
    this.camera.lookAt(this.middle);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }

  // onScreen says where everything with a label is in the picture, in
  // pixels: what spacelabels.js lays the labels out from.
  onScreen() {
    const { clientWidth: width, clientHeight: height } = this.host;
    const spot = new THREE.Vector3();
    const pixel = (point) => {
      spot.copy(point).project(this.camera);
      return { x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height };
    };
    const lit = this.lit();
    // How many pixels one unit of the scene takes at a distance.
    const unit = (distance) => height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * distance);
    const programs = [...this.nodes].filter(([, node]) => node.shown).map(([name, node]) => {
      const distance = this.camera.position.distanceTo(node.place);
      const size = sizes[node.kind] ?? sizes.unknown;
      return {
        name, distance, ...pixel(node.place),
        halfWidth: 0.58 * size.width * unit(distance),
        halfHeight: (0.5 * size.height + 0.5 * size.depth * Math.cos(this.view.polar)) * unit(distance),
        lit: lit !== null && lit.programs.has(name) && (lit.one !== null || name === (this.pointed ?? this.chosen).program),
        dim: lit !== null && !lit.programs.has(name),
      };
    }).sort((a, b) => Number(b.lit) - Number(a.lit) || a.distance - b.distance);
    const titles = Object.entries(grounds).map(([key, floor]) => (this.floors.get(key).visible ? titleCorners(floor).map(pixel) : null));
    const links = [...this.links].filter(([key]) => !lit || lit.links.has(key)).map(([key, link]) => ({
      key,
      kind: this.nodes.get(link.from).kind,
      lit: lit !== null,
      alone: lit?.one === key,
      // One connection alone says who calls whom next to its number.
      text: lit?.one === key ? `${this.programs[link.from].label} → ${this.programs[link.to].label} · ${link.count}` : String(link.count),
      count: link.count,
      points: numberSpots.map((along) => pixel(link.curve.getPoint(along))),
    })).sort((a, b) => b.count - a.count);
    return { programs, titles, links };
  }

  // under is the program or the connection under a point of the canvas, or
  // null.
  under(event) {
    const box = this.renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    this.ray.setFromCamera(point, this.camera);
    // A block before a line: every line ends inside a block.
    const hit = this.ray.intersectObjects([...this.nodes.values()].filter((node) => node.shown).map((node) => node.block))[0]
      ?? this.ray.intersectObjects([...this.links.values()].map((link) => link.hit))[0];
    return hit?.object.userData.pick ?? null;
  }

  listen(canvas) {
    let drag = null;
    canvas.addEventListener('pointerdown', (event) => {
      drag = { x: event.clientX, y: event.clientY, moved: 0 };
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-turning');
    });
    canvas.addEventListener('pointermove', (event) => {
      if (drag) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        drag = { x: event.clientX, y: event.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
        this.turn(-dx * 0.006, -dy * 0.005);
        return;
      }
      const under = this.under(event);
      if (JSON.stringify(under) === JSON.stringify(this.pointed)) return;
      canvas.classList.toggle('is-over', under !== null);
      this.point(under);
    });
    canvas.addEventListener('pointerup', (event) => {
      canvas.classList.remove('is-turning');
      // A press without a drag chooses what is under it.
      if (drag && drag.moved < 5) this.onPick(this.under(event));
      drag = null;
    });
    canvas.addEventListener('pointerleave', () => {
      canvas.classList.remove('is-over');
      if (this.pointed !== null) this.point(null);
    });
    // The wheel scrolls the page; it zooms with Ctrl or a pinch, and in the
    // full view, where there is no page to scroll.
    canvas.addEventListener('wheel', (event) => {
      if (!this.wheelZooms && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      this.zoom(Math.exp(event.deltaY * 0.002));
    }, { passive: false });
    canvas.addEventListener('keydown', (event) => {
      const turns = { ArrowLeft: [0.14, 0], ArrowRight: [-0.14, 0], ArrowUp: [0, -0.09], ArrowDown: [0, 0.09] };
      const zooms = { '+': 0.88, '=': 0.88, '-': 1.14 };
      if (turns[event.key]) this.turn(...turns[event.key]);
      else if (zooms[event.key]) this.zoom(zooms[event.key]);
      else return;
      event.preventDefault();
    });
  }
}
