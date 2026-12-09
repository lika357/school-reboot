export function gradebookView(data, accountId, scope) {
  const schoolWide = ['director','deputy'].includes(scope.role);
  return {
    classes:data.classes.filter(item=>schoolWide||item.id===scope.class_id),
    subjects:data.subjects.filter(item=>scope.role!=='teacher'||item.id===scope.subject_id),
    students:data.students.filter(item=>(schoolWide||item.class_id===scope.class_id)&&
      (scope.role!=='student'||item.id===accountId)),
    grades:data.grades.filter(item=>(schoolWide||item.class_id===scope.class_id)&&
      (scope.role!=='teacher'||item.subject_id===scope.subject_id)&&
      (scope.role!=='student'||item.student_id===accountId))
      .map(item=>({...item,editable:scope.role==='teacher'&&item.teacher_id===accountId})),
  };
}

export function gradeDetails(input) {
  const value=Number(input.value);
  const title=typeof input.title==='string'?input.title.trim():'';
  const date=typeof input.date==='string'?input.date:'';
  const parsed=new Date(date);
  if (!Number.isInteger(value)||value<1||value>5) return {error:'Выберите отметку от 1 до 5'};
  if (!title||title.length>100) return {error:'Введите название работы до 100 символов'};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.valueOf())||parsed.toISOString().slice(0,10)!==date) {
    return {error:'Укажите действительную дату'};
  }
  return {value,title,date};
}

// The fixtures only refer to demo accounts and assignments.
export const sampleGrades = [
  [4,1,1,3,'Линейные уравнения','2026-12-03',3],
  [4,1,1,5,'Устный ответ','2026-12-05',3],
  [5,1,1,4,'Линейные уравнения','2026-12-03',3],
  [6,1,1,3,'Линейные уравнения','2026-12-03',3],
  [4,1,2,4,'Словарный диктант','2026-12-04',2],
  [5,1,2,5,'Словарный диктант','2026-12-04',2],
  [6,1,2,4,'Словарный диктант','2026-12-04',2],
  [7,2,1,5,'Уравнения и скобки','2026-12-04',3],
];

/** Staff overview: only the scope's records, no student names or AI-generated rankings. */
export function staffInsights(data,accountId,scope,practice={},works=[]){
  const view=gradebookView(data,accountId,scope),wide=['director','deputy'].includes(scope.role);
  const roster=new Set(view.students.map(row=>row.id));
  const allowed=row=>(wide||row.class_id===scope.class_id)&&(scope.role!=='teacher'||row.subject_id===scope.subject_id);
  const assignments=(practice.assigned||[]).filter(row=>allowed(row)&&roster.has(row.student));
  const reviews=works.filter(row=>allowed(row)&&roster.has(row.student_id));
  const stats=(grades,tasks,items)=>({
    grades:grades.length, average:grades.length?Math.round(grades.reduce((sum,g)=>sum+Number(g.value),0)/grades.length*100)/100:null,
    assigned:tasks.length,completed:tasks.filter(row=>row.completed_at).length,
    awaiting:items.filter(row=>['submitted','draft'].includes(row.status)).length,published:items.filter(row=>row.status==='published').length,
    corrections:tasks.filter(row=>row.sourceWork!=null&&!row.completed_at).length,
  });
  const result={students:roster.size,classes:view.classes.length,...stats(view.grades,assignments,reviews),
    byClass:view.classes.map(c=>({id:c.id,name:c.name,students:view.students.filter(x=>x.class_id===c.id).length,...stats(view.grades.filter(x=>x.class_id===c.id),assignments.filter(x=>x.class_id===c.id),reviews.filter(x=>x.class_id===c.id))})),
    bySubject:view.subjects.map(c=>({id:c.id,name:c.name,...stats(view.grades.filter(x=>x.subject_id===c.id),assignments.filter(x=>x.subject_id===c.id),reviews.filter(x=>x.subject_id===c.id))})),
  };
  return result;
}
