Add-Type -AssemblyName System.Drawing

$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edgePath)) {
    $edgePath = "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
}

function Capture-Page($url, $width, $height, $outputName) {
    $artPath = "C:\Users\emirs\.gemini\antigravity\brain\1d023441-3f9b-4e17-a61a-97910f0c0d05\$outputName.png"
    $pubPath = "c:\projects\near-hackathon\public\$outputName.png"

    Start-Process -FilePath $edgePath `
        -ArgumentList "--headless", "--disable-gpu", "--no-sandbox", "--screenshot=$artPath", "--window-size=$width,$height", $url `
        -Wait -NoNewWindow
    
    if (Test-Path $artPath) {
        Copy-Item -Path $artPath -Destination $pubPath -Force
        Write-Output "Captured $outputName ($width x $height)"
    } else {
        Write-Error "Failed to capture $outputName"
    }
}

# 1. Landing Page
Capture-Page "http://localhost:3005/" 1440 2800 "web3-landing-1440"
Capture-Page "http://localhost:3005/" 390 3900 "web3-landing-390"

# 2. Freelancer Dashboard (/app)
Capture-Page "http://localhost:3005/app" 1440 1800 "web3-dashboard-1440"
Capture-Page "http://localhost:3005/app" 390 2600 "web3-dashboard-390"

# 3. Client Checkout (/invoice/[id])
Capture-Page "http://localhost:3005/invoice/inv_1793908554081_f228b7" 1440 1600 "web3-payment-1440"
Capture-Page "http://localhost:3005/invoice/inv_1793908554081_f228b7" 390 2800 "web3-payment-390"

# 4. Client Checkout Paid State
Capture-Page "http://localhost:3005/invoice/inv_1793908554081_f228b7?state=paid" 1440 1600 "web3-payment-paid-1440"
Capture-Page "http://localhost:3005/invoice/inv_1793908554081_f228b7?state=paid" 390 2800 "web3-payment-paid-390"

# 5. Design System (/design)
Capture-Page "http://localhost:3005/design" 1440 2200 "web3-design-1440"
Capture-Page "http://localhost:3005/design" 390 3400 "web3-design-390"

