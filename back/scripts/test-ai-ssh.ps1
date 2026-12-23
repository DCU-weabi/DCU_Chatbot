$ErrorActionPreference = "Stop"
. "$PSScriptRoot\ai-ssh-env.ps1"

Write-Host "Testing plain SSH login to the AI host..."
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -vv `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=accept-new `
  -p $remotePort `
  "${remoteUser}@${remoteHost}"
