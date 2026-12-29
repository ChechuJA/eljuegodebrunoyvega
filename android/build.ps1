# PowerShell 7.4+ en Windows. La clave se crea una sola vez, fuera del repositorio.
#Requires -Version 7.4
param([switch]$CrearFirma)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path $PSScriptRoot
$homeDir = Join-Path $env:LOCALAPPDATA 'BrunoVega'
$sdk = $env:ANDROID_HOME ?? "$homeDir\sdk"
$jdk = $env:JAVA_HOME ?? "$homeDir\jdk"
$tools = "$sdk\build-tools\36.0.0"
$platform = "$sdk\platforms\android-36\android.jar"
$signature = "$homeDir\firma"
$keystore = "$signature\bruno-y-vega.p12"
$password = "$signature\clave.dpapi"
$work = [IO.Directory]::CreateTempSubdirectory('BrunoVega-').FullName
New-Item -ItemType Directory "$work\assets", "$work\classes" | Out-Null

try {
    Copy-Item -Path "$root\index.html", "$root\style.css", "$root\app.js", "$root\games-catalog.js", "$root\game-*.js", "$root\script-*.js" -Destination "$work\assets"
    Copy-Item -Recurse "$root\assets" "$work\assets"
    & "$tools\aapt2.exe" compile --dir "$PSScriptRoot\res" -o "$work\res.zip"
    & "$tools\aapt2.exe" link -I $platform --manifest "$PSScriptRoot\AndroidManifest.xml" -o "$work\base.apk" "$work\res.zip"
    & "$jdk\bin\javac.exe" -encoding UTF-8 --release 8 -classpath $platform -d "$work\classes" "$PSScriptRoot\MainActivity.java"
    & "$jdk\bin\jar.exe" --create --file "$work\app.jar" -C "$work\classes" .
    & "$jdk\bin\java.exe" -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 28 --lib $platform --output $work "$work\app.jar"
    # jar mantiene las rutas web con '/' también en Windows.
    & "$jdk\bin\jar.exe" --update --file "$work\base.apk" -C $work classes.dex -C $work assets
    & "$tools\zipalign.exe" -f 4 "$work\base.apk" "$work\aligned.apk"

    if ($CrearFirma) {
        if (Test-Path $signature) { throw 'Ya existe una carpeta de firma. No se puede reemplazar.' }
        New-Item -Type Directory $signature | Out-Null
        $env:BV_SIGNING_PASSWORD = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        ConvertTo-SecureString $env:BV_SIGNING_PASSWORD -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $password
        & "$jdk\bin\keytool.exe" -genkeypair -alias brunoyvega -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Bruno y Vega' -storetype PKCS12 -keystore $keystore -storepass:env BV_SIGNING_PASSWORD
    } else {
        if (!(Test-Path $keystore)) { throw 'Falta la clave original de firma. No se puede actualizar la aplicación.' }
        $secret = Get-Content $password | ConvertTo-SecureString
        $env:BV_SIGNING_PASSWORD = [Net.NetworkCredential]::new('', $secret).Password
    }
    & "$jdk\bin\java.exe" -jar "$tools\lib\apksigner.jar" sign --ks $keystore --ks-pass env:BV_SIGNING_PASSWORD --v4-signing-enabled false --out "$work\app.apk" "$work\aligned.apk"
    & "$jdk\bin\java.exe" -jar "$tools\lib\apksigner.jar" verify --verbose "$work\app.apk"
    & "$tools\zipalign.exe" -c 4 "$work\app.apk"
    New-Item -ItemType Directory -Force "$root\descargas" | Out-Null
    Copy-Item "$work\app.apk" "$root\descargas\bruno-y-vega.apk" -Force
    Get-FileHash "$root\descargas\bruno-y-vega.apk" -Algorithm SHA256
} finally {
    Remove-Item Env:BV_SIGNING_PASSWORD -ErrorAction Ignore
    Remove-Item -LiteralPath $work -Recurse -Force
}
