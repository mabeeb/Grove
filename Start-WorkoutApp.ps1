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
$apiBaseUrl = "http://127.0.0.1:$apiPort"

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
    $openApiFile = Join-Path $env:TEMP "workout_app_openapi.json"

    try {
        $status = (& curl.exe -s --max-time 5 `
            -o "$openApiFile" `
            -w "%{http_code}" `
            "$apiBaseUrl/openapi.json").Trim()

        if ($status -ne "200") {
            return $false
        }

        $openApi = Get-Content $openApiFile -Raw | ConvertFrom-Json
        $planPath = $openApi.paths.PSObject.Properties |
            Where-Object { $_.Name -eq "/v1/plan/pick" }

        if (-not $planPath) {
            return $false
        }

        $planPost = $planPath.Value.post
        return $null -ne $planPost
    }
    catch {
        return $false
    }
    finally {
        Remove-Item $openApiFile -Force -ErrorAction SilentlyContinue
    }
}

function Test-WebOnline {
    try {
        $status = (& curl.exe -s --max-time 5 `
            -o NUL `
            -w "%{http_code}" `
            "http://127.0.0.1:$webPort/").Trim()

        return $status -eq "200"
    }
    catch {
        return $false
    }
}

function Test-ApiPlanPick {
    try {
        $status = (& curl.exe -s --max-time 10 `
            -o NUL `
            -w "%{http_code}" `
            -H "Content-Type: application/json" `
            -d '{"answers":{}}' `
            -X POST `
            "$apiBaseUrl/v1/plan/pick").Trim()

        return $status -eq "422" -or $status -eq "200"
    }
    catch {
        return $false
    }
}

function Get-ProcessOwningPort {
    param([int]$Port)
    try {
        $connection = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($connection -and $connection.OwningProcess) {
            $proc = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
            if ($proc) {
                return $proc
            }
        }
    }
    catch { }
    return $null
}

function Is-WorkoutAppProcess {
    param($proc)
    if (-not $proc) { return $false }
    try {
        $cmd = $proc.Path
        $cwd = $proc.StartInfo.WorkingDirectory
        $wmi = Get-WmiObject Win32_Process -Filter "ProcessId = $($proc.Id)" -ErrorAction SilentlyContinue
        $cmdline = if ($wmi) { $wmi.CommandLine } else { "" }
        
        if ($cmd -and $cmd -like "*venv314*") { return $true }
        elseif ($cmdline -and ($cmdline -like "*apps.api.main*" -or $cmdline -like "*uvicorn*apps.api.main*")) { return $true }
        elseif ($cwd -and $cwd -like "*Workout App Project*") { return $true }
    }
    catch { }
    return $false
}

function Stop-ProcessAndWait {
    param($proc, [int]$TimeoutSeconds = 10)
    if (-not $proc) { return $true }
    try {
        $procId = $proc.Id
        Stop-Process -Id $procId -Force -ErrorAction Stop
        Write-Host "  Stopped process $procId ($($proc.ProcessName))"
        
        # Wait for process to exit
        $start = Get-Date
        while ((Get-Process -Id $procId -ErrorAction SilentlyContinue) -and ((Get-Date) - $start).TotalSeconds -lt $TimeoutSeconds) {
            Start-Sleep -Milliseconds 200
        }
        if (Get-Process -Id $procId -ErrorAction SilentlyContinue) {
            Write-Host "  Warning: Process $procId did not exit within ${TimeoutSeconds}s" -ForegroundColor Yellow
            return $false
        }
        return $true
    }
    catch {
        Write-Host "  Failed to stop process $($proc.Id): $_" -ForegroundColor Red
        return $false
    }
}

function Wait-PortFree {
    param([int]$Port, [int]$TimeoutSeconds = 10)
    $start = Get-Date
    while (((Get-Date) - $start).TotalSeconds -lt $TimeoutSeconds) {
        if (-not (Test-TcpPort $Port)) {
            return $true
        }
        Start-Sleep -Milliseconds 500
    }
    return $false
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

# --- API STARTUP LOGIC ---
# 1. Check what's on port 8000
$portOwner = Get-ProcessOwningPort $apiPort

if ($portOwner) {
    Write-Host "Port $apiPort is owned by process $($portOwner.Id) ($($portOwner.ProcessName))"
    
    if (Is-WorkoutAppProcess $portOwner) {
        Write-Host "  Owner is a Workout App API process."
        
        if (Test-ApiOnline -and Test-ApiPlanPick) {
            Write-Host "Workout App API is already running at http://127.0.0.1:$apiPort/ with POST /v1/plan/pick"
            # Healthy API found - skip startup, proceed to web app
        }
        else {
            Write-Host "  Existing Workout App API is not healthy. Stopping it..."
            Stop-ProcessAndWait $portOwner
            if (-not (Wait-PortFree $apiPort)) {
                throw "Port $apiPort did not become free after stopping old API."
            }
        }
    }
    else {
        # Port occupied by unrelated process
        $info = " (PID $($portOwner.Id), $($portOwner.ProcessName))"
        throw "Port $apiPort is occupied by an unrelated process$info. Close the other process or inspect it before retrying."
    }
}
else {
    Write-Host "Port $apiPort is free."
}

# 2. At this point, port 8000 is free or was freed. Start fresh API only if needed.
$apiHealthy = Test-ApiOnline -and Test-ApiPlanPick

if (-not $apiHealthy) {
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
    Write-Host "Starting API: $apiCommand"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -ExecutionPolicy Bypass -Command `"$apiCommand`""
    Write-Host "Starting API in a new terminal ($mode)..."

    # Wait for API to bind to port and become fully ready (up to 60 seconds total)
    Write-Host "Waiting for API to bind and become ready (up to 60 seconds)..."
    $apiReady = $false
    $deadline = (Get-Date).AddSeconds(60)

    while ((Get-Date) -lt $deadline) {
        if ((Test-ApiOnline) -and (Test-ApiPlanPick)) {
            $apiReady = $true
            break
        }

        Start-Sleep -Seconds 1
    }

    if (-not $apiReady) {
        throw "The API did not become ready within 60 seconds. Check the API terminal for its startup error."
    }

    Write-Host "API is ready at http://127.0.0.1:$apiPort/ with POST /v1/plan/pick"
}
else {
    Write-Host "Workout App API is already running at http://127.0.0.1:$apiPort/ with POST /v1/plan/pick"
}

# --- WEB APP STARTUP LOGIC ---
if (Test-WebOnline) {
    Write-Host "Web app is already running at http://localhost:$webPort/"
}
elseif (Test-TcpPort $webPort) {
    throw "Port $webPort is occupied, but the Workout App web app did not respond. Close the other process or inspect it before retrying."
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
    if (Test-WebOnline) {
        $webReady = $true
        break
    }
    Start-Sleep -Seconds 2
}
if (-not $webReady) {
    throw "The web app did not become ready. Check the Expo terminal for its startup error."
}

Write-Host "Opening http://localhost:$webPort/ ..."
Start-Process "http://localhost:$webPort/"