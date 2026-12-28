$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Invoke-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "Git command failed (exit $LASTEXITCODE)." }
}
$branch = Invoke-Git branch --show-current
if ($branch -ne 'main') { throw 'Switch to main before publishing.' }
$remote = Invoke-Git remote get-url origin
if ($remote -ne 'https://github.com/sakov00/tma-games' -and $remote -ne 'https://github.com/sakov00/tma-games.git' -and $remote -ne 'git@github.com:sakov00/tma-games.git') { throw 'Unexpected origin. Review remote before publishing.' }
$staged = Invoke-Git diff --cached --name-only
if ($staged) { throw 'There are already staged files. Review/commit them before running this script.' }
Invoke-Git ls-remote --exit-code origin refs/heads/main
& npm.cmd run test:auth
if ($LASTEXITCODE -ne 0) { throw 'Tests failed. Nothing published.' }
Invoke-Git add -- .github/workflows/deploy.yml .gitignore README.md AGENTS.md .graphifyignore docs functions migrations public schema.sql package.json scripts/preview-games.mjs scripts/install-ai-tools.ps1 scripts/publish-test.ps1 tests skills-lock.json
Invoke-Git diff --cached --check
Invoke-Git diff --cached --stat
Invoke-Git commit -m 'Publish speech games test release'
Invoke-Git push origin main
Write-Host 'Push complete. Check deployment and D1 schema step: https://github.com/sakov00/tma-games/actions'
