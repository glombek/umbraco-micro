#!/usr/bin/env bash
# Starts the test site on port 5050 in the background, each time the codespace starts.
# Builds first if needed. The first start installs Umbraco and the Clean starter kit.
# Its log is /tmp/umbraco.log: `tail -f /tmp/umbraco.log` to watch it.
set -euo pipefail
cd "$(dirname "$0")/.."
export ASPNETCORE_ENVIRONMENT=Development
# The codespace's port forwarding is a proxy: trust its X-Forwarded-* headers.
export Micro__BehindProxy=true ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
pkill -f 'urls http://0.0.0.0:5050' || true
# setsid: keep running after this script, and the codespace command that ran it, ends.
setsid nohup bash -c '
  set -e
  if [ ! -d src/Umbraco.Community.Micro/wwwroot/App_Plugins ]; then
    (cd src/Umbraco.Community.Micro/Client && npm ci && npm run build)
  fi
  dotnet build src/Umbraco.Community.Micro.TestSite
  cd src/Umbraco.Community.Micro.TestSite
  exec dotnet run --no-build --no-launch-profile --urls http://0.0.0.0:5050
' > /tmp/umbraco.log 2>&1 < /dev/null &
echo "Umbraco is building and starting on port 5050. Watch it with: tail -f /tmp/umbraco.log"
