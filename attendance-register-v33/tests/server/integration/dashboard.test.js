import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { hasMongo, startHarness, seedAcademicWorld, isoDaysAgo } from './_harness.js';

const skip = hasMongo ? false : 'MONGO_TEST_URI is not set';
let h; let w;

before(async () => {
  if (!hasMongo) return;
  h = await startHarness('dash');
  w = await seedAcademicWorld(h.models);
  // Four records for today in the CSE class: 3 present, 1 absent => 75% this month.
  const date = new Date(`${isoDaysAgo(0)}T00:00:00.000Z`);
  const statuses = ['present', 'present', 'present', 'absent'];
  for (const [index, status] of statuses.entries()) {
    await h.models.Attendance.create({
      student: w.students[index % w.students.length]._id, subject: index < 3 ? w.subjectA._id : w.subjectB._id, class: w.classA._id, faculty: w.facultyA._id,
      date, dayOfWeek: 'x', periodOrder: index < 3 ? 1 : 2, periodName: `Period ${index < 3 ? 1 : 2}`, status,
    });
  }
});
after(async () => { if (h) await h.stop(); });

test('HOD dashboard returns a department overview that matches the database exactly', { skip }, async () => {
  const res = await h.api.get('/dashboard/hod', { user: w.hod });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const departments = res.data.departments;
  assert.ok(Array.isArray(departments) && departments.length === 2);
  const cse = departments.find((row) => row.code === 'CSE');
  const mech = departments.find((row) => row.code === 'MECH');
  assert.equal(cse.students, 3);
  assert.equal(cse.faculty, 2);
  assert.equal(cse.classes, 1);
  assert.equal(cse.monthRecords, 4);
  assert.equal(cse.monthPercentage, 75);
  assert.equal(mech.students, 1);
  assert.equal(mech.faculty, 0);
  assert.equal(mech.classes, 1);
  assert.equal(mech.monthRecords, 0);
  assert.equal(mech.monthPercentage, null, 'no records means no percentage, never 0 or invented');
  // Same truth as the live collections.
  assert.equal(cse.students, await h.models.User.countDocuments({ role: 'user', isActive: true, department: w.dept._id }));
  assert.equal(cse.monthRecords, await h.models.Attendance.countDocuments({ class: w.classA._id }));
});

test('department overview is HOD-only', { skip }, async () => {
  for (const user of [w.facultyA, w.students[0]]) {
    const res = await h.api.get('/dashboard/hod', { user });
    assert.equal(res.status, 403);
    assert.equal(res.body?.data?.departments, undefined);
  }
  assert.equal((await h.api.get('/dashboard/hod')).status, 401);
});

test('faculty and student dashboards still return their documented payloads', { skip }, async () => {
  const faculty = await h.api.get('/dashboard/faculty', { user: w.facultyA });
  assert.equal(faculty.status, 200);
  for (const key of ['todaySchedule', 'recentCorrections', 'correctionsLastWeek', 'subjects', 'dayOfWeek']) assert.ok(key in faculty.data, key);
  const student = await h.api.get('/dashboard/student', { user: w.students[0] });
  assert.equal(student.status, 200);
  for (const key of ['overall', 'subjectWise', 'monthly', 'recentHistory', 'timetable']) assert.ok(key in student.data, key);
});
