param(
    [switch]$NoBrowser,
    [int]$Port = 8765
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = $PSScriptRoot
$WebDir = Join-Path $RootDir 'web'
$DataDir = Join-Path $RootDir 'data'
$SessionsDir = Join-Path $DataDir 'sessions'
$AudioDir = Join-Path $DataDir 'audio'
$ConfigPath = Join-Path $RootDir 'config.local.json'
$LedgerPath = Join-Path $DataDir 'error_ledger.json'
$TopicsPath = Join-Path $DataDir 'topics.json'
$RewardsPath = Join-Path $DataDir 'rewards.json'
$VersionPath = Join-Path $RootDir 'version.json'

foreach ($dir in @($WebDir, $DataDir, $SessionsDir, $AudioDir)) {
    if (-not (Test-Path -LiteralPath $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$DefaultConfigJson = '{"apiKey":"","liveModel":"models/gemini-4-live","scoringModel":"gemini-3.8-flash","voiceName":"auto","silenceMs":1600,"childName":"小朋友","childEnglishName":"Alex","enableAudioScoring":true}'
$DefaultRewardsJson = '{"totalPointsEarned":0,"totalPointsSpent":0,"pointsBalance":0,"unspunPearls":0,"totalPearlsEarned":0,"streakDays":0,"lastTrainedDate":"","byCharacter":{"melody":0,"hulk":0,"nailong":0,"enderman":0,"examiner":0},"vouchers":[{"id":"v_small","tier":"小奖","title":"自选一个小零食 或 周末多玩 5 分钟我的世界","cost":300},{"id":"v_medium","tier":"中奖","title":"周末多玩 15 分钟我的世界","cost":650},{"id":"v_large","tier":"大奖","title":"买乐高玩具或我的世界周边（金额不超过 200 元）/ 周末玩 1 小时我的世界","cost":2000}],"pointLogs":[],"redemptions":[]}'

$MimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.mp4'  = 'video/mp4'
    '.wav'  = 'audio/wav'
    '.md'   = 'text/markdown; charset=utf-8'
}

function Send-TextResponse {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [int]$StatusCode,
        [string]$ContentType,
        [string]$Body
    )
    $bytes = $Utf8NoBom.GetBytes($Body)
    $Response.StatusCode = $StatusCode
    $Response.ContentType = $ContentType
    $Response.Headers['Cache-Control'] = 'no-store'
    $Response.ContentLength64 = $bytes.Length
    $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Response.OutputStream.Close()
}

function Send-FileResponse {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [string]$FilePath,
        [string]$ContentType
    )
    $bytes = [System.IO.File]::ReadAllBytes($FilePath)
    $Response.StatusCode = 200
    $Response.ContentType = $ContentType
    $Response.Headers['Cache-Control'] = 'no-store'
    $Response.ContentLength64 = $bytes.Length
    $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Response.OutputStream.Close()
}

function Read-RequestUtf8Body {
    param([System.Net.HttpListenerRequest]$Request)
    $reader = New-Object System.IO.StreamReader($Request.InputStream, $Utf8NoBom)
    try {
        return $reader.ReadToEnd()
    }
    finally {
        $reader.Dispose()
    }
}

function Test-SafeId {
    param([string]$Value)
    return (-not [string]::IsNullOrWhiteSpace($Value)) -and ($Value -match '^[a-zA-Z0-9_-]{1,80}$')
}

function Test-SafeWavName {
    param([string]$Value)
    return (-not [string]::IsNullOrWhiteSpace($Value)) -and ($Value -match '^[a-zA-Z0-9_.-]{1,100}\.wav$')
}

$Prefix = "http://localhost:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)

try {
    $Listener.Start()
}
catch {
    Write-Host "[错误] 无法绑定端口 $Prefix ：$($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host "KET 口语教练服务已启动: $Prefix" -ForegroundColor Green
Write-Host "数据目录: $DataDir" -ForegroundColor Cyan
Write-Host "按 Ctrl+C 或直接关闭本窗口即可停止服务。" -ForegroundColor DarkGray

if (-not $NoBrowser) {
    Start-Process $Prefix
}

try {
    while ($Listener.IsListening) {
        $context = $Listener.GetContext()
        $req = $context.Request
        $res = $context.Response

        try {
            $method = $req.HttpMethod.ToUpperInvariant()
            $path = $req.Url.AbsolutePath

            if ($method -eq 'GET' -and $path -eq '/api/health') {
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body ('{"ok":true,"port":' + $Port + '}')
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/version') {
                if (Test-Path -LiteralPath $VersionPath) {
                    $raw = [System.IO.File]::ReadAllText($VersionPath, $Utf8NoBom)
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                }
                else {
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '{"version":"0.0.0"}'
                }
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/config') {
                if (Test-Path -LiteralPath $ConfigPath) {
                    $raw = [System.IO.File]::ReadAllText($ConfigPath, $Utf8NoBom)
                    if ([string]::IsNullOrWhiteSpace($raw)) { $raw = $DefaultConfigJson }
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                }
                else {
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $DefaultConfigJson
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/config') {
                $body = Read-RequestUtf8Body -Request $req
                [System.IO.File]::WriteAllText($ConfigPath, $body, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '{"ok":true}'
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/ledger') {
                if (Test-Path -LiteralPath $LedgerPath) {
                    $raw = [System.IO.File]::ReadAllText($LedgerPath, $Utf8NoBom)
                    if ([string]::IsNullOrWhiteSpace($raw)) { $raw = '[]' }
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                }
                else {
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '[]'
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/ledger') {
                $body = Read-RequestUtf8Body -Request $req
                [System.IO.File]::WriteAllText($LedgerPath, $body, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '{"ok":true}'
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/rewards') {
                if (Test-Path -LiteralPath $RewardsPath) {
                    $raw = [System.IO.File]::ReadAllText($RewardsPath, $Utf8NoBom)
                    if ([string]::IsNullOrWhiteSpace($raw)) { $raw = $DefaultRewardsJson }
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                }
                else {
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $DefaultRewardsJson
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/rewards') {
                $body = Read-RequestUtf8Body -Request $req
                [System.IO.File]::WriteAllText($RewardsPath, $body, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '{"ok":true}'
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/topics') {
                if (Test-Path -LiteralPath $TopicsPath) {
                    $raw = [System.IO.File]::ReadAllText($TopicsPath, $Utf8NoBom)
                    Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                }
                else {
                    Send-TextResponse -Response $res -StatusCode 404 -ContentType 'application/json; charset=utf-8' -Body '{"error":"topics.json not found"}'
                }
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/sessions') {
                $files = Get-ChildItem -LiteralPath $SessionsDir -Filter '*.json' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
                $items = New-Object System.Collections.Generic.List[string]
                foreach ($f in $files) {
                    $txt = [System.IO.File]::ReadAllText($f.FullName, $Utf8NoBom).Trim()
                    if (-not [string]::IsNullOrWhiteSpace($txt) -and $txt.StartsWith('{')) {
                        $items.Add($txt)
                    }
                }
                $arrJson = '[' + ($items -join ',') + ']'
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $arrJson
                continue
            }

            if ($method -eq 'GET' -and $path -eq '/api/session') {
                $id = $req.QueryString['id']
                if (-not (Test-SafeId $id)) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid id"}'
                    continue
                }
                $target = Join-Path $SessionsDir "$id.json"
                if (-not (Test-Path -LiteralPath $target)) {
                    Send-TextResponse -Response $res -StatusCode 404 -ContentType 'application/json; charset=utf-8' -Body '{"error":"session not found"}'
                    continue
                }
                $raw = [System.IO.File]::ReadAllText($target, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body $raw
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/autosave') {
                $id = $req.QueryString['id']
                if (-not (Test-SafeId $id)) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid id"}'
                    continue
                }
                $body = Read-RequestUtf8Body -Request $req
                $target = Join-Path $SessionsDir "$id.json"
                [System.IO.File]::WriteAllText($target, $body, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body '{"ok":true}'
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/save-report') {
                $id = $req.QueryString['id']
                if (-not (Test-SafeId $id)) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid id"}'
                    continue
                }
                $body = Read-RequestUtf8Body -Request $req
                $target = Join-Path $SessionsDir "$id.md"
                [System.IO.File]::WriteAllText($target, $body, $Utf8NoBom)
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body ('{"ok":true,"file":"data/sessions/' + $id + '.md"}')
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/save-avatar') {
                $char = $req.QueryString['char']
                $mood = $req.QueryString['mood']
                if ($char -notmatch '^(melody|hulk|nailong|enderman|examiner)$' -or $mood -notmatch '^(idle|speaking|excited)$') {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid char or mood"}'
                    continue
                }
                $avatarDir = Join-Path (Join-Path (Join-Path $WebDir 'assets') 'avatars') $char
                if (-not (Test-Path -LiteralPath $avatarDir)) {
                    New-Item -ItemType Directory -Path $avatarDir -Force | Out-Null
                }
                $target = Join-Path $avatarDir "$mood.jpg"
                $fs = [System.IO.File]::Create($target)
                $totalBytes = 0L
                try {
                    $req.InputStream.CopyTo($fs)
                    $totalBytes = $fs.Length
                }
                finally {
                    $fs.Dispose()
                }
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body ('{"ok":true,"url":"/assets/avatars/' + $char + '/' + $mood + '.jpg","bytes":' + $totalBytes + '}')
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/save-audio') {
                $filename = $req.QueryString['filename']
                if (-not (Test-SafeWavName $filename)) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid filename"}'
                    continue
                }
                $safeName = [System.IO.Path]::GetFileName($filename)
                $target = Join-Path $AudioDir $safeName
                $fs = [System.IO.File]::Create($target)
                $totalBytes = 0L
                try {
                    $req.InputStream.CopyTo($fs)
                    $totalBytes = $fs.Length
                }
                finally {
                    $fs.Dispose()
                }
                Send-TextResponse -Response $res -StatusCode 200 -ContentType 'application/json; charset=utf-8' -Body ('{"ok":true,"audioFile":"' + $safeName + '","bytes":' + $totalBytes + '}')
                continue
            }

            if ($method -eq 'GET' -and $path.StartsWith('/audio/')) {
                $rawName = $path.Substring(7)
                if ($rawName.Contains('..') -or $rawName.Contains('/') -or $rawName.Contains('\')) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid audio path"}'
                    continue
                }
                $safeName = [System.IO.Path]::GetFileName($rawName)
                if (-not (Test-SafeWavName $safeName)) {
                    Send-TextResponse -Response $res -StatusCode 400 -ContentType 'application/json; charset=utf-8' -Body '{"error":"invalid audio name"}'
                    continue
                }
                $audioFile = Join-Path $AudioDir $safeName
                if (-not (Test-Path -LiteralPath $audioFile)) {
                    Send-TextResponse -Response $res -StatusCode 404 -ContentType 'application/json; charset=utf-8' -Body '{"error":"audio not found"}'
                    continue
                }
                Send-FileResponse -Response $res -FilePath $audioFile -ContentType 'audio/wav'
                continue
            }

            if ($method -eq 'GET') {
                $relPath = if ($path -eq '/') { 'index.html' } else { $path.TrimStart('/') }
                if ($relPath.Contains('..')) {
                    Send-TextResponse -Response $res -StatusCode 403 -ContentType 'text/plain; charset=utf-8' -Body 'Forbidden'
                    continue
                }
                $relWin = $relPath.Replace('/', '\')
                $fullPath = [System.IO.Path]::GetFullPath((Join-Path $WebDir $relWin))
                $webRootFull = [System.IO.Path]::GetFullPath($WebDir)
                if (-not $fullPath.StartsWith($webRootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
                    Send-TextResponse -Response $res -StatusCode 403 -ContentType 'text/plain; charset=utf-8' -Body 'Forbidden'
                    continue
                }
                if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
                    Send-TextResponse -Response $res -StatusCode 404 -ContentType 'text/plain; charset=utf-8' -Body 'Not Found'
                    continue
                }
                $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
                $mime = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { 'application/octet-stream' }
                Send-FileResponse -Response $res -FilePath $fullPath -ContentType $mime
                continue
            }

            Send-TextResponse -Response $res -StatusCode 404 -ContentType 'application/json; charset=utf-8' -Body '{"error":"not found"}'
        }
        catch {
            $errMsg = $_.Exception.Message -replace '\\', '\\\\' -replace '"', '\"' -replace "`r|`n", ' '
            try {
                Send-TextResponse -Response $res -StatusCode 500 -ContentType 'application/json; charset=utf-8' -Body ('{"error":"' + $errMsg + '"}')
            }
            catch {}
        }
    }
}
finally {
    if ($Listener.IsListening) {
        $Listener.Stop()
    }
    $Listener.Close()
}
