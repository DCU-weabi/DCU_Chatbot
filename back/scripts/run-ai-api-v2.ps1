$ErrorActionPreference = "Stop"
. "$PSScriptRoot\ai-ssh-env.ps1"

$remoteWorkDir = Get-RequiredEnv "AI_SSH_WORKDIR"
$remoteRunScript = Get-RequiredEnv "AI_SSH_RUN_SCRIPT"

Write-Host "Starting the v2 AI API on the remote server..."
Write-Host ""
Write-Host "Keep this session open while the API is running."
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -t `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=accept-new `
  -p $remotePort `
  "${remoteUser}@${remoteHost}" `
  "cd $remoteWorkDir && bash $remoteRunScript"
