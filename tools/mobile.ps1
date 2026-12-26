param([string]$Repository='')
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$v=Get-Content -Raw -Encoding utf8 -LiteralPath version.json | ConvertFrom-Json
if(-not $Repository){$Repository=$v.repository}
if($Repository -and $Repository -notmatch '^[\w-]+/[\w.-]+$'){throw 'Invalid repository'}
if($v.version -notmatch '^\d+\.\d+\.\d+$'){throw 'Invalid version'}
$settings=@{version=$v.version;repo=[string]$Repository;hosted=$false}|ConvertTo-Json -Compress
New-Item -ItemType Directory -Path 'build' -Force | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$stream=[IO.File]::Create((Join-Path (Get-Location) 'build/Divination-Mobile.zip'))
$zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
$web=(Resolve-Path -LiteralPath web).Path
try{
  foreach($file in (Get-ChildItem -LiteralPath $web -Recurse -File)){
    $path=$file.FullName.Substring($web.Length+1).Replace('\','/')
    if($path -in @('sw.js','config.js')){
      if($path -eq 'config.js'){$body="window.BUILD=$settings;"}
      else{$body=([IO.File]::ReadAllText($file.FullName)) -replace "prefix\+'\d+\.\d+\.\d+'","prefix+'$($v.version)'"}
      $writer=[IO.StreamWriter]::new($zip.CreateEntry($path).Open())
      $writer.Write($body)
      $writer.Dispose()
    }else{
      [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$path,[IO.Compression.CompressionLevel]::Fastest) | Out-Null
    }
  }
}finally{$zip.Dispose();$stream.Dispose()}
Get-Item -LiteralPath build/Divination-Mobile.zip|Select-Object Name,Length
