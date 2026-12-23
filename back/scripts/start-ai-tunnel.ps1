$ErrorActionPreference = "Stop"
. "$PSScriptRoot\ai-ssh-env.ps1"

$localPort = 8000
$remoteTargetHost = "127.0.0.1"
$remoteTargetPort = 8000

Write-Host "Opening SSH tunnel for the AI server..."
Write-Host "Local:  http://127.0.0.1:$localPort"
Write-Host ""
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -L "${localPort}:${remoteTargetHost}:${remoteTargetPort}" `
  -N `
  -o ExitOnForwardFailure=yes `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=accept-new `
  -p $remotePort `
  "${remoteUser}@${remoteHost}"
