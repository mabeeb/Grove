# Starts the Workout App API (port 8000) and the Expo web app (port 8081), then opens the browser.
#   .\Start-WorkoutApp.ps1           the API runs without auto-reload (lightest on the laptop)
#   .\Start-WorkoutApp.ps1 -Reload   the API restarts itself when you save a .py file in
#                                    apps\api, Plan templates or Exercise library
param([switch]$Reload)

$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$apiPython = Join-Path $root ".venv314\Scripts\python.exe"
$apiPort = 8000
$webPort = 8081
$webDir = Join-Path $root "apps\web"

function Test-TcpPort([int]$Port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $result = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        if (-not $result.AsyncWaitHandle.WaitOne(1000, $false)) {
            return $false
        }
        $client.EndConnect($result)
        return $true
    }
    catch {
        return $false
    }
    finally {
        $client.Close()
    }
}

function Test-ApiOnline {
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:$apiPort/" -TimeoutSec 3
        return $response.status -eq "online"
    }
    catch {
        return $false
    }
}

if (-not (Test-Path $apiPython)) {
    Write-Host "Creating the Python 3.14 API environment..."
    & py -3.14 -m venv (Join-Path $root ".venv314")
    if ($LASTEXITCODE -ne 0) {
        throw "Could not create the Python 3.14 environment. Confirm Python 3.14 is installed."
    }
}

& $apiPython -c "import fastapi, uvicorn" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing API dependencies..."
    & $apiPython -m pip install -r (Join-Path $root "apps\api\requirements.txt")
    if ($LASTEXITCODE -ne 0) {
        throw "API dependency installation failed."
    }
}

if (-not (Test-Path (Join-Path $webDir "node_modules"))) {
    Write-Host "Installing web app dependencies..."
    Push-Location $webDir
    try {
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) {
            throw "Web app dependency installation failed."
        }
    }
    finally {
        Pop-Location
    }
}

if (Test-ApiOnline) {
    Write-Host "API is already running at http://127.0.0.1:$apiPort/"
}
elseif (Test-TcpPort $apiPort) {
    throw "Port $apiPort is occupied, but the Workout App API did not respond. Close the other process or inspect it before retrying."
}
else {
    # Never --reload on the whole project: without the watchfiles package, uvicorn rescans every
    # watched folder 4 times a second, and the project has over 5,000 folders (venvs, node_modules).
    $reloadArgs = ""
    $mode = "without auto-reload"
    if ($Reload) {
        $reloadArgs = "--reload --reload-dir apps/api --reload-dir 'Plan templates' --reload-dir 'Exercise library' "
        $mode = "with auto-reload for apps\api, Plan templates and Exercise library"
    }
    # Local testing only: shows content still waiting for the trainer's review (focus workouts),
    # marked as a draft in the app. A real server never sets this.
    $env:WORKOUT_APP_DRAFTS = "1"
    $apiCommand = "Set-Location -LiteralPath '$root'; & '$apiPython' -m uvicorn apps.api.main:app $reloadArgs--host 127.0.0.1 --port $apiPort"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -ExecutionPolicy Bypass -Command `"$apiCommand`""
    Write-Host "Starting API in a new terminal ($mode)..."
}

if (-not (Test-ApiOnline)) {
    $apiReady = $false
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 2
        if (Test-ApiOnline) {
            $apiReady = $true
            break
        }
    }
    if (-not $apiReady) {
        throw "The API did not become ready. Check the API terminal for its startup error."
    }
}

if (Test-TcpPort $webPort) {
    try {
        $webResponse = Invoke-WebRequest -Uri "http://127.0.0.1:$webPort/" -UseBasicParsing -TimeoutSec 3
        if ($webResponse.StatusCode -ne 200) {
            throw "The service on port $webPort did not return HTTP 200."
        }
        Write-Host "Web app is already running at http://localhost:$webPort/"
    }
    catch {
        throw "Port $webPort is occupied, but the Workout App web app did not respond. Close the other process or inspect it before retrying."
    }
}
else {
    # Expo's bundler (Metro) starts several worker processes by default, and the first web build
    # is the heaviest moment. 2 workers keeps memory down on an 8 GB laptop; builds are a bit slower.
    $freeGB = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB, 1)
    if ($freeGB -lt 1.5) {
        Write-Host "Warning: only $freeGB GB of memory is free. Close browsers and other apps you don't need before the web app builds." -ForegroundColor Yellow
    }
    $webCommand = "Set-Location -LiteralPath '$webDir'; & npm.cmd run web -- --port $webPort --max-workers 2"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -ExecutionPolicy Bypass -Command `"$webCommand`""
    Write-Host "Starting web app in a new terminal..."
}

$webReady = $false
for ($i = 0; $i -lt 45; $i++) {
    try {
        $webResponse = Invoke-WebRequest -Uri "http://127.0.0.1:$webPort/" -UseBasicParsing -TimeoutSec 3
        if ($webResponse.StatusCode -eq 200) {
            $webReady = $true
            break
        }
    }
    catch {
    }
    Start-Sleep -Seconds 2
}
if (-not $webReady) {
    throw "The web app did not become ready. Check the Expo terminal for its startup error."
}

Write-Host "Opening http://localhost:$webPort/ ..."
Start-Process "http://localhost:$webPort/"
