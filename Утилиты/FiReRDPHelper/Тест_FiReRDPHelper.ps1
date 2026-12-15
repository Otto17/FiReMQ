
$checks = @(
    @{
        Name = "EXE"
        Path = "$env:LOCALAPPDATA\FiReRDPHelper\FiReRDPHelper.exe"
    },
    @{
        Name = "Папка установки"
        Path = "$env:LOCALAPPDATA\FiReRDPHelper"
    }
)

$registryChecks = @(
    "HKCU:\Software\Classes\firemq-rdp",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\FiReRDPHelper"
)

Write-Host "`n=== ФАЙЛЫ ===" -ForegroundColor Cyan

foreach ($item in $checks) {
    $exists = Test-Path $item.Path

    Write-Host "$($item.Name): " -NoNewline

    if ($exists) {
        Write-Host "СУЩЕСТВУЕТ" -ForegroundColor Yellow
    } else {
        Write-Host "ОТСУТСТВУЕТ" -ForegroundColor Green
    }
}

Write-Host "`n=== РЕЕСТР ===" -ForegroundColor Cyan

foreach ($key in $registryChecks) {
    $exists = Test-Path $key

    Write-Host "$key : " -NoNewline

    if ($exists) {
        Write-Host "СУЩЕСТВУЕТ" -ForegroundColor Yellow
    } else {
        Write-Host "ОТСУТСТВУЕТ" -ForegroundColor Green
    }
}

Write-Host "`n=== ВРЕМЕННЫЕ ФАЙЛЫ ===" -ForegroundColor Cyan

$tempFiles = @(
    Get-ChildItem $env:TEMP -Filter "FiReRDPHelper-cleanup-*.cmd" `
        -ErrorAction SilentlyContinue
)

if ($tempFiles.Count -eq 0) {
    Write-Host "Временные файлы отсутствуют" -ForegroundColor Green
} else {
    Write-Host "Остались временные файлы:" -ForegroundColor Yellow
    $tempFiles | Select-Object -ExpandProperty FullName
}
