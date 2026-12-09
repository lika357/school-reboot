import {skillId} from './practice.js';
// Scope-aware academic observations; no inference of personal traits.
export function learnerProgress(data, person, scope, pupilId, check) {
  const id=Number(pupilId||person.id);
  check(scope.role==='teacher'||scope.role==='student',403,'Недоступно для этой роли');
  check(scope.role==='teacher'||id===person.id,403,'Можно открыть только свой профиль');
  check(data.assignments.some(a=>a.role==='student'&&a.account_id===id&&a.class_id===scope.class_id),404,'Ученик не найден в выбранном классе');
  const pupil=data.accounts.find(a=>a.id===id);
  check(pupil,404,'Ученик не найден');
  const allowed=row=>row.class_id===scope.class_id&&(scope.role==='student'||row.subject_id===scope.subject_id);
  const grades=(data.grades||[]).filter(g=>g.student_id===id&&allowed(g)).map(({id,subject_id,value,title,date})=>({id,subject_id,value,title,date})).sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.id-b.id);
  const works=(data.works||[]).filter(w=>w.student_id===id&&allowed(w)&&w.status==='published');
  const assignments=(data.practice?.assigned||[]).filter(a=>a.student===id&&allowed(a));
  const attempts=[...(data.demoSkillHistory||[]),...(data.practice?.attempts||[])].filter(a=>a.student===id&&allowed(a));
  const tests=(data.practice?.homeworks||[]).filter(h=>h.status==='published'&&allowed(h)&&assignments.some(a=>a.kind==='homework'&&a.target===h.id));
  const results=data.practice?.profiles?.[id]?.homeworkResults||{};
  const errors=new Map();
  for(const w of works)for(const f of (w.findings||[]))if(f.kind==='error'){
    const title=String(f.skill||'Учебная ошибка'); const key=title.toLocaleLowerCase('ru-RU');
    const row=errors.get(key)||{title,count:0,corrected:0};row.count++;
    if(assignments.some(a=>a.sourceWork===w.id&&a.completed_at&&(a.sourceTopic===key||(a.kind==='skill'&&a.target===f.skill_id))))row.corrected++;
    errors.set(key,row);
  }
  const algebra=data.subjects.find(s=>s.name==='Алгебра')?.id;
  const skills=(scope.role==='teacher'&&scope.subject_id!==algebra?[]:[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Подобные слагаемые'],['linear','Линейные уравнения']]).map(([key,title])=>{
    const evidence=[];
    for(const a of attempts.filter(a=>a.subject_id===algebra&&a.skill===key))if(Number.isFinite(a.score))evidence.push({correct:a.score,total:5});
    // Only completed corrective missions count; an incomplete assignment is not evidence of failure.
    for(const a of assignments.filter(a=>a.subject_id===algebra&&a.kind==='skill'&&a.target===key&&a.completed_at))evidence.push({correct:1,total:1});
    for(const h of tests){const related=h.subject_id===algebra&&(h.skill_id===key||assignments.some(a=>a.kind==='homework'&&a.target===h.id&&a.sourceTopic&&skillId(a.sourceTopic)===key));const result=results[h.id];if(related&&result&&Number.isFinite(result.score))evidence.push({correct:result.score,total:h.questions.length});}
    const total=evidence.reduce((n,x)=>n+x.total,0),correct=evidence.reduce((n,x)=>n+x.correct,0);
    return {id:key,title,total,correct,percent:total>=3?Math.round(correct/total*100):null};
  });
  return {id,name:pupil.name,demo:Boolean(pupil.demo),className:scope.class_name,subjectName:scope.subject_name||'Все предметы',grades,skills,trainingHistory:attempts.filter(a=>Number.isFinite(a.score)).map(a=>({skill:a.skill,score:a.score,total:5,date:a.updated_at,demo:Boolean(a.demo_history)})).sort((a,b)=>String(b.date).localeCompare(String(a.date))),errors:[...errors.values()].sort((a,b)=>(b.count-b.corrected)-(a.count-a.corrected)),tests:tests.map(h=>({id:h.id,title:h.title,completed:assignments.some(a=>a.target===h.id&&a.completed_at),score:results[h.id]?.score??null,total:h.questions.length})),pending:assignments.filter(a=>!a.completed_at).length,subjects:data.subjects.map(({id,name})=>({id,name}))};
}
