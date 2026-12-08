import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { sampleGrades } from './gradebook.js';

const directory = process.env.SCHOOL_DATA_DIR || (process.argv.includes('--demo') ? 'data/test' : 'data/school');
mkdirSync(directory, { recursive: true });
export const db = new DatabaseSync(join(directory, 'school.sqlite'));
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS schools (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    name TEXT NOT NULL,
    login TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    name TEXT NOT NULL,
    UNIQUE(school_id, name)
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    name TEXT NOT NULL,
    UNIQUE(school_id, name)
  );
  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY,
    account_id INTEGER NOT NULL REFERENCES accounts(id),
    role TEXT NOT NULL,
    class_id INTEGER REFERENCES classes(id),
    subject_id INTEGER REFERENCES subjects(id),
    CHECK (
      (role IN ('director','deputy') AND class_id IS NULL AND subject_id IS NULL)
      OR (role IN ('homeroom','student') AND class_id IS NOT NULL AND subject_id IS NULL)
      OR (role = 'teacher' AND class_id IS NOT NULL AND subject_id IS NOT NULL)
    )
  );
  CREATE UNIQUE INDEX IF NOT EXISTS assignment_scope
    ON assignments(account_id, role, coalesce(class_id, 0), coalesce(subject_id, 0));
  CREATE UNIQUE INDEX IF NOT EXISTS one_student_class
    ON assignments(account_id) WHERE role = 'student';
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    account_id INTEGER NOT NULL REFERENCES accounts(id),
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS invitations (
    token_hash TEXT PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    created_by INTEGER NOT NULL REFERENCES accounts(id),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    class_id INTEGER REFERENCES classes(id),
    subject_id INTEGER REFERENCES subjects(id),
    expires_at INTEGER NOT NULL,
    accepted_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS registration_requests (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('unverified','pending','approved','rejected')),
    token_hash TEXT UNIQUE,
    expires_at INTEGER,
    created_at INTEGER NOT NULL,
    reviewed_at INTEGER,
    reviewed_by INTEGER REFERENCES accounts(id),
    notification_failed INTEGER NOT NULL DEFAULT 0,
    UNIQUE(school_id,email)
  );
  CREATE TABLE IF NOT EXISTS test_mail (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    recipient TEXT NOT NULL,
    kind TEXT NOT NULL,
    link TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    class_id INTEGER NOT NULL REFERENCES classes(id),
    subject_id INTEGER NOT NULL REFERENCES subjects(id),
    student_id INTEGER NOT NULL REFERENCES accounts(id),
    teacher_id INTEGER NOT NULL REFERENCES accounts(id),
    value INTEGER NOT NULL CHECK(value BETWEEN 1 AND 5),
    title TEXT NOT NULL,
    date TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS school_practice (school_id INTEGER PRIMARY KEY REFERENCES schools(id), document TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS works (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    class_id INTEGER NOT NULL REFERENCES classes(id),
    subject_id INTEGER NOT NULL REFERENCES subjects(id),
    student_id INTEGER NOT NULL REFERENCES accounts(id),
    document TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS assessments (
    id INTEGER PRIMARY KEY,
    school_id INTEGER NOT NULL REFERENCES schools(id),
    class_id INTEGER NOT NULL REFERENCES classes(id),
    subject_id INTEGER NOT NULL REFERENCES subjects(id),
    document TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS assessments_scope ON assessments(school_id,class_id,subject_id);
  CREATE INDEX IF NOT EXISTS works_scope ON works(school_id,class_id,subject_id,student_id);
  CREATE INDEX IF NOT EXISTS gradebook_scope ON grades(school_id,class_id,subject_id,date);
`);

export const query = (sql, ...args) => db.prepare(sql).all(...args);
export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);

export function transaction(work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

export function passwordMatches(password, stored) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}

export function initDemo() {
  transaction(() => {
    if (one('SELECT id FROM schools LIMIT 1')) return;
    run('INSERT INTO schools VALUES (1, ?)', 'Демонстрационная школа');
    for (const name of ['7А', '7Б', '8А']) run('INSERT INTO classes (school_id,name) VALUES (1,?)', name);
    for (const name of ['Алгебра', 'Русский язык', 'История']) run('INSERT INTO subjects (school_id,name) VALUES (1,?)', name);
    const people = [
      ['Анна Смирнова','director'], ['Ирина Волкова','deputy'],
      ['Олег Морозов','teacher'], ['Саша Крылов','student'],
      ['Полина Соколова','polina'], ['Максим Лебедев','maxim'],
      ['Вера Климова','vera'], ['Лев Орлов','lev'],
    ];
    for (const [name,login] of people) {
      run('INSERT INTO accounts (school_id,name,login,password_hash) VALUES (1,?,?,?)',name,login+'@example.com',passwordHash('SchoolDemo2026!'));
    }
    const add = (account,role,classId=null,subjectId=null) =>
      run('INSERT INTO assignments (account_id,role,class_id,subject_id) VALUES (?,?,?,?)',account,role,classId,subjectId);
    add(1,'director');
    add(2,'deputy'); add(2,'homeroom',1); add(2,'teacher',1,2);
    add(3,'teacher',1,1); add(3,'teacher',2,1);
    add(4,'student',1); add(5,'student',1); add(6,'student',1);
    add(7,'student',2); add(8,'student',3);
  });
  transaction(() => {
    if (one('SELECT id FROM grades LIMIT 1')) return;
    if (!one("SELECT id FROM accounts WHERE id=4 AND login='student@example.com'")) return;
    for (const [student,group,subject,value,title,date,teacher] of sampleGrades) {
      run('INSERT INTO grades (school_id,student_id,class_id,subject_id,value,title,date,teacher_id) VALUES (1,?,?,?,?,?,?,?)',
        student,group,subject,value,title,date,teacher);
    }
  });
}
