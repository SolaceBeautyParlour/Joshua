# Joshua Blender Bridge (free, local)

This bridge lets ChatGPT queue a small allowlisted Blender task through this repository. A Python agent runs on your Windows laptop, polls GitHub, launches Blender in background mode, and posts the result back to this branch.

## Safety and scope
- No inbound internet connection to your laptop is opened.
- No arbitrary shell commands or arbitrary Python sent by the queue are executed.
- Version 1 only allows a Blender health-check/render test.
- The GitHub token is requested with hidden input and kept in process memory; it is not written to this repository.
- All bridge code and queue files are in this setup branch only. The game's main branch and live site are not changed.
- Keep the GitHub token limited to this repository. Never paste it into ChatGPT or commit it.

## One-time GitHub token
Create a fine-grained personal access token on GitHub:
1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens.
2. Choose only the SolaceBeautyParlour/Joshua repository.
3. Repository permissions: Contents: Read and write. No other permissions.
4. Create the token and keep it private.

## Start the bridge (PowerShell)
Use the exact Blender Python executable you supplied:

\`\`\`powershell
$py = "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe"
$agent = "$env:USERPROFILE\JoshuaBlenderBridge\agent.py"
New-Item -ItemType Directory -Force (Split-Path $agent) | Out-Null
Invoke-WebRequest "https://raw.githubusercontent.com/SolaceBeautyParlour/Joshua/blender-bridge-setup/bridge/agent.py" -OutFile $agent

& $py $agent --blender "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
\`\`\`

When prompted, paste the fine-grained token. The input is hidden. Leave the PowerShell window open while you want ChatGPT to run Blender tasks. Press Ctrl+C to stop.

If Windows says it cannot find blender.exe, locate Blender's actual blender.exe and change only that path. The Python path above is the exact one confirmed from your installation.

## First test
The initial queued task is a Blender health check. It renders a tiny Eevee test image and saves:
- %USERPROFILE%\Documents\JoshuaBlenderBridge\outputs\blender_bridge_smoke.png
- %USERPROFILE%\Documents\JoshuaBlenderBridge\outputs\blender_bridge_smoke.blend

The result is committed to bridge/result.json on this branch.

## Current limitations
The laptop must be on, online, and the PowerShell process running. The first release only enables the health-check action. Additional named, reviewed actions can be added after the connection is verified. It will not modify Joshua game files or deploy the game unless a separate, explicit action is added.
