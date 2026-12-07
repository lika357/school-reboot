param([string]$TestRecipient = '')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$settings = Join-Path $PSScriptRoot '.env.mail'
$statusFile = Join-Path $PSScriptRoot 'data/mail-setup-status.txt'
function Save-Status([string]$Status) {
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $statusFile) | Out-Null
    Set-Content -LiteralPath $statusFile -Value $Status -Encoding ascii
}
function Invoke-Mail([string]$Mode, [string]$Recipient = '') {
    $payload = @{mode=$Mode;recipient=$Recipient} | ConvertTo-Json -Compress
    $payload | python (Join-Path $PSScriptRoot 'src/send-mail.py')
    return $LASTEXITCODE
}
try {
    Save-Status 'input'
    Write-Host 'Настройка почты «Школа: Перезагрузка»' -ForegroundColor Green
    $email = if ($env:SCHOOL_SETUP_SENDER) { $env:SCHOOL_SETUP_SENDER } else { Read-Host 'Полный адрес ящика проекта, например name@mail.ru' }
    $email = $email.Trim().ToLowerInvariant()
    Write-Host "Отправитель: $email"
    if ($email -notmatch '^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$') {
        throw 'Введите полный адрес почты проекта.'
    }
    $secret = Read-Host 'Новый пароль приложения Mail (ввод скрыт)' -AsSecureString
    $plain = [System.Net.NetworkCredential]::new('', $secret).Password
    if ([string]::IsNullOrWhiteSpace($plain) -or $plain -match "[`r`n`"]") {
        throw 'Введите пароль приложения без кавычек и перевода строки.'
    }
    $address = if ($env:SCHOOL_SETUP_URL) { $env:SCHOOL_SETUP_URL } else { Read-Host 'Адрес сайта для ссылок в письмах (Enter для локального демо)' }
    $address = $address.Trim()
    if (-not $address) { $address = 'http://localhost:4173' }
    $uri = $null
    if ($address -match '[\s"]' -or -not [Uri]::TryCreate($address,[UriKind]::Absolute,[ref]$uri) -or
        $uri.Scheme -notin @('http','https') -or $uri.UserInfo) {
        throw 'Введите адрес сайта, начинающийся с https:// или http://.'
    }
    $env:SMTP_USER = $email
    $env:SMTP_PASSWORD = $plain
    Save-Status 'checking'
    $result = Invoke-Mail 'check'
    if ($result -eq 2) { throw 'Mail отклонил вход. Проверьте адрес, пароль приложения и доступ по SMTP.' }
    if ($result -eq 1) { throw 'Mail не завершил проверку SMTP. Проверьте подключение к интернету и доступ к smtp.mail.ru:465.' }
    if ($result -eq 4) { throw 'Не удалось запустить curl.exe для проверки SMTP.' }
    if ($result -eq 5) { throw 'Windows не удалось подтвердить сертификат SMTP Mail.' }
    if ($result -ne 0) { throw "Сбой программы проверки SMTP. Код завершения: $result." }

    $lines = @("SMTP_USER=$email", ('SMTP_PASSWORD="' + $plain + '"'), ('SCHOOL_PUBLIC_URL="' + $uri.AbsoluteUri + '"'))
    $temporary = "$settings.tmp"
    [IO.File]::WriteAllLines($temporary,$lines,[Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporary -Destination $settings -Force
    Save-Status 'configured'
    Write-Host 'Вход в Mail подтверждён, настройки сохранены. Перезапустите сервер.' -ForegroundColor Green

    if ($TestRecipient) {
        Save-Status 'sending'
        $result = Invoke-Mail 'test' $TestRecipient
        if ($result -ne 0) {
            Save-Status 'send-failed'
            throw 'Почта настроена, но Mail не принял тестовое письмо.'
        }
        Save-Status 'accepted'
        Write-Host "Mail принял тестовое письмо для $TestRecipient." -ForegroundColor Green
    }
} catch {
    if ((Get-Content -LiteralPath $statusFile -ErrorAction SilentlyContinue) -ne 'send-failed') {
        Save-Status 'failed'
    }
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    Remove-Item Env:SMTP_PASSWORD, Env:SMTP_USER -ErrorAction SilentlyContinue
}
