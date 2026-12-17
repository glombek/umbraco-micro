#!/usr/bin/env bash
# Builds the package's client code and the test site, once, when the codespace is created.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd src/Umbraco.Community.Micro/Client && npm ci && npm run build)
dotnet build src/Umbraco.Community.Micro.TestSite
