# Starts the Workout App API (port 8000) and the Expo web app (port 8081), then opens the browser.
#   .\Start-WorkoutApp.ps1                 loopback-only (127.0.0.1:8000 and localhost:8081)
#   .\Start-WorkoutApp.ps1 -Reload         auto-reload when saving .py files in apps\api, Plan templates, or Exercise library
#   .\Start-WorkoutApp.ps1 -Lan            development-only local-Wi-Fi mode (binds API & Expo on local LAN, never public internet)
#   .\Start-WorkoutApp.ps1 -Lan -EnsureFirewall   also adds the additive LocalSubnet Windows Firewall rule for port 8000 if elevated
param(
    [switch]$Reload,
    [switch]$Lan,
    [switch]$EnsureFirewall,
    [switch]$DotSourceHelpers
)

$ErrorActionPreference = "Stop"

$FirewallRuleName = "Workout App Dev API (Port 8000 LocalSubnet)"

function Test-PrivateLanIPv4 {
    param([string]$Ip)
    if ([string]::IsNullOrWhiteSpace($Ip)) { return $false }
    $parsed = $null
    if (-not [System.Net.IPAddress]::TryParse($Ip.Trim(), [ref]$parsed)) { return $false }
    if ($parsed.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) { return $false }

    $bytes = $parsed.GetAddressBytes()
    $b0 = [int]$bytes[0]
    $b1 = [int]$bytes[1]

    # Reject loopback (127.0.0.0/8), APIPA (169.254.0.0/16), and 0.0.0.0/8
    if ($b0 -eq 127 -or $b0 -eq 0) { return $false }
    if ($b0 -eq 169 -and $b1 -eq 254) { return $false }

    # RFC 1918 private ranges: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16
    if ($b0 -eq 10) { return $true }
    if ($b0 -eq 172 -and $b1 -ge 16 -and $b1 -le 31) { return $true }
    if ($b0 -eq 192 -and $b1 -eq 168) { return $true }

    return $false
}

function Test-VirtualAdapter {
    param(
        [string]$Alias,
        [string]$Description
    )
    $combined = "$Alias $Description".ToLowerInvariant()
    $virtualTokens = @(
        "vethernet",
        "hyper-v",
        "wsl",
        "vmware",
        "virtualbox",
        "vbox",
        "docker",
        "tailscale",
        "zerotier",
        "wireguard",
        "openvpn",
        "nordlynx",
        "protonvpn",
        "cisco anyconnect",
        "fortinet",
        "tap-windows",
        "tun",
        "loopback",
        "bluetooth",
        "teredo",
        "isatap",
        "6to4",
        "npcap",
        "km-test"
    )
    foreach ($token in $virtualTokens) {
        if ($combined.Contains($token)) {
            return $true
        }
    }
    return $false
}

function Get-NetworkAdapterCandidates {
    $adaptersByIndex = @{}
    foreach ($adapter in (Get-NetAdapter -ErrorAction SilentlyContinue)) {
        $adaptersByIndex[$adapter.ifIndex] = $adapter
    }

    $gatewayByIndex = @{}
    foreach ($cfg in (Get-NetIPConfiguration -ErrorAction SilentlyContinue)) {
        $hasGw = ($null -ne $cfg.IPv4DefaultGateway) -and ($cfg.IPv4DefaultGateway.Count -gt 0)
        $gatewayByIndex[$cfg.InterfaceIndex] = $hasGw
    }

    $candidates = @()
    $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue
    foreach ($ipObj in $ips) {
        $idx = $ipObj.InterfaceIndex
        $adapter = $adaptersByIndex[$idx]
        $alias = if ($adapter) { [string]$adapter.Name } else { [string]$ipObj.InterfaceAlias }
        $desc = if ($adapter) { [string]$adapter.InterfaceDescription } else { "" }
        $status = if ($adapter) { [string]$adapter.Status } else { "Unknown" }
        $mediaType = if ($adapter) { [string]$adapter.NdisPhysicalMedium } else { "" }
        $isWireless = ($alias -match "(?i)wi-?fi|wlan|wireless") -or ($desc -match "(?i)wi-?fi|wlan|wireless|802\.11") -or ($mediaType -match "(?i)802_11|Wireless")
        $hasGateway = if ($gatewayByIndex.ContainsKey($idx)) { [bool]$gatewayByIndex[$idx] } else { $false }

        $candidates += [pscustomobject]@{
            IPAddress            = [string]$ipObj.IPAddress
            InterfaceIndex       = $idx
            InterfaceAlias       = $alias
            InterfaceDescription = $desc
            Status               = $status
            HasGateway           = $hasGateway
            IsWireless           = $isWireless
        }
    }
    return $candidates
}

function Resolve-LanIPv4Address {
    param([array]$Candidates)

    $usable = @()
    foreach ($c in $Candidates) {
        if ($c.Status -ne "Up") { continue }
        if (-not (Test-PrivateLanIPv4 $c.IPAddress)) { continue }
        if (Test-VirtualAdapter $c.InterfaceAlias $c.InterfaceDescription) { continue }
        $usable += $c
    }

    if ($usable.Count -eq 0) {
        return [pscustomobject]@{
            Ok        = $false
            IPAddress = $null
            Interface = $null
            Reason    = "No usable private LAN IPv4 address (10.x, 172.16-31.x, or 192.168.x) was found on an active Wi-Fi or Ethernet interface. Connect this laptop to Wi-Fi and retry."
        }
    }

    $withGateway = @($usable | Where-Object { $_.HasGateway })
    $pool = if ($withGateway.Count -gt 0) { $withGateway } else { $usable }

    # Deduplicate by IPAddress
    $uniqueIps = @($pool | Select-Object -ExpandProperty IPAddress -Unique)
    if ($uniqueIps.Count -gt 1) {
        $details = ($pool | ForEach-Object { "$($_.IPAddress) ($($_.InterfaceAlias))" }) -join ", "
        return [pscustomobject]@{
            Ok        = $false
            IPAddress = $null
            Interface = $null
            Reason    = "Ambiguous LAN detection: multiple active private IPv4 interfaces found ($details). Disconnect the unused network adapter so the phone's Wi-Fi network is unambiguous."
        }
    }

    $chosen = $pool[0]
    return [pscustomobject]@{
        Ok        = $true
        IPAddress = $chosen.IPAddress
        Interface = $chosen.InterfaceAlias
        Reason    = $null
    }
}

function Get-WorkoutAppFirewallCommand {
    param([int]$Port = 8000)
    return "New-NetFirewallRule -DisplayName `"$FirewallRuleName`" -Direction Inbound -Protocol TCP -LocalPort $Port -RemoteAddress LocalSubnet -Action Allow"
}

function Test-WorkoutAppFirewallRule {
    try {
        $rule = Get-NetFirewallRule -DisplayName $FirewallRuleName -ErrorAction SilentlyContinue
        if (-not $rule) { return $false }
        return ($rule.Enabled -eq "True" -and $rule.Action -eq "Allow")
    }
    catch {
        return $false
    }
}

function Test-IsElevated {
    try {
        $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
        $principal = New-Object Security.Principal.WindowsPrincipal($identity)
        return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    }
    catch {
        return $false
    }
}

if ($DotSourceHelpers) {
    return
}

$root = $PSScriptRoot
$apiPython = Join-Path $root ".venv314\Scripts\python.exe"
$apiPort = 8000
$webPort = 8081
$webDir = Join-Path $root "apps\web"

$lanIp = $null
$lanInterface = $null
if ($Lan) {
    $lanResolution = Resolve-LanIPv4Address -Candidates (Get-NetworkAdapterCandidates)
    if (-not $lanResolution.Ok) {
        throw $lanResolution.Reason
    }
    $lanIp = $lanResolution.IPAddress
    $lanInterface = $lanResolution.Interface
    Write-Host "LAN development mode enabled (local Wi-Fi only; never exposed to the public internet)." -ForegroundColor Cyan
    Write-Host "  Detected LAN IPv4 : $lanIp (interface: $lanInterface)" -ForegroundColor Cyan
    Write-Host "  LAN API URL       : http://$($lanIp):$apiPort" -ForegroundColor Cyan
    Write-Host "  LAN Web URL       : http://$($lanIp):$webPort/" -ForegroundColor Cyan
    Write-Host "  Expo Go URL       : exp://$($lanIp):$webPort" -ForegroundColor Cyan

    $fwCmd = Get-WorkoutAppFirewallCommand -Port $apiPort
    if (-not (Test-WorkoutAppFirewallRule)) {
        if ($EnsureFirewall -and (Test-IsElevated)) {
            Write-Host "Creating additive local-subnet Windows Firewall rule '$FirewallRuleName'..." -ForegroundColor Cyan
            New-NetFirewallRule -DisplayName $FirewallRuleName -Direction Inbound -Protocol TCP -LocalPort $apiPort -RemoteAddress LocalSubnet -Action Allow | Out-Null
            Write-Host "  Firewall rule created (LocalSubnet only)." -ForegroundColor Green
        }
        else {
            Write-Host "Note: Local-subnet Windows Firewall rule '$FirewallRuleName' was not found (elevation is required to create rules)." -ForegroundColor Yellow
            Write-Host "  If your phone cannot reach the API over Wi-Fi, run this non-destructive command in an elevated PowerShell:" -ForegroundColor Yellow
            Write-Host "  $fwCmd" -ForegroundColor White
        }
    }
    else {
        Write-Host "  Windows Firewall rule '$FirewallRuleName' is active (LocalSubnet only)." -ForegroundColor Green
    }
}

$apiBindHost = if ($Lan) { "0.0.0.0" } else { "127.0.0.1" }
$loopbackApiUrl = "http://127.0.0.1:$apiPort"
$lanApiUrl = if ($Lan) { "http://$($lanIp):$apiPort" } else { $null }
$expoApiUrl = if ($Lan) { $lanApiUrl } else { $loopbackApiUrl }
$loopbackWebUrl = "http://127.0.0.1:$webPort/"
$lanWebUrl = if ($Lan) { "http://$($lanIp):$webPort/" } else { $null }

function Test-TcpPort {
    param(
        [string]$TargetHost = "127.0.0.1",
        [int]$Port
    )
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $result = $client.BeginConnect($TargetHost, $Port, $null, $null)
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
    param([string]$BaseUrl = "http://127.0.0.1:8000")
    $openApiFile = Join-Path $env:TEMP ("workout_app_openapi_" + [guid]::NewGuid().ToString("N") + ".json")

    try {
        $status = (& curl.exe -s --max-time 5 `
            -o "$openApiFile" `
            -w "%{http_code}" `
            "$BaseUrl/openapi.json").Trim()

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
    param([string]$Url = "http://127.0.0.1:8081/")
    try {
        $status = (& curl.exe -s --max-time 5 `
            -o NUL `
            -w "%{http_code}" `
            "$Url").Trim()

        return $status -eq "200"
    }
    catch {
        return $false
    }
}

function Test-ApiPlanPick {
    param([string]$BaseUrl = "http://127.0.0.1:8000")
    try {
        $status = (& curl.exe -s --max-time 10 `
            -o NUL `
            -w "%{http_code}" `
            -H "Content-Type: application/json" `
            -d '{"answers":{}}' `
            -X POST `
            "$BaseUrl/v1/plan/pick").Trim()

        return $status -eq "422" -or $status -eq "200"
    }
    catch {
        return $false
    }
}

function Get-ProcessOwningPort {
    param([int]$Port)
    try {
        $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        foreach ($conn in $connections) {
            if ($conn.OwningProcess) {
                $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
                if ($proc) {
                    return [pscustomobject]@{
                        Process      = $proc
                        LocalAddress = [string]$conn.LocalAddress
                    }
                }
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
        $wmi = Get-CimInstance Win32_Process -Filter "ProcessId = $($proc.Id)" -ErrorAction SilentlyContinue
        $cmdline = if ($wmi) { [string]$wmi.CommandLine } else { "" }

        if ($cmd -and $cmd -like "*venv314*") { return $true }
        elseif ($cmdline -and ($cmdline -like "*apps.api.main*" -or $cmdline -like "*uvicorn*apps.api.main*")) { return $true }
        elseif ($cmdline -and ($cmdline -like "*Workout App Project*" -and ($cmdline -like "*expo*" -or $cmdline -like "*metro*"))) { return $true }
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
        if (-not (Test-TcpPort -TargetHost "127.0.0.1" -Port $Port)) {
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
$portOwnerInfo = Get-ProcessOwningPort -Port $apiPort

if ($portOwnerInfo) {
    $portOwner = $portOwnerInfo.Process
    $boundAddr = $portOwnerInfo.LocalAddress
    Write-Host "Port $apiPort is owned by process $($portOwner.Id) ($($portOwner.ProcessName)) on $boundAddr"

    if (Is-WorkoutAppProcess $portOwner) {
        Write-Host "  Owner is a Workout App API process."
        $loopbackOk = (Test-ApiOnline -BaseUrl $loopbackApiUrl) -and (Test-ApiPlanPick -BaseUrl $loopbackApiUrl)

        if ($Lan) {
            $isLoopbackOnly = ($boundAddr -eq "127.0.0.1" -or $boundAddr -eq "::1")
            $lanOk = (-not $isLoopbackOnly) -and (Test-ApiOnline -BaseUrl $lanApiUrl) -and (Test-ApiPlanPick -BaseUrl $lanApiUrl)

            if ($loopbackOk -and $lanOk) {
                Write-Host "Workout App API is already running on LAN at $lanApiUrl/ with POST /v1/plan/pick"
            }
            elseif ($loopbackOk -and $isLoopbackOnly) {
                Write-Host "  Existing Workout App API is loopback-only ($boundAddr). Stopping it to restart on 0.0.0.0 for -Lan mode..." -ForegroundColor Yellow
                Stop-ProcessAndWait $portOwner | Out-Null
                if (-not (Wait-PortFree -Port $apiPort)) {
                    throw "Port $apiPort did not become free after stopping loopback-only API."
                }
            }
            else {
                Write-Host "  Existing Workout App API failed LAN/health checks. Restarting it..." -ForegroundColor Yellow
                Stop-ProcessAndWait $portOwner | Out-Null
                if (-not (Wait-PortFree -Port $apiPort)) {
                    throw "Port $apiPort did not become free after stopping old API."
                }
            }
        }
        else {
            if ($loopbackOk) {
                Write-Host "Workout App API is already running at $loopbackApiUrl/ with POST /v1/plan/pick"
            }
            else {
                Write-Host "  Existing Workout App API is not healthy. Stopping it..."
                Stop-ProcessAndWait $portOwner | Out-Null
                if (-not (Wait-PortFree -Port $apiPort)) {
                    throw "Port $apiPort did not become free after stopping old API."
                }
            }
        }
    }
    else {
        $info = " (PID $($portOwner.Id), $($portOwner.ProcessName))"
        throw "Port $apiPort is occupied by an unrelated process$info. Close the other process or inspect it before retrying."
    }
}
else {
    Write-Host "Port $apiPort is free."
}

$apiHealthy = if ($Lan) {
    (Test-ApiOnline -BaseUrl $loopbackApiUrl) -and (Test-ApiPlanPick -BaseUrl $loopbackApiUrl) -and
    (Test-ApiOnline -BaseUrl $lanApiUrl) -and (Test-ApiPlanPick -BaseUrl $lanApiUrl)
}
else {
    (Test-ApiOnline -BaseUrl $loopbackApiUrl) -and (Test-ApiPlanPick -BaseUrl $loopbackApiUrl)
}

if (-not $apiHealthy) {
    $reloadArgs = ""
    $mode = "without auto-reload"
    if ($Reload) {
        $reloadArgs = "--reload --reload-dir apps/api --reload-dir 'Plan templates' --reload-dir 'Exercise library' "
        $mode = "with auto-reload for apps\api, Plan templates and Exercise library"
    }

    $corsEnvSetup = ""
    if ($Lan) {
        $origins = @(
            "http://$($lanIp):$webPort",
            "http://localhost:$webPort",
            "http://127.0.0.1:$webPort",
            "http://localhost:19006",
            "exp://localhost:19000",
            "exp://$($lanIp):$webPort"
        )
        if ($env:ALLOWED_ORIGINS) {
            foreach ($extra in $env:ALLOWED_ORIGINS.Split(",")) {
                $clean = $extra.Trim()
                if ($clean -and $clean -ne "*" -and ($origins -notcontains $clean)) {
                    $origins += $clean
                }
            }
        }
        $joinedOrigins = $origins -join ","
        $corsEnvSetup = "`$env:ALLOWED_ORIGINS = '$joinedOrigins'; "
    }

    $apiCommand = "Set-Location -LiteralPath '$root'; `$env:WORKOUT_APP_DRAFTS = '0'; $corsEnvSetup& '$apiPython' -m uvicorn apps.api.main:app $reloadArgs--host $apiBindHost --port $apiPort"
    Write-Host "Starting API ($apiBindHost`:$apiPort)..."
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -ExecutionPolicy Bypass -Command `"$apiCommand`""
    Write-Host "Starting API in a new terminal ($mode)..."

    Write-Host "Waiting for API to bind and become ready (up to 60 seconds)..."
    $apiReady = $false
    $loopbackReached = $false
    $lanReached = $false
    $deadline = (Get-Date).AddSeconds(60)

    while ((Get-Date) -lt $deadline) {
        $loopbackReached = (Test-ApiOnline -BaseUrl $loopbackApiUrl) -and (Test-ApiPlanPick -BaseUrl $loopbackApiUrl)
        if ($Lan) {
            $lanReached = (Test-ApiOnline -BaseUrl $lanApiUrl) -and (Test-ApiPlanPick -BaseUrl $lanApiUrl)
            if ($loopbackReached -and $lanReached) {
                $apiReady = $true
                break
            }
        }
        else {
            if ($loopbackReached) {
                $apiReady = $true
                break
            }
        }
        Start-Sleep -Seconds 1
    }

    if (-not $apiReady) {
        if ($Lan -and $loopbackReached -and (-not $lanReached)) {
            $fwCmd = Get-WorkoutAppFirewallCommand -Port $apiPort
            throw "API responded on 127.0.0.1:$apiPort, but $lanApiUrl was blocked by Windows Firewall or local network isolation. Run in an elevated PowerShell:`n  $fwCmd"
        }
        throw "The API did not become ready within 60 seconds. Check the API terminal for its startup error."
    }

    if ($Lan) {
        Write-Host "API is ready at $loopbackApiUrl/ and $lanApiUrl/ with POST /v1/plan/pick" -ForegroundColor Green
    }
    else {
        Write-Host "API is ready at $loopbackApiUrl/ with POST /v1/plan/pick" -ForegroundColor Green
    }
}

# --- WEB / EXPO STARTUP LOGIC ---
$webAlreadyReady = if ($Lan) {
    (Test-WebOnline -Url $loopbackWebUrl) -and (Test-WebOnline -Url $lanWebUrl)
}
else {
    Test-WebOnline -Url $loopbackWebUrl
}

if ($webAlreadyReady) {
    $displayWeb = if ($Lan) { $lanWebUrl } else { "http://localhost:$webPort/" }
    Write-Host "Web app is already running at $displayWeb"
}
else {
    $webOwnerInfo = Get-ProcessOwningPort -Port $webPort
    if ($webOwnerInfo) {
        $webOwner = $webOwnerInfo.Process
        if ($Lan -and (Is-WorkoutAppProcess $webOwner) -and (Test-WebOnline -Url $loopbackWebUrl)) {
            Write-Host "Existing Expo web server on port $webPort is loopback-only. Restarting with --lan..." -ForegroundColor Yellow
            Stop-ProcessAndWait $webOwner | Out-Null
            Wait-PortFree -Port $webPort | Out-Null
        }
        else {
            throw "Port $webPort is occupied (PID $($webOwner.Id), $($webOwner.ProcessName)), and did not respond on the expected host. Close the other process or inspect it before retrying."
        }
    }

    $freeGB = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB, 1)
    if ($freeGB -lt 1.5) {
        Write-Host "Warning: only $freeGB GB of memory is free. Close browsers and other apps you don't need before the web app builds." -ForegroundColor Yellow
    }

    $expoHostFlag = if ($Lan) { "--lan" } else { "--localhost" }
    $packagerHostEnv = if ($Lan) { "`$env:REACT_NATIVE_PACKAGER_HOSTNAME = '$lanIp'; " } else { "" }
    $webCommand = "Set-Location -LiteralPath '$webDir'; `$env:EXPO_PUBLIC_API_URL = '$expoApiUrl'; $packagerHostEnv& npm.cmd run web -- $expoHostFlag --port $webPort --max-workers 2"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -ExecutionPolicy Bypass -Command `"$webCommand`""
    Write-Host "Starting web app in a new terminal (EXPO_PUBLIC_API_URL=$expoApiUrl)..."
}

$webReady = $false
for ($i = 0; $i -lt 45; $i++) {
    $ok = if ($Lan) {
        (Test-WebOnline -Url $loopbackWebUrl) -and (Test-WebOnline -Url $lanWebUrl)
    }
    else {
        Test-WebOnline -Url $loopbackWebUrl
    }
    if ($ok) {
        $webReady = $true
        break
    }
    Start-Sleep -Seconds 2
}
if (-not $webReady) {
    throw "The web app did not become ready. Check the Expo terminal for its startup error."
}

if ($Lan) {
    Write-Host ""
    Write-Host "Local LAN verification complete on this laptop:" -ForegroundColor Green
    Write-Host "  1. API OpenAPI check : $lanApiUrl/openapi.json -> 200 OK"
    Write-Host "  2. API Plan check    : $lanApiUrl/v1/plan/pick -> responding"
    Write-Host "  3. Expo web URL      : $lanWebUrl"
    Write-Host "  4. Expo Go URL       : exp://$($lanIp):$webPort (scan QR in the Expo terminal)"
    Write-Host ""
    Write-Host "Phone testing note:" -ForegroundColor Cyan
    Write-Host "  - Keep both your phone and this laptop on the same Wi-Fi network (with router client isolation off)."
    Write-Host "  - Confirm reachability from your phone by opening $lanWebUrl or $lanApiUrl/openapi.json in your phone browser, or scanning the Expo Go QR code."
    Write-Host "  - If the phone times out while this laptop succeeds, allow inbound TCP ports 8000 and 8081 on LocalSubnet in Windows Firewall."
    Start-Process "$lanWebUrl"
}
else {
    Write-Host "Opening http://localhost:$webPort/ ..."
    Start-Process "http://localhost:$webPort/"
}
