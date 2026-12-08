import { gigachatReview } from './gigachat.js';
import { skillId } from './practice.js';
export const workRoles = ['teacher', 'student'];
export const photoLimit = 350_000;

export function workAccess(work, scope, user) {
  return work.class_id === scope.class_id && (scope.role === 'teacher'
    ? work.subject_id === scope.subject_id
    : scope.role === 'student' && work.student_id === user);
}

export function workText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function workPhoto(value) {
  if (typeof value !== 'string' || value.length > photoLimit) return null;
  const match = /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]*={0,2})$/.exec(value);
  if (!match || match[1].length % 4) return null;
  return match[1];
}

function workBox(value) {
  if (!Array.isArray(value) || value.length !== 4 || !value.every(n => Number.isFinite(n))) return null;
  const [x,y,w,h] = value;
  return x >= 0 && y >= 0 && w >= .01 && h >= .01 && x + w <= 1 && y + h <= 1 ? value : null;
}

export function workFindings(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).map(row => ({
    task: workText(row?.task, 20),
    comment: workText(row?.comment, 700),
    skill: workText(row?.skill, 100),
    skill_id: row?.skill_id===null?null:skillId(row?.skill_id || row?.skill),
    kind: row?.kind === 'error' ? 'error' : 'manual',
    box: workBox(row?.box),
  })).filter(row => row.comment);
}

export function workSummary(work) {
  const {photo,findings,error,...summary} = work;
  return summary;
}

export function workPublic(work, scope) {
  return scope.role === 'student' && work.status !== 'published'
    ? {...workSummary(work), findings: []} : work;
}

export function demoReview() {
  return [{task:'1',kind:'error',skill:'Минус перед скобками',skill_id:'minus',
    comment:'Перед скобками стоит минус, поэтому нужно поменять знаки у обоих слагаемых. Должно получиться −x + 3.',
    box:[.13,.36,.61,.16]}];
}

export async function workEndpoint({path,method,input,scope,user,works,students,save,env,demo,check}) {
  check(workRoles.includes(scope.role),403,'Роль не открывает этот раздел');
  const mode = env.GIGACHAT_AUTH_KEY?.trim() ? 'gigachat' : demo ? 'demo' : 'manual';
  const visible = works.filter(row=>workAccess(row,scope,user));
  if (method === 'GET') {
    const id = /^\/api\/works\/(\d+)$/.exec(path)?.[1];
    if (id) {
      const row = visible.find(item=>item.id===Number(id));
      check(row,404,'Работа не найдена');
      return {data:workPublic(row,scope)};
    }
    const names = new Map(students.map(item=>[item.id,item.name]));
    return {data:{mode,students,works:visible.map(row=>({...workSummary(row),name:names.get(row.student_id)})).reverse()}};
  }

  if (path === '/api/works') {
    const isExample = input.example === true && demo && scope.role === 'teacher';
    const student = scope.role === 'teacher' ? Number(input.student_id) : user;
    const subject = scope.role === 'teacher' ? scope.subject_id : Number(input.subject_id);
    const title = isExample ? 'Раскрытие скобок' : workText(input.title,100);
    const task = isExample ? 'Раскрой скобки в выражении −(x − 3).' : workText(input.task,1200);
    const photo = isExample ? null : workPhoto(input.photo);
    check(students.some(item=>item.id===student),400,'Выберите ученика своего класса');
    check(subject,400,'Выберите предмет');
    check(title && task,400,'Заполните название и условие работы');
    check(isExample || photo,400,'Прикрепите читаемое фото страницы');
    const row = {student_id:student,subject_id:subject,class_id:scope.class_id,title,task,photo,
      example:isExample,status:'submitted',findings:[],model:null,value:null,created_at:new Date().toISOString()};
    if (isExample) Object.assign(row,{status:'draft',findings:demoReview(),model:'demo'});
    return {status:201,data:{id:await save(row)}};
  }

  const match = /^\/api\/works\/(\d+)\/(analyze|publish)$/.exec(path);
  check(match && scope.role==='teacher',403,'Проверку выполняет учитель предмета');
  const row = visible.find(item=>item.id===Number(match[1]));
  check(row,404,'Работа не найдена');
  check(row.status!=='published',409,'Работа уже опубликована');
  if (match[2]==='analyze') {
    check(row.example || mode==='gigachat',503,'Для автоматического разбора нужно подключить GigaChat. Доступна ручная проверка.');
    check(row.example||input.confirmPrivacy===true,400,'Подтвердите, что фото и условие не содержат личных данных перед отправкой в GigaChat');
    let findings;
    try {
      findings = row.example ? demoReview() : workFindings(await gigachatReview(row,env));
    } catch (error) {
      check(false,502,error.gigachatHint || 'GigaChat не вернул разбор. Можно повторить запрос или проверить вручную.');
    }
    await save({...row,status:'draft',findings,model:row.example?'demo':'gigachat'},row);
    return {data:{id:row.id}};
  }
  const value = Number(input.value);
  check(Number.isInteger(value) && value>=1 && value<=5,400,'Выберите итоговую отметку от 1 до 5');
  check(input.confirm===true,400,'Подтвердите проверку комментариев и рамок');
  await save({...row,status:'published',value,findings:workFindings(input.findings)},row);
  return {data:{id:row.id}};
}
