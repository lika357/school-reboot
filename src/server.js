import { gigachatHomework,gigachatCase,gigachatStatus } from './gigachat.js';
import {emptyPractice,practiceEndpoint,bankHomework,normalizeGeneratedHomework,normalizeGeneratedCase} from './practice.js';
import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { initDemo, one, passwordHash, passwordMatches, query, run, transaction } from './database.js';
import { classErrorTopics } from './work-review.js';
import { localWorks } from './local-works.js';
import { gradebookView, gradeDetails, staffInsights } from './gradebook.js';

const demo = process.argv.includes('--demo');
const smtp = !demo && Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SCHOOL_PUBLIC_URL);
const reviewing = new Set();
const mailAttempts = [];
if (demo) initDemo();
const adminLogin = process.env.SCHOOL_ADMIN_LOGIN;
const adminPassword = process.env.SCHOOL_ADMIN_PASSWORD;
if (!one('SELECT id FROM schools LIMIT 1') && adminLogin && adminPassword?.length >= 12) {
  transaction(() => {
    run('INSERT INTO schools (id,name) VALUES (1,?)', process.env.SCHOOL_NAME || 'Моя школа');
    run('INSERT INTO accounts (id,school_id,name,login,password_hash) VALUES (1,1,?,?,?)',
      process.env.SCHOOL_ADMIN_NAME || 'Директор', adminLogin.trim().toLowerCase(), passwordHash(adminPassword));
    run("INSERT INTO assignments (account_id,role) VALUES (1,'director')");
  });
}

const assets = {
  '/': ['index.html','text/html'],
  '/app.js': ['app.js','text/javascript'],
  '/school3d.js': ['school3d.js','text/javascript'],
  '/lab-game.js': ['lab-game.js','text/javascript'],
  '/student-ui.js': ['student-ui.js','text/javascript'],
  '/assets/avatar-gray.webp': ['assets/avatar-gray.webp','image/webp'],
  '/assets/avatar-ginger.webp': ['assets/avatar-ginger.webp','image/webp'],
  '/assets/dashboard-gray.webp': ['assets/dashboard-gray.webp','image/webp'],
  '/assets/dashboard-ginger.webp': ['assets/dashboard-ginger.webp','image/webp'],
  '/mascots.js': ['mascots.js','text/javascript'],
  '/hero-voice.js': ['hero-voice.js','text/javascript'],
  '/vendor/geometries/RoundedBoxGeometry.js': ['vendor/geometries/RoundedBoxGeometry.js','text/javascript'],
  '/vendor/loaders/GLTFLoader.js': ['vendor/loaders/GLTFLoader.js','text/javascript'],
  '/vendor/utils/BufferGeometryUtils.js': ['vendor/utils/BufferGeometryUtils.js','text/javascript'],
  '/assets/mascot-gray.glb': ['assets/mascot-gray.glb','model/gltf-binary'],
  '/assets/mascot-ginger.glb': ['assets/mascot-ginger.glb','model/gltf-binary'],
  '/assets/school-beech.webp': ['assets/school-beech.webp','image/webp'],
  '/assets/school-parquet.webp': ['assets/school-parquet.webp','image/webp'],
  '/assets/classroom-story.webp': ['assets/classroom-story.webp','image/webp'],
  '/assets/classroom-courtyard.webp': ['assets/classroom-courtyard.webp','image/webp'],
  '/vendor/three.module.min.js': ['vendor/three.module.min.js','text/javascript'],
  '/game-school.js': ['game-school.js','text/javascript'],
  '/assets/pet-gray-hat.webp': ['assets/pet-gray-hat.webp','image/webp'],
  '/assets/pet-ginger-hat.webp': ['assets/pet-ginger-hat.webp','image/webp'],
  '/assets/pet-gray-glasses.webp': ['assets/pet-gray-glasses.webp','image/webp'],
  '/assets/pet-ginger-glasses.webp': ['assets/pet-ginger-glasses.webp','image/webp'],
  '/assets/pet-gray-scarf.webp': ['assets/pet-gray-scarf.webp','image/webp'],
  '/assets/pet-ginger-scarf.webp': ['assets/pet-ginger-scarf.webp','image/webp'],
  '/assets/pet-ginger-bag.webp': ['assets/pet-ginger-bag.webp','image/webp'],
  '/assets/pet-ginger-sport.webp': ['assets/pet-ginger-sport.webp','image/webp'],
  '/assets/pet-gray.webp': ['assets/pet-gray.webp','image/webp'],
  '/assets/pet-ginger.webp': ['assets/pet-ginger.webp','image/webp'],
  '/cases-ui.js': ['cases-ui.js','text/javascript'],
  '/practice-ui.js': ['practice-ui.js','text/javascript'],
  '/works-ui.js': ['works-ui.js','text/javascript'],
  '/assets/notebook-demo.svg': ['assets/notebook-demo.svg','image/svg+xml'],
  '/gradebook-ui.js': ['gradebook-ui.js','text/javascript'],
  '/style.css': ['style.css','text/css'],
  '/assets/today-cats.webp': ['assets/today-cats.webp','image/webp'],
  '/assets/school-room.webp': ['assets/school-room.webp','image/webp'],
  '/assets/cats.png': ['assets/cats.png','image/png'],
  '/assets/access-light.png': ['assets/access-light.png','image/png'],
};
const roleNames = {director:'Директор',deputy:'Завуч',homeroom:'Классный руководитель',teacher:'Учитель',student:'Ученик'};
const type = (value) => typeof value === 'string' ? value.trim() : '';
const digest = (token) => createHash('sha256').update(token).digest('hex');
const cookie = (req) => /(?:^|;\s*)school_session=([\da-f]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const check = (condition,status,message) => {
  if (!condition) throw Object.assign(new Error(message), { status });
};

function deliverMail(mode, recipient, link) {
  return new Promise((resolve,reject) => {
    const child = spawn(process.env.SCHOOL_PYTHON || 'python',
      [fileURLToPath(new URL('./send-mail.py',import.meta.url))],
      {stdio:['pipe','ignore','ignore'],timeout:20000,windowsHide:true});
    const failed = () => reject(Object.assign(new Error('Mail не принял письмо. Проверьте конфигурацию SMTP и повторите.'),{status:502}));
    child.on('error',failed);
    child.on('close',(code) => code === 0 ? resolve() : failed());
    child.stdin.on('error',failed);
    child.stdin.end(JSON.stringify({mode,recipient,link}));
  });
}

function emailAddress(value) {
  const email = type(value).toLowerCase();
  check(email.length <= 254 && /^[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(email),400,'Введите электронную почту');
  if (demo) check(/@(example\.(com|net|org)|[a-z\d-]+\.test)$/.test(email),400,'Для теста используйте вымышленный адрес, например pupil@example.com');
  return email;
}

function saveTestMail(schoolId, kind, email, link=null) {
  run('INSERT INTO test_mail (school_id,recipient,kind,link,created_at) VALUES (?,?,?,?,?)',
    schoolId,email,kind,link,Date.now());
}

function personName(value) {
  const name = type(value);
  check(name.length >= 2 && name.length <= 100,400,'Введите имя от 2 до 100 символов');
  return name;
}

function actionLink(parameter, token) {
  const link = new URL('/',smtp ? process.env.SCHOOL_PUBLIC_URL : 'http://localhost:'+(process.env.PORT || 4173));
  link.searchParams.set(parameter,token);
  return link.href;
}

async function issueInvitation(account, name, email, scopeValues, mode) {
  check(!one('SELECT id FROM accounts WHERE login=?',email),409,'Аккаунт с таким адресом уже существует');
  check(smtp || demo,503,'Сначала настройте почту проекта');
  const token = randomBytes(32).toString('hex');
  const hash = digest(token);
  const link = actionLink('invite',token);
  run('INSERT INTO invitations VALUES (?,?,?,?,?,?,?,?,?,NULL)',
    hash,account.school_id,account.id,name,email,...scopeValues,Date.now()+172800000);
  if (smtp) {
    try { await deliverMail(mode,email,link); }
    catch (error) {
      run('DELETE FROM invitations WHERE token_hash=? AND accepted_at IS NULL',hash);
      throw error;
    }
  }
  if (demo) saveTestMail(account.school_id,mode,email,link);
  return smtp ? {sent:true} : {sent:false,link};
}

async function submitRegistration(input) {
  const email = emailAddress(input.email);
  const name = personName(input.name);
  const school = one('SELECT id FROM schools ORDER BY id LIMIT 1');
  check(school && (smtp || demo),503,'Регистрация пока недоступна');
  const now = Date.now();
  const existing = one('SELECT * FROM registration_requests WHERE school_id=? AND email=?',school.id,email);
  if (one('SELECT id FROM accounts WHERE login=?',email) ||
      (existing && (existing.status !== 'unverified' || now-existing.created_at < 120000))) return {ok:true};
  while (mailAttempts.length && mailAttempts[0] <= now-900000) mailAttempts.shift();
  check(mailAttempts.length < 20,429,'Слишком много запросов. Попробуйте чуть позже.');
  mailAttempts.push(now);
  const token = randomBytes(32).toString('hex');
  const hash = digest(token);
  const link = actionLink('confirm',token);
  run(`INSERT INTO registration_requests (school_id,name,email,status,token_hash,expires_at,created_at)
    VALUES (?,?,?,'unverified',?,?,?)
    ON CONFLICT(school_id,email) DO UPDATE SET name=excluded.name,token_hash=excluded.token_hash,
      expires_at=excluded.expires_at,created_at=excluded.created_at`,
    school.id,name,email,hash,now+86400000,now);
  if (smtp) {
    try { await deliverMail('registration_received',email,link); }
    catch (error) {
      run('UPDATE registration_requests SET created_at=0 WHERE token_hash=? AND status=\'unverified\'',hash);
      throw error;
    }
  }
  if (demo) saveTestMail(school.id,'registration_received',email,link);
  return smtp ? {ok:true} : {ok:true,link};
}

async function reviewRegistration(account, input) {
  const id = Number(input.request_id);
  const request = one('SELECT * FROM registration_requests WHERE id=? AND school_id=?',id,account.school_id);
  check(request,404,'Заявка не найдена');
  check(['approve','reject','retry'].includes(input.decision),400,'Выберите решение');
  const retry = input.decision === 'retry';
  check(retry ? request.status === 'rejected' && request.notification_failed : request.status === 'pending',
    409,'Заявка уже рассмотрена или почта не подтверждена');
  check(!reviewing.has(id),409,'Заявка уже обрабатывается');
  reviewing.add(id);
  try {
    if (input.decision === 'approve') {
      const scopeValues = roleScope(account.school_id,input);
      const result = await issueInvitation(account,request.name,request.email,scopeValues,'registration_approved');
      run("UPDATE registration_requests SET status='approved',reviewed_at=?,reviewed_by=? WHERE id=?",Date.now(),account.id,id);
      return result;
    }
    if (!retry) {
      run("UPDATE registration_requests SET status='rejected',reviewed_at=?,reviewed_by=?,notification_failed=? WHERE id=?",
        Date.now(),account.id,Number(smtp),id);
      if (demo) saveTestMail(account.school_id,'registration_rejected',request.email);
    }
    if (smtp) {
      try {
        await deliverMail('registration_rejected',request.email);
        run('UPDATE registration_requests SET notification_failed=0 WHERE id=?',id);
      } catch {
        return {ok:true,notificationFailed:true};
      }
    }
    return {ok:true};
  } finally { reviewing.delete(id); }
}
function inviteRecord(token) {
  check(/^[\da-f]{64}$/.test(token),404,'Ссылка недействительна');
  const record = one('SELECT * FROM invitations WHERE token_hash=? AND accepted_at IS NULL AND expires_at>?',
    digest(token),Date.now());
  check(record,404,'Ссылка истекла или уже использована');
  return record;
}

function roleScope(schoolId,data) {
  const {role} = data;
  check(Object.hasOwn(roleNames,role),400,'Выберите роль');
  const classId = ['teacher','student','homeroom'].includes(role) ? Number(data.class_id) : null;
  const subjectId = role === 'teacher' ? Number(data.subject_id) : null;
  if (classId !== null) check(one('SELECT id FROM classes WHERE id=? AND school_id=?',classId,schoolId),400,'Выберите класс своей школы');
  if (subjectId !== null) check(one('SELECT id FROM subjects WHERE id=? AND school_id=?',subjectId,schoolId),400,'Выберите предмет своей школы');
  return [role,classId,subjectId];
}

function send(res, status, value, headers = {}) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});
  res.end(JSON.stringify(value));
}

async function body(req, limit = 32768) {
  let payload = '';
  for await (const chunk of req) {
    payload += chunk;
    check(payload.length < limit,413,'Слишком большой запрос');
  }
  try {
    const data = JSON.parse(payload);
    check(data && typeof data === 'object' && !Array.isArray(data),400,'Некорректные данные');
    return data;
  } catch {
    check(false,400,'Некорректные данные');
  }
}

function assignments(accountId) {
  return query(`SELECT a.id,a.role,a.class_id,a.subject_id,c.name AS class_name,s.name AS subject_name
    FROM assignments a LEFT JOIN classes c ON c.id=a.class_id LEFT JOIN subjects s ON s.id=a.subject_id
    WHERE a.account_id=? ORDER BY a.id`, accountId);
}

function overview(account, scope) {
  const schoolId = account.school_id;
  const schoolWide = ['director','deputy'].includes(scope.role);
  const classes = schoolWide
    ? query('SELECT id,name FROM classes WHERE school_id=? ORDER BY name',schoolId)
    : query('SELECT id,name FROM classes WHERE school_id=? AND id=?',schoolId,scope.class_id);
  const subjects = scope.role === 'teacher'
    ? query('SELECT id,name FROM subjects WHERE school_id=? AND id=?',schoolId,scope.subject_id)
    : query('SELECT id,name FROM subjects WHERE school_id=? ORDER BY name',schoolId);
  const accounts = schoolWide
    ? query('SELECT id,name,login FROM accounts WHERE school_id=? ORDER BY name',schoolId)
    : scope.role === 'student'
      ? [{id:account.id,name:account.name,login:account.login}]
      : query(`SELECT u.id,u.name FROM accounts u JOIN assignments a ON a.account_id=u.id
        WHERE u.school_id=? AND a.role='student' AND a.class_id=? ORDER BY u.name`,schoolId,scope.class_id);
  for (const person of accounts) {
    const roles = assignments(person.id);
    person.assignments = schoolWide || scope.role === 'student' ? roles : roles.filter((role) => role.role === 'student');
  }
  return { classes, subjects, accounts, scope };
}

createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const path = url.pathname;
    check(!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] !== 'cross-site',403,'Запрос с другого сайта');
    if (req.method === 'GET' && Object.hasOwn(assets,path)) {
      const [file,mime] = assets[path];
      const bytes = await readFile(new URL('../public/'+file,import.meta.url));
      res.writeHead(200,{'Content-Type':mime + (mime.startsWith('text/') ? '; charset=utf-8' : ''),'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"});
      return res.end(bytes);
    }
    if (req.method === 'GET' && path === '/api/config') return send(res,200,{demo,smtp,testMail:demo,gigaConfigured:Boolean(process.env.GIGACHAT_AUTH_KEY?.trim()),roleNames});
    if (req.method === 'POST' && path === '/api/register') {
      return send(res,201,await submitRegistration(await body(req)));
    }
    if (req.method === 'POST' && path === '/api/confirm-email') {
      const token = type((await body(req)).token);
      check(/^[\da-f]{64}$/.test(token),404,'Ссылка недействительна');
      const result = run(`UPDATE registration_requests SET status='pending',token_hash=NULL,expires_at=NULL
        WHERE token_hash=? AND status='unverified' AND expires_at>?`,digest(token),Date.now());
      check(result.changes === 1,404,'Ссылка истекла или уже использована');
      return send(res,200,{ok:true});
    }
    if (req.method === 'GET' && path === '/api/invitation') {
      const {name,email,role} = inviteRecord(url.searchParams.get('token') || '');
      return send(res,200,{name,email,role});
    }
    if (req.method === 'POST' && path === '/api/activate') {
      const {token,password} = await body(req);
      check(typeof password === 'string' && password.length >= 12 && password.length <= 256,400,'Пароль должен содержать от 12 до 256 символов');
      transaction(() => {
        const invite = inviteRecord(type(token));
        const result = run('INSERT INTO accounts (school_id,name,login,password_hash) VALUES (?,?,?,?)',
          invite.school_id,invite.name,invite.email,passwordHash(password));
        run('INSERT INTO assignments (account_id,role,class_id,subject_id) VALUES (?,?,?,?)',
          result.lastInsertRowid,invite.role,invite.class_id,invite.subject_id);
        run('UPDATE invitations SET accepted_at=? WHERE token_hash=?',Date.now(),invite.token_hash);
      });
      return send(res,201,{ok:true});
    }
    if (req.method === 'POST' && path === '/api/login') {
      const input = await body(req);
      const login = type(input.login).toLowerCase();
      check(typeof input.password === 'string' && input.password.length <= 256,400,'Некорректный пароль');
      const account = one('SELECT id,password_hash FROM accounts WHERE login=?',login);
      check(account && passwordMatches(input.password,account.password_hash),401,'Неверный логин или пароль');
      const token = randomBytes(32).toString('hex');
      run('DELETE FROM sessions WHERE expires_at < ?',Date.now());
      const previous = cookie(req);
      if (previous) run('DELETE FROM sessions WHERE token_hash=?',digest(previous));
      run('INSERT INTO sessions VALUES (?,?,?)',digest(token),account.id,Date.now()+86400000);
      return send(res,200,{ok:true},{'Set-Cookie':'school_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'});
    }
    check(path.startsWith('/api/'),404,'Страница не найдена');
    const token = cookie(req);
    const account = token && one(`SELECT u.id,u.school_id,u.name,u.login,s.name AS school
      FROM sessions t JOIN accounts u ON u.id=t.account_id JOIN schools s ON s.id=u.school_id
      WHERE t.token_hash=? AND t.expires_at>?`,digest(token),Date.now());
    check(account,401,'Войдите в аккаунт');
    if (req.method === 'POST' && path === '/api/logout') {
      run('DELETE FROM sessions WHERE token_hash=?',digest(token));
      return send(res,200,{ok:true},{'Set-Cookie':'school_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
    }
    const roles = assignments(account.id);
    if (req.method === 'GET' && path === '/api/me') return send(res,200,{account,roles,roleNames});
    const scope = roles.find((item) => item.id === Number(url.searchParams.get('scope')));
    check(scope,403,'У этого аккаунта нет доступа к выбранной роли');
    if (/^\/api\/works(?:\/\d+(?:\/(?:analyze|publish))?)?$/.test(path) && ['GET','POST'].includes(req.method)) {
      const result = await localWorks({path,method:req.method,
        input:req.method==='POST'?await body(req,720000):null,account,scope,demo,check});
      return send(res,result.status||200,result.data);
    }
    if(path==='/api/case-generate'&&req.method==='POST'){
      check(scope.role==='teacher',403,'Генерация доступна учителю');
      const input=await body(req);
      check(typeof input.topic==='string'&&input.topic.trim()&&input.topic.length<=120,400,'Введите тему');
      try{return send(res,200,normalizeGeneratedCase(await gigachatCase({topic:input.topic,group:scope.class_name},process.env),check));}
      catch(error){if(error.status)throw error;check(false,502,error.gigachatHint||'Не удалось создать черновик');}
    }
    if(path==='/api/homework-generate'&&req.method==='POST'){
      check(scope.role==='teacher',403,'Генерация доступна учителю');
      const input=await body(req);
      const count=Number(input.count);
      check(Number.isInteger(count)&&count>=1&&count<=10&&typeof input.topic==='string'&&input.topic.trim()&&input.topic.length<=3000&&['basic','medium','advanced'].includes(input.difficulty),400,'Заполните параметры задания');
      if(input.generator!=='gigachat')return send(res,200,bankHomework(input,scope,check));
      try {
        const draft=await gigachatHomework({topic:input.topic,subject:scope.subject_name,group:scope.class_name,count,difficulty:input.difficulty},process.env);
        return send(res,200,normalizeGeneratedHomework(draft,count,check));
      }catch(error){if(error.status)throw error;check(false,502,error.gigachatHint||'Не удалось создать черновик');}
    }
    if(path==='/api/practice' && ['GET','POST'].includes(req.method)) {
      const input=req.method==='POST'?await body(req):null;
      const view=transaction(()=>{
        const row=one('SELECT document FROM school_practice WHERE school_id=?',account.school_id);
        const doc=row?JSON.parse(row.document):emptyPractice();
        const available=one(`SELECT s.id FROM subjects s JOIN assignments a ON a.subject_id=s.id
          WHERE s.school_id=? AND s.name='Алгебра' AND a.role='teacher' AND a.class_id=? LIMIT 1`,account.school_id,scope.class_id)?.id;
        const students=scope.role==='teacher'?overview(account,scope).accounts:[];
        const result=practiceEndpoint({input,scope,user:account.id,students,doc,check,available,subjectName:scope.subject_name,demoStudent:demo&&['student@example.com','polina@example.com'].includes(account.login)?account.login.split('@')[0]:null});
        if(scope.role==='teacher'){
          result.gigaConfigured=Boolean(process.env.GIGACHAT_AUTH_KEY?.trim());
          result.errorTopics=classErrorTopics(query('SELECT document FROM works WHERE school_id=? AND class_id=? AND subject_id=?',account.school_id,scope.class_id,scope.subject_id).map(r=>JSON.parse(r.document)));
        }
        if(input) run('INSERT INTO school_practice VALUES (?,?) ON CONFLICT(school_id) DO UPDATE SET document=excluded.document',
          account.school_id,JSON.stringify(doc));
        return result;
      });
      return send(res,200,view);
    }
    if (req.method === 'GET' && path === '/api/overview') return send(res,200,overview(account,scope));
    if(path==='/api/ai-status'&&req.method==='POST'){
      check(['director','deputy','teacher'].includes(scope.role),403,'Проверка подключения доступна сотрудникам');
      await body(req);
      try{return send(res,200,await gigachatStatus(process.env));}catch(error){check(false,502,error.gigachatHint||'Не удалось проверить подключение');}
    }
    if(path==='/api/insights'&&req.method==='GET'){
      check(scope.role!=='student',403,'Аналитика доступна сотрудникам');
      const practiceRow=one('SELECT document FROM school_practice WHERE school_id=?',account.school_id);
      const data={
        classes:query('SELECT id,name FROM classes WHERE school_id=? ORDER BY name',account.school_id),
        subjects:query('SELECT id,name FROM subjects WHERE school_id=? ORDER BY name',account.school_id),
        students:query("SELECT u.id,a.class_id FROM assignments a JOIN accounts u ON u.id=a.account_id WHERE a.role='student' AND u.school_id=?",account.school_id),
        grades:query('SELECT * FROM grades WHERE school_id=?',account.school_id)
      };
      return send(res,200,staffInsights(data,account.id,scope,practiceRow?JSON.parse(practiceRow.document):{},query('SELECT document FROM works WHERE school_id=?',account.school_id).map(row=>JSON.parse(row.document))));
    }
    if (path === '/api/grades' && req.method === 'GET') {
      return send(res,200,gradebookView({
        classes:query('SELECT id,name FROM classes WHERE school_id=? ORDER BY name',account.school_id),
        subjects:query('SELECT id,name FROM subjects WHERE school_id=? ORDER BY name',account.school_id),
        students:query(`SELECT u.id,u.name,a.class_id FROM assignments a JOIN accounts u ON u.id=a.account_id
          WHERE a.role='student' AND u.school_id=? ORDER BY u.name`,account.school_id),
        grades:query('SELECT * FROM grades WHERE school_id=? ORDER BY date DESC,id DESC',account.school_id),
      },account.id,scope));
    }
    if (path === '/api/grades' && req.method === 'POST') {
      check(scope.role==='teacher',403,'Оценки выставляет учитель по своему назначению');
      const input=await body(req);
      const grade=gradeDetails(input);
      check(!grade.error,400,grade.error);
      const student=Number(input.student_id);
      check(one(`SELECT a.id FROM assignments a JOIN accounts u ON u.id=a.account_id
        WHERE a.account_id=? AND a.role='student' AND a.class_id=? AND u.school_id=?`,
        student,scope.class_id,account.school_id),400,'Ученик не входит в этот класс');
      if (input.grade_id) {
        const updated=run(`UPDATE grades SET value=?,title=?,date=? WHERE id=? AND school_id=?
          AND class_id=? AND subject_id=? AND student_id=? AND teacher_id=?`,
          grade.value,grade.title,grade.date,Number(input.grade_id),account.school_id,scope.class_id,scope.subject_id,student,account.id);
        check(updated.changes===1,404,'Эта оценка недоступна для изменения');
        return send(res,200,{ok:true});
      }
      run('INSERT INTO grades (school_id,student_id,class_id,subject_id,value,title,date,teacher_id) VALUES (?,?,?,?,?,?,?,?)',
        account.school_id,student,scope.class_id,scope.subject_id,grade.value,grade.title,grade.date,account.id);
      return send(res,201,{ok:true});
    }
    if (req.method === 'GET' && path === '/api/test-mail') {
      check(demo && scope.role === 'director',403,'Тестовые письма доступны директору в тестовом режиме');
      return send(res,200,query('SELECT id,recipient,kind,link,created_at FROM test_mail WHERE school_id=? ORDER BY id DESC LIMIT 100',account.school_id));
    }
    if (path === '/api/registrations') {
      check(scope.role === 'director',403,'Заявки доступны директору');
      if (req.method === 'GET') return send(res,200,query(`SELECT id,name,email,status,created_at,reviewed_at,notification_failed
        FROM registration_requests WHERE school_id=? AND status<>'unverified'
        ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC`,account.school_id));
      if (req.method === 'POST') return send(res,200,await reviewRegistration(account,await body(req)));
    }

    if (req.method === 'POST' && ['/api/classes','/api/subjects','/api/invitations','/api/assignments'].includes(path)) {
      check(scope.role === 'director' || (scope.role === 'deputy' && ['/api/classes','/api/subjects'].includes(path)),403,'Недостаточно прав');
      const input = await body(req);
      if (path === '/api/invitations') {
        return send(res,201,await issueInvitation(account,personName(input.name),emailAddress(input.email),
          roleScope(account.school_id,input),'invite'));
      } else if (path === '/api/assignments') {
        const person = one('SELECT id FROM accounts WHERE id=? AND school_id=?',Number(input.account_id),account.school_id);
        check(person,404,'Аккаунт не найден');
        run('INSERT INTO assignments (account_id,role,class_id,subject_id) VALUES (?,?,?,?)',
          person.id,...roleScope(account.school_id,input));
      } else {
        const name = type(input.name);
        check(name.length > 0 && name.length <= 80,400,'Введите название до 80 символов');
        const table = path === '/api/classes' ? 'classes' : 'subjects';
        run('INSERT INTO '+table+' (school_id,name) VALUES (?,?)',account.school_id,name);
      }
      return send(res,201,{ok:true});
    }
    send(res,404,{error:'Действие не найдено'});
  } catch (error) {
    if (error.errcode === 2067 || error.message.includes('UNIQUE constraint failed')) return send(res,409,{error:'Такая запись уже существует. У ученика может быть только один класс.'});
    if (!error.status) console.error(error);
    send(res,error.status || 500,{error:error.status ? error.message : 'Не удалось выполнить запрос'});
  }
}).listen(Number(process.env.PORT || 4173),'127.0.0.1',() => {
  console.log('Школа: Перезагрузка — http://localhost:'+(process.env.PORT || 4173));
});
