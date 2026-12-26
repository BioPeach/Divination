param([string]$Repository = "", [switch]$TestOnly)
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$v = Get-Content -Raw -Encoding utf8 -LiteralPath 'version.json' | ConvertFrom-Json
if($v.version -notmatch '^\d+\.\d+\.\d+$'){throw 'Invalid version'}
if(-not $Repository){$Repository=$v.repository}
if($Repository -and $Repository -notmatch '^[\w-]+/[\w.-]+$'){throw 'Invalid GitHub repository'}
New-Item -ItemType Directory -Force 'build' | Out-Null
$settings = @{version=$v.version;repo=[string]$Repository;hosted=$true}|ConvertTo-Json -Compress
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$pack=Join-Path (Get-Location) 'build/site.zip'
$stream=[IO.File]::Open($pack,[IO.FileMode]::Create)
$zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
$web=(Resolve-Path -LiteralPath web).Path
try{
  foreach($file in (Get-ChildItem -LiteralPath web -Recurse -File)){
    $path=$file.FullName.Substring($web.Length+1).Replace('\','/')
    if($path -eq 'config.js'){continue}
    if($file.Extension -notin @('.js','.css','.html','.txt','.png','.jpg','.svg','.ico','.webmanifest')){continue}
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$path,[IO.Compression.CompressionLevel]::Fastest) | Out-Null
  }
  $entry=$zip.CreateEntry("config.js")
  $writer=[IO.StreamWriter]::new($entry.Open())
  $writer.Write("window.BUILD=$settings;")
  $writer.Dispose()
}finally{$zip.Dispose();$stream.Dispose()}
$versionText='[assembly: System.Reflection.AssemblyVersion("'+$v.version+'.0")]'
[IO.File]::WriteAllText((Join-Path (Get-Location) 'build/version.cs'),$versionText)
$csc=Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$out=if($TestOnly){'build\DivinationTest.exe'}else{'占卜.exe'}
& $csc /nologo /codepage:65001 /target:winexe /optimize+ /out:build\Install.exe /r:System.Windows.Forms.dll tools\Install.cs
if ($LASTEXITCODE -ne 0){throw 'Installer build failed'}
& $csc /nologo /codepage:65001 /target:winexe /resource:build\Install.exe,installer /r:System.Security.dll /optimize+ /platform:anycpu /win32icon:web\wheel.ico /resource:build\site.zip,web /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll "/out:$out" tools\Divination.cs tools\Desktop.cs build\version.cs
if ($LASTEXITCODE -ne 0){throw 'Build failed'}
Get-Item -LiteralPath $out | Select-Object FullName, Length
