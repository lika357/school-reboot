import {editorialCases} from './cases-bank.js';

export const skillBanks = [
  {id:'minus',title:'Минус перед скобками',aliases:['раскрытие скобок','минус перед скобками','знаки при раскрытии скобок'],hint:'Поменяй знак каждого слагаемого внутри скобок.',questions:[
    ['−(2x − 3)', ['−2x − 3','−2x + 3','2x + 3'],1,['Не изменён знак числа','','Не изменён знак при x']],
    ['−(x + 5)', ['−x − 5','−x + 5','x − 5'],0],
    ['−(4 − x)', ['4 + x','−4 − x','−4 + x'],2],
    ['−(3x + 2)', ['−3x + 2','−3x − 2','3x − 2'],1],
    ['−(7 − 2x)', ['−7 + 2x','−7 − 2x','7 + 2x'],0],
  ]},
  {id:'transfer',title:'Знаки при переносе',aliases:['перенос слагаемых','знаки при переносе','перенос через знак равенства'],hint:'Прибавь или вычти одно и то же выражение из обеих частей равенства.',questions:[
    ['x + 7 = 12. Вырази x.', ['12 + 7','12 − 7','7 − 12'],1,['Прибавили вместо вычитания','','Перепутали порядок']],
    ['x − 4 = 9', ['x = 13','x = 5','x = −13'],0],
    ['2x + 3 = 11', ['2x = 14','2x = 8','2x = −8'],1],
    ['x + 8 = 3', ['x = 5','x = 11','x = −5'],2],
    ['5 − x = 2', ['x = −3','x = 7','x = 3'],2],
  ]},
  {id:'like',title:'Приведение подобных слагаемых',aliases:['подобные слагаемые','приведение подобных','приведение подобных слагаемых'],hint:'Складывай коэффициенты одинаковых буквенных частей; числа складывай отдельно.',questions:[
    ['3x + 2x', ['5x','5x²','6x'],0,['','Сложение спутано с умножением','Коэффициенты перемножены']],
    ['7a − 4a', ['11a','3a','3'],1],
    ['2x + 5 − x', ['x + 5','6x','3x + 5'],0],
    ['4y − 6y + 3', ['2y + 3','−2y + 3','y'],1],
    ['3x + 4y − x', ['6xy','2x + 4y','7y'],1],
  ]},
  {id:'linear',title:'Решение линейного уравнения',aliases:['линейное уравнение','решение линейного уравнения','решение уравнений'],hint:'Сначала выдели слагаемое с неизвестным, затем раздели обе части на коэффициент.',questions:[
    ['3x + 6 = 15', ['x = 7','x = 3','x = 9'],1,['Смена знака неверна','','Не разделили на коэффициент']],
    ['2x − 4 = 10', ['x = 3','x = 7','x = 14'],1],
    ['4x = −12', ['x = −3','x = 3','x = −48'],0],
    ['5x + 2 = 2', ['x = 4','x = 1','x = 0'],2],
    ['2(x + 1) = 8', ['x = 5','x = 4','x = 3'],2],
  ]},
];
// Four short, independently checked laboratory missions. A mission rewards mastery once.
const laboratoryBank={
 minus:{question:'−(5x − 4) = ?',options:['−5x − 4','−5x + 4','5x + 4'],correct:1},
 transfer:{question:'x − 6 = 11. Найди x.',options:['x = 17','x = 5','x = −17'],correct:0},
 like:{question:'8a − 3a + 2 = ?',options:['5a² + 2','3a + 2','5a + 2'],correct:2},
 linear:{question:'4x + 8 = 24. Найди x.',options:['x = 8','x = 4','x = 16'],correct:1},
};
export const labReward=15;
export const practiceBank=skillBanks[0].questions;
export const schoolItems = [
  {id:'board',name:'Починить доску в кабинете 214',cost:20,kind:'room'},
  {id:'books',name:'Вернуть книги в библиотеку',cost:10,kind:'room'},
  {id:'desk',name:'Поставить новую парту',cost:10,kind:'room'},
  {id:'reading',name:'Открыть уголок чтения',cost:15,kind:'room'},
  {id:'study',name:'Восстановить учебную зону',cost:15,kind:'room'},
  {id:'window',name:'Заменить разбитое окно',cost:10,kind:'room'},
  {id:'cabinet',name:'Отремонтировать шкаф',cost:10,kind:'room'},
  {id:'media-desk',name:'Восстановить компьютерные столы',cost:15,kind:'room'},
  {id:'pc1',name:'Установить компьютер № 1',cost:15,kind:'room'},
  {id:'pc2',name:'Установить компьютер № 2',cost:15,kind:'room'},
  {id:'pc3',name:'Установить компьютер № 3',cost:15,kind:'room'},
  {id:'glasses',name:'Образ исследователя',cost:10,kind:'wardrobe'},
  {id:'hat',name:'Новогодняя шуба',cost:5,kind:'wardrobe'},
  {id:'scarf',name:'Классический образ · уютный свитер',cost:5,kind:'wardrobe',pet:'ginger'},
  {id:'bag',name:'Лабораторный костюм',cost:10,kind:'wardrobe',pet:'ginger'},
  {id:'sport',name:'Спортивный костюм',cost:10,kind:'wardrobe',pet:'gray'},
];
export function skillId(value) {
  const clean=String(value||'').trim().toLowerCase().replace(/ё/g,'е');
  return skillBanks.find(bank=>bank.id===clean||bank.title.toLowerCase()===clean||bank.aliases.includes(clean))?.id||null;
}
export const classroomRepairs=['board','desk','window','cabinet','study'];
export const mediaRepairs=['books','media-desk','pc1','pc2','pc3','reading'];
const pNow=()=>new Date().toISOString();
const pText=(value,max=200)=>typeof value==='string'?value.trim().slice(0,max):'';
const pId=()=>crypto.randomUUID();
const pBank=id=>skillBanks.find(bank=>bank.id===id);
const pRowSkill=row=>row.skill||'minus';
const pPassed=row=>row?.status==='approved'||row?.status==='pending';
const pPublicQuestion=([question,options])=>({question,options});
const pQuestion=bank=>bank.questions[0];
const pNormalize=(doc)=>{
  doc.attempts||=[];doc.assigned||=[];doc.pulse||=[];doc.profiles||={};doc.homeworks||=[];doc.customCases||=[];doc.proposals||=[];
  for(const row of doc.attempts){row.skill||='minus';if(row.status==='pending')row.status='approved';}
  for(const row of doc.assigned){
    row.kind||='skill';row.target||=row.skill||'minus';
    row.id||='legacy-assignment-'+doc.assigned.indexOf(row);
    if(row.created_at===undefined) {
      row.created_at='';const past=doc.attempts.find(a=>a.student===row.student&&a.class_id===row.class_id&&a.subject_id===row.subject_id&&pRowSkill(a)===row.target&&pPassed(a));
      if(past)row.completed_at=past.updated_at||'Ранее';
    }
  }
  for(const poll of doc.pulse){if(poll.skill===undefined)poll.skill='minus';poll.question||=pQuestion(pBank(poll.skill)||skillBanks[0]);poll.id||='legacy-poll-'+doc.pulse.indexOf(poll);poll.answers||={};}
  return doc;
};
function pAssign(doc,{student,class_id,subject_id,kind='skill',target,sourceWork=null}) {
  const previous=doc.assigned.find(row=>row.student===student&&row.class_id===class_id&&row.subject_id===subject_id&&row.kind===kind&&row.target===target&&((sourceWork!==null&&row.sourceWork===sourceWork)||(sourceWork===null&&(kind==='homework'||!row.completed_at))));
  if(previous)return previous;
  const completedCase=kind==='case'&&doc.profiles[student]?.caseResults?.[target]?.rewarded;
  const row={id:pId(),student,class_id,subject_id,kind,target,sourceWork,created_at:pNow(),completed_at:completedCase?pNow():null};
  doc.assigned.push(row);return row;
}
// Вызов только внутри успешной публикации работы, в одной транзакции с оценкой.
export function assignWorkSkills(doc,work,subjectName) {
  if(subjectName!=='Алгебра')return;
  pNormalize(doc);
  const skills=new Set(work.findings.filter(row=>row.kind==='error').map(row=>row.skill_id===null?null:skillId(row.skill_id||row.skill)).filter(Boolean));
  for(const target of skills){
    const row=pAssign(doc,{student:work.student_id,class_id:work.class_id,subject_id:work.subject_id,target,sourceWork:work.id});
    row.sourceTitle=pText(work.title,120)||'Проверенная работа';
    row.sourceTask=pText(work.findings.find(f=>f.kind==='error'&&skillId(f.skill_id||f.skill)===target)?.task,40);
  }
}
function pValidateHomework(input,check) {
  const title=pText(input.title,120),items=input.questions;
  check(title&&Array.isArray(items)&&items.length>=1&&items.length<=10,400,'Нужно название и от 1 до 10 заданий');
  const questions=items.map(item=>{
    const question=pText(item?.question,500),options=Array.isArray(item?.options)?item.options.map(text=>pText(text,240)):[];
    const correct=Number(item?.correct);
    check(question&&options.length===3&&options.every(Boolean)&&new Set(options).size===3&&Number.isInteger(correct)&&correct>=0&&correct<3,400,'У каждого задания нужны три разных варианта и верный ответ');
    return {question,options,correct,explanation:pText(item.explanation,400)};
  });
  const tagged=Object.hasOwn(input,'skill_id')?skillId(input.skill_id):undefined;
  check(!input.skill_id||tagged,400,'Выберите известный навык');
  return {title,questions,...(tagged!==undefined?{skill_id:tagged}:{})};
}
export function publishHomeworkAcrossClasses(doc,input,sourceScope,targets,check){
  pNormalize(doc);
  check(input.confirm===true&&input.student==='all',400,'Подтвердите проверку и выберите весь класс');
  const content=pValidateHomework(input,check);
  const origin=doc.homeworks.find(h=>h.id===input.id&&h.class_id===sourceScope.class_id&&h.subject_id===sourceScope.subject_id&&['draft','published','merged'].includes(h.status));
  check(origin,404,'Черновик не найден');
  check(!origin.recommendedStudent&&!origin.sourceWork,400,'Персональный тест нельзя отправлять нескольким классам');
  const same=h=>h.title===content.title&&JSON.stringify(h.questions)===JSON.stringify(content.questions)&&(h.skill_id||null)===(content.skill_id||null)&&!h.sourceWork&&!h.recommendedStudent;
  check(origin.status==='draft'||same(origin)||origin.status==='merged'&&doc.homeworks.some(h=>h.id===origin.merged_into&&same(h)),409,'Опубликованный тест нельзя изменить');
  let created=0,existing=0;
  for(const {scope,students} of targets){
    check(students.length,400,'В одном из классов нет учеников');
    const group=h=>h.class_id===scope.class_id&&h.subject_id===scope.subject_id;
    let h=doc.homeworks.find(h=>group(h)&&h.status==='published'&&same(h));
    if(!h){
      if(group(origin)){h=origin;}else{check(doc.homeworks.filter(group).length<100,400,'Хранилище наборов заполнено');h={id:pId(),class_id:scope.class_id,subject_id:scope.subject_id,created_at:pNow()};doc.homeworks.push(h);}
      Object.assign(h,content,{status:'published',published_at:pNow()});
    }else if(group(origin)&&origin!==h&&origin.status==='draft'){origin.status='merged';origin.merged_into=h.id;}
    for(const student of students){const size=doc.assigned.length;pAssign(doc,{student:student.id,class_id:scope.class_id,subject_id:scope.subject_id,kind:'homework',target:h.id});if(doc.assigned.length>size)created++;else existing++;}
  }
  return {created,existing};
}
export function practiceEndpoint({input,scope,user,students,doc,check,available,subjectName,demoStudent=null,works=[]}) {
  check(['student','teacher'].includes(scope.role),403,'Практика доступна ученику и учителю');
  pNormalize(doc);
  let savedHomeworkId;
  const teacher=scope.role==='teacher';
  const subject=teacher?scope.subject_id:available;
  const allowed=row=>row.class_id===scope.class_id&&row.subject_id===subject;
  const own=row=>row.class_id===scope.class_id&&row.student===user;
  const matches=(row,id)=>allowed(row)&&row.student===id;
  const newProfile=()=>({balance:demoStudent==='polina'?1000:0,items:[],equipped:null,pet:'gray',history:[]});
  const profile=teacher?null:doc.profiles[user]||newProfile();
  const normalizeGingerLook=()=>{if(profile?.pet==='ginger'&&['glasses','bag'].includes(profile.equipped))profile.equipped=null;};
  normalizeGingerLook();
  const catalog=skillBanks.map(({id,title,hint,questions})=>({id,title,hint,questions:questions.map(pPublicQuestion)}));
  const visibleCustom=()=>doc.customCases.filter(row=>teacher?allowed(row):row.class_id===scope.class_id&&row.status==='published'&&doc.assigned.some(a=>own(a)&&a.kind==='case'&&a.target===row.id));
  const allCases=()=>[...editorialCases,...visibleCustom().filter(row=>row.status==='published').map(row=>({id:row.id,title:row.title,name:row.title,category:'history',prompt:row.title+': проверь факты в тексте.',lines:row.lines.map(x=>x.text),targets:row.lines.map(x=>x.target),key:row.lines.flatMap((x,i)=>x.wrong?[i]:[]),notes:row.lines.filter(x=>x.wrong).map(x=>x.explanation),sources:row.sources,details:row.lines.filter(x=>x.wrong).map(x=>({text:x.text,explanation:x.explanation}))}))];
  const caseCatalog=()=>allCases().map(({id,title,prompt,category})=>({id,title,prompt,category}));
  // Each published finding/real homework error has an independent, stable mission ID.
  // Correct answers stay server-side; never generate infinite rewards by repeating a mistake.
  const laboratoryTasks=()=>{
    const tasks=[];
    for(const a of myRows.filter(r=>r.kind==='skill'&&r.subject_id===subject&&pBank(r.target))){
      if(a.completed_at&&!profile.labResults?.['a-'+a.id]?.rewarded)continue;
      const bank=pBank(a.target),base=laboratoryBank[bank.id];
      tasks.push({id:'a-'+a.id,skill:bank.id,title:bank.title,...base,source:a.sourceWork!=null?(a.sourceTitle||'Проверенная работа')+(a.sourceTask?' · задание '+a.sourceTask:''):'Назначение учителя',assigned:true,assignmentId:a.id,hint:bank.hint,mistakes:1});
    }
    for(const h of doc.homeworks.filter(h=>h.status==='published'&&myRows.some(a=>a.kind==='homework'&&a.target===h.id))){
      const result=profile.homeworkResults?.[h.id];
      if(!result)continue;
      h.questions.forEach((q,i)=>{
        const id='h-'+h.id+'-'+i;
        if(!result.notes?.[i]||result.notes[i].correct&&!profile.labResults?.[id])return;
        tasks.push({id,title:'ДЗ: '+h.title+' · № '+(i+1),question:q.question,options:q.options,correct:q.correct,hint:q.explanation||'Внимательно перечитай условие и проверь вычисления.',source:'Домашнее задание · ошибка '+(i+1),mistakes:1,assigned:true});
      });
    }
    for(const bank of skillBanks){
      const attempt=doc.attempts.find(r=>matches(r,user)&&pRowSkill(r)===bank.id);
      if(!Array.isArray(attempt?.answers))continue;
      bank.questions.forEach(([question,options,correct],i)=>{
        const id='t-'+bank.id+'-'+i;
        if(attempt.answers[i]===correct&&!profile.labResults?.[id])return;
        tasks.push({id,skill:bank.id,title:bank.title,question,options,correct,hint:bank.hint,source:'Тренировка · задание '+(i+1),mistakes:1});
      });
    }
    if(subject&&!tasks.length)for(const bank of skillBanks)tasks.push({id:bank.id,skill:bank.id,title:bank.title,...laboratoryBank[bank.id],source:'Пробная тренировка · не ошибка из журнала',hint:bank.hint,demo:true,mistakes:0});
    return tasks;
  };
  const laboratoryQuests=()=>laboratoryTasks().map(({correct,hint,assignmentId,...q})=>{
    const result=profile.labResults?.[q.id]||null;
    return {...q,reward:labReward,done:Boolean(result?.rewarded),last:result?.last||null};
  }).sort((a,b)=>Number(a.done)-Number(b.done)||Number(Boolean(b.assigned))-Number(Boolean(a.assigned)));
  const laboratoryCases=()=>[...allCases()].sort((a,b)=>{const rank=x=>['peter','minute','tutor'].includes(x.id)?['peter','minute','tutor'].indexOf(x.id):3;return rank(a)-rank(b);}).map(entry=>{
    const id=entry.id,result=profile.caseResults?.[id],step=profile.tutorProgress?.[id]||0;
    const part=entry.steps?.[Math.min(step,entry.steps.length-1)];
    return {id,title:({peter:'Найди ошибки ИИ',minute:'Проверка за минуту',tutor:'Тьютор с котиком'})[id]||entry.title,source:entry.name,category:entry.category,question:part?.prompt||entry.prompt,options:part?.lines||entry.lines,hint:part?.hint||entry.hint||null,sources:entry.sources||[],count:entry.key.length,step:entry.steps?Math.min(step+1,entry.steps.length):null,total:entry.steps?.length||null,reward:10,done:Boolean(result?.rewarded),last:result?{correct:result.passed||result.stepCorrect,feedback:(result.notes||[]).join(' ')}:null};
  });

  const myRows=doc.assigned.filter(own);
  const ownHomework=()=>doc.homeworks.filter(h=>h.class_id===scope.class_id&&h.status==='published'&&myRows.some(a=>a.kind==='homework'&&a.target===h.id));
  const laboratoryHomeworks=()=>ownHomework().map(h=>{
    const result=profile.homeworkResults?.[h.id],draft=profile.homeworkDrafts?.[h.id]||[],index=Math.min(draft.length,h.questions.length-1),q=h.questions[index];
    return {id:'hw-'+h.id,homeworkId:h.id,category:'homework',title:h.title,source:'Домашнее задание · назначено учителем',question:q.question,options:q.options,step:index+1,total:h.questions.length,reward:30,done:Boolean(result?.passed),last:result?{correct:result.passed,feedback:result.score+' из '+result.total+' верно. '+(result.passed?'Задание зачтено.':'Можно повторить или исправить ошибки.')}:null};
  });
  const finishHomework=(row,answers)=>{
    check(Array.isArray(answers)&&answers.length===row.questions.length&&answers.every(n=>Number.isInteger(n)&&n>=0&&n<3),400,'Ответьте на все вопросы');
    const score=answers.filter((n,i)=>n===row.questions[i].correct).length;
    const results=profile.homeworkResults||={},rewarded=Boolean(results[row.id]?.rewarded),passed=score>=Math.ceil(row.questions.length*.8);
    if(passed&&!rewarded)movePoints(30,'ДЗ: '+row.title);
    results[row.id]={score,total:row.questions.length,passed:rewarded||passed,rewarded:rewarded||passed,notes:row.questions.map((q,i)=>({correct:answers[i]===q.correct,answer:q.options[q.correct],explanation:q.explanation}))};
    if(profile.homeworkDrafts)delete profile.homeworkDrafts[row.id];
    for(const assignment of myRows)if(assignment.kind==='homework'&&assignment.target===row.id)assignment.score=score;
    if(passed)completed('homework',row.id);
  };
  const completed=(kind,target)=>{for(const row of myRows)if(row.kind===kind&&row.target===target&&(!['skill'].includes(kind)||row.subject_id===available))row.completed_at||=pNow();};
  const movePoints=(amount,label)=>{profile.balance+=amount;const history=profile.history||=[];history.unshift({amount,label,at:pNow()});history.splice(100);};
  const allIds=(selection)=>{
    const ids=selection==='all'?students.map(row=>row.id):Array.isArray(selection)?selection.map(Number):[Number(selection)];
    check(ids.length&&ids.every(id=>students.some(row=>row.id===id)),400,'Выберите ученика своего класса');
    return [...new Set(ids)];
  };
  const pollView=poll=>({id:poll.id,skill:poll.skill,active:poll.active,question:pPublicQuestion(poll.question),answered:Object.hasOwn(poll.answers,user)});
  const view=()=>{
    if(teacher)return {subject:subjectName,students,skills:catalog.map(({id,title})=>({id,title})),cases:caseCatalog(),attempts:doc.attempts.filter(allowed),assigned:doc.assigned.filter(allowed),pulse:doc.pulse.filter(allowed),homeworks:doc.homeworks.filter(allowed),customCases:visibleCustom(),proposals:doc.proposals.filter(row=>row.class_id===scope.class_id)};
    const activePolls=doc.pulse.filter(row=>row.class_id===scope.class_id&&row.active&&(!Object.hasOwn(row.answers,user))).map(pollView);
    const skills=catalog.map(bank=>({...bank,attempt:doc.attempts.find(row=>matches(row,user)&&pRowSkill(row)===bank.id)||null,assigned:myRows.filter(row=>row.kind==='skill'&&row.target===bank.id&&row.subject_id===available)}));
    const first=skills[0];
    const homework=ownHomework().map(row=>({id:row.id,title:row.title,questions:row.questions.map(({question,options})=>({question,options})),result:profile.homeworkResults?.[row.id]||null,draft:profile.homeworkDrafts?.[row.id]||[]}));
    return {...profile,demoStudent,proposedTopics:doc.proposals.filter(own).map(row=>row.topic),available:Boolean(subject),skills,labQuests:laboratoryQuests(),labCases:laboratoryCases(),labHomeworks:laboratoryHomeworks(),assignments:myRows,cases:allCases().map(({key,notes,hintPaid,steps,details,...entry})=>{
      const step=profile.tutorProgress?.[entry.id]||0;
      const current=steps?.[Math.min(step,steps.length-1)];
      return {...entry,...(current?{prompt:current.prompt,lines:current.lines,hint:current.hint,step:Math.min(step+1,steps.length),total:steps.length}:{}),count:key.length,paidHint:Boolean(hintPaid),hintText:profile.caseHints?.[entry.id]?hintPaid:null};
    }),homeworks:homework,polls:activePolls,topic:first.title,questions:first.questions,attempt:first.attempt,assigned:first.assigned.length>0,itemsCatalog:schoolItems};
  };
  if(!input)return view();
  if(teacher) {
    if(input.action==='assign'||input.action==='assign-case'){
      const kind=input.action==='assign'?'skill':'case',target=kind==='skill'?skillId(input.skill||'minus'):input.case;
      check(kind==='case'?allCases().some(row=>row.id===target):subjectName==='Алгебра'&&pBank(target),400,'Выберите доступную тему');
      for(const student of allIds(input.student))pAssign(doc,{student,class_id:scope.class_id,subject_id:subject,kind,target});
    } else if(input.action==='pulse') {
      const existing=doc.pulse.filter(allowed).at(-1);
      if(existing?.active)existing.active=false;
      else {
        const bank=pBank(skillId(input.skill||'minus'));
        let question,skill;
        if(input.question){
          const validated=pValidateHomework({title:'Вопрос',questions:[input.question]},check).questions[0];
          const reasons=validated.options.map((_,i)=>i===validated.correct?'':pText(input.question.reasons?.[i],200)||'Ответ требует дополнительной проверки');
          question=[validated.question,validated.options,validated.correct,reasons];skill=subjectName==='Алгебра'?bank?.id||null:null;
        }else{
          check(subjectName==='Алгебра'&&bank,400,'Выберите алгебраический навык или создайте вопрос');
          question=pQuestion(bank);skill=bank.id;
        }
        doc.pulse.push({id:pId(),class_id:scope.class_id,subject_id:subject,active:true,answers:{},question,skill,created_at:pNow()});
      }
    } else if(input.action==='pulse-assign') {
      const poll=doc.pulse.find(row=>allowed(row)&&row.id===input.poll);
      check(poll&&subjectName==='Алгебра'&&pBank(poll.skill),400,'Сначала выберите вопрос с навыком');
      const ids=input.group==='all'?allIds('all'):allIds(Object.entries(poll.answers).filter(([,n])=>n===Number(input.group)&&n!==poll.question[2]).map(([id])=>id));
      for(const student of ids)pAssign(doc,{student,class_id:scope.class_id,subject_id:subject,target:poll.skill});
    } else if(input.action==='case-save'||input.action==='case-publish'){
      const draft=normalizeGeneratedCase(input,check,input.action==='case-publish');
      let row=doc.customCases.find(row=>allowed(row)&&row.id===input.id&&row.status==='draft');
      check(!input.id||row,404,'Черновик темы не найден');
      if(!row){check(doc.customCases.filter(allowed).length<50,400,'Слишком много новых тем');row={id:pId(),class_id:scope.class_id,subject_id:subject,status:'draft'};doc.customCases.push(row);}
      Object.assign(row,draft);
      if(input.action==='case-publish'){
        check(input.confirm===true,400,'Подтвердите проверку фактов и ссылок');
        for(const student of allIds(input.student))pAssign(doc,{student,class_id:scope.class_id,subject_id:subject,kind:'case',target:row.id});
        row.status='published';
      }
    } else if(input.action==='homework-save'){
      const validated=pValidateHomework(input,check);
      let row=doc.homeworks.find(row=>allowed(row)&&row.id===input.id&&row.status==='draft');
      check(!input.id||row,404,'Черновик не найден');
      if(!row&&!input.id){row=doc.homeworks.find(h=>allowed(h)&&h.status==='draft'&&h.title===validated.title&&JSON.stringify(h.questions)===JSON.stringify(validated.questions)&&(h.skill_id||null)===(validated.skill_id||null)&&(h.sourceWork||null)===(Number(input.sourceWork)||null)&&(h.recommendedStudent||null)===(Number(input.recommendedStudent)||null));}
      if(!row){check(doc.homeworks.filter(allowed).length<100,400,'Хранилище наборов заполнено');row={id:pId(),class_id:scope.class_id,subject_id:subject,status:'draft',created_at:pNow()};doc.homeworks.push(row);}
      Object.assign(row,validated);
      if(input.sourceWork){
        const source=works.find(w=>w.id===Number(input.sourceWork)&&w.status==='published'&&w.class_id===scope.class_id&&w.subject_id===scope.subject_id&&w.student_id===Number(input.recommendedStudent));
        const topic=pText(input.sourceTopic,100).toLocaleLowerCase('ru-RU');
        check(source&&topic&&students.some(s=>s.id===source.student_id)&&source.findings.some(f=>f.kind==='error'&&pText(f.skill,100).toLocaleLowerCase('ru-RU')===topic),400,'Рекомендация больше недоступна');
        Object.assign(row,{sourceWork:source.id,sourceTopic:topic,recommendedStudent:source.student_id});
      }
      savedHomeworkId=row.id;
    } else if(input.action==='homework-publish'){
      check(input.confirm===true,400,'Подтвердите проверку вопросов и правильных ответов');
      let row=doc.homeworks.find(row=>allowed(row)&&row.id===input.id&&['draft','published','merged'].includes(row.status));
      check(row,404,'Черновик не найден');
      const content=pValidateHomework(input,check);
      if(row.status==='merged')row=doc.homeworks.find(h=>allowed(h)&&h.id===row.merged_into&&h.status==='published');
      check(row,404,'Тест не найден');
      const same=h=>h.title===content.title&&JSON.stringify(h.questions)===JSON.stringify(content.questions)&&(h.skill_id||null)===(content.skill_id||null);
      check(row.status==='draft'||same(row),409,'Опубликованный тест нельзя изменить');
      const recipients=allIds(input.student);
      check(!row.recommendedStudent||(recipients.length===1&&recipients[0]===row.recommendedStudent),400,'Персональный тест предназначен только этому ученику');
      if(row.status==='draft'){
        const identical=doc.homeworks.find(h=>h!==row&&allowed(h)&&h.status==='published'&&same(h)&&(h.sourceWork||null)===(row.sourceWork||null)&&(h.sourceTopic||null)===(row.sourceTopic||null)&&(h.recommendedStudent||null)===(row.recommendedStudent||null));
        if(identical){row.status='merged';row.merged_into=identical.id;row=identical;}else Object.assign(row,content);
      }
      for(const student of recipients){
        const assignment=pAssign(doc,{student,class_id:scope.class_id,subject_id:subject,kind:'homework',target:row.id,sourceWork:row.sourceWork||null});
        if(row.sourceTopic)assignment.sourceTopic=row.sourceTopic;
      }
      row.status='published';row.published_at=pNow();
    } else check(false,400,'Неизвестное действие');
  } else {
    doc.profiles[user]=profile;
    if(input.action==='restart-game') {
      // Restart only the cosmetic game. Do not clear attempts, assigned work,
      // homework, reward flags, or the teacher's records. Refund each owned
      // item once; the introductory reward cannot be earned on every restart.
      const refunded=schoolItems.filter(item=>(profile.items||[]).includes(item.id)).reduce((sum,item)=>sum+item.cost,0);
      profile.introBonusAwarded=Boolean(profile.introBonusAwarded||profile.introDone);
      Object.assign(profile,{items:[],equipped:null,pet:'gray',petChosen:false,introDone:false,room:'classroom'});
      if(refunded)movePoints(refunded,'Возврат очков за игровой сброс');
    } else if(input.action==='reset') {
      check(demoStudent,403,'Сброс доступен только тестовым ученикам');
      doc.profiles[user]=newProfile();
      doc.attempts=doc.attempts.filter(row=>row.student!==user);
      doc.proposals=doc.proposals.filter(row=>row.student!==user);
      for(const row of doc.assigned.filter(row=>row.student===user)){row.completed_at=null;delete row.score;}
      if(input.confirm===true){
        doc.assigned=doc.assigned.filter(row=>row.student!==user||!row.sourceWork);
        doc.homeworks=doc.homeworks.filter(row=>row.recommendedStudent!==user);
      }
      for(const poll of doc.pulse)delete poll.answers[user];
      return practiceEndpoint({input:null,scope,user,students,doc,check,available,subjectName,demoStudent});
    } else if(input.action==='propose-topic'){
      const topic=pText(input.topic,120);
      check(topic&&doc.proposals.filter(x=>own(x)).length<20,400,'Введите тему (до 20 предложений на ученика)');
      if(!doc.proposals.some(x=>own(x)&&x.topic===topic))doc.proposals.push({id:pId(),student:user,class_id:scope.class_id,topic,created_at:pNow()});
    } else if(input.action==='case-hint') {
      const entry=allCases().find(row=>row.id===input.case);
      check(entry?.hintPaid,400,'Подсказка недоступна');
      const hints=profile.caseHints||={};
      if(!hints[entry.id]){
        check(!profile.caseResults?.[entry.id]?.passed,409,'Задание уже пройдено');
        check(profile.balance>=5,400,'Для подсказки нужно 5 очков');
        movePoints(-5,'Подсказка: '+entry.title);hints[entry.id]=true;
      }
    } else if(input.action==='case'||input.action==='lab-case') {
      if(input.action==='lab-case')check(profile.introDone&&profile.room==='cases',400,'Открой кабинет прокачки');
      const entry=allCases().find(row=>row.id===input.case);
      check(entry,400,'Кейс не найден');
      const choices=input.choices,results=profile.caseResults||={},rewarded=Boolean(results[entry.id]?.rewarded);
      const old=results[entry.id]||{};
      if(entry.steps){
        const steps=profile.tutorProgress||={},step=steps[entry.id]||0;
        check(step<entry.steps.length,409,'Диалог завершён. Начните повторение.');
        const part=entry.steps[step];
        check(Array.isArray(choices)&&choices.length===1&&Number.isInteger(choices[0])&&choices[0]>=0&&choices[0]<part.lines.length,400,'Выберите ответ');
        const correct=choices[0]===part.correct;
        if(correct)steps[entry.id]=step+1;
        const passed=steps[entry.id]===entry.steps.length;
        if(passed&&!rewarded)movePoints(10,entry.title);
        results[entry.id]={passed,rewarded:rewarded||passed,notes:[correct?part.explanation:part.feedback?.[choices[0]]||part.hint],stepCorrect:correct};
        if(passed)completed('case',entry.id);
      }else{
        check(Array.isArray(choices)&&choices.length>0&&choices.every(i=>Number.isInteger(i)&&i>=0&&i<entry.lines.length),400,'Отметь ответы');
        const picked=new Set(choices),passed=picked.size===entry.key.length&&entry.key.every(i=>picked.has(i));
        if(passed&&!rewarded)movePoints(10,entry.title);
        results[entry.id]={passed,rewarded:rewarded||passed,notes:passed?(entry.details?entry.details.map(x=>x.text+' → '+x.explanation):entry.notes):[],lastPassed:passed||old.lastPassed||old.passed};
        if(passed)completed('case',entry.id);
      }
    } else if(input.action==='case-repeat'){
      const entry=allCases().find(row=>row.id===input.case);
      check(entry,400,'Кейс не найден');
      if(profile.tutorProgress)profile.tutorProgress[entry.id]=0;
      if(profile.caseResults?.[entry.id])profile.caseResults[entry.id]={passed:false,rewarded:profile.caseResults[entry.id].rewarded,notes:[]};
    } else if(input.action==='submit'||input.action==='start'){
      const skill=skillId(input.skill||'minus'),bank=pBank(skill);
      check(subject&&bank,400,'Выберите доступный навык');
      let row=doc.attempts.find(item=>matches(item,user)&&pRowSkill(item)===skill);
      if(input.action==='start'){
        if(!row){row={student:user,class_id:scope.class_id,subject_id:subject,skill,rewarded:false,status:'started',history:[]};doc.attempts.push(row);}
        else row.status='started';
        row.updated_at=pNow();
      }else{
        check(Array.isArray(input.answers)&&input.answers.length===bank.questions.length&&input.answers.every((n,i)=>Number.isInteger(n)&&n>=0&&n<bank.questions[i][1].length),400,'Ответьте на все вопросы');
        if(!row){row={student:user,class_id:scope.class_id,subject_id:subject,skill,rewarded:false,history:[]};doc.attempts.push(row);}
        const score=input.answers.filter((answer,i)=>answer===bank.questions[i][2]).length;
        const at=pNow(), history=row.history||=[];
        history.unshift({score,at});history.splice(30);
        Object.assign(row,{score,answers:input.answers,status:score>=4?'approved':'failed',updated_at:at});
        if(score>=4&&!row.rewarded){movePoints(30,bank.title);row.rewarded=true;}
        if(score>=4)completed('skill',skill);
      }
    } else if(input.action==='answer') {
      const poll=input.poll?doc.pulse.find(row=>row.id===input.poll&&row.class_id===scope.class_id):doc.pulse.filter(allowed).at(-1);
      check(poll?.active&&!Object.hasOwn(poll.answers,user),409,'Вопрос закрыт или ответ уже принят');
      check(Number.isInteger(input.answer)&&input.answer>=0&&input.answer<poll.question[1].length,400,'Выберите вариант');
      poll.answers[user]=input.answer;
    } else if(input.action==='homework-submit'||input.action==='homework-step'){
      const row=ownHomework().find(row=>row.id===input.id);
      check(row,404,'Домашнее задание не найдено');
      if(input.action==='homework-step'){
        check(input.mode==='practice'||profile.introDone&&['lab','cases','library'].includes(profile.room),400,'Открой кабинет назначенных тестов');
        check(!profile.homeworkResults?.[row.id]?.passed,409,'Домашнее задание уже зачтено');
        const drafts=profile.homeworkDrafts||={},answers=drafts[row.id]||=[];
        check(input.step===answers.length+1&&answers.length<row.questions.length&&Number.isInteger(input.answer)&&input.answer>=0&&input.answer<3,409,'Задание изменилось. Открой его заново.');
        answers.push(input.answer);
        if(answers.length===row.questions.length)finishHomework(row,answers);
      }else{
        check(!profile.homeworkResults?.[row.id]?.passed,409,'Домашнее задание уже зачтено');
        finishHomework(row,input.answers);
      }
    } else if(input.action==='lab-answer'){
      check((input.mode==='practice'?typeof input.quest==='string':profile.introDone&&profile.room==='lab'),400,'Откройте задание работы над ошибками');
      const tasks=laboratoryTasks();
      const task=tasks.find(q=>q.id===input.quest)||(!input.quest?tasks.find(q=>q.id===input.skill)||tasks.find(q=>q.skill===input.skill&&!profile.labResults?.[q.id]?.rewarded):null);
      check(task&&Number.isInteger(input.answer)&&input.answer>=0&&input.answer<task.options.length,400,'Выберите ответ');
      const results=profile.labResults||={},result=results[task.id]||{rewarded:false};
      check(!result.rewarded,409,'Награда за эту миссию уже получена');
      const passed=input.answer===task.correct;
      if(passed){
        movePoints(labReward,'Работа над ошибками: '+task.title);result.rewarded=true;
        if(task.assignmentId){const assignment=myRows.find(a=>a.id===task.assignmentId);if(assignment)assignment.completed_at||=pNow();}
      }
      result.last={correct:passed,answer:input.answer,feedback:passed?'Отлично! '+task.hint:task.hint};
      results[task.id]=result;
    } else if(input.action==='room'){
      check(profile.introDone&&['classroom','library','lab','cases'].includes(input.room),400,'Выберите кабинет');
      profile.room=input.room;
    } else if(input.action==='buy'||input.action==='equip'){
      const item=schoolItems.find(row=>row.id===input.item);
      check(item&&(!item.pet||item.pet===profile.pet||input.action==='equip'&&profile.equipped===item.id),400,'Этот образ недоступен для выбранного героя');
      if(input.action==='buy'){
        check(profile.pet!=='ginger'||!['glasses','bag'].includes(item.id),400,'Образ учёной уже доступен бесплатно');
        check(profile.introDone,400,'Сначала познакомьтесь со школой');
        const dependencies={reading:['books'],study:['board','desk'],pc1:['media-desk'],pc2:['media-desk'],pc3:['media-desk']};
        check((dependencies[item.id]||[]).every(id=>profile.items.includes(id)),400,'Сначала завершите предыдущие улучшения');
        check(!profile.items.includes(item.id),409,'Уже приобретено');
        check(profile.balance>=item.cost,400,'Недостаточно очков знаний');
        movePoints(-item.cost,item.name);profile.items.push(item.id);
      }else{
        check(item.kind==='wardrobe'&&profile.items.includes(item.id),400,'Сначала приобретите аксессуар');
        profile.equipped=profile.equipped===item.id?null:item.id;
        normalizeGingerLook();
      }
    } else if(input.action==='intro'){
      check(profile.petChosen,400,'Сначала выберите котика');
      if(!profile.introDone){profile.introDone=true;if(!profile.introBonusAwarded){profile.introBonusAwarded=true;movePoints(25,'Знакомство со школой');}}
    } else if(input.action==='pet'){
      check(['gray','ginger'].includes(input.pet),400,'Выберите котика');
      profile.pet=input.pet;
      normalizeGingerLook();
      if(schoolItems.some(item=>item.id===profile.equipped&&item.pet&&item.pet!==profile.pet))profile.equipped=null;
      profile.petChosen=true;
    } else check(false,400,'Неизвестное действие');
  }
  const response=view();
  return savedHomeworkId?{...response,savedHomeworkId}:response;
}
export function emptyPractice(){return {attempts:[],assigned:[],pulse:[],profiles:{},homeworks:[],customCases:[],proposals:[]};}

// Детерминированные, проверяемые задачи; тема учителя используется в названии,
// а содержание определяется выбранным навыком и сложностью, не имитирует ИИ.
export function bankHomework(input,scope,check){
  check(scope.subject_name==='Алгебра',400,'Готовый банк доступен для алгебры');
  const bank=pBank(skillId(input.skill));
  check(bank,400,'Выберите навык');
  const count=Number(input.count),topic=pText(input.topic,120),level=input.difficulty;
  check(Number.isInteger(count)&&count>=1&&count<=10&&topic&&['basic','medium','advanced'].includes(level),400,'Заполните параметры задания');
  const questions=[];
  const base=level==='advanced'?12:level==='medium'?6:2;
  for(let i=0;i<count;i++){
    const a=base+i,b=i+3,c=i+2;
    let question,raw,explanation;
    if(bank.id==='minus'){
      const minus=i%2===0;
      question='−('+a+'x '+(minus?'−':'+')+' '+b+')';
      raw=['−'+a+'x '+(minus?'+':'−')+' '+b,'−'+a+'x '+(minus?'−':'+')+' '+b,a+'x + '+b];
      explanation='При умножении на −1 меняются знаки обоих слагаемых.';
    }else if(bank.id==='transfer'){
      question='x + '+a+' = '+(a+b)+'. Найди x.';
      raw=[String(b),String(2*a+b),String(-b)];explanation='Вычитаем '+a+' из обеих частей, получаем x = '+b+'.';
    }else if(bank.id==='like'){
      question=a+'x + '+b+'x − '+c;
      raw=[(a+b)+'x − '+c,(a*b)+'x² − '+c,(a+b-c)+'x'];
      explanation='Складываем коэффициенты при x, свободное слагаемое оставляем.';
    }else{
      question=a+'x + '+b+' = '+(a*c+b);
      raw=[String(c),String(a*c),String(-c)];explanation='Вычитаем '+b+', затем делим обе части на '+a+'.';
    }
    const correct=i%3,options=[...raw];options[0]=raw[correct];options[correct]=raw[0];
    questions.push({question,options,correct,explanation});
  }
  return pValidateHomework({title:topic.toLocaleLowerCase('ru-RU').includes(bank.title.toLocaleLowerCase('ru-RU'))?topic:topic+' · '+bank.title,questions,skill_id:bank.id},check);
}
export function normalizeGeneratedHomework(value,expected,check){
  const plain=v=>typeof v==='string'?v.replace(/\$/g,'').replace(/\\(?:times|cdot)/g,'×').replace(/\\div/g,'÷').replace(/(\d)\s+imes\s*(?=[(\d−-])/g,'$1 × ').replace(/\\left|\\right/g,''):v;
  const cleaned=value&&Array.isArray(value.questions)?{...value,title:plain(value.title),questions:value.questions.map(q=>({...q,question:plain(q.question),options:Array.isArray(q.options)?q.options.map(plain):q.options,explanation:plain(q.explanation)}))}:value;
  const draft=pValidateHomework(cleaned||{},check);
  check(draft.questions.length===expected,422,'Модель вернула другое число заданий. Повторите генерацию.');
  return draft;
}

export function normalizeGeneratedCase(input,check,publish=false){
  const title=pText(input?.title,120);
  check(title&&Array.isArray(input?.lines)&&input.lines.length>=3&&input.lines.length<=8,400,'Тема должна содержать 3–8 фраз');
  const lines=input.lines.map(row=>{
    const text=pText(row?.text,400),target=pText(row?.target,150),explanation=pText(row?.explanation,500);
    check(text&&target&&text.split(target).length===2&&typeof row.wrong==='boolean'&&(!row.wrong||explanation),400,'Укажите однозначный фрагмент и объяснение для каждой ошибки');
    return {text,target,wrong:row.wrong,explanation};
  });
  const wrong=lines.filter(x=>x.wrong).length;
  check(wrong>0&&wrong<lines.length,400,'Нужны и верные, и ошибочные фразы');
  const sources=(Array.isArray(input.sources)?input.sources:[]).slice(0,6).map(x=>pText(x,500)).filter(Boolean);
  for(const source of sources){let url;try{url=new URL(source);}catch{}check(url?.protocol==='https:'&&!url.username&&!url.password,400,'Укажите HTTPS-ссылку на источник');}
  check(!publish||sources.length>0,400,'Перед публикацией добавьте проверенный источник');
  return {title,lines,sources};
}
