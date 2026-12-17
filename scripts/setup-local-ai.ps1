# LifePilot AI - local model setup (Windows, no API key)
#
# Installs Ollama into a folder you choose, keeps models off the system drive,
# starts the local server, and pulls a 4-bit model.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -Model qwen2.5:3b
#
# Why 4-bit? A full 15 GB 8B checkpoint does not fit in 16 GB of RAM alongside
# Windows, the browser and Next.js. The 4-bit Ollama build runs on CPU with a
# much smaller memory footprint.

param(
  [string]$InstallDir = "D:\Ollama",
  [string]$ModelsDir = "D:\ollama-models",
  [string]$Model = "qwen2.5-coder:7b",
  [string]$Version = "v0.40.22",
  [switch]$SkipModelPull
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

function Write-Step([string]$Message) {
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Test-OllamaServer {
  try {
    Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/version" -TimeoutSec 2 | Out-Null
    return $true
  } catch {
    return $false
  }
}

$exe = Join-Path $InstallDir "ollama.exe"

if (-not (Test-Path $exe)) {
  $downloadDir = Join-Path (Split-Path $InstallDir -Parent) "ollama-download"
  New-Item -ItemType Directory -Force -Path $downloadDir, $InstallDir | Out-Null

  $zip = Join-Path $downloadDir "ollama-windows-amd64-$Version.zip"
  if (-not (Test-Path $zip)) {
    $url = "https://github.com/ollama/ollama/releases/download/$Version/ollama-windows-amd64.zip"
    Write-Step "Downloading Ollama $Version (about 1.7 GB)"
    if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
      & curl.exe -L --fail --retry 3 --silent --show-error -o $zip $url
      if ($LASTEXITCODE -ne 0) { throw "Ollama download failed (curl exit $LASTEXITCODE)." }
    } else {
      Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    }
  }

  Write-Step "Extracting Ollama to $InstallDir"
  $tempExtract = Join-Path $downloadDir "extract"
  Remove-Item -Recurse -Force $tempExtract -ErrorAction SilentlyContinue
  Expand-Archive -Path $zip -DestinationPath $tempExtract -Force

  $found = Get-ChildItem $tempExtract -Recurse -Filter ollama.exe | Select-Object -First 1
  if (-not $found) { throw "ollama.exe was not found in the downloaded archive." }

  Copy-Item -Path (Join-Path $found.Directory.FullName "*") -Destination $InstallDir -Recurse -Force
  Remove-Item -Recurse -Force $tempExtract -ErrorAction SilentlyContinue
}

if (-not (Test-Path $exe)) { throw "Ollama is missing at $exe." }

# Keep the model blobs and the server context on the drive with free space.
New-Item -ItemType Directory -Force -Path $ModelsDir | Out-Null
[Environment]::SetEnvironmentVariable("OLLAMA_MODELS", $ModelsDir, "User")
[Environment]::SetEnvironmentVariable("OLLAMA_HOST", "127.0.0.1:11434", "User")
[Environment]::SetEnvironmentVariable("OLLAMA_CONTEXT_LENGTH", "4096", "User")
[Environment]::SetEnvironmentVariable("OLLAMA_KEEP_ALIVE", "30m", "User")
[Environment]::SetEnvironmentVariable("OLLAMA_NUM_PARALLEL", "1", "User")
[Environment]::SetEnvironmentVariable("OLLAMA_MAX_LOADED_MODELS", "1", "User")

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$InstallDir*") {
  [Environment]::SetEnvironmentVariable("Path", "$userPath;$InstallDir", "User")
}

$env:OLLAMA_MODELS = $ModelsDir
$env:OLLAMA_HOST = "127.0.0.1:11434"
$env:OLLAMA_CONTEXT_LENGTH = "4096"
$env:OLLAMA_KEEP_ALIVE = "30m"
$env:OLLAMA_NUM_PARALLEL = "1"
$env:OLLAMA_MAX_LOADED_MODELS = "1"

if (-not (Test-OllamaServer)) {
  Write-Step "Starting the local Ollama server"
  $serveOut = Join-Path (Split-Path $ModelsDir -Parent) "ollama-serve.log"
  $serveErr = Join-Path (Split-Path $ModelsDir -Parent) "ollama-serve.err.log"
  Start-Process -FilePath $exe -ArgumentList "serve" -WindowStyle Hidden `
    -RedirectStandardOutput $serveOut -RedirectStandardError $serveErr | Out-Null
  for ($i = 0; $i -lt 30; $i++) {
    if (Test-OllamaServer) { break }
    Start-Sleep -Seconds 1
  }
}

if (-not (Test-OllamaServer)) {
  Get-Content (Join-Path (Split-Path $ModelsDir -Parent) "ollama-serve.err.log") -Tail 20 -ErrorAction SilentlyContinue
  throw "The Ollama server did not start on http://127.0.0.1:11434."
}

if (-not $SkipModelPull) {
  Write-Step "Pulling $Model (about 4.7 GB for an 8B 4-bit model)"

  $pullOut = Join-Path (Split-Path $ModelsDir -Parent) "ollama-pull.log"
  $pullErr = Join-Path (Split-Path $ModelsDir -Parent) "ollama-pull.err.log"
  $pull = Start-Process -FilePath $exe -ArgumentList @("pull", $Model) -NoNewWindow -Wait `
    -PassThru -RedirectStandardOutput $pullOut -RedirectStandardError $pullErr

  if ($pull.ExitCode -ne 0) {
    Get-Content $pullErr -Tail 20 -ErrorAction SilentlyContinue
    throw "Model pull failed. See $pullErr."
  }
  Get-Content $pullOut -Tail 5 -ErrorAction SilentlyContinue
}

Write-Step "Local AI is ready"
try {
  $tags = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 10
  $tags.models |
    Select-Object name, @{ n = "GB"; e = { [math]::Round($_.size / 1GB, 1) } } |
    Format-Table -AutoSize
} catch {
  & $exe list
}
Write-Host ""
Write-Host "LifePilot uses this model with:"
Write-Host '  AI_PROVIDER="ollama"'
Write-Host ('  AI_MODEL="' + $Model + '"')
Write-Host '  OLLAMA_BASE_URL="http://127.0.0.1:11434/v1"'
Write-Host ""
Write-Host "No API key is needed."
