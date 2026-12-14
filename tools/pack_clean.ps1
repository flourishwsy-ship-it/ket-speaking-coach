$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = Split-Path -Parent $PSScriptRoot
$VersionPath = Join-Path $RootDir 'version.json'
$DistDir = Join-Path $RootDir 'dist'

$Version = '1.0.0'
if (Test-Path -LiteralPath $VersionPath) {
    $vObj = Get-Content -LiteralPath $VersionPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($vObj -and $vObj.version) { $Version = [string]$vObj.version }
}

if (-not (Test-Path -LiteralPath $DistDir)) {
    New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
}

$Stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$StageDir = Join-Path $env:TEMP ("ket_clean_stage_$Stamp")
$ZipName = "KET_Speaking_Coach_Clean_v$Version.zip"
$ZipPath = Join-Path $DistDir $ZipName

Write-Host "正在准备脱敏纯净安装包 (v$Version)..." -ForegroundColor Cyan

try {
    New-Item -ItemType Directory -Path $StageDir -Force | Out-Null

    $RootFiles = @(
        '.gitignore',
        'version.json',
        'README.md',
        'server.ps1',
        '启动口语教练.bat',
        '一键更新程序.bat',
        '打包脱敏版.bat'
    )
    foreach ($f in $RootFiles) {
        $src = Join-Path $RootDir $f
        if (Test-Path -LiteralPath $src) {
            Copy-Item -LiteralPath $src -Destination (Join-Path $StageDir $f) -Force
        }
    }

    # Copy tools/
    $StageTools = Join-Path $StageDir 'tools'
    New-Item -ItemType Directory -Path $StageTools -Force | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $RootDir 'tools') -Filter '*.ps1' -File | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $StageTools $_.Name) -Force
    }

    # Copy web/ (HTML, CSS, JS, and default avatars)
    $SrcWeb = Join-Path $RootDir 'web'
    $StageWeb = Join-Path $StageDir 'web'
    Copy-Item -LiteralPath $SrcWeb -Destination $StageWeb -Recurse -Force

    # Copy only public topics.json and create empty user-data directories
    $StageData = Join-Path $StageDir 'data'
    New-Item -ItemType Directory -Path $StageData -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $StageData 'sessions') -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $StageData 'audio') -Force | Out-Null

    $TopicsSrc = Join-Path (Join-Path $RootDir 'data') 'topics.json'
    if (Test-Path -LiteralPath $TopicsSrc) {
        Copy-Item -LiteralPath $TopicsSrc -Destination (Join-Path $StageData 'topics.json') -Force
    }

    if (Test-Path -LiteralPath $ZipPath) {
        Remove-Item -LiteralPath $ZipPath -Force
    }
    Compress-Archive -Path (Join-Path $StageDir '*') -DestinationPath $ZipPath -Force

    $SizeMB = [math]::Round((Get-Item -LiteralPath $ZipPath).Length / 1MB, 2)
    Write-Host ""
    Write-Host "✅ 脱敏纯净安装包已生成！" -ForegroundColor Green
    Write-Host "   文件路径: $ZipPath" -ForegroundColor White
    Write-Host "   压缩包大小: $SizeMB MB" -ForegroundColor White
    Write-Host "   安全确认: 已严格排除 config.local.json（API Key）、错因账本、积分、逐字稿与录音文件。" -ForegroundColor Yellow
}
finally {
    if (Test-Path -LiteralPath $StageDir) {
        Remove-Item -LiteralPath $StageDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
