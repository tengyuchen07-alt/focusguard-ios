$ErrorActionPreference = "Stop"

$workspace = Split-Path -Parent $PSScriptRoot
python (Join-Path $workspace "scripts\run_browser_tests.py")
exit $LASTEXITCODE
