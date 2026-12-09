import { gigachatReview } from './gigachat.js';
import { skillId } from './practice.js';
import {demoWorksheet,demoWorkEntries,linearWorksheet,linearWorkEntries} from './demo-work-bank.js';
export const workRoles = ['teacher', 'student'];
export const photoLimit = 350_000;
export const assessmentType = a => a?.work_type==='homework'?'homework':'control';
export const studentCanSubmit = a => Boolean(a&&(assessmentType(a)==='homework'||a.student_upload===true));
export function workType(work) {
  return ['homework','control'].includes(work.work_type) ? work.work_type : work.assessment_id ? 'control' : 'work';
}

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


export function workRecommendations(work,works,assignments=[]){
  if(work.status!=='published')return [];
  const topicKey=f=>(workText(f.skill,100)||'').toLocaleLowerCase('ru-RU');
  const history=works.filter(w=>w.status==='published'&&w.student_id===work.student_id&&w.class_id===work.class_id&&w.subject_id===work.subject_id)
    .sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||b.id-a.id).slice(0,5);
  if(!history.some(w=>w.id===work.id))history.splice(4,1,work);
  const topics=new Map();
  for(const finding of work.findings||[]){
    const key=topicKey(finding);if(finding.kind!=='error'||!key||topics.has(key))continue;
    const repeated=history.filter(w=>(w.findings||[]).some(f=>f.kind==='error'&&topicKey(f)===key)).length;
    const assigned=assignments.filter(a=>a.student===work.student_id&&a.sourceWork===work.id&&a.sourceTopic===key&&a.kind==='homework');
    const prior=assignments.filter(a=>a.student===work.student_id&&a.class_id===work.class_id&&a.subject_id===work.subject_id&&a.sourceTopic===key&&a.kind==='homework'&&a.sourceWork!==work.id&&Number.isFinite(a.score)).slice(-5);
    const failed=prior.filter(a=>!a.completed_at).length;
    const difficulty=repeated>=3||failed?'basic':'medium';
    const count=repeated>=3||failed>=2?10:repeated===2||failed?7:prior.length&&prior.every(a=>a.completed_at)?3:5;
    const reason='Ошибка в '+repeated+' из '+history.length+' последних проверенных работ. '+(prior.length?'Предыдущие тесты по теме: '+(prior.length-failed)+' из '+prior.length+' зачтено. ':'')+(difficulty==='basic'?'Повторить правило на простых примерах.':'Закрепить правило на примерах средней сложности.');
    topics.set(key,{topic:finding.skill,student:work.student_id,sourceWork:work.id,difficulty,count,reason,repeated,reviewed:history.length,assigned:assigned.length>0,completed:assigned.some(a=>a.completed_at)});
  }
  return [...topics.values()];
}

// The model's findings are advisory. A simple, disclosed classroom scale
// is used only when numbered tasks can be matched; a teacher can override it.
export function reviewGrade(work,findings){
  const taskIds=[...new Set([...String(work.task||'').matchAll(/(?:^|\n)\s*(?:№\s*)?(\d{1,2})[.)]\s*/g)].map(m=>String(Number(m[1]))))];
  const errors=findings.filter(f=>f.kind==='error');
  const uncertain=findings.filter(f=>f.kind==='manual');
  const errorIds=[...new Set(errors.map(f=>String(Number(String(f.task||'').trim().match(/^\d+$/)?.[0]||NaN))))];
  const total=taskIds.length;
  const rubric=String(work.criteria||'');
  if(!total||errorIds.some(id=>!taskIds.includes(id))||uncertain.length){
    return {value:null,reason:uncertain.length?'Есть неопределённые или нечитаемые фрагменты. Сначала проверьте их.':'Не удалось сопоставить все замечания с пронумерованными условиями. Оцените работу по своим критериям.',total:total||null,wrong:errorIds.length,uncertain:uncertain.length,basis:'manual'};
  }
  if(!errors.length)return {value:null,reason:'GigaChat не нашёл ошибок, но это не подтверждает правильность всех заданий. Проверьте ответы самостоятельно.',total,wrong:0,uncertain:0,basis:'manual'};
  const wrong=errorIds.length,correct=total-wrong;
  const custom=/5\s*[−–-]\s*число ошибок/i.test(rubric);
  const ratio=correct/total;
  const value=custom?Math.max(1,5-wrong):ratio===1?5:ratio>=.75?4:ratio>=.5?3:2;
  return {value,reason:(custom?'По критерию учителя: 5 минус число заданий с ошибками.':'Предварительная шкала: 100% — 5, от 75% — 4, от 50% — 3, ниже — 2.')+' GigaChat отметил ошибки в '+wrong+' из '+total+' заданий. Остальные считаются верными предварительно, после сверки учителем.',total,wrong,uncertain:0,basis:custom?'teacher-rule':'draft-scale'};
}

// New relays provide evidence for every task; old running relays return arrays.
export function reviewEvidence(result,work){
  if(Array.isArray(result))return {findings:workFindings(result),advice:null,checks:[]};
  const findings=workFindings(result?.findings);
  const checks=Array.isArray(result?.checks)?result.checks.slice(0,40).map(c=>({
    task:workText(c?.task,20),actual:workText(c?.actual,300),expected:workText(c?.expected,300),
    status:['correct','error','manual'].includes(c?.status)?c.status:'manual'
  })).filter(c=>c.task):[];
  // A pair of plainly numeric, unequal answers cannot support a correct mark.
  const numeric=/^[+-]?\d+(?:[.,]\d+)?$/;
  for(const c of checks)if(c.status==='correct'&&numeric.test(c.actual)&&numeric.test(c.expected)&&Number(c.actual.replace(',','.'))!==Number(c.expected.replace(',','.')))c.status='manual';
  // Missing or unreadable answers must be surfaced, not silently counted as correct.
  const numbers=[...new Set([...String(work.task||'').matchAll(/(?:^|\n)\s*(?:№\s*)?(\d{1,2})[.)]\s*/g)].map(m=>String(Number(m[1]))))];
  const matched=new Set(checks.map(c=>c.task));
  const complete=checks.length>0&&matched.size===checks.length&&(!numbers.length||numbers.length===checks.length&&numbers.every(n=>matched.has(n)))&&checks.every(c=>c.status!=='manual'&&c.actual&&c.expected);
  for(const c of checks.filter(c=>c.status!=='correct'))if(!findings.some(f=>f.task===c.task)&&findings.length<12) findings.push({task:c.task,kind:c.status==='error'?'error':'manual',skill:'Проверка ответа',skill_id:null,comment:c.actual&&c.expected?'Записано: '+c.actual+'. Ожидается: '+c.expected+'. Сверьте с фото.':'Не удалось надёжно прочитать ответ.',box:null});
  const proposed=Number(result?.suggested_value),wrong=checks.filter(c=>c.status==='error').length;
  const consistent=checks.every(c=>c.status!=='correct'||!findings.some(f=>f.task===c.task&&f.kind==='error'))&&findings.every(f=>f.kind!=='manual'&&(f.kind!=='error'||checks.some(c=>c.task===f.task&&c.status==='error')));
  const custom=workText(work.criteria,1600);
  const valid=complete&&consistent&&Number.isInteger(proposed)&&proposed>=1&&proposed<=5&&workText(result?.grade_reason,700);
  let advice=null;
  if(valid){
    const ratio=(checks.length-wrong)/checks.length, standard=ratio===1?5:ratio>=.75?4:ratio>=.5?3:2;
    const explicitRule=/5\s*[−–-]\s*число ошибок/i.test(custom);
    const value=explicitRule?Math.max(1,5-wrong):custom?proposed:standard;
    advice={value,reason:(explicitRule?'По критерию учителя: 5 минус число заданий с ошибками.':custom?'По критериям учителя: '+workText(result.grade_reason,700):'Шкала: 100% — 5, от 75% — 4, от 50% — 3, ниже — 2.')+' Проверено '+checks.length+' заданий, с ошибками '+wrong+'. Сверьте записанные ответы с фото.',total:checks.length,wrong,uncertain:0,basis:'gigachat-evidence'};
  }else{
    advice={value:null,reason:'Не все ответы надёжно сверены или выводы GigaChat противоречат друг другу. Требуется проверка учителем.',total:numbers.length||checks.length,wrong,uncertain:checks.filter(c=>c.status==='manual').length,basis:'manual'};
  }
  return {findings,advice,checks};
}

// A deliberately small arithmetic parser: only affine expressions in x.
// Never evaluate source strings as JavaScript. Unsupported syntax stays manual.
function affineExpression(source){
  const s=source.replace(/[−–—]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/,/g,'.').replace(/х/gi,'x').replace(/\s/g,'').toLowerCase();
  if(!s||s.length>150||!/^[0-9.x()+*/-]+$/.test(s))return null;
  const tokens=s.match(/\d+(?:\.\d+)?|\.\d+|[x()+*/-]/g)||[];
  if(tokens.join('')!==s||tokens.length>100)return null;
  let i=0;
  function atom(){const t=tokens[i++];if(t==='+'||t==='-'){const q=atom();return t==='-'?q.map(v=>-v):q;}if(t==='('){const q=expr();if(tokens[i++]!==')')throw Error();return q;}if(t==='x')return [1,0];if(t&&/^\d*\.?\d+$/.test(t))return [0,Number(t)];throw Error();}
  function term(){let a=atom();while(i<tokens.length){let op=tokens[i];if(op==='*'||op==='/')i++;else if(op==='x'||op==='(')op='*';else break;const b=atom();if(op==='/'){if(b[0]!==0||b[1]===0)throw Error();a=a.map(v=>v/b[1]);}else{if(a[0]!==0&&b[0]!==0)throw Error();a=[a[0]*b[1]+a[1]*b[0],a[1]*b[1]];}}return a;}
  function expr(){let a=term();while(tokens[i]==='+'||tokens[i]==='-'){const sign=tokens[i++]==='+'?1:-1;const b=term();a=[a[0]+sign*b[0],a[1]+sign*b[1]];}return a;}
  try{const a=expr();return i===tokens.length&&a.every(Number.isFinite)?a:null;}catch{return null;}
}
export function linearRoots(task){
  const rows=[...String(task||'').matchAll(/(?:^|\n)\s*(?:№\s*)?(\d{1,2})[.)]\s*([^\n]+)/g)];
  if(!rows.length||rows.length>12)return null;
  const roots=new Map();
  for(const [,id,raw] of rows){
    const equation=raw.replace(/^\s*(?:реши(?:те)?\s+уравнение\s*[:.]?\s*)/i,'').replace(/[.;]\s*$/,'').split('=');
    if(equation.length!==2||roots.has(String(Number(id))))return null;
    const a=affineExpression(equation[0]),b=affineExpression(equation[1]);
    if(!a||!b||Math.abs(a[0]-b[0])<1e-12)return null;
    const root=(b[1]-a[1])/(a[0]-b[0]);if(!Number.isFinite(root))return null;
    roots.set(String(Number(id)),root);
  }
  return roots;
}
function readRoot(text){
  const s=String(text||'').trim().replace(/[−–—]/g,'-').replace(/,/g,'.').replace(/х/gi,'x').replace(/^\s*(?:ответ\s*:\s*)?(?:x\s*=\s*)?/i,'').trim();
  if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*[+-]?\d+(?:\.\d+)?)?$/.test(s))return null;
  const a=s.split('/').map(Number),v=a.length===2?a[0]/a[1]:a[0];return Number.isFinite(v)?v:null;
}
function sameRoot(a,b){return a!==null&&b!==null&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));}
function rootLabel(n){return 'x = '+String(Number(n.toPrecision(12))).replace('.',',');}
function standardLinearGrade(work,wrong,total){
  const rubric=String(work.criteria||'');
  if(/5\s*[−–-]\s*число ошибок/i.test(rubric))return Math.max(1,5-wrong);
  // Recognize the explicit four-task 4/3/2/0–1-point rubric or the default scale.
  const standard=!rubric.trim()||total===4&&/4\s*(?:балл\S*\s*)?[—–−-]\s*(?:оценка\s*)?5\b/i.test(rubric)&&/3\s*(?:балл\S*\s*)?[—–−-]\s*(?:оценка\s*)?4\b/i.test(rubric)&&/2\s*(?:балл\S*\s*)?[—–−-]\s*(?:оценка\s*)?3\b/i.test(rubric)&&/0\s*[—–−-]\s*1\s*(?:балл\S*\s*)?[—–−-]\s*(?:оценка\s*)?2\b/i.test(rubric);
  if(!standard)return null;
  const ratio=(total-wrong)/total;return ratio===1?5:ratio>=.75?4:ratio>=.5?3:2;
}
export function independentLinearEvidence(first,reading,work,roots=linearRoots(work.task)){
  if(!roots)return first;
  const raw=Array.isArray(reading?.checks)?reading.checks:[];
  const checks=[],findings=[];
  for(const [task,root] of roots){
    const a=first.checks.filter(c=>c.task===task),b=raw.filter(c=>String(c?.task).trim()===task);
    const actual=a.length===1?a[0].actual:'',second=b.length===1?workText(b[0].actual,300):'';
    const ar=readRoot(actual),br=readRoot(second),expected=rootLabel(root);
    const previous=first.findings.filter(f=>f.task===task);
    const evidence={task,actual:second||actual,expected,status:'manual'};
    if(a.length!==1||b.length!==1||a[0].status==='manual'||b[0].status==='manual'||!sameRoot(ar,br)||previous.some(f=>f.kind==='manual')){
      evidence.actual='Первое чтение: '+(actual||'не прочитано')+'; второе: '+(second||'не прочитано');
      findings.push({task,kind:'manual',skill:'Сверка ответа',skill_id:null,comment:'Независимые чтения не подтверждают один ответ. '+evidence.actual+'. Вычисленный корень: '+expected+'. Сверьте фото вручную.',box:workBox(b[0]?.box)});
    }else if(!sameRoot(br,root)){
      evidence.status='error';findings.push({task,kind:'error',skill:'Линейные уравнения',skill_id:skillId('Линейные уравнения'),comment:'На фото: '+second+'. Вычисленный корень: '+expected+'. Проверьте знаки и преобразования уравнения.',box:workBox(b[0]?.box)||previous.find(f=>f.kind==='error')?.box||null});
    }else if(previous.some(f=>f.kind==='error')||a[0].status==='error'){
      // A correct root does not prove that the intermediate steps are correct.
      evidence.status='manual';findings.push({task,kind:'manual',skill:'Проверка преобразований',skill_id:null,comment:'Итоговый корень верен, но первый разбор отметил ошибку в решении. Сверьте промежуточные строки. '+previous.map(f=>f.comment).join(' '),box:previous.find(f=>f.box)?.box||null});
    }else evidence.status='correct';
    checks.push(evidence);
  }
  const wrong=checks.filter(c=>c.status==='error').length,uncertain=checks.filter(c=>c.status==='manual').length;
  const value=uncertain?null:standardLinearGrade(work,wrong,checks.length);
  const reason=uncertain?'Часть ответов требует ручной сверки. Автоматическая отметка не предлагается.':value===null?'Корни вычислены и ответы сверены. Нестандартные критерии оценки применяет учитель.':'Корни вычислены программой, два чтения фото сопоставлены. Ошибок в ответах: '+wrong+' из '+checks.length+'. Промежуточные преобразования и итоговую отметку подтверждает учитель.';
  return {checks,findings:workFindings(findings),advice:{value,reason,total:checks.length,wrong,uncertain,basis:value===null?'manual':'linear-independent'}};
}

export function classErrorTopics(works,assignments=[]) {
  const groups=new Map();
  for(const work of works.filter(w=>w.status==='published')){
    for(const f of (work.findings||[]).filter(f=>f.kind==='error')){
      const title=workText(f.skill,100)||'Тема не указана';
      const key=title.toLocaleLowerCase('ru-RU');
      if(!groups.has(key))groups.set(key,{title,count:0,fixed:0,students:new Set()});
      const g=groups.get(key);g.count++;g.students.add(work.student_id);
      const skill=f.skill_id===null?null:skillId(f.skill_id||f.skill);
      if(assignments.some(a=>a.sourceWork===work.id&&a.student===work.student_id&&a.completed_at&&((skill&&a.kind==='skill'&&a.target===skill)||(a.kind==='homework'&&a.sourceTopic===key))))g.fixed++;
    }
  }
  return [...groups.values()].map(g=>({title:g.title,count:g.count,fixed:g.fixed,studentIds:[...g.students]}))
    .sort((a,b)=>b.studentIds.length-a.studentIds.length||b.count-a.count);
}

export function workSummary(work) {
  const {photo,task_photo,findings,error,suggested_value,grade_advice,review_checks,versions,...summary} = work;
  summary.has_task_photo=Boolean(task_photo);
  summary.work_type=workType(work);
  return summary;
}

export function workPublic(work, scope) {
  if(scope.role==='student'){
    if(work.status!=='published')return {...workSummary(work),findings:[]};
    const {grade_advice,suggested_value,review_checks,versions,...published}=work;return published;
  }
  return work;
}

export function demoReview() {
  return [{task:'1',kind:'error',skill:'Минус перед скобками',skill_id:'minus',
    comment:'Перед скобками стоит минус, поэтому нужно поменять знаки у обоих слагаемых. Должно получиться −x + 3.',
    box:[.13,.36,.61,.16]}];
}

export async function workEndpoint({path,method,input,scope,user,works,students,assessments=[],practiceAssignments=[],saveAssessment,save,env,demo,aiEnabled=Boolean(env.GIGACHAT_AUTH_KEY?.trim()),catalogAssets={},check,reserveAI}) {
  check(workRoles.includes(scope.role),403,'Роль не открывает этот раздел');
  const mode = aiEnabled ? 'gigachat' : 'local';
  const visible = works.filter(row=>workAccess(row,scope,user));
  const shared = assessments.filter(row=>row.class_id===scope.class_id && (scope.role==='student'||row.subject_id===scope.subject_id));
  // The only new submission eligible for previously verified answers is the exact JPEG
  // paired with the original worksheet. Legacy records can still be displayed.
  const keyEntry=demoWorkEntries.find(e=>e.id==='work-01');
  const catalogEnabled=Boolean(demo&&(scope.role==='teacher'?scope.subject_name==='Алгебра':shared.some(a=>assessmentType(a)==='homework'&&a.task===demoWorksheet.task)));
  const catalogUrl=id=>'/assets/'+(linearWorkEntries.some(e=>e.id===id)?'linear-demo/':'demo-works/')+id+'.jpg';
  const linearMatches=(task,photo,criteria)=>task===linearWorksheet.task&&!photo&&(!criteria||criteria===linearWorksheet.criteria);
  const keyFor=work=>linearMatches(work.task,work.task_photo,work.criteria)?linearWorkEntries.find(e=>e.id===work.catalog_id):keyEntry&&work.catalog_id===keyEntry.id&&work.task===demoWorksheet.task&&!work.task_photo&&(!work.criteria||work.criteria===demoWorksheet.criteria)?keyEntry:null;
  const assessmentFor = work => shared.find(row=>row.id===work.assessment_id);
  const keyAvailable=work=>Boolean(demo&&keyFor(work));
  const expanded = work => {
    const a=assessmentFor(work), typed={...work,work_type:workType(work)};
    const full=a?{...typed,task:a.task,task_photo:a.task_photo,...(scope.role==='teacher'?{criteria:a.criteria}: {})}:typed;
    return scope.role==='teacher'?{...full,...(full.model==='gigachat'&&full.status!=='published'&&!full.grade_advice?{grade_advice:reviewGrade(full,full.findings||[]),suggested_value:reviewGrade(full,full.findings||[]).value}:{}),key_available:keyAvailable(full),recommendations:workRecommendations(full,visible,practiceAssignments)}:full;
  };
  const sharedViews = shared.map(a=>{
    const submissions=visible.filter(w=>w.assessment_id===a.id);
    const {criteria,...publicAssessment}=a;
    return {...(scope.role==='teacher'?a:publicAssessment),work_type:assessmentType(a),has_conditions:Boolean(a.task||a.task_photo),submitted_count:submissions.filter(w=>w.status!=='returned').length,submission_status:scope.role==='teacher'?submissions.map(w=>({student_id:w.student_id,status:w.status})):submissions[0]?.status||null,published_count:submissions.filter(w=>w.status==='published').length,
      returned_count:submissions.filter(w=>w.status==='returned').length,student_count:scope.role==='teacher'?students.length:1};
  }).reverse();
  if (method === 'GET') {
    const id = /^\/api\/works\/(\d+)$/.exec(path)?.[1];
    if (id) {
      const row = visible.find(item=>item.id===Number(id));
      check(row,404,'Работа не найдена');
      return {data:workPublic(expanded(row),scope)};
    }
    const names = new Map(students.map(item=>[item.id,item.name]));
    return {data:{mode,students,assessments:scope.role==='teacher'?sharedViews:sharedViews.filter(a=>studentCanSubmit(a)&&(!a.closed_at||a.submitted_count||a.submission_status==='returned')),works:visible.map(row=>({...workSummary(row),name:names.get(row.student_id)})).reverse()}};
  }

  if (path === '/api/works') {
    if(['close-assessment','reopen-assessment'].includes(input.action)){
      check(scope.role==='teacher',403,'Карточки закрывает учитель');
      const prev=shared.find(a=>a.id===Number(input.assessment_id));
      check(prev,404,'Карточка работы не найдена');
      check(typeof saveAssessment==='function',503,'Хранилище недоступно');
      const item={...prev,closed_at:input.action==='close-assessment'?(prev.closed_at||new Date().toISOString()):null};
      return {data:{assessment_id:await saveAssessment(item,prev)}};
    }
    if(input.action==='create-assessment'||input.action==='update-assessment'){
      check(scope.role==='teacher',403,'Карточки работ создаёт учитель');
      const prev=input.action==='update-assessment'?shared.find(a=>a.id===Number(input.assessment_id)):null;
      check(input.action!=='update-assessment'||prev,404,'Карточка работы не найдена');
      check(!prev||!prev.closed_at,409,'Сначала верните карточку в активные');
      check(!prev||!works.some(w=>w.assessment_id===prev.id&&w.status==='published'),409,'Условия нельзя менять после публикации результатов');
      check(!input.work_type||['homework','control'].includes(input.work_type),400,'Выберите тип работы');
      const work_type=prev?assessmentType(prev):input.work_type||'control';
      const title=prev?.title||workText(input.title,100),task=workText(input.task,1200),taskPhoto=input.task_photo?workPhoto(input.task_photo):prev?.task_photo||null;
      check(!input.task_photo||taskPhoto,400,'Не удалось прочитать фото условий');
      check(title&&(work_type==='homework'||task||taskPhoto),400,'Укажите название и условия контрольной');
      check(typeof saveAssessment==='function',503,'Хранилище контрольных недоступно');
      const student_upload=work_type==='homework'||(Object.hasOwn(input,'student_upload')?input.student_upload===true:prev?.student_upload===true);
      const id=await saveAssessment({...prev,class_id:scope.class_id,subject_id:scope.subject_id,work_type,student_upload,title,task,criteria:workText(input.criteria,1600),task_photo:taskPhoto,created_at:prev?.created_at||new Date().toISOString()},prev);
      return {status:prev?200:201,data:{assessment_id:id}};
    }
    check(!input.work_type||['homework','control'].includes(input.work_type),400,'Выберите тип работы');
    const assessmentId=input.assessment_id?Number(input.assessment_id):null;
    const assessment=assessmentId?shared.find(a=>a.id===assessmentId):null;
    check(!assessment||!assessment.closed_at,409,'Карточка закрыта. Новые решения не принимаются.');
    check(!input.assessment_id||assessment,404,'Контрольная не найдена в вашем классе или предмете');
    check(scope.role==='teacher'||studentCanSubmit(assessment),403,'Выберите работу, доступную для самостоятельной сдачи');
    check(!assessment||!input.work_type||input.work_type===assessmentType(assessment),400,'Тип работы не совпадает с карточкой');
    const work_type=assessment?assessmentType(assessment):input.work_type||'control';
    check(!input.example&&!input.catalog_id,400,'Прикрепите файл решения через форму загрузки');
    const student = scope.role === 'teacher' ? Number(input.student_id) : user;
    const subject = assessment?.subject_id || (scope.role === 'teacher' ? scope.subject_id : Number(input.subject_id));
    const rawPhoto=workPhoto(input.photo);
    const legacyEntry=catalogEnabled&&rawPhoto&&keyEntry&&
      (assessment?assessment.task===demoWorksheet.task&&!assessment.task_photo&&(!assessment.criteria||assessment.criteria===demoWorksheet.criteria):workText(input.task,1200)===demoWorksheet.task&&!input.task_photo)&&
      catalogAssets[catalogUrl(keyEntry.id)]?.body===rawPhoto ? keyEntry:null;
    const linearEntry=demo&&rawPhoto&&linearMatches(assessment?.task||workText(input.task,1200),assessment?assessment.task_photo:input.task_photo,assessment?assessment.criteria:workText(input.criteria,1600))&&linearWorkEntries.find(e=>catalogAssets[catalogUrl(e.id)]?.body===rawPhoto);
    const entry=legacyEntry||linearEntry||null;
    const title = assessment?.title || workText(input.title,100);
    const task = assessment?assessment.task:workText(input.task,1200);
    const photo = entry?null:rawPhoto;
    const taskPhoto = assessment?assessment.task_photo:workPhoto(input.task_photo);
    check(assessment || !input.task_photo || taskPhoto,400,'Фото условий не удалось прочитать. Загрузите JPG, PNG или WebP через форму.');
    check(students.some(item=>item.id===student),400,'Выберите ученика своего класса');
    check(subject,400,'Выберите предмет');
    check(title && (work_type==='homework'||task||taskPhoto),400,'Укажите название работы и введите условия текстом или приложите фото');
    check(entry || photo,400,'Прикрепите читаемое фото страницы');
    const previous=assessment?works.find(w=>w.assessment_id===assessment.id&&w.student_id===student):null;
    check(!previous||previous.status==='returned',409,'Работа этого ученика уже загружена. Откройте её в списке.');
    const row = {student_id:student,subject_id:subject,class_id:scope.class_id,title,task:assessment?'':task,photo,task_photo:assessment?null:taskPhoto,assessment_id:assessment?.id||null,
      work_type,source_role:scope.role,example:false,catalog_id:entry?.id||null,status:'submitted',findings:[],model:null,value:null,created_at:new Date().toISOString()};
    if (entry) Object.assign(row,{status:'draft',findings:structuredClone(entry.findings),model:'catalog',suggested_value:entry.value});
    if(previous){row.id=previous.id;row.versions=[...(previous.versions||[]),{photo:previous.photo,catalog_id:previous.catalog_id,created_at:previous.created_at,return_reason:previous.return_reason}];}
    return {status:201,data:{id:await save(row,previous||undefined),status:row.status}};
  }

  const match = /^\/api\/works\/(\d+)\/(analyze|publish|return)$/.exec(path);
  check(match && scope.role==='teacher',403,'Проверку выполняет учитель предмета');
  const row = visible.find(item=>item.id===Number(match[1]));
  check(row,404,'Работа не найдена');
  check(row.status!=='published',409,'Работа уже опубликована');
  if(match[2]==='return'){
    check(row.assessment_id&&['submitted','draft'].includes(row.status),409,'Возврат возможен для непроверенной общей работы');
    const reason=workText(input.reason,400);check(reason,400,'Укажите, что нужно исправить');
    await save({...row,status:'returned',return_reason:reason,returned_at:new Date().toISOString()},row);return {data:{id:row.id}};
  }
  check(row.status!=='returned',409,'Ожидается исправленная работа ученика');
  const linked=assessmentFor(row);
  check(!linked||linked.task||linked.task_photo,400,'Сначала добавьте условия в карточку общей работы');
  if (match[2]==='analyze') {
    const full=expanded(row);
    const entry=keyAvailable(full)&&input.mode!=='gigachat'?keyFor(full):null;
    if(entry){
      await save({...row,status:'draft',findings:structuredClone(entry.findings),model:'catalog',suggested_value:entry.value,grade_advice:null,review_checks:[]},row);
      return {data:{id:row.id}};
    }
    // The seeded fictional worksheets retain an asset reference rather than storing JPEG bytes in D1.
    const referenced=demo&&[...demoWorkEntries,...linearWorkEntries].some(e=>e.id===row.catalog_id)?catalogAssets[catalogUrl(row.catalog_id)]:null;
    const image=full.photo||(referenced?.mime==='image/jpeg'&&referenced.base64?referenced.body:null);
    check(!row.example&&mode==='gigachat'&&image,503,'GigaChat недоступен. Проверьте соединение или разберите работу вручную.');
    check(input.confirmPrivacy===true,400,'Подтвердите, что фото и условие не содержат личных данных перед отправкой в GigaChat');
    if (reserveAI) await reserveAI();
    let findings,analysis;
    try {
      // Ask the model to solve each task independently, transcribe and compare
      // the student's actual answer, including signs, before reporting findings.
      const audit='Проверь ВСЕ номера по порядку, не только первые строки. Для каждого номера сначала самостоятельно реши данное условие, затем внимательно прочитай фактический итог ученика на фото и сравни. Особое внимание знакам + и −, свободным членам, коэффициентам и промежуточным равенствам. Не считай ответ верным только потому, что ход решения похож. Если невозможно прочитать ответ, верни manual с номером. В список findings включай только реальные несоответствия и нечитаемые фрагменты.';
      const criteria=(extra)=>[workText(full.criteria,Math.max(0,1599-extra.length)),extra].filter(Boolean).join('\n');
      analysis=reviewEvidence(await gigachatReview({...full,photo:image,criteria:criteria(audit),reviewVersion:2},env),full);findings=analysis.findings;
      const roots=linearRoots(full.task);
      if(roots){
        // Independent transcription gets only the solution image, no answer key.
        let reading=null;
        try{
          if(reserveAI)await reserveAI();
          reading=await gigachatReview({photo:image,task:'',criteria:'',reviewVersion:3},env);
        }catch(error){/* No second reading: withhold grade, keep manual evidence. */}
        analysis=independentLinearEvidence(analysis,reading,full,roots);findings=analysis.findings;
      }else if(!findings.length&&!analysis.advice?.value){
        // A successful yet empty vision result can be a false negative.
        // Spend a separately metered request and never fabricate a finding.
        try{
          if(reserveAI)await reserveAI();
          const retry='Повторная независимая сверка с нуля. Сопоставь КАЖДЫЙ ответ на фото с самостоятельно вычисленным ответом по условию. Перечитай все символы в конце строк, в том числе знак перед константой. Отметь конкретные расхождения, укажи что написано и что должно быть; не заявляй ошибку без видимого доказательства. Если хотя бы один ответ невозможно разобрать, добавь manual. Если всё верно, верни пустой findings.';
          analysis=reviewEvidence(await gigachatReview({...full,photo:image,criteria:criteria(retry),reviewVersion:2},env),full);findings=analysis.findings;
        }catch(error){/* Keep the first honest result; UI explicitly warns about missed errors. */}
      }
    } catch (error) {
      check(false,502,error.gigachatHint || 'GigaChat не вернул разбор. Можно повторить запрос или проверить вручную.');
    }
    const grade_advice=analysis.advice||reviewGrade(full,findings);
    await save({...row,status:'draft',findings,model:'gigachat',suggested_value:grade_advice.value,grade_advice,review_checks:analysis.checks},row);
    return {data:{id:row.id}};
  }
  const value = Number(input.value);
  check(Number.isInteger(value) && value>=1 && value<=5,400,'Выберите итоговую отметку от 1 до 5');
  check(input.confirm===true,400,'Подтвердите проверку комментариев и рамок');
  await save({...row,status:'published',value,findings:workFindings(input.findings)},row);
  return {data:{id:row.id}};
}
