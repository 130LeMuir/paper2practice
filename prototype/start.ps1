param(
    [ValidateSet("serve", "validate", "tests")]
    [string]$Task = "serve",
    [switch]$Open,
    [int]$Port = 8765
)

# Paper2Practice prototype launcher (ASCII only for Windows PowerShell safety).
# On this machine "python" on PATH is a WindowsApps placeholder, so try the
# DSH-bundled interpreter first and verify that a candidate actually runs.

# Keep "Continue": Windows PowerShell 5.1 turns native stderr (unittest uses it)
# into a terminating error when ErrorActionPreference is Stop. We check exit codes ourselves.
$ErrorActionPreference = "Continue"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$candidates = @()
if ($env:PAPER2PRACTICE_PYTHON) { $candidates += $env:PAPER2PRACTICE_PYTHON }
$candidates += (Join-Path $env:USERPROFILE ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe")
$cmd = Get-Command python -ErrorAction SilentlyContinue
if ($cmd) { $candidates += $cmd.Source }

$python = $null
foreach ($candidate in $candidates) {
    if (-not $candidate -or -not (Test-Path -LiteralPath $candidate)) { continue }
    & $candidate -c "import sys, numpy; assert sys.version_info >= (3, 11)" *> $null
    if ($LASTEXITCODE -eq 0) { $python = $candidate; break }
}

if (-not $python) {
    Write-Error "No usable Python 3.11+ with numpy found. Set PAPER2PRACTICE_PYTHON to an interpreter and retry."
    exit 2
}

Push-Location $scriptDir
try {
    switch ($Task) {
        "serve" {
            if ($Open) { & $python run.py serve --port $Port --open }
            else { & $python run.py serve --port $Port }
        }
        "validate" { & $python run.py validate }
        "tests" { & $python -m unittest discover -s tests -v }
    }
    $code = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $code
