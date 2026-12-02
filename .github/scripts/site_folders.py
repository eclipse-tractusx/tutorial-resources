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

"""Which folders of this repository are on the website, found, not listed.

Every top-level folder is a tutorial, unless pages/markdown-sites.yml names it
under exclude: or its name is not plain
(letters, digits, dots, dashes and underscores, starting with a letter or digit):

    <folder>/mkdocs.yml   its own MkDocs site, built as it is
    any Markdown file     a Markdown site (build_markdown_sites.py), with the
                          settings of its entry in markdown-sites.yml, or, for
                          a new tutorial with no entry, its README's title

So a new tutorial is on the website, and in every pull request preview, as
soon as its folder is there: no workflow and no list has to change.

    python .github/scripts/site_folders.py mkdocs     MkDocs folders, one a line
    python .github/scripts/site_folders.py markdown   Markdown folders, one a line
    git diff --name-only A B | python .github/scripts/site_folders.py changed
        prints true when one of the paths is on the website (or builds it)
"""

import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
SETTINGS = ROOT / "pages" / "markdown-sites.yml"
# Folder names that are safe in a shell loop and an address.
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")
SKIP = {"node_modules", ".git", ".terraform", "target", "dist"}

# What builds the website besides the tutorials themselves.
BUILD_FILES = (
    "pages/",
    ".github/scripts/",
    ".github/workflows/pages.yml",
    ".github/workflows/pages-preview.yml",
    ".github/workflows/pages-preview-publish.yml",
)


def settings() -> dict:
    return yaml.safe_load(SETTINGS.read_text(encoding="utf-8")) or {}


def has_markdown(folder: Path) -> bool:
    for path in folder.rglob("*.md"):
        relative = path.relative_to(folder)
        if not any(part in SKIP or part.startswith(".") for part in relative.parts):
            return True
    return False


def title_of(folder: Path) -> str:
    readme = folder / "README.md"
    if readme.is_file():
        for line in readme.read_text(encoding="utf-8", errors="replace").splitlines():
            if line.startswith("# "):
                return line[2:].strip()
    return folder.name.replace("-", " ").replace("_", " ").capitalize()


def tutorial_folders() -> list[Path]:
    excluded = set(settings().get("exclude") or [])
    return [
        path
        for path in sorted(ROOT.iterdir())
        if path.is_dir()
        and path.name not in excluded
        and path.name != "pages"
        and NAME.match(path.name)
    ]


def mkdocs_folders() -> list[str]:
    return [folder.name for folder in tutorial_folders() if (folder / "mkdocs.yml").is_file()]


def markdown_sites() -> list[dict]:
    """The entries of markdown-sites.yml, then a default one for each new tutorial."""
    declared = list(settings().get("sites") or [])
    named = {site["folder"] for site in declared}
    found = []
    for folder in tutorial_folders():
        if folder.name in named or (folder / "mkdocs.yml").is_file() or not has_markdown(folder):
            continue
        found.append({"folder": folder.name, "title": title_of(folder), "description": ""})
    return declared + found


def changed(paths: list[str]) -> bool:
    folders = set(mkdocs_folders()) | {site["folder"] for site in markdown_sites()}
    for path in paths:
        if path.startswith(BUILD_FILES) or path.split("/", 1)[0] in folders:
            return True
    return False


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command == "mkdocs":
        print("\n".join(mkdocs_folders()))
    elif command == "markdown":
        print("\n".join(site["folder"] for site in markdown_sites()))
    elif command == "changed":
        print("true" if changed([line.strip() for line in sys.stdin if line.strip()]) else "false")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
