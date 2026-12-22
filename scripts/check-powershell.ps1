<#
.SYNOPSIS
    Parses every PowerShell script in the repository and fails on syntax errors.

.DESCRIPTION
    Uses the PowerShell language parser (no execution) to validate .ps1 files.
    Works in Windows PowerShell 5.1 and PowerShell 7+, so it runs both locally
    and on GitHub Actions runners.
#>
[CmdletBinding()]
param(
    [string]$Root
)

$ErrorActionPreference = 'Stop'
if (-not $Root) {
    $Root = Split-Path -Parent $PSScriptRoot
}

$scripts = Get-ChildItem -Path $Root -Recurse -File -Filter '*.ps1' |
    Where-Object { $_.FullName -notmatch '[\\/](\.git|node_modules|\.next|\.venv|venv|dist|build|coverage)[\\/]' } |
    Sort-Object FullName

if (-not $scripts) {
    Write-Host 'No PowerShell scripts found.'
    exit 0
}

$failed = 0
foreach ($script in $scripts) {
    $tokens = $null
    $errors = $null
    [System.Management.Automation.Language.Parser]::ParseFile($script.FullName, [ref]$tokens, [ref]$errors) | Out-Null
    if ($errors -and $errors.Count -gt 0) {
        $failed++
        $relative = $script.FullName.Substring($Root.Length).TrimStart('\', '/')
        Write-Host "FAIL $relative"
        foreach ($err in $errors) {
            Write-Host ("  line {0}: {1}" -f $err.Extent.StartLineNumber, $err.Message)
        }
    }
}

if ($failed -gt 0) {
    Write-Host ("{0} of {1} PowerShell script(s) failed to parse." -f $failed, $scripts.Count)
    exit 1
}

Write-Host ("OK: {0} PowerShell script(s) parsed with no syntax errors." -f $scripts.Count)
