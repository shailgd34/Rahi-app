param(
  [string]$PptxPath = "E:\Rahi App\presentation\Raahi_Product_Vision_and_UX_Strategy.pptx",
  [string]$OutDir   = "E:\Rahi App\presentation\rendered_slides"
)

if (Test-Path $OutDir) {
  Get-ChildItem $OutDir -Filter *.png -ErrorAction SilentlyContinue | Remove-Item -Force
} else {
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
}

$ppt = $null
$pres = $null
try {
  $ppt = New-Object -ComObject PowerPoint.Application
  # Keep invisible/minimized where allowed
  $pres = $ppt.Presentations.Open($PptxPath, $true, $false, $false)
  $pres.Export($OutDir, "PNG", 1280, 720)
  Write-Output ("EXPORTED_SLIDES=" + $pres.Slides.Count)
} finally {
  if ($pres -ne $null) { $pres.Close() }
  if ($ppt -ne $null) {
    $ppt.Quit()
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($ppt) | Out-Null
  }
}
