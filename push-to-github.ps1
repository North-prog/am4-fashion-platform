$ErrorActionPreference = 'Stop'

$repoUrl = 'https://github.com/North-prog/am4-fashion-platform.git'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

if (-not (Test-Path 'package.json')) {
    throw 'package.json was not found. Run this script from the extracted AM4-Fashion-Platform folder.'
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw 'Git is not installed. Install Git for Windows, then reopen PowerShell.'
}

Write-Host 'AM4 - GitHub upload' -ForegroundColor Cyan
Write-Host "Project: $projectRoot"
Write-Host "Repository: $repoUrl"

if (-not (Test-Path '.git')) {
    git init -b main
    if ($LASTEXITCODE -ne 0) { throw 'git init failed.' }
}

$existingRemote = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $existingRemote) {
    git remote set-url origin $repoUrl
} else {
    git remote add origin $repoUrl
}
if ($LASTEXITCODE -ne 0) { throw 'Could not configure the origin remote.' }

git add -A
if ($LASTEXITCODE -ne 0) { throw 'git add failed.' }

$staged = git diff --cached --quiet
if ($LASTEXITCODE -eq 0) {
    Write-Host 'No file changes to commit. Will attempt to push the current main branch.' -ForegroundColor Yellow
} else {
    git commit -m 'Initial AM4 fashion platform - Phase 1'
    if ($LASTEXITCODE -ne 0) { throw 'git commit failed. Configure your Git name/email if prompted.' }
}

git branch -M main
git push -u origin main
if ($LASTEXITCODE -ne 0) {
    throw 'Push failed. If GitHub asks, authenticate in the browser. If the remote is not empty, do not force-push; inspect the remote first.'
}

Write-Host ''
Write-Host 'Upload completed successfully.' -ForegroundColor Green
Write-Host 'https://github.com/North-prog/am4-fashion-platform' -ForegroundColor Green
