# TempoLab — Start Script

# TempoLab chess improvement platform — local development startup.
# Adds the Node.js toolchain on D: to PATH, then runs the Next.js dev server.

# Requires PowerShell. Run from the TempoLab project root:
#   .\start.ps1

$ErrorActionPreference = "Stop"

$nodeDir = "D:\TempoLab\tools\node"
$projectRoot = "D:\TempoLab"

if (-not (Test-Path $nodeDir)) {
    Write-Error "Node.js directory not found at $nodeDir"
    exit 1
}

if (-not (Test-Path (Join-Path $projectRoot "package.json"))) {
    Write-Error "package.json not found at $projectRoot. Are you in the TempoLab project root?"
    exit 1
}

# Add Node to PATH for this session only
$env:PATH = "$nodeDir;$env:PATH"

Write-Host "TempoLab — starting dev server" -ForegroundColor Cyan
Write-Host "Node: $(node --version)" -ForegroundColor Gray
Write-Host "NPM: $(npm.cmd --version)" -ForegroundColor Gray
Write-Host ""

# Verify junctions exist (node_modules, .next, data -> D:\TempoLab\storage)
$junctions = @("node_modules", ".next", "data")
foreach ($j in $junctions) {
    $jp = Join-Path $projectRoot $j
    if (-not (Test-Path $jp)) {
        Write-Warning "$j is missing — expected a junction to D:\TempoLab\storage\$j"
    }
}

# Start the dev server
npm.cmd run dev
