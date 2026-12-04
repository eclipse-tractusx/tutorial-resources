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

"""Builds one printable handout per team.

    python admin/handouts/build_handouts.py --inventory admin/handouts/inventory.sample.json

Reads catalog/products.json, the product's E2E spec (specs/<product>.yaml),
the assignments (--assignments, by default the
sample catalog/assignments.json) and a connector
inventory, and writes out/<team>.html for every team. With a Chrome, Chromium
or Edge on the machine it also writes out/<team>.pdf (use --browser to name
the executable, --no-pdf to skip).

The real inventory holds addresses and keys. Keep it out of Git: the
.gitignore next to this file ignores inventory.json and out/.
"""

from __future__ import annotations

import argparse
import html
import io
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from string import Template

import segno
import yaml
from jsonschema import Draft202012Validator

HERE = Path(__file__).resolve().parent
MOCKS = HERE.parent.parent / "mocks"
CATALOG = HERE.parent.parent / "catalog"
SPECS = HERE.parent.parent / "specs"
sys.path.insert(0, str(SPECS))
from build_specs import API_ONLY, SYSTEMS  # noqa: E402  one list of systems for specs and handouts

NEEDS = {
    "connector": "connector",
    "dtr": "Digital Twin Registry",
    "wallet": "wallet",
    "bdrs": "BDRS",
    "iam": "identity provider",
    "portal": "Portal",
    "bpdm": "BPDM",
    "discovery-finder": "Discovery Finder",
    "bpn-discovery": "BPN Discovery",
    "semantic-hub": "Semantic Hub",
    "submodel-server": "submodel server",
    "irs": "IRS",
    "kafka": "Kafka",
    "database": "database",
    "kubernetes": "Kubernetes cluster",
    "browser": "browser",
}

# Label on the handout -> key in the inventory. Order is the print order.
SIDE_FIELDS = [
    ("Management API", "managementUrl"),
    ("API key", "apiKey"),
    ("DSP address", "dspUrl"),
    ("Data plane, public API", "dataplanePublicUrl"),
    ("Participant ID", "participantId"),
    ("BPN", "bpn"),
    ("Digital Twin Registry", "dtrUrl"),
    ("Registry auth server URL", "dtrAuthUrl"),
    ("Registry realm", "dtrRealm"),
    ("Registry client ID", "dtrClientId"),
    ("Registry client secret", "dtrClientSecret"),
    ("Registry, as the connector reaches it", "dtrInternalUrl"),
    ("Product, as the connector reaches it", "productInternalUrl"),
]

# The mocks' Bruno collections, as the teams open them.
BRUNO_BASE = "https://github.com/eclipse-tractusx/tutorial-resources/tree/main/e2e-testing/mocks"
# The Starter Kit configurator: the developer toolbox's workflow and bundle for a product.
TOOLBOX_CONFIGURATOR = "https://eclipse-tractusx.github.io/tractusx-starter-kit/#/configure?target=toolbox&app="

BROWSERS = [
    "google-chrome",
    "chromium",
    "chromium-browser",
    "microsoft-edge",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
]


def load(path: Path, schema_path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    errors = sorted(Draft202012Validator(schema).iter_errors(data), key=lambda e: list(e.path))
    if errors:
        for error in errors:
            where = "/".join(str(part) for part in error.path) or "(root)"
            print(f"{path.name}: {where}: {error.message}", file=sys.stderr)
        raise SystemExit(1)
    return data


def toolbox_needs(spec: dict | None, product: dict) -> str:
    """What a run needs next to the product: the spec's list, else the catalog's."""
    if not spec:
        return ", ".join(NEEDS[need] for need in product["needs"])
    needs = spec["tck"]["toolbox"]["needs"]
    return ", ".join(SYSTEMS[n] for n in SYSTEMS if n in needs) or f"{API_ONLY} against the product"


def load_spec(product_id: str) -> dict | None:
    path = SPECS / f"{product_id}.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.is_file() else None


#: Sign-in of a registry that needs one, as an inventory may state it once for every team.
REGISTRY_SIGN_IN = ("dtrAuthUrl", "dtrRealm", "dtrClientId", "dtrClientSecret")


def with_registry_sign_in(inventory: dict, side: dict) -> dict:
    """The side, with the registry's sign-in filled in from the inventory where the side has none.

    A shared sandbox has one Keycloak client for every team, so the inventory states it once;
    a team with a registry of its own states its client on its side. A side without a registry
    gets no sign-in: there is nothing to sign in to.
    """
    if "dtrUrl" not in side:
        return side
    return {**{key: inventory[key] for key in REGISTRY_SIGN_IN if inventory.get(key)}, **side}


def mock_meta(product_id: str) -> dict:
    """A product's mocks/<product>/mock.json, or nothing for a product without a mock."""
    meta = MOCKS / product_id / "mock.json"
    return json.loads(meta.read_text(encoding="utf-8")) if meta.is_file() else {}


def mock_url(base: str | None, product_id: str) -> str:
    """The address of a product's mock: the mocks host plus the base path in its mock.json."""
    meta = mock_meta(product_id)
    if not base or not meta:
        return ""
    return base.rstrip("/") + meta["basePath"]


def bruno_environment(inventory: dict, team: dict, product_id: str) -> str:
    """The team's Bruno environment for its product's mock: every address filled in, keys included.

    It starts from the committed workshop environment of the collection and puts in what this
    team's inventory entry knows. The file holds secrets, so it is written to the output folder
    only, which Git ignores.
    """
    workshop = MOCKS / product_id / "bruno" / "environments" / "workshop.bru"
    if not workshop.is_file():
        return ""
    text = workshop.read_text(encoding="utf-8")
    values = dict(re.findall(r"^  (\w+): ?(.*)$", re.search(r"vars \{\n(.*?)\n\}", text, re.S).group(1), re.M))
    secrets = re.findall(r"^  (\w+),?$", text.split("vars:secret", 1)[1], re.M) if "vars:secret" in text else []
    sut, engine = team["sut"], team["engine"]
    known = {
        "mocksHost": inventory.get("mocksUrl", "").rstrip("/"),
        "sutManagementUrl": sut.get("managementUrl"),
        # The sheet may print a note instead of the key; the Bruno file needs the key itself.
        "sutApiKey": sut.get("brunoApiKey") or sut.get("apiKey"),
        "ownerBpnl": sut.get("bpn"),
        "holderBpnl": sut.get("bpn"),
        "participantBpnl": sut.get("bpn"),
        "companyBpnl": sut.get("bpn"),
        # Bruno runs on the team's laptop: the registry's public address, never the in-cluster one.
        "dtrUrl": sut.get("dtrUrl") or sut.get("dtrInternalUrl"),
        "testlabDspUrl": engine.get("dspUrl"),
        "testlabBpnl": engine.get("bpn"),
        "testlabDid": engine.get("participantId"),
        "sutDid": sut.get("participantId"),
        "productInternalUrl": sut.get("productInternalUrl"),
        "partnerBpnl": engine.get("bpn"),
        "dtrClientSecret": sut.get("dtrClientSecret") or inventory.get("dtrClientSecret"),
    }
    # The mock's own API key: the mock refuses only a call without one, so the value is fixed.
    api_key = mock_meta(product_id).get("apiKey")
    if api_key:
        known[api_key["bruno"]] = api_key["value"]
    for key in [*values, *secrets]:
        if known.get(key):
            values[key] = known[key]
    for key in secrets:
        values.setdefault(key, "fill-me-in")
    lines = "".join(f"  {key}: {value}\n" for key, value in values.items())
    return f"vars {{\n{lines}}}\n"


def one_line(text: str) -> str:
    return " ".join(text.split())


def qr_svg(text: str) -> str:
    """The QR code as an SVG that scales to the box the page gives it, linked to its address.

    omitsize gives the SVG a viewBox instead of a fixed width and height: with a fixed
    size the CSS box cut the code off instead of scaling it, and it did not scan.
    """
    buffer = io.BytesIO()
    segno.make(text, error="m").save(buffer, kind="svg", xmldecl=False, svgns=True, border=2, scale=4, omitsize=True)
    return f'<a href="{html.escape(text)}">{buffer.getvalue().decode("utf-8")}</a>'


def link(value: str, label: str | None = None) -> str:
    """A web address as a link the PDF keeps; anything else as plain text."""
    text = html.escape(value)
    shown = html.escape(label) if label else text
    return f'<a href="{text}">{shown}</a>' if value.startswith("https://") else text


def rows(side: dict) -> str:
    return "".join(
        f"<dt>{html.escape(label)}</dt><dd>{link(str(side[key]))}</dd>"
        for label, key in SIDE_FIELDS
        if key in side
    )


def mock_section(mock: str, product_id: str, team_id: str) -> str:
    """The box for a team whose product runs against its mock: where the mock is and how the
    team drives it. Empty for a product that runs for real."""
    if not mock:
        return ""
    collection = f"{BRUNO_BASE}/{product_id}/bruno"
    api_key = mock_meta(product_id).get("apiKey")
    key_rows = (
        f"<dt>Product API key</dt><dd>{html.escape(api_key['value'])}</dd>"
        f"<dt>Enter it as</dt><dd class=\"text\">Variable <code>{html.escape(api_key['variable'])}</code>, "
        f"sent as header <code>{html.escape(api_key['header'])}</code>. The mock accepts any value, "
        "and refuses a call without one.</dd>"
        if api_key
        else ""
    )
    return (
        '<section class="wide mock"><h2><span>M</span>Your product\'s mock '
        "<small>· the product your test talks to in this workshop</small></h2><dl>"
        f"<dt>Address</dt><dd>{link(mock)}</dd>"
        f"{key_rows}"
        f"<dt>Bruno collection</dt><dd>{link(collection)}</dd>"
        f"<dt>Bruno environment</dt><dd class=\"text\"><code>{html.escape(team_id)}.bruno-workshop.bru</code>, "
        "from the desk. It holds keys: never commit it.</dd>"
        "</dl></section>"
    )


def find_browser(explicit: str | None) -> str | None:
    for candidate in [explicit] if explicit else BROWSERS:
        found = shutil.which(candidate) or (candidate if Path(candidate).is_file() else None)
        if found:
            return found
    return None


def print_pdf(browser: str, page: Path, pdf: Path) -> None:
    subprocess.run(
        [browser, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", page.as_uri()],
        check=True,
        capture_output=True,
        timeout=120,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    parser.add_argument("--inventory", type=Path, required=True, help="connector inventory (JSON)")
    parser.add_argument(
        "--assignments",
        type=Path,
        default=CATALOG / "assignments.json",
        help="which team has which product (default: catalog/assignments.json, the sample)",
    )
    parser.add_argument("--out", type=Path, default=HERE / "out", help="output folder (default: admin/handouts/out)")
    parser.add_argument("--browser", help="Chrome, Chromium or Edge executable used to print the PDFs")
    parser.add_argument("--no-pdf", action="store_true", help="write the HTML pages only")
    args = parser.parse_args()

    products = {p["id"]: p for p in load(CATALOG / "products.json", CATALOG / "products.schema.json")["products"]}
    assignments = load(args.assignments, CATALOG / "assignments.schema.json")
    inventory = load(args.inventory, HERE / "inventory.schema.json")

    problems = []
    for entry in assignments["assignments"]:
        if entry["productId"] not in products:
            problems.append(f"team '{entry['team']}' names the unknown product '{entry['productId']}'")
        if entry["team"] not in inventory["teams"]:
            problems.append(f"team '{entry['team']}' has no entry in the inventory")
    if problems:
        print("\n".join(problems), file=sys.stderr)
        raise SystemExit(1)

    browser = None if args.no_pdf else find_browser(args.browser)
    if not args.no_pdf and not browser:
        print("No Chrome, Chromium or Edge found: writing HTML only. Name one with --browser.", file=sys.stderr)

    template = Template((HERE / "template.html").read_text(encoding="utf-8"))
    code = qr_svg(inventory["tutorialUrl"])
    args.out.mkdir(parents=True, exist_ok=True)

    for entry in assignments["assignments"]:
        product = products[entry["productId"]]
        listed = inventory["teams"][entry["team"]]
        team = {**listed, "sut": with_registry_sign_in(inventory, listed["sut"])}
        spec = load_spec(product["id"])
        spec_url = inventory["tutorialUrl"].rstrip("/") + f"/specs/{product['id']}/" if spec else ""
        goal = entry.get("scenario") or (one_line(spec["inOneSentence"]) if spec else product["scenario"])
        mock = mock_url(inventory.get("mocksUrl"), product["id"])
        runs = (
            "Yes: run it in the IDE against the workshop's connector and registry"
            if product["fitsWorkshop"]
            else "Yes, against the product's mock (box M); later in the developer toolbox with the real product"
            if mock
            else "Build and compile it here; run it where the product is deployed"
        )
        page = args.out / f"{entry['team']}.html"
        page.write_text(
            template.substitute(
                team_id=html.escape(entry["team"]),
                team_name=html.escape(entry["teamName"]),
                event=html.escape(assignments["event"]),
                product_name=html.escape(product["name"]),
                product_description=html.escape(product["description"]),
                product_repository=link(product["repository"]),
                scenario=html.escape(goal),
                spec_url=link(spec_url or "no spec yet: see the product catalog"),
                spec_status=html.escape(f"{spec['status'].capitalize()}, spec {spec['specVersion']}" if spec else "none"),
                spec_qr=qr_svg(spec_url) if spec else "",
                runs_here=html.escape(runs),
                needs=html.escape(toolbox_needs(spec, product)),
                ide_url=link(inventory["ideUrl"]),
                hello_url=link(inventory.get("helloUrl") or "see chapter 2 of the tutorial"),
                tutorial_url=link(inventory["tutorialUrl"]),
                toolbox=link(TOOLBOX_CONFIGURATOR + product["id"], f"Starter Kit configurator, {product['id']} selected")
                + " · "
                + link(inventory["tutorialUrl"].rstrip("/") + "/reference/toolbox/", "how the toolbox works"),
                username=html.escape(team["account"]["username"]),
                password=html.escape(team["account"].get("password") or "handed out at the desk"),
                sut_rows=rows(team["sut"]),
                mock_section=mock_section(mock, product["id"], entry["team"]),
                engine_rows=rows(team["engine"]),
                help=html.escape(inventory["help"]),
                qr_svg=code,
            ),
            encoding="utf-8",
        )
        environment = bruno_environment(inventory, team, product["id"])
        if environment:
            (args.out / f"{entry['team']}.bruno-workshop.bru").write_text(environment, encoding="utf-8")
        if browser:
            print_pdf(browser, page, args.out / f"{entry['team']}.pdf")
        print(f"{entry['team']}: {page.name}" + (f", {entry['team']}.pdf" if browser else ""))

    if assignments.get("sample"):
        print(f"Note: {args.assignments.name} is still marked as a sample.", file=sys.stderr)


if __name__ == "__main__":
    main()
