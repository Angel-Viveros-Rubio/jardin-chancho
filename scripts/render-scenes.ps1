# Uses Windows drawing primitives only; no browser, downloads or external programs.
Add-Type -AssemblyName System.Drawing
$bloomArtRoot = Join-Path (Get-Location) 'test-results\art'
Get-ChildItem -LiteralPath $bloomArtRoot -Filter '*.json' | ForEach-Object {
 $recording = Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
 $bitmap = [System.Drawing.Bitmap]::new([int]$recording.width,[int]$recording.height)
 $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
 $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
 $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
 foreach ($op in $recording.ops) {
  $graphics.ResetClip()
  if ($null -ne $op.clip) { $graphics.SetClip([System.Drawing.RectangleF]::new([single]$op.clip[0],[single]$op.clip[1],[single]$op.clip[2],[single]$op.clip[3])) }
  $color = [System.Drawing.ColorTranslator]::FromHtml($op.color)
  $color = [System.Drawing.Color]::FromArgb([int]([Math]::Clamp([double]$op.alpha,0,1)*255),$color)
  $points = [System.Drawing.PointF[]]@($op.points | ForEach-Object { [System.Drawing.PointF]::new([single]$_[0],[single]$_[1]) })
  if ($op.kind -eq 'line' -and $points.Count -gt 1) { $pen=[System.Drawing.Pen]::new($color,[single]$op.width);$graphics.DrawLines($pen,$points);$pen.Dispose() }
  elseif ($points.Count -ge 3) { $brush=[System.Drawing.SolidBrush]::new($color);$graphics.FillPolygon($brush,$points);$brush.Dispose() }
 }
 $outputPath = Join-Path $bloomArtRoot ($_.BaseName+'.png')
 $bitmap.Save($outputPath,[System.Drawing.Imaging.ImageFormat]::Png)
 $graphics.Dispose();$bitmap.Dispose()
 Write-Output ('Dibujada '+$_.BaseName)
}
