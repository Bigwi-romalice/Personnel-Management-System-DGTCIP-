# ZipProject.ps1
# This script creates a ZIP of your project by only excluding the heavy 'node_modules' folder.
# This makes it small enough to send on WhatsApp while keeping all your settings.

$ZipFileName = "DGTCIP_Project_For_WhatsApp.zip"
$SourcePath = Get-Location

# Remove old zip if exists
if (Test-Path $ZipFileName) { Remove-Item $ZipFileName }

Write-Host "Creating project ZIP for WhatsApp..." -ForegroundColor Cyan
Write-Host "Excluding: node_modules and .git" -ForegroundColor Yellow

# Use temporary folder to stage files
$StagePath = Join-Path $env:TEMP "DGTCIP_Quick_Stage"
if (Test-Path $StagePath) { Remove-Item $StagePath -Recurse -Force -ErrorAction SilentlyContinue }
New-Item -ItemType Directory -Path $StagePath | Out-Null

# Step 1: Copy EVERYTHING except node_modules and .git
Write-Host "Step 1: Copying project files..." -ForegroundColor White
robocopy "$SourcePath" "$StagePath" /E /XD node_modules .git /XF "$ZipFileName" /R:0 /W:0 | Out-Null

# Step 2: Create the ZIP file
Write-Host "Step 2: Creating ZIP: $ZipFileName..." -ForegroundColor Green
Compress-Archive -Path "$StagePath\*" -DestinationPath "$SourcePath\$ZipFileName"

# Step 3: Clean up temporary folder
Write-Host "Step 3: Cleaning up..." -ForegroundColor Gray
Remove-Item $StagePath -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "`nSUCCESS! Your project is ready to send via WhatsApp." -ForegroundColor Green
Write-Host "--------------------------------------------------" -ForegroundColor Cyan
Write-Host "File created: $SourcePath\$ZipFileName"
Write-Host "Size: $([Math]::Round((Get-Item $ZipFileName).Length / 1MB, 2)) MB"
Write-Host "--------------------------------------------------" -ForegroundColor Cyan
Write-Host "Note: She will still need to run 'setup-system.bat' to install the modules on her PC."


