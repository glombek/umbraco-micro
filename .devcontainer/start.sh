#!/usr/bin/env bash
# Starts the test site on port 5050 in the background, each time the codespace starts.
# The first start installs Umbraco and the Clean starter kit, which takes a minute or two.
set -euo pipefail
cd "$(dirname "$0")/../src/Umbraco.Community.Micro.TestSite"
export ASPNETCORE_ENVIRONMENT=Development
# The codespace's port forwarding is a proxy: trust its X-Forwarded-* headers.
export Micro__BehindProxy=true ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
nohup dotnet run --no-build --no-launch-profile --urls http://0.0.0.0:5050 > /tmp/umbraco.log 2>&1 &
echo "Umbraco is starting on port 5050; its log is /tmp/umbraco.log"
