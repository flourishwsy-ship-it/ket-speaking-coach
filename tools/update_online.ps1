param(
    [string]$LocalZip = ''
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$RootDir = Split-Path -Parent $PSScriptRoot
$VersionPath = Join-Path $RootDir 'version.json'

# 1. Prevent updating while local server is running
$Listening = Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue
if ($Listening) {
    Write-Host "[提示] 检测到 KET 口语教练正在运行（端口 8765 占用中）。" -ForegroundColor Red
    Write-Host "请先关闭正在运行的黑色服务窗口，再重新双击「一键更新程序.bat」。" -ForegroundColor Yellow
    exit 1
}

$LocalVer = '0.0.0'
$Provider = 'github'
$Owner = ''
$Repo = 'ket-speaking-coach'
$Branch = 'main'

if (Test-Path -LiteralPath $VersionPath) {
    $vObj = Get-Content -LiteralPath $VersionPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($vObj.version) { $LocalVer = [string]$vObj.version }
    if ($vObj.repoProvider) { $Provider = ([string]$vObj.repoProvider).ToLowerInvariant() }
    if ($vObj.repoOwner) { $Owner = [string]$vObj.repoOwner }
    if ($vObj.repoName) { $Repo = [string]$vObj.repoName }
    if ($vObj.branch) { $Branch = [string]$vObj.branch }
}

Write-Host "当前本地版本: v$LocalVer" -ForegroundColor Cyan

$Stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$TempZip = ''
$ExtractDir = Join-Path $env:TEMP ("ket_update_extract_$Stamp")
$DownloadedTempZip = $false

try {
    if (-not [string]::IsNullOrWhiteSpace($LocalZip)) {
        if (-not (Test-Path -LiteralPath $LocalZip)) {
            Write-Host "[错误] 找不到指定的离线更新包: $LocalZip" -ForegroundColor Red
            exit 1
        }
        $TempZip = $LocalZip
        Write-Host "使用离线更新包: $TempZip" -ForegroundColor Cyan
    }
    else {
        if ([string]::IsNullOrWhiteSpace($Owner) -or $Owner -eq 'YOUR_GITHUB_USERNAME') {
            Write-Host "[未配置仓库] 请先打开 version.json，把 repoOwner 改成你的 GitHub 用户名。" -ForegroundColor Yellow
            Write-Host "提示：如果暂时没有配置线上仓库，也可以直接把更新包 .zip 拖到「一键更新程序.bat」图标上进行离线无损升级。" -ForegroundColor DarkGray
            exit 1
        }

        if ($Provider -eq 'gitee') {
            $RemoteVerUrl = "https://gitee.com/$Owner/$Repo/raw/$Branch/version.json"
            $RemoteZipUrl = "https://gitee.com/$Owner/$Repo/repository/archive/$Branch.zip"
        }
        else {
            $RemoteVerUrl = "https://raw.githubusercontent.com/$Owner/$Repo/$Branch/version.json"
            $RemoteZipUrl = "https://github.com/$Owner/$Repo/archive/refs/heads/$Branch.zip"
        }

        Write-Host "正在检查远端最新版本 ($Provider`: $Owner/$Repo @ $Branch)..." -ForegroundColor Cyan
        $RemoteMeta = Invoke-RestMethod -Uri $RemoteVerUrl -TimeoutSec 20
        $RemoteVer = [string]$RemoteMeta.version
        Write-Host "远端最新版本: v$RemoteVer" -ForegroundColor Green

        if ($RemoteVer -eq $LocalVer) {
            $ans = Read-Host "当前已经是最新版本 (v$LocalVer)。是否仍要强制重新覆盖程序文件？(输入 y 确认，直接回车取消)"
            if ($ans -ne 'y' -and $ans -ne 'Y') {
                Write-Host "已取消更新。" -ForegroundColor Gray
                exit 0
            }
        }

        $TempZip = Join-Path $env:TEMP ("ket_remote_$Stamp.zip")
        Write-Host "正在下载更新包，请稍候..." -ForegroundColor Cyan
        Invoke-WebRequest -Uri $RemoteZipUrl -OutFile $TempZip -TimeoutSec 120
        $DownloadedTempZip = $true
    }

    Write-Host "正在解压并校验更新包..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Path $ExtractDir -Force | Out-Null
    Expand-Archive -LiteralPath $TempZip -DestinationPath $ExtractDir -Force

    # Locate the folder containing server.ps1 (handles both flat ZIP and GitHub <repo>-<branch> subfolder)
    $SourceRoot = $null
    if (Test-Path -LiteralPath (Join-Path $ExtractDir 'server.ps1')) {
        $SourceRoot = $ExtractDir
    }
    else {
        $SubDirs = Get-ChildItem -LiteralPath $ExtractDir -Directory
        foreach ($d in $SubDirs) {
            if (Test-Path -LiteralPath (Join-Path $d.FullName 'server.ps1')) {
                $SourceRoot = $d.FullName
                break
            }
        }
    }

    if (-not $SourceRoot) {
        Write-Host "[错误] 更新包结构无效：未找到 server.ps1。" -ForegroundColor Red
        exit 1
    }

    # Backup current program-layer files
    $BackupDir = Join-Path (Join-Path $RootDir 'backup') ("v$($LocalVer)_$Stamp")
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null

    $ProgramRootFiles = @(
        '.gitignore',
        'version.json',
        'README.md',
        'server.ps1',
        '启动口语教练.bat',
        '一键更新程序.bat',
        '打包脱敏版.bat'
    )

    foreach ($f in $ProgramRootFiles) {
        $cur = Join-Path $RootDir $f
        if (Test-Path -LiteralPath $cur) {
            Copy-Item -LiteralPath $cur -Destination (Join-Path $BackupDir $f) -Force
        }
    }
    if (Test-Path -LiteralPath (Join-Path $RootDir 'tools')) {
        Copy-Item -LiteralPath (Join-Path $RootDir 'tools') -Destination (Join-Path $BackupDir 'tools') -Recurse -Force
    }
    $CurWeb = Join-Path $RootDir 'web'
    if (Test-Path -LiteralPath $CurWeb) {
        $BackupWeb = Join-Path $BackupDir 'web'
        New-Item -ItemType Directory -Path $BackupWeb -Force | Out-Null
        foreach ($wf in @('index.html', 'styles.css', 'app.js', 'pcm-processor.js')) {
            $wsrc = Join-Path $CurWeb $wf
            if (Test-Path -LiteralPath $wsrc) {
                Copy-Item -LiteralPath $wsrc -Destination (Join-Path $BackupWeb $wf) -Force
            }
        }
    }
    $CurTopics = Join-Path (Join-Path $RootDir 'data') 'topics.json'
    if (Test-Path -LiteralPath $CurTopics) {
        $BackupData = Join-Path $BackupDir 'data'
        New-Item -ItemType Directory -Path $BackupData -Force | Out-Null
        Copy-Item -LiteralPath $CurTopics -Destination (Join-Path $BackupData 'topics.json') -Force
    }

    # Whitelist overwrite ONLY program-layer files (NEVER touch config.local.json, ledger, rewards, sessions, audio)
    foreach ($f in $ProgramRootFiles) {
        $src = Join-Path $SourceRoot $f
        if (Test-Path -LiteralPath $src) {
            Copy-Item -LiteralPath $src -Destination (Join-Path $RootDir $f) -Force
        }
    }

    $SrcTools = Join-Path $SourceRoot 'tools'
    if (Test-Path -LiteralPath $SrcTools) {
        $DestTools = Join-Path $RootDir 'tools'
        if (-not (Test-Path -LiteralPath $DestTools)) {
            New-Item -ItemType Directory -Path $DestTools -Force | Out-Null
        }
        Get-ChildItem -LiteralPath $SrcTools -Filter '*.ps1' -File | ForEach-Object {
            Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $DestTools $_.Name) -Force
        }
    }

    $SrcWeb = Join-Path $SourceRoot 'web'
    $DestWeb = Join-Path $RootDir 'web'
    if (Test-Path -LiteralPath $SrcWeb) {
        if (-not (Test-Path -LiteralPath $DestWeb)) {
            New-Item -ItemType Directory -Path $DestWeb -Force | Out-Null
        }
        foreach ($wf in @('index.html', 'styles.css', 'app.js', 'pcm-processor.js')) {
            $wsrc = Join-Path $SrcWeb $wf
            if (Test-Path -LiteralPath $wsrc) {
                Copy-Item -LiteralPath $wsrc -Destination (Join-Path $DestWeb $wf) -Force
            }
        }
        # Copy default avatar files ONLY if missing locally so user-uploaded custom avatars are preserved
        $SrcAvatars = Join-Path (Join-Path $SrcWeb 'assets') 'avatars'
        $DestAvatars = Join-Path (Join-Path $DestWeb 'assets') 'avatars'
        if (Test-Path -LiteralPath $SrcAvatars) {
            Get-ChildItem -LiteralPath $SrcAvatars -Recurse -File | ForEach-Object {
                $rel = $_.FullName.Substring($SrcAvatars.Length).TrimStart('\', '/')
                $target = Join-Path $DestAvatars $rel
                if (-not (Test-Path -LiteralPath $target)) {
                    $parent = Split-Path -Parent $target
                    if (-not (Test-Path -LiteralPath $parent)) {
                        New-Item -ItemType Directory -Path $parent -Force | Out-Null
                    }
                    Copy-Item -LiteralPath $_.FullName -Destination $target -Force
                }
            }
        }
    }

    $SrcTopics = Join-Path (Join-Path $SourceRoot 'data') 'topics.json'
    if (Test-Path -LiteralPath $SrcTopics) {
        $DestData = Join-Path $RootDir 'data'
        if (-not (Test-Path -LiteralPath $DestData)) {
            New-Item -ItemType Directory -Path $DestData -Force | Out-Null
        }
        Copy-Item -LiteralPath $SrcTopics -Destination (Join-Path $DestData 'topics.json') -Force
    }

    # Unblock scripts against Windows Zone.Identifier
    Get-ChildItem -LiteralPath $RootDir -Recurse -Include '*.ps1', '*.bat' -File | Unblock-File -ErrorAction SilentlyContinue

    $NewVer = $LocalVer
    $NewNotes = ''
    if (Test-Path -LiteralPath $VersionPath) {
        $nv = Get-Content -LiteralPath $VersionPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($nv.version) { $NewVer = [string]$nv.version }
        if ($nv.notes) { $NewNotes = [string]$nv.notes }
    }

    Write-Host ""
    Write-Host "✅ 无损更新完成！ v$LocalVer -> v$NewVer" -ForegroundColor Green
    if ($NewNotes) {
        Write-Host "   更新内容: $NewNotes" -ForegroundColor White
    }
    Write-Host "   旧版程序已备份至: $BackupDir" -ForegroundColor DarkGray
    Write-Host "   用户数据保护: API Key、错因账本、积分、历史记录与录音已 100% 原样保留。" -ForegroundColor Yellow
    Write-Host "   提示: 启动后如浏览器开着旧页面，请按 Ctrl+F5 强制刷新。" -ForegroundColor Cyan
}
finally {
    if ($DownloadedTempZip -and $TempZip -and (Test-Path -LiteralPath $TempZip)) {
        Remove-Item -LiteralPath $TempZip -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path -LiteralPath $ExtractDir) {
        Remove-Item -LiteralPath $ExtractDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
