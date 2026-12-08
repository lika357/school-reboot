import {demoWorksheet,demoWorkEntries} from './demo-work-bank.js';
import {emptyPractice,assignWorkSkills,practiceEndpoint,bankHomework} from './practice.js';

// Add a fictional class once, without touching saved users, purchases or assignments.
export function seedLearningScenario(data){
  if(data.demoScenarioVersion>=1)return false;
  const maxId=rows=>Math.max(0,...rows.map(row=>Number(row.id)||0))+1;
  const class_id=1,subject_id=1,teacher_id=3;
  const teacher=data.assignments.find(a=>a.account_id===teacher_id&&a.role==='teacher'&&a.class_id===class_id&&a.subject_id===subject_id);
  if(!teacher||!data.classes.some(c=>c.id===class_id))return false;
  const names=['Аня Белова','Даниил Орлов','Маша Котова','Илья Смирнов','Софья Миронова','Кирилл Волков','Лера Новикова','Артём Романов'];
  const roster=[5,4].filter(id=>data.assignments.some(a=>a.account_id===id&&a.role==='student'&&a.class_id===class_id));
  for(let i=0;i<names.length;i++){
    const login='demo-pupil-'+String(i+1).padStart(2,'0')+'@example.com';
    let pupil=data.accounts.find(a=>a.login===login);
    if(!pupil){pupil={id:maxId(data.accounts),name:names[i],login,demo:true};data.accounts.push(pupil);}
    if(!data.assignments.some(a=>a.account_id===pupil.id&&a.role==='student'))data.assignments.push({id:maxId(data.assignments),account_id:pupil.id,role:'student',class_id,subject_id:null});
    if(data.assignments.some(a=>a.account_id===pupil.id&&a.role==='student'&&a.class_id===class_id))roster.push(pupil.id);
  }
  const created_at='2026-12-07T08:00:00.000Z';
  const works=data.works||=[],assessments=data.assessments||=[],grades=data.grades||=[],practice=data.practice||=emptyPractice();
  const control={id:maxId(assessments),class_id,subject_id,work_type:'control',title:'Контрольная · '+demoWorksheet.title,task:demoWorksheet.task,criteria:demoWorksheet.criteria,task_photo:null,created_at,demo_catalog:true};
  assessments.push(control);
  assessments.push({...control,id:maxId(assessments),work_type:'homework',title:'ДЗ · Повторение линейных уравнений'});
  for(let i=0;i<Math.min(roster.length,9);i++){
    const entry=demoWorkEntries[i],published=i<8;
    const work={id:maxId(works),student_id:roster[i],class_id,subject_id,title:control.title,task:'',photo:null,task_photo:null,assessment_id:control.id,work_type:'control',source_role:'teacher',example:false,catalog_id:entry.id,status:published?'published':'submitted',findings:published?structuredClone(entry.findings):[],model:published?'catalog':null,suggested_value:published?entry.value:null,value:published?entry.value:null,created_at};
    works.push(work);
    if(published){
      grades.push({id:maxId(grades),student_id:work.student_id,class_id,subject_id,teacher_id,value:work.value,title:work.title,date:created_at.slice(0,10)});
      assignWorkSkills(practice,work,'Алгебра');
    }
  }
  // An existing real test with a few completed results, plus an unfinished one for Polina.
  const check=(ok,status,message)=>{if(!ok)throw Object.assign(Error(message),{status});};
  const students=roster.map(id=>({id,name:data.accounts.find(a=>a.id===id).name}));
  const teacherScope={...teacher,role:'teacher',class_id,subject_id,subject_name:'Алгебра'};
  const hw=bankHomework({topic:'Повторение: минус перед скобками',skill:'minus',count:3,difficulty:'basic'},teacherScope,check);
  const t=(input)=>practiceEndpoint({input,scope:teacherScope,user:teacher_id,students,doc:practice,check,available:subject_id,subjectName:'Алгебра'});
  if(practice.homeworks.filter(h=>h.class_id===class_id&&h.subject_id===subject_id).length<100){
  const draft=t({action:'homework-save',...hw}).homeworks.findLast(h=>h.status==='draft'&&h.title===hw.title);
  t({action:'homework-publish',confirm:true,id:draft.id,student:roster,...hw});
  for(const id of roster.slice(2,5)){
    const pupil=input=>practiceEndpoint({input,scope:{role:'student',class_id,subject_id:null},user:id,students:[],doc:practice,check,available:subject_id,subjectName:null});
    const result=pupil({action:'homework-submit',id:draft.id,answers:hw.questions.map(q=>q.correct)});
    const quest=result.labQuests.find(q=>q.assigned&&!q.done&&q.skill);
    if(quest)pupil({action:'lab-answer',mode:'practice',quest:quest.id,answer:{minus:1,transfer:0,like:2,linear:1}[quest.skill]});
  }
  }
  data.demoScenarioVersion=1;
  return true;
}
