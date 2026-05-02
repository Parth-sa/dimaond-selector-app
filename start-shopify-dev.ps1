$ErrorActionPreference = 'Stop'

$out = Join-Path $PSScriptRoot 'dev-shopify.out.log'
$err = Join-Path $PSScriptRoot 'dev-shopify.err.log'

Remove-Item $out, $err -ErrorAction SilentlyContinue

$nodeExe = (Get-Command node).Source
$cliRun = 'C:\Users\Nimisha\AppData\Roaming\npm\node_modules\@shopify\cli\bin\run.js'

$process = Start-Process -FilePath $nodeExe -ArgumentList @(
  $cliRun
  'app'
  'dev'
  '-s'
  'ab159-ysv5urnh.myshopify.com'
  '--verbose'
) -WorkingDirectory $PSScriptRoot -RedirectStandardOutput $out -RedirectStandardError $err -PassThru

$process.Id
