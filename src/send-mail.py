import json
import os
import subprocess
import sys
import tempfile
from email import policy
from email.headerregistry import Address
from email.message import EmailMessage
from pathlib import Path

data = json.load(sys.stdin)
mode = data.get('mode', 'invite')
sender = os.environ['SMTP_USER']
command = [
    'curl.exe', '--disable', '--config', '-', '--silent', '--show-error',
    '--max-time', '18', 'smtps://smtp.mail.ru:465',
]
credentials = 'user = ' + json.dumps(sender + ':' + os.environ['SMTP_PASSWORD'], ensure_ascii=False)

def send(arguments):
    return subprocess.run(
        command + arguments, input=credentials + '\n', encoding='utf-8',
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
    ).returncode

try:
    if mode == 'check':
        result = send(['--request', 'NOOP'])
    else:
        recipient = data['recipient']
        message = EmailMessage(policy=policy.SMTP)
        message['From'] = Address('Школа: Перезагрузка', addr_spec=sender)
        message['To'] = Address(addr_spec=recipient)
        if mode == 'test':
            message['Subject'] = 'Проверка уведомлений проекта'
            message.set_content('Это тестовое уведомление от проекта «Школа: Перезагрузка».')
        elif mode == 'registration_received':
            message['Subject'] = 'Заявка получена — подтвердите почту'
            message.set_content(
                'Мы получили заявку в «Школу: Перезагрузка». Подтвердите адрес, чтобы заявка поступила директору:\n\n'
                + data['link']
                + '\n\nСсылка действует 24 часа. Если вы не подавали заявку, письмо можно оставить без ответа.'
            )
        elif mode == 'registration_approved':
            message['Subject'] = 'Заявка одобрена — создайте пароль'
            message.set_content(
                'Директор одобрил вашу заявку. Создайте пароль для школьного журнала:\n\n'
                + data['link']
                + '\n\nСсылка действует 48 часов.'
            )
        elif mode == 'registration_rejected':
            message['Subject'] = 'Заявка отклонена'
            message.set_content('Директор отклонил вашу заявку в школьный журнал. Если вы ожидали получить доступ, обратитесь в свою школу.')
        else:
            message['Subject'] = 'Приглашение в школьный журнал'
            message.set_content(
                'Вам открыли доступ к школьному журналу. Откройте ссылку, чтобы задать пароль:\n\n'
                + data['link']
                + '\n\nСсылка действует 48 часов.'
            )
        with tempfile.TemporaryDirectory(prefix='school-mail-') as directory:
            envelope = Path(directory) / 'message.eml'
            envelope.write_bytes(message.as_bytes())
            result = send(['--mail-from', sender, '--mail-rcpt', recipient, '--upload-file', str(envelope)])
except OSError:
    sys.exit(4)

sys.exit({0:0, 67:2, 60:5, 58:5, 35:5}.get(result,1))
