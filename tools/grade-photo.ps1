<#
.SYNOPSIS
  Colour-grades a photo to the site's look: darker, desaturated, cool/earthy
  (matches the reference lookbook photo). Original file is never modified.

.EXAMPLE
  powershell -File tools/grade-photo.ps1 -In public/images/originals/x.jpg -Out public/images/x.jpg

.NOTES
  Uses only .NET System.Drawing (no Python / ImageMagick needed).
  Tuning knobs (defaults = the "terrain" grade used on the hero):
    Saturation  0..1   colour amount (0 = black & white)
    Exposure    0..1+  overall brightness multiplier
    Contrast    1 = none, >1 more punch
    Cool        how much to push towards blue-grey (0 = neutral)
    TopShade    darkens the top of the frame (bright skies), 0..1
    Vignette    darkens the edges, 0..1
#>
param(
  [Parameter(Mandatory)][string]$In,
  [Parameter(Mandatory)][string]$Out,
  [double]$Saturation = 0.32,
  [double]$Exposure   = 0.80,
  [double]$Contrast   = 1.12,
  [double]$Cool       = 0.05,
  [double]$TopShade   = 0.30,
  [double]$Vignette   = 0.35,
  [int]$Quality       = 90
)

Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$src = [System.Drawing.Image]::FromFile((Resolve-Path $In))
$w = $src.Width; $h = $src.Height
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = 'HighQualityBicubic'
$g.SmoothingMode = 'HighQuality'

# ---- colour matrix: saturation -> per-channel tint -> exposure & contrast ----
$s = $Saturation
$lr = 0.3086 * (1 - $s); $lg = 0.6094 * (1 - $s); $lb = 0.0820 * (1 - $s)
# cool / earthy tint: pull red down a touch, keep green, lift blue slightly
$gr = $Exposure * $Contrast * (1 - $Cool)
$gg = $Exposure * $Contrast * (1 - $Cool * 0.35)
$gb = $Exposure * $Contrast * (1 + $Cool * 0.6)
$t  = (1 - $Contrast) * 0.5 * $Exposure          # contrast pivot offset
$cm = New-Object System.Drawing.Imaging.ColorMatrix
$cm.Matrix00 = ($lr + $s) * $gr; $cm.Matrix01 = $lr * $gg;        $cm.Matrix02 = $lr * $gb
$cm.Matrix10 = $lg * $gr;        $cm.Matrix11 = ($lg + $s) * $gg; $cm.Matrix12 = $lg * $gb
$cm.Matrix20 = $lb * $gr;        $cm.Matrix21 = $lb * $gg;        $cm.Matrix22 = ($lb + $s) * $gb
$cm.Matrix33 = 1; $cm.Matrix44 = 1
$cm.Matrix40 = $t - 0.005; $cm.Matrix41 = $t; $cm.Matrix42 = $t + 0.012   # lifted, blue-ish blacks
$ia = New-Object System.Drawing.Imaging.ImageAttributes
$ia.SetColorMatrix($cm)
$g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), 0, 0, $w, $h, 'Pixel', $ia)

# ---- top shade (tames bright sky) ----
if ($TopShade -gt 0) {
  $topH = [int]($h * 0.45)
  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $topH
  $c1 = [System.Drawing.Color]::FromArgb([int](255 * $TopShade), 12, 14, 16)
  $c2 = [System.Drawing.Color]::FromArgb(0, 12, 14, 16)
  $lgb = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, $c1, $c2, 90
  $g.FillRectangle($lgb, 0, 0, $w, $topH)
  $lgb.Dispose()
}

# ---- vignette ----
if ($Vignette -gt 0) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pad = [int]([Math]::Max($w, $h) * 0.35)
  $path.AddEllipse(-$pad, -$pad, $w + 2 * $pad, $h + 2 * $pad)
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $path
  $pgb.CenterColor = [System.Drawing.Color]::FromArgb(0, 10, 12, 14)
  $pgb.SurroundColors = @([System.Drawing.Color]::FromArgb([int](255 * $Vignette), 10, 12, 14))
  $blend = New-Object System.Drawing.Drawing2D.Blend 3
  $blend.Positions = [single[]](0, 0.45, 1); $blend.Factors = [single[]](0, 0.25, 1)
  $pgb.Blend = $blend
  $g.FillRectangle($pgb, 0, 0, $w, $h)
  $pgb.Dispose(); $path.Dispose()
}

# ---- save as JPEG ----
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$ep = [System.Drawing.Imaging.EncoderParameters]::new(1)
$ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
$outPath = [System.IO.Path]::GetFullPath($Out)
$g.Dispose(); $src.Dispose()
$bmp.Save($outPath, $enc, $ep)
$bmp.Dispose()
"Saved $outPath ($w x $h)"
