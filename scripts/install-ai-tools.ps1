[CmdletBinding()]
param(
    [switch]$SkipGraphify,
    [switch]$SkipDesignSkills
)

$ErrorActionPreference = 'Stop'

function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    Write-Host "> $Command $($Arguments -join ' ')"
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Command exited with code $LASTEXITCODE. Check the output above."
    }
}

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not $SkipGraphify) {
        Get-Command uv -ErrorAction Stop | Out-Null
        Invoke-Checked uv @('tool', 'install', 'graphifyy', '--python', '3.13')
        $binDir = (& uv tool dir --bin | Select-Object -Last 1).Trim()
        if ($LASTEXITCODE -ne 0 -or -not $binDir) { throw 'Cannot locate uv tool executables.' }
        $graphify = Join-Path $binDir 'graphify.exe'
        if (-not (Test-Path -LiteralPath $graphify)) { throw "Graphify CLI not found: $graphify" }
        $env:PATH = "$binDir;$env:PATH"
        Invoke-Checked $graphify @('--help')
        Invoke-Checked $graphify @('install', '--platform', 'codex')
    }

    if (-not $SkipDesignSkills) {
        Get-Command npx.cmd -ErrorAction Stop | Out-Null
        $env:DISABLE_TELEMETRY = '1'
        Invoke-Checked npx.cmd @('--yes', 'skills', 'add', 'anthropics/skills', '--skill', 'frontend-design', '-a', 'codex', '-y', '--copy')
        Invoke-Checked npx.cmd @('--yes', 'skills', 'add', 'vercel-labs/agent-skills', '--skill', 'web-design-guidelines', '-a', 'codex', '-y', '--copy')
        Invoke-Checked npx.cmd @('--yes', 'ui-ux-pro-max-cli', 'init', '--ai', 'codex')

        # Install only the game skills that are not already available.
        $gameSkills = @('game-ui-ux', 'create-game-assets', 'game-feel', 'web-game-playtest')
        $skillRoots = @('.agents/skills', '.codex/skills', (Join-Path $HOME '.agents/skills'), (Join-Path $HOME '.codex/skills'))
        foreach ($skill in $gameSkills) {
            $found = $false
            foreach ($root in $skillRoots) {
                if (Test-Path -LiteralPath (Join-Path $root "$skill/SKILL.md")) { $found = $true; break }
            }
            if ($found) { Write-Host "Already available: $skill"; continue }
            Invoke-Checked npx.cmd @('--yes', 'skills', 'add', 'gamedev-skills/awesome-gamedev-agent-skills', '--skill', $skill, '-a', 'codex', '-y', '--copy')
        }
        Invoke-Checked npx.cmd @('--yes', 'skills', 'list', '-a', 'codex')
    }

    Write-Host 'Installation commands completed. Restart Codex and see docs/AI_SETUP.md.'
}
finally {
    Pop-Location
}
