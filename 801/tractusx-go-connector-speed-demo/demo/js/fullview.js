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

// A part of the page shown over the whole window, and over the whole
// screen where the browser allows it: for a projector. Escape, or the same
// button again, closes it.

export class FullView {
  // box: the element to enlarge; button: what opens and closes it;
  // onChange(open) after either.
  constructor({ box, button, onChange = () => {} }) {
    Object.assign(this, { box, button, onChange });
    this.open = false;
    button.addEventListener('click', () => this.set(!this.open));
    // The browser's own way out of the full screen (Escape) closes it too.
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && this.open) this.set(false);
    });
    document.addEventListener('keydown', (event) => {
      // A dialog that is open takes Escape for itself.
      if (event.key !== 'Escape' || !this.open || document.querySelector('dialog[open]')) return;
      this.set(false);
    });
  }

  set(open) {
    this.open = open;
    this.box.classList.toggle('is-full', open);
    document.documentElement.classList.toggle('has-full-view', open);
    this.button.setAttribute('aria-pressed', String(open));
    this.button.textContent = open ? 'Close full view' : 'Full view';
    // Without the full screen (an embedded page, a browser that refuses)
    // the box still fills the window.
    if (open) this.box.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this.onChange(open);
  }
}
