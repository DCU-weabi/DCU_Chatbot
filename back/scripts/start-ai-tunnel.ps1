$ErrorActionPreference = "Stop"

$remoteHost = "AI_SSH_HOST"
$remotePort = AI_SSH_PORT
$remoteUser = "AI_SSH_USER"
$localPort = 8000
$remoteTargetHost = "127.0.0.1"
$remoteTargetPort = 8000

Write-Host "Opening SSH tunnel for the AI server..."
Write-Host "Local:  http://127.0.0.1:$localPort"
Write-Host "Remote: $remoteTargetHost`:$remoteTargetPort via $remoteUser@$remoteHost`:$remotePort"
Write-Host ""
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -L "${localPort}:${remoteTargetHost}:${remoteTargetPort}" `
  -N `
  -o ExitOnForwardFailure=yes `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=no `
  -p $remotePort `
  "${remoteUser}@${remoteHost}"
