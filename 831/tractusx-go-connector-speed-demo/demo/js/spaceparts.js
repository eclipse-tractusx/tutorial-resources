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

// What the dataspace view is built from: the grounds the programs stand on,
// where each program stands, and the three.js shapes of a program, a ground
// and a connection. The scene that puts them together is space.js.

import * as THREE from '../vendor/three/three.module.js';

// Every company has a ground of its own, each at its own place and height:
// they are different companies in different places. The consumers are on
// the left, the providers on the right, each provider with its backend; the
// Go pair is in front, the Tractus-X EDC pair behind. What they all share
// has grounds too: identity and trust above, the keys below. Each company's
// application stands on its ground, on the outer side: the consumer's left
// of its connector, the provider's right of its backend.
// centre: the middle of the ground's top, [x, y, z].
export const grounds = {
  trust: { title: 'Identity and trust · shared', kind: 'trust', centre: [1, 9.2, -3], width: 21, depth: 5.4 },
  bob: { title: 'Bob\'s company', kind: 'go', centre: [-9.1, -1, 5.4], width: 10.6, depth: 4.4 },
  'edc-consumer': { title: 'TX-EDC consumer\'s company', kind: 'edc', centre: [-7.5, 2, -5.4], width: 10.6, depth: 4.4 },
  alice: { title: 'Alice\'s company', kind: 'go', centre: [11.5, -2, 5.4], width: 15.6, depth: 4.4 },
  'edc-provider': { title: 'TX-EDC provider\'s company', kind: 'edc', centre: [11.3, 1.1, -5.4], width: 15.6, depth: 4.4 },
  vault: { title: 'Keys and secrets · shared', kind: 'store', centre: [-0.8, -7.4, 3.4], width: 5, depth: 4.4 },
};
// Where each program stands: its ground, and how far right of the ground's
// middle.
const stands = {
  issuer: ['trust', -7.4], identityhub: ['trust', 0], bdrs: ['trust', 7.4],
  'bob-app': ['bob', -2.7], bob: ['bob', 2.5],
  'edc-consumer-app': ['edc-consumer', -2.7], 'edc-consumer': ['edc-consumer', 2.5],
  alice: ['alice', -5], 'alice-backend': ['alice', 0.2], 'alice-app': ['alice', 5.4],
  'edc-provider': ['edc-provider', -5], 'edc-provider-backend': ['edc-provider', 0.2], 'edc-provider-app': ['edc-provider', 5.4],
  vault: ['vault', 0],
};
// A sender the capture could not name belongs to no company: no ground.
const adrift = { unknown: [-18, -6.5, 8] };

// Keep in step with the dots in style.css.
export const colours = { go: 0x7e9a1f, edc: 0x9f7aea, trust: 0xc3c9d1, store: 0x727a84, app: 0xffffff, unknown: 0x4a4a4a };
// The sender of a call the capture could not name (lib/calls.mjs).
export const unknownProgram = { label: 'Unknown sender', sub: 'not named by the capture', kind: 'unknown' };
// How strong the glow under a program is.
export const padGlow = 0.26;

// The size of each kind of program, as the box around its shape: an
// application is an upright screen, a trust service a flat six-sided seal,
// a store a drum, as databases are drawn. A connector is two broad blocks,
// one over the other: its control plane above, its data plane on the
// ground, so that a line shows which of the two a call uses.
export const sizes = {
  go: { width: 2.6, height: 0.62, depth: 1.7 },
  edc: { width: 2.6, height: 0.62, depth: 1.7 },
  app: { width: 2.3, height: 1.6, depth: 0.5 },
  trust: { width: 2.2, height: 0.55, depth: 2.2 },
  store: { width: 1.7, height: 1.4, depth: 1.7 },
  unknown: { width: 1.4, height: 1.4, depth: 1.4 },
};

// floorOf is the point a program stands on; null for one that has no place.
function floorOf(name) {
  if (adrift[name]) return adrift[name];
  if (!stands[name]) return null;
  const [ground, right] = stands[name];
  const [x, y, z] = grounds[ground].centre;
  return [x + right, y, z];
}

// The room between a connector's two planes.
export const planeGap = 0.75;

// placeOf is the middle of a shape, [x, y, z]: where its lines start and
// end. name is a program, or a connector's plane ("alice:control"); kind
// decides how tall it is.
export function placeOf(name, kind) {
  const [program, plane] = name.split(':');
  const floor = floorOf(program);
  if (!floor) return null;
  const { height } = sizes[kind] ?? sizes.unknown;
  const lift = plane === 'control' ? height + planeGap : 0;
  return [floor[0], floor[1] + lift + height / 2, floor[2]];
}

// groundOf names the ground a program stands on, or null.
export const groundOf = (name) => stands[name.split(':')[0]]?.[0] ?? null;

const up = new THREE.Vector3(0, 1, 0);
const cornersOf = ({ centre: [x, y, z], width, depth }) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([right, front]) => new THREE.Vector3(x + (right * width) / 2, y, z + (front * depth) / 2));

// outline lists the points the camera has to keep in the picture: the
// corners of the grounds, and above every program the room for its name.
export function outline() {
  const names = [...Object.keys(stands), ...Object.keys(adrift)].map((name) => new THREE.Vector3(...floorOf(name)).add(new THREE.Vector3(0, 4, 0)));
  return [...Object.values(grounds).flatMap(cornersOf), ...names];
}

// titleCorners are the corners a ground's title may hang on: front left,
// front right and back left, in that order.
export const titleCorners = ({ centre: [x, y, z], width, depth }) => [[-1, 1], [1, 1], [-1, -1]]
  .map(([right, front]) => new THREE.Vector3(x + right * (width / 2 - 0.6), y, z + (front * depth) / 2));

function roundedRect(width, depth, radius) {
  const x = width / 2;
  const y = depth / 2;
  const quarter = Math.PI / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.absarc(x - radius, -y + radius, radius, -quarter, 0);
  shape.lineTo(x, y - radius);
  shape.absarc(x - radius, y - radius, radius, 0, quarter);
  shape.lineTo(-x + radius, y);
  shape.absarc(-x + radius, y - radius, radius, quarter, 2 * quarter);
  shape.lineTo(-x, -y + radius);
  shape.absarc(-x + radius, -y + radius, radius, 2 * quarter, 3 * quarter);
  return shape;
}

// A shape is drawn lying in x and y; flat turns it to lie on a ground.
const flat = (geometry) => geometry.rotateX(-Math.PI / 2);

// traced is the outline of a lying rounded block, as lines: its upper and
// its lower edge, and a post at each corner.
function traced({ width, height, depth }, radius) {
  const points = [];
  const rim = roundedRect(width, depth, radius).getPoints(8);
  for (const y of [-height / 2, height / 2]) {
    rim.forEach((point, index) => {
      const next = rim[(index + 1) % rim.length];
      points.push(new THREE.Vector3(point.x, y, -point.y), new THREE.Vector3(next.x, y, -next.y));
    });
  }
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const corner = [(x * width) / 2 - x * radius * 0.29, (z * depth) / 2 - z * radius * 0.29];
    points.push(new THREE.Vector3(corner[0], -height / 2, corner[1]), new THREE.Vector3(corner[0], height / 2, corner[1]));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

// plate is a rounded rectangle with a thickness, middle at the origin:
// lying (a block, a ground) or, with upright, standing (a screen).
function plate({ width, height, depth }, radius, { upright = false } = {}) {
  const bevel = Math.min(0.06, radius / 3);
  const [across, thick] = upright ? [height, depth] : [depth, height];
  const geometry = new THREE.ExtrudeGeometry(roundedRect(width, across, radius),
    { depth: thick - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  geometry.translate(0, 0, -thick / 2 + bevel);
  if (upright) return geometry.rotateX(-0.2); // leaning back, as a screen stands
  return flat(geometry);
}

// One soft round light, for the glow under a program and the dot of a call.
function glow() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const pen = canvas.getContext('2d');
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
  fade.addColorStop(0.35, 'rgba(255, 255, 255, .35)');
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// The shapes every program and connection shares, made once per scene.
export function sharedShapes() {
  const light = glow();
  const connector = plate(sizes.go, 0.38);
  return {
    light,
    bodies: {
      go: connector,
      edc: connector,
      app: plate(sizes.app, 0.22, { upright: true }),
      trust: new THREE.CylinderGeometry(sizes.trust.width / 2, sizes.trust.width / 2, sizes.trust.height, 6),
      store: new THREE.CylinderGeometry(sizes.store.width / 2, sizes.store.width / 2, sizes.store.height, 40),
      unknown: new THREE.IcosahedronGeometry(sizes.unknown.width / 2, 0),
    },
    pad: flat(new THREE.PlaneGeometry(4.6, 3.6)),
    trace: traced(sizes.go, 0.38),
    spine: new THREE.CylinderGeometry(0.2, 0.2, planeGap, 16),
    head: new THREE.ConeGeometry(0.16, 0.44, 14),
    unseen: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    dot: new THREE.SpriteMaterial({ map: light, color: 0xffffff, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }),
    dataDot: new THREE.SpriteMaterial({ map: light, color: 0xfaa023, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }),
  };
}

// The kinds whose shape has flat faces that should look flat.
const faceted = new Set(['trust', 'unknown']);

// program is the shape of its kind in its kind's colour. place: the middle
// of the shape. What stands on a ground has a glow of its colour under it.
// A connector's control plane is a solid block that hangs over its data
// plane, joined by a spine; the data plane is drawn in outline only, with
// dashed lines and a faint fill, so the two are told apart at a glance. It
// returns {block, colour, tone, trace, extras}: tone is the block's own
// colour, trace the outline's material, extras what is shown and hidden
// with the block.
export function program(shapes, { kind, plane }, place) {
  const colour = colours[kind] ?? colours.unknown;
  const tone = colour;
  const outlined = plane === 'data';
  const block = new THREE.Mesh(shapes.bodies[kind] ?? shapes.bodies.unknown,
    new THREE.MeshStandardMaterial({ color: tone, roughness: 0.4, metalness: 0.15, emissive: tone, emissiveIntensity: 0.22, flatShading: faceted.has(kind),
      transparent: outlined, opacity: outlined ? 0.13 : 1, depthWrite: !outlined }));
  block.position.set(...place);
  const { height } = sizes[kind] ?? sizes.unknown;
  if (outlined) {
    const lines = new THREE.LineSegments(shapes.trace, new THREE.LineDashedMaterial({ color: colour, dashSize: 0.16, gapSize: 0.09, transparent: true }));
    lines.computeLineDistances();
    lines.position.set(...place);
    const pad = new THREE.Mesh(shapes.pad, new THREE.MeshBasicMaterial({ map: shapes.light, color: colour, transparent: true, opacity: padGlow, depthWrite: false, blending: THREE.AdditiveBlending }));
    pad.position.set(place[0], place[1] - height / 2 + 0.03, place[2]);
    return { block, colour, tone, pad, trace: lines.material, extras: [lines, pad] };
  }
  if (plane === 'control') {
    const spine = new THREE.Mesh(shapes.spine, new THREE.MeshStandardMaterial({ color: new THREE.Color(colour).multiplyScalar(0.35), roughness: 0.6 }));
    spine.position.set(place[0], place[1] - height / 2 - planeGap / 2, place[2]);
    return { block, colour, tone, extras: [spine] };
  }
  const pad = new THREE.Mesh(shapes.pad, new THREE.MeshBasicMaterial({ map: shapes.light, color: colour, transparent: true, opacity: padGlow, depthWrite: false, blending: THREE.AdditiveBlending }));
  pad.position.set(place[0], place[1] - height / 2 + 0.03, place[2]);
  return { block, colour, tone, pad, extras: [pad] };
}

// ground is a company's floor: a dark slab with an edge in the colour of
// what stands on it.
const groundThickness = 0.3;
export function ground({ kind, centre, width, depth }) {
  const slab = new THREE.Mesh(plate({ width, height: groundThickness, depth }, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, metalness: 0.1, transparent: true, opacity: 0.82 }));
  slab.position.y = -groundThickness / 2;
  const edge = new THREE.LineLoop(flat(new THREE.BufferGeometry().setFromPoints(roundedRect(width, depth, 0.9).getPoints(10))),
    new THREE.LineBasicMaterial({ color: colours[kind], transparent: true, opacity: 0.55 }));
  edge.position.y = 0.01;
  const group = new THREE.Group();
  group.add(slab, edge);
  group.position.set(...centre);
  return group;
}

// bow is the line of a connection: from the caller to the one that answers,
// lifted over what stands between them and bent to its right-hand side, so
// that the answerer's own calls back get a line of their own.
export function bow(from, to) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const along = b.clone().sub(a);
  const side = along.clone().cross(up);
  // Straight up or down, a line has no side: lean it towards the viewer.
  if (side.lengthSq() < 1e-6) side.set(0, 0, 1);
  const length = along.length();
  // A curve passes half as far from the straight line as its middle point.
  const middle = a.clone().add(b).multiplyScalar(0.5)
    .add(side.normalize().multiplyScalar(2 * (0.35 + 0.02 * length)))
    .add(new THREE.Vector3(0, 2 * (0.2 + 0.07 * length), 0));
  return new THREE.QuadraticBezierCurve3(a, middle, b);
}

const thickness = (count) => 0.022 + 0.02 * Math.log10(1 + count);

export const tube = (curve, count) => new THREE.TubeGeometry(curve, 48, thickness(count), 8);
// The way back of an answer with data: one line, however many answers.
export const thinTube = (curve) => new THREE.TubeGeometry(curve, 48, 0.035, 8);
// A wider, unseen line around a connection: a thin line is hard to hit.
export const reach = (curve) => new THREE.TubeGeometry(curve, 16, 0.32, 5);

// arrival is how far along its line a connection reaches the shape it goes
// to: where the arrowhead sits.
export function arrival(curve) {
  const end = curve.getPoint(1);
  let along = 1;
  while (along > 0.5 && curve.getPoint(along).distanceTo(end) < 1.8) along -= 0.02;
  return along;
}

export function arrowhead(shapes, material, curve) {
  const head = new THREE.Mesh(shapes.head, material);
  const along = arrival(curve);
  head.position.copy(curve.getPoint(along));
  head.quaternion.setFromUnitVectors(up, curve.getTangent(along).normalize());
  return head;
}
