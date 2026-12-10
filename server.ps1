param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("start", "stop", "serve")]
    [string]$Action
)

$ErrorActionPreference = "Stop"
$projectDirectory = $PSScriptRoot
$port = 8000
$baseUrl = "http://127.0.0.1:$port/"
$pidFile = Join-Path $projectDirectory ".smartbus-server.pid"

if ($Action -eq "serve") {
    $listener = [System.Net.HttpListener]::new()
    $listener.Prefixes.Add($baseUrl)
    $listener.Start()

    $contentTypes = @{
        ".css"  = "text/css; charset=utf-8"
        ".html" = "text/html; charset=utf-8"
        ".js"   = "text/javascript; charset=utf-8"
        ".json" = "application/json; charset=utf-8"
        ".svg"  = "image/svg+xml"
        ".txt"  = "text/plain; charset=utf-8"
    }

    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $response = $context.Response

        if ($context.Request.HttpMethod -notin @("GET", "HEAD")) {
            $response.StatusCode = 405
            $response.Close()
            continue
        }

        $relativePath = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart("/"))
        if ([string]::IsNullOrWhiteSpace($relativePath)) {
            $relativePath = "index.html"
        }

        $filePath = [IO.Path]::GetFullPath((Join-Path $projectDirectory $relativePath))
        $rootPrefix = $projectDirectory.TrimEnd("\") + "\"
        if (-not $filePath.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase)) {
            $response.StatusCode = 403
            $response.Close()
            continue
        }

        if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
            $response.StatusCode = 404
            $response.Close()
            continue
        }

        $extension = [IO.Path]::GetExtension($filePath).ToLowerInvariant()
        if ($contentTypes.ContainsKey($extension)) {
            $response.ContentType = $contentTypes[$extension]
        } else {
            $response.ContentType = "application/octet-stream"
        }

        $bytes = [IO.File]::ReadAllBytes($filePath)
        $response.ContentLength64 = $bytes.Length
        if ($context.Request.HttpMethod -eq "GET") {
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        $response.Close()
    }

    $listener.Close()
    exit 0
}

if ($Action -eq "start") {
    if (Test-Path -LiteralPath $pidFile) {
        $existingPid = 0
        $pidText = Get-Content -LiteralPath $pidFile -Raw
        if ([int]::TryParse($pidText.Trim(), [ref]$existingPid)) {
            $existingProcess = Get-Process -Id $existingPid -ErrorAction SilentlyContinue
            if ($existingProcess) {
                $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $existingPid"
                if ($processInfo.CommandLine -and $processInfo.CommandLine.Contains($PSCommandPath) -and $processInfo.CommandLine.Contains(" serve")) {
                    Write-Output "SmartBus server is already running at $baseUrl"
                    Start-Process $baseUrl
                    exit 0
                }
            }
        }
        Remove-Item -LiteralPath $pidFile
    }

    $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" serve"
    $serverProcess = Start-Process -FilePath "powershell.exe" -ArgumentList $arguments -WindowStyle Hidden -PassThru
    Set-Content -LiteralPath $pidFile -Value $serverProcess.Id

    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Milliseconds 200
        try {
            $request = [Net.HttpWebRequest]::Create($baseUrl)
            $request.Timeout = 500
            $response = $request.GetResponse()
            $response.Close()
            $ready = $true
            break
        } catch [Net.WebException] {
            if ($serverProcess.HasExited) {
                Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
                throw "The local server could not start. Port $port may already be in use."
            }
        }
    }

    if (-not $ready) {
        Stop-Process -Id $serverProcess.Id -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
        throw "The local server did not become ready at $baseUrl."
    }

    Write-Output "SmartBus is running at $baseUrl"
    Start-Process $baseUrl
    exit 0
}

if (-not (Test-Path -LiteralPath $pidFile)) {
    Write-Output "SmartBus server is not running."
    exit 0
}

$serverPid = 0
$pidText = Get-Content -LiteralPath $pidFile -Raw
if ([int]::TryParse($pidText.Trim(), [ref]$serverPid)) {
    $serverProcess = Get-Process -Id $serverPid -ErrorAction SilentlyContinue
    if ($serverProcess) {
        $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $serverPid"
        if ($processInfo.CommandLine -and $processInfo.CommandLine.Contains($PSCommandPath) -and $processInfo.CommandLine.Contains(" serve")) {
            Stop-Process -Id $serverPid
        } else {
            Remove-Item -LiteralPath $pidFile
            throw "The saved server process ID now belongs to another process; it was not stopped."
        }
    }
}

Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
Write-Output "SmartBus server stopped."
