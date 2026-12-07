import {editorialCases} from './cases-bank.js';
export const practiceBank = [
  ['−(2x − 3)', ['−2x − 3','−2x + 3','2x + 3'],1],
  ['−(x + 5)', ['−x − 5','−x + 5','x − 5'],0],
  ['−(4 − x)', ['4 + x','−4 − x','−4 + x'],2],
  ['−(3x + 2)', ['−3x + 2','−3x − 2','3x − 2'],1],
  ['−(7 − 2x)', ['−7 + 2x','−7 − 2x','7 + 2x'],0],
];
export const schoolItems = [
  {id:'board',name:'Починить доску в кабинете 214',cost:20,kind:'room'},
  {id:'books',name:'Вернуть книги в библиотеку',cost:10,kind:'room'},
  {id:'desk',name:'Поставить новую парту',cost:10,kind:'room'},
  {id:'glasses',name:'Образ исследователя',cost:10,kind:'wardrobe'},
  {id:'hat',name:'Новогодняя шуба',cost:5,kind:'wardrobe'},
  {id:'scarf',name:'Уютный свитер',cost:5,kind:'wardrobe'},
  {id:'bag',name:'Лабораторный костюм',cost:10,kind:'wardrobe',pet:'ginger'},
  {id:'sport',name:'Спортивный костюм',cost:10,kind:'wardrobe',pet:'ginger'},
];
const practiceTopic='Минус перед скобками';

export function practiceEndpoint({input,scope,user,students,doc,check,available,subjectName,demoStudent=null}) {
  check(['student','teacher'].includes(scope.role),403,'Практика доступна ученику и учителю');
  const teacher=scope.role==='teacher';
  const subject=teacher?scope.subject_id:available;
  const allowed=row=>row.class_id===scope.class_id&&row.subject_id===subject;
  const matches=(row,id)=>allowed(row)&&row.student===id;
  const statusView=row=>row?.status==='pending'?{...row,status:'approved'}:row;
  const newProfile=()=>({balance:demoStudent==='polina'?1000:0,items:[],equipped:null,pet:'gray'});
  const view=()=>{
    if(teacher) return {subject:subjectName,students,attempts:doc.attempts.filter(allowed).map(statusView),assigned:doc.assigned.filter(allowed),pulse:doc.pulse.filter(allowed)};
    const profile=doc.profiles[user]||newProfile();
    return {...profile,demoStudent,cases:editorialCases.map(({key,notes,hintPaid,...entry})=>({...entry,count:key.length,paidHint:Boolean(hintPaid),hintText:profile.caseHints?.[entry.id]?hintPaid:null})),available:Boolean(subject),topic:practiceTopic,
      questions:practiceBank.map(([question,options])=>({question,options})),
      attempt:statusView(doc.attempts.find(row=>matches(row,user))),
      assigned:doc.assigned.some(row=>matches(row,user)),
      pulse:doc.pulse.filter(allowed).at(-1)?.active===true,
      answered:doc.pulse.filter(allowed).at(-1)?.answers[user]!==undefined,
      itemsCatalog:schoolItems};
  };
  if(!input) return view();
  if(teacher) {
    check(subjectName==='Алгебра',400,'Этот набор подготовлен для алгебры');
    if(input.action==='assign') {
      const ids=input.student==='all'?students.map(row=>row.id):[Number(input.student)];
      check(ids.length&&ids.every(id=>students.some(row=>row.id===id)),400,'Выберите ученика своего класса');
      for(const id of ids) if(!doc.assigned.some(row=>matches(row,id))) doc.assigned.push({student:id,class_id:scope.class_id,subject_id:subject});
    } else if(input.action==='pulse') {
      const existing=doc.pulse.filter(allowed).at(-1);
      if(existing?.active) existing.active=false;
      else doc.pulse.push({class_id:scope.class_id,subject_id:subject,active:true,answers:{}});
    } else check(false,400,'Неизвестное действие');
  } else {
    const profile=doc.profiles[user] ||= newProfile();
    if(input.action==='reset') {
      check(demoStudent,403,'Сброс доступен только тестовым ученикам');
      doc.profiles[user]=newProfile();
      doc.attempts=doc.attempts.filter(row=>row.student!==user);
      for(const poll of doc.pulse) delete poll.answers[user];
    } else if(input.action==='case-hint') {
      const entry=editorialCases.find(row=>row.id===input.case);
      check(entry?.hintPaid,400,'Подсказка недоступна');
      const hints=profile.caseHints||={};
      if(!hints[entry.id]) {
        check(!profile.caseResults?.[entry.id]?.passed,409,'Задание уже пройдено');
        check(profile.balance>=5,400,'Для подсказки нужно 5 очков');
        profile.balance-=5;
        hints[entry.id]=true;
      }
    } else if(input.action==='case') {
      const entry=editorialCases.find(row=>row.id===input.case);
      check(entry,400,'Кейс не найден');
      const choices=input.choices;
      check(Array.isArray(choices)&&choices.length>0&&choices.every(i=>Number.isInteger(i)&&i>=0&&i<entry.lines.length),400,'Отметь ответы');

      const picked=new Set(choices);
      const passed=picked.size===entry.key.length&&entry.key.every(i=>picked.has(i));
      const results=profile.caseResults||={};
      const rewarded=Boolean(results[entry.id]?.rewarded);
      if(passed&&!rewarded) profile.balance+=10;
      results[entry.id]={passed,rewarded:rewarded||passed,notes:passed?entry.notes:[]};
    } else if(input.action==='submit') {
      check(subject,400,'Алгебра пока недоступна в вашем классе');
      check(Array.isArray(input.answers)&&input.answers.length===practiceBank.length&&input.answers.every((n,i)=>Number.isInteger(n)&&n>=0&&n<practiceBank[i][1].length),400,'Ответьте на все вопросы');
      let row=doc.attempts.find(item=>matches(item,user));
      check(!row||['retry','failed'].includes(row.status),409,'Результат уже отправлен');
      if(!row) {
        row={student:user,class_id:scope.class_id,subject_id:subject,rewarded:false};
        doc.attempts.push(row);
      }
      const score=input.answers.filter((answer,i)=>answer===practiceBank[i][2]).length;
      Object.assign(row,{score,answers:input.answers,status:score>=4?'approved':'failed'});
      if(score>=4&&!row.rewarded) {profile.balance+=30;row.rewarded=true;}
    } else if(input.action==='answer') {
      const poll=doc.pulse.filter(allowed).at(-1);
      check(poll?.active&&poll.answers[user]===undefined,409,'Вопрос закрыт или ответ уже принят');
      check(Number.isInteger(input.answer)&&input.answer>=0&&input.answer<3,400,'Выберите вариант');
      poll.answers[user]=input.answer;
    } else if(input.action==='buy'||input.action==='equip') {
      const item=schoolItems.find(row=>row.id===input.item);
      check(item&&(!item.pet||item.pet===profile.pet),400,'Этот образ недоступен для выбранного героя');
      if(input.action==='buy') {
        check(profile.introDone,400,'Сначала познакомьтесь со школой');
        check(item.id!=='books'||profile.items.includes('board'),400,'Сначала восстановите доску');
        check(!profile.items.includes(item.id),409,'Уже приобретено');
        check(profile.balance>=item.cost,400,'Недостаточно очков знаний');
        profile.balance-=item.cost;
        profile.items.push(item.id);
      } else {
        check(item.kind==='wardrobe'&&profile.items.includes(item.id),400,'Сначала приобретите аксессуар');
        profile.equipped=profile.equipped===item.id?null:item.id;
      }
    } else if(input.action==='intro') {
      check(profile.petChosen,400,'Сначала выберите котика');
      if(!profile.introDone){profile.introDone=true;profile.balance+=25;}
    } else if(input.action==='pet') {
      check(['gray','ginger'].includes(input.pet),400,'Выберите котика');
      profile.pet=input.pet;
      if(schoolItems.some(item=>item.id===profile.equipped&&item.pet&&item.pet!==profile.pet)) profile.equipped=null;
      profile.petChosen=true;
    } else check(false,400,'Неизвестное действие');
  }
  return view();
}

export function emptyPractice() {
  return {attempts:[],assigned:[],pulse:[],profiles:{}};
}
