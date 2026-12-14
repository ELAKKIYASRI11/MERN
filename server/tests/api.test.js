import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/staff_appointment_portal_test';
process.env.JWT_SECRET = 'test_jwt_secret_key';

const { default: app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { ensureDefaultAdmin } = await import('../src/seed/ensureAdmin.js');
const { default: Appointment } = await import('../src/models/Appointment.js');
const { default: AvailabilitySlot } = await import('../src/models/AvailabilitySlot.js');

function futureDate(days = 2) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

describe('Staff Appointment Booking Portal API', () => {
  let studentToken = '';
  let student2Token = '';
  let facultyToken = '';
  let faculty2Token = '';
  let adminToken = '';
  let facultyId = '';
  let faculty2Id = '';
  let slot1Id = '';
  let slot2Id = '';
  let faculty2OverlapSlotId = '';

  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
    await ensureDefaultAdmin();
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('registers students and faculty, rejects admin self-registration and duplicate emails', async () => {
    const adminReg = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fake@admin.edu',
      password: 'Password@123',
      role: 'admin',
      department: 'Admin'
    });
    assert.equal(adminReg.status, 400);

    const f1 = await request(app).post('/api/auth/register').send({
      name: 'Dr. Kavitha Menon',
      email: 'kavitha@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Computer Science',
      designation: 'Professor',
      officeRoom: 'CS-101'
    });
    assert.equal(f1.status, 201);
    facultyToken = f1.body.token;
    facultyId = f1.body.user.id;

    const f2 = await request(app).post('/api/auth/register').send({
      name: 'Prof. Suresh Babu',
      email: 'suresh@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Mathematics',
      designation: 'Assistant Professor'
    });
    assert.equal(f2.status, 201);
    faculty2Token = f2.body.token;
    faculty2Id = f2.body.user.id;

    const s1 = await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: 's1@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Computer Science',
      studentId: 'CS101'
    });
    assert.equal(s1.status, 201);
    studentToken = s1.body.token;

    const s2 = await request(app).post('/api/auth/register').send({
      name: 'Student Two',
      email: 's2@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Computer Science',
      studentId: 'CS102'
    });
    assert.equal(s2.status, 201);
    student2Token = s2.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Student Dup',
      email: 's1@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Computer Science'
    });
    assert.equal(dup.status, 409);
  });

  it('enforces dedicated admin login and role-based access control', async () => {
    const adminViaNormal = await request(app).post('/api/auth/login').send({
      email: 'admin@university.edu',
      password: process.env.ADMIN_PASSWORD || 'Admin@123'
    });
    assert.equal(adminViaNormal.status, 403);

    const studentViaAdmin = await request(app).post('/api/auth/admin/login').send({
      email: 's1@student.edu',
      password: 'Password@123'
    });
    assert.equal(studentViaAdmin.status, 403);

    const adminLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@university.edu',
      password: process.env.ADMIN_PASSWORD || 'Admin@123'
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const studentOnAdminOverview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentOnAdminOverview.status, 403);
  });

  it('allows faculty to create split availability slots and prevents overlaps', async () => {
    const slotDate = futureDate(2);
    const res = await request(app)
      .post('/api/slots')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        date: slotDate,
        startTime: '10:00',
        endTime: '11:00',
        slotDurationMinutes: 30
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.slots.length, 2);
    slot1Id = res.body.slots[0]._id;
    slot2Id = res.body.slots[1]._id;

    // Overlapping slot creation should fail with 409
    const overlapRes = await request(app)
      .post('/api/slots')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        date: slotDate,
        startTime: '10:15',
        endTime: '10:45'
      });
    assert.equal(overlapRes.status, 409);

    // Faculty 2 creates overlapping slot for student self-conflict check
    const f2Slot = await request(app)
      .post('/api/slots')
      .set('Authorization', `Bearer ${faculty2Token}`)
      .send({
        date: slotDate,
        startTime: '10:00',
        endTime: '10:30'
      });
    assert.equal(f2Slot.status, 201);
    faculty2OverlapSlotId = f2Slot.body.slots[0]._id;
  });

  it('supports faculty search and viewing available slots', async () => {
    const searchRes = await request(app).get('/api/faculty?search=Kavitha&department=Computer%20Science');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.faculty.length, 1);
    assert.equal(searchRes.body.faculty[0].availableSlotsCount, 2);

    const slotsRes = await request(app).get(`/api/slots/faculty/${facultyId}`);
    assert.equal(slotsRes.status, 200);
    assert.equal(slotsRes.body.slots.length, 2);
  });

  it('books appointments, blocks double-booking, and releases slot on rejection', async () => {
    const book1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        slotId: slot1Id,
        purpose: 'Discuss final-year project scope and architecture.'
      });
    assert.equal(book1.status, 201);
    assert.equal(book1.body.appointment.status, 'Pending');
    const apt1Id = book1.body.appointment._id;

    // Student 2 cannot book the already claimed slot
    const doubleBook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({
        slotId: slot1Id,
        purpose: 'Requesting same time slot for doubts.'
      });
    assert.equal(doubleBook.status, 409);

    // Student 1 cannot book another faculty at overlapping time
    const selfConflict = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        slotId: faculty2OverlapSlotId,
        purpose: 'Attempting overlapping meeting with another faculty.'
      });
    assert.equal(selfConflict.status, 409);

    // Faculty rejects appointment -> slot1Id should become available again
    const rejectRes = await request(app)
      .patch(`/api/appointments/${apt1Id}/status`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'Rejected',
        remarks: 'Reschedule to afternoon slot.'
      });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.appointment.status, 'Rejected');

    const slotAfterReject = await AvailabilitySlot.findById(slot1Id);
    assert.equal(slotAfterReject.isBooked, false);

    // Student 2 can now book the released slot!
    const rebook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({
        slotId: slot1Id,
        purpose: 'Career advice and internship guidance.'
      });
    assert.equal(rebook.status, 201);
  });

  it('handles accept -> complete -> rating workflow and updates faculty averageRating', async () => {
    const book = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        slotId: slot2Id,
        purpose: 'Review database schema normalization.'
      });
    assert.equal(book.status, 201);
    const aptId = book.body.appointment._id;

    // Rating before completion fails
    const earlyRate = await request(app)
      .post(`/api/appointments/${aptId}/rate`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 5 });
    assert.equal(earlyRate.status, 400);

    // Accept then Complete
    const accept = await request(app)
      .patch(`/api/appointments/${aptId}/status`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ status: 'Accepted' });
    assert.equal(accept.status, 200);

    const complete = await request(app)
      .patch(`/api/appointments/${aptId}/status`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ status: 'Completed', remarks: 'Schema approved.' });
    assert.equal(complete.status, 200);

    // Submit 5-star rating
    const rateRes = await request(app)
      .post(`/api/appointments/${aptId}/rate`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 5, feedback: 'Clear and actionable advice!' });
    assert.equal(rateRes.status, 200);
    assert.equal(rateRes.body.facultyRating.averageRating, 5);
    assert.equal(rateRes.body.facultyRating.totalRatings, 1);

    // Duplicate rating rejected
    const dupRate = await request(app)
      .post(`/api/appointments/${aptId}/rate`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 4 });
    assert.equal(dupRate.status, 409);
  });

  it('flags pending appointments > 48 hours via Check Now and lets admin resolve them', async () => {
    const overdueBook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        slotId: faculty2OverlapSlotId,
        purpose: 'Need urgent help with linear algebra assignment.'
      });
    assert.equal(overdueBook.status, 201);
    const overdueAptId = overdueBook.body.appointment._id;

    // Backdate createdAt to 50 hours ago directly in MongoDB to simulate an ignored request
    const fiftyHoursAgo = new Date(Date.now() - 50 * 60 * 60 * 1000);
    await Appointment.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(overdueAptId) },
      { $set: { createdAt: fiftyHoursAgo } }
    );

    const checkRes = await request(app)
      .post('/api/admin/escalations/check')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(checkRes.status, 200);
    assert.equal(checkRes.body.result.flaggedCount, 1);

    const escList = await request(app)
      .get('/api/admin/escalations')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(escList.status, 200);
    assert.equal(escList.body.escalations.length, 1);
    assert.equal(String(escList.body.escalations[0]._id), overdueAptId);

    const resolveRes = await request(app)
      .patch(`/api/admin/escalations/${overdueAptId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'force-reject',
        resolutionNote: 'Faculty on leave; slot released for rebooking.'
      });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.appointment.escalationResolved, true);
    assert.equal(resolveRes.body.appointment.status, 'Rejected');

    const releasedSlot = await AvailabilitySlot.findById(faculty2OverlapSlotId);
    assert.equal(releasedSlot.isBooked, false);

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.body.metrics.escalatedOpenCount, 0);
    assert.equal(overviewRes.body.metrics.overallAverageRating, 5);
  });
});
