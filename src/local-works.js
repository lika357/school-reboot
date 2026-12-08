import { assignWorkSkills,emptyPractice } from './practice.js';
import { workEndpoint,assessmentType } from './work-review.js';
import { query, one, run, transaction } from './database.js';

export async function localWorks({path, method, input, account, scope, demo, check}) {
  const assessments=query(`SELECT id,document FROM assessments WHERE school_id=? AND class_id=? AND (?='student' OR subject_id=?)`,account.school_id,scope.class_id,scope.role,scope.subject_id).map(row=>({...JSON.parse(row.document),id:row.id}));
  const chosen=assessments.find(a=>a.id===Number(input?.assessment_id));
  const subject = scope.role === 'teacher' ? scope.subject_id : chosen?.subject_id || Number(input?.subject_id);
  const saveAssessment = (row,prev) => transaction(()=>{
    if(prev){run('UPDATE assessments SET document=? WHERE id=? AND school_id=?',JSON.stringify(row),prev.id,account.school_id);return prev.id;}
    return Number(run('INSERT INTO assessments (school_id,class_id,subject_id,document) VALUES (?,?,?,?)',account.school_id,row.class_id,row.subject_id,JSON.stringify(row)).lastInsertRowid);
  });
  if (method==='POST' && path==='/api/works' && scope.role==='student') {
    check(!['create-assessment','update-assessment'].includes(input?.action),403,'Карточки работ создаёт учитель');
    check(chosen&&assessmentType(chosen)==='homework'&&(!input?.work_type||input.work_type==='homework'),403,'Выберите домашнюю работу, созданную учителем');
    check(one(`SELECT s.id FROM subjects s JOIN assignments a ON a.subject_id=s.id
      JOIN accounts u ON u.id=a.account_id
      WHERE s.school_id=? AND u.school_id=? AND s.id=? AND a.role='teacher' AND a.class_id=?`,
    account.school_id,account.school_id,subject,scope.class_id),400,'По этому предмету пока нет учителя в вашем классе');
  }
  const students = query(`SELECT u.id,u.name FROM accounts u JOIN assignments a ON a.account_id=u.id
    WHERE u.school_id=? AND a.role='student' AND a.class_id=? AND (?='teacher' OR u.id=?) ORDER BY u.name`,
  account.school_id,scope.class_id,scope.role,account.id);
  const rows = query(`SELECT id,document,version FROM works WHERE school_id=? AND class_id=?
    AND ((?='teacher' AND subject_id=?) OR (?='student' AND student_id=?)) ORDER BY id`,
  account.school_id,scope.class_id,scope.role,scope.subject_id,scope.role,account.id);
  const works = rows.map(row=>({...JSON.parse(row.document),id:row.id}));
  const save = (work, prev) => transaction(()=>{
    const doc = JSON.stringify(work);
    if (!prev) return Number(run('INSERT INTO works (school_id,class_id,subject_id,student_id,document) VALUES (?,?,?,?,?)',
      account.school_id,work.class_id,work.subject_id,work.student_id,doc).lastInsertRowid);
    const version = rows.find(row=>row.id===prev.id).version;
    const result = run('UPDATE works SET document=?,version=version+1 WHERE id=? AND school_id=? AND version=?',doc,prev.id,account.school_id,version);
    check(result.changes===1,409,'Работа уже изменилась. Откройте её заново.');
    if (work.status==='published') {
      const current=one('SELECT document FROM school_practice WHERE school_id=?',account.school_id);
      const practiceDoc=current?JSON.parse(current.document):emptyPractice();
      assignWorkSkills(practiceDoc,work,scope.subject_name);
      run('INSERT INTO school_practice VALUES (?,?) ON CONFLICT(school_id) DO UPDATE SET document=excluded.document',
        account.school_id,JSON.stringify(practiceDoc));
      run('INSERT INTO grades (school_id,student_id,class_id,subject_id,value,title,date,teacher_id) VALUES (?,?,?,?,?,?,?,?)',
        account.school_id,work.student_id,work.class_id,work.subject_id,work.value,work.title,work.created_at.slice(0,10),account.id);
    }
    return prev.id;
  });
  return workEndpoint({path,method,input,scope,user:account.id,works,students,assessments,saveAssessment,save,env:process.env,demo,check});
}
