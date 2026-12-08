"""Reproducible fictional algebra worksheets; no external assets or real pupils."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
out = root / 'public/assets/demo-works'
out.mkdir(parents=True, exist_ok=True)
font = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
def F(size, style=''):
    return ImageFont.truetype(font+style+'.ttf', size)
title='Линейные уравнения и выражения'
tasks=[
    ('Раскрой скобки', '−(2x − 3)', '−2x + 3', '−2x − 3', 'minus', 'Минус перед скобками', 'Минус перед скобками меняет знаки обоих слагаемых: −2x + 3, а не −2x − 3.'),
    ('Найди x', 'x + 7 = 12', 'x = 12 − 7 = 5', 'x = 12 + 7 = 19', 'transfer', 'Знаки при переносе', 'Вычти 7 из обеих частей равенства: x = 12 − 7 = 5. При переносе знак меняется.'),
    ('Упрости выражение', '3x + 5x − 2', '8x − 2', '15x² − 2', 'like', 'Приведение подобных слагаемых', 'Сложи коэффициенты при x, а не перемножай: (3 + 5)x − 2 = 8x − 2.'),
    ('Реши уравнение', '3x + 4 = 19', '3x = 15; x = 5', '3x = 15; x = 15', 'linear', 'Решение линейного уравнения', 'После вычитания 4 получаем 3x = 15. Обе части нужно разделить на 3: x = 5.'),
]
patterns = [[0,3],[1,2],[0],[0,1,3],[],[2],[1,3],[],[0,2],[0,1]]
all_entries=[]
W,H=780,1000
for n,errors in enumerate(patterns,1):
    im=Image.new('RGB',(W,H),'#fffdf7')
    d=ImageDraw.Draw(im)
    for y in range(150,H-30,26): d.line((36,y,W-37,y), fill='#e8edf0',width=1)
    d.line((55,156,55,H-35),fill='#e8b3b0',width=2)
    d.rounded_rectangle((36,30,W-36,126),14,fill='#edf4e9')
    d.text((56,44),'ШКОЛА: ПЕРЕЗАГРУЗКА  /  АЛГЕБРА 7 КЛАСС',font=F(19,'-Bold'),fill='#315b49')
    d.text((56,78),f'Учебный файл № {n:02d} · {title}',font=F(21),fill='#213b30')
    findings=[]
    for i,(prompt,expr,correct,wrong,skill,label,comment) in enumerate(tasks):
        y=168+i*192
        d.text((80,y),f'{i+1}. {prompt}',font=F(22,'-Bold'),fill='#26372f')
        d.text((80,y+37),expr,font=F(29),fill='#26372f')
        d.text((80,y+84),'Решение:',font=F(20),fill='#76857c')
        answer=wrong if i in errors else correct
        d.text((100,y+115),answer,font=F(34,'-Oblique'),fill='#224d8b')
        if i in errors:
            bb=d.textbbox((100,y+115),answer,font=F(34,'-Oblique'))
            x0,y0,x1,y1=bb
            findings.append({'task':str(i+1),'comment':comment,'skill':label,'skill_id':skill,'kind':'error',
                             'box':[round((x0-13)/W,4),round((y0-8)/H,4),round((x1-x0+26)/W,4),round((y1-y0+16)/H,4)]})
    d.text((80,H-42),'Вымышленная работа · не содержит персональных данных',font=F(16),fill='#758578')
    id=f'work-{n:02d}'
    im.save(out/f'{id}.jpg',quality=84,optimize=True)
    all_entries.append({'id':id,'label':f'Образец {n:02d}','title':title,'findings':findings,'value':5-len(errors)})
task='\n'.join(f'{i+1}. {t[0]}: {t[1]}' for i,t in enumerate(tasks))
criteria='; '.join(f'{i+1}. {t[2]}' for i,t in enumerate(tasks))+'. По одному баллу за каждое верное задание. Отметка: 5 − число ошибок.'
(root/'worker/demo-work-bank.js').write_text(
    '// Сгенерированный, проверяемый учебный набор. Реальных данных и запросов к ИИ нет.\n'
    +'export const demoWorksheet = '+json.dumps({'title':title,'task':task,'criteria':criteria},ensure_ascii=False,indent=2)+';\n'
    +'export const demoWorkEntries = '+json.dumps(all_entries,ensure_ascii=False,indent=2)+';\n',
    encoding='utf-8')
