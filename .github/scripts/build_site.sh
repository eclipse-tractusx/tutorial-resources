#!/usr/bin/env bash
#################################################################################
# Copyright (c) 2026 Contributors to the Eclipse Foundation
#
# See the NOTICE file(s) distributed with this work for additional
# information regarding copyright ownership.
#
# This program and the accompanying materials are made available under the
# terms of the Apache License, Version 2.0 which is available at
# https://www.apache.org/licenses/LICENSE-2.0.
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
# WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
# License for the specific language governing permissions and limitations
# under the License.
#
# SPDX-License-Identifier: Apache-2.0
#################################################################################

# Builds the whole website into _site: the home page, every tutorial and the
# apps. pages.yml (the real site) and pages-preview.yml (a pull request's
# preview) both run this, so a preview always holds everything the site does.
#
#   .github/scripts/build_site.sh             # for /tutorial-resources/
#   PAGES_PREVIEW_PR=794 .github/scripts/build_site.sh   # for /tutorial-resources/pr-preview/794/
#
# The MkDocs sites read PAGES_PREVIEW_PR themselves (pages/theme/hooks/preview.py);
# the Angular app needs its address at build time.

set -euo pipefail

root="$(git rev-parse --show-toplevel)"
site="${root}/_site"
base="/tutorial-resources/${PAGES_PREVIEW_PR:+pr-preview/${PAGES_PREVIEW_PR}/}"
export NO_MKDOCS_2_WARNING=1

step() { echo "::group::$*"; }
done_step() { echo "::endgroup::"; }

# The home page first: building it clears _site.
step "Home page, at ${base}"
(cd "${root}/pages" && mkdocs build --strict --site-dir "${site}")
python "${root}/.github/scripts/stamp_tutorials.py" "${site}/index.html"
done_step

# Every tutorial with its own mkdocs.yml (site_folders.py finds them).
for folder in $(python "${root}/.github/scripts/site_folders.py" mkdocs); do
  step "${folder}, at ${base}${folder}/"
  (cd "${root}/${folder}" && mkdocs build --strict --site-dir "${site}/${folder}")
  done_step
done

step "Markdown tutorials, one site each (every other tutorial folder, pages/markdown-sites.yml)"
python "${root}/.github/scripts/build_markdown_sites.py" --out "${site}"
done_step

step "EDC Policy Playground, at ${base}policy-playground/"
(cd "${root}/edc-policy-playground" && npm ci && npm run build -- --base-href="${base}policy-playground/")
cp -R "${root}/edc-policy-playground/dist/policy-playground" "${site}/policy-playground"
done_step

step "Tractus-X Go Connector Speed Demo, a recorded run at ${base}tractusx-go-connector-speed-demo/demo/"
demo="${site}/tractusx-go-connector-speed-demo/demo"
cp -R "${root}/tractusx-go-connector-speed-demo/resources/dashboard/public" "${demo}"
mkdir -p "${demo}/images"
cp "${root}/tractusx-go-connector-speed-demo/resources/images/logo_tractus-x.svg" "${demo}/images/"
done_step

step "Every page the home page links to is there"
for path in e2e-testing/index.html policy-playground/index.html edc-policy-playground/index.html mxd/index.html \
            dpp-tutorial/index.html icc-irs-challenges/index.html migration-guides/index.html \
            tractusx-go-connector-speed-demo/index.html tractusx-go-connector-speed-demo/demo/recorded/meta.json \
            tractusx-go-connector-speed-demo/demo/recorded/tuned/meta.json; do
  test -f "${site}/${path}" || { echo "::error::${path} is missing"; exit 1; }
done
done_step
