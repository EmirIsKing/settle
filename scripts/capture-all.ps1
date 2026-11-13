Add-Type -AssemblyName System.Drawing

function Capture-Cropped($url, $width, $initialHeight, $outputName) {
    $tempFile = "$env:TEMP\$outputName-raw.png"
    $edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
    Start-Process -FilePath $edgePath `
        -ArgumentList "--headless", "--disable-gpu", "--no-sandbox", "--screenshot=$tempFile", "--window-size=$width,$initialHeight", $url `
        -Wait -NoNewWindow
    
    if (-not (Test-Path $tempFile)) {
        Write-Error "Failed to capture $tempFile"
        return
    }

    $bmp = [System.Drawing.Bitmap]::FromFile($tempFile)
    
    $foundBottom = $initialHeight
    for ($y = $initialHeight - 1; $y -ge 400; $y -= 10) {
        $nonBlank = 0
        for ($x = 10; $x -lt $width; $x += 15) {
            $p = $bmp.GetPixel($x, $y)
            if ($p.R -ne 246 -or $p.G -ne 240 -or $p.B -ne 227) {
                $nonBlank++
            }
        }
        if ($nonBlank -ge 2) {
            $foundBottom = [Math]::Min($initialHeight, $y + 40)
            break
        }
    }

    $cropRect = New-Object System.Drawing.Rectangle(0, 0, $width, $foundBottom)
    $cropped = $bmp.Clone($cropRect, $bmp.PixelFormat)
    $bmp.Dispose()

    $pubPath = "c:\projects\near-hackathon\public\$outputName.png"
    $artPath = "C:\Users\emirs\.gemini\antigravity\brain\1d023441-3f9b-4e17-a61a-97910f0c0d05\$outputName.png"
    $rootPath = "c:\projects\near-hackathon\$outputName.png"

    $cropped.Save($pubPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $cropped.Save($artPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $cropped.Save($rootPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $cropped.Dispose()

    Write-Output ("Saved " + $outputName + " (" + $width + "x" + $foundBottom + ") to " + $pubPath)
}

Capture-Cropped "http://localhost:3000/" 1440 2600 "landing-1440"
Capture-Cropped "http://localhost:3000/" 390 3800 "landing-390"
Capture-Cropped "http://localhost:3000/invoice/inv_1793908554081_f228b7" 1440 2400 "payment-1440"
Capture-Cropped "http://localhost:3000/invoice/inv_1793908554081_f228b7" 390 3200 "payment-390"

