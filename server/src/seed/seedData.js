import { connectDatabase, disconnectDatabase } from '../config/db.js';
import env from '../config/env.js';
import Appointment from '../models/Appointment.js';
import AvailabilitySlot from '../models/AvailabilitySlot.js';
import EscalationLog from '../models/EscalationLog.js';
import User from '../models/User.js';
import { recalculateFacultyRating } from '../services/ratingService.js';
import { ensureDefaultAdmin } from './ensureAdmin.js';

function offsetDate(daysAhead) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function seed() {
  await connectDatabase(env.mongoUri);
  console.log('[Seed] Connected to MongoDB');

  await Promise.all([
    Appointment.deleteMany({}),
    AvailabilitySlot.deleteMany({}),
    EscalationLog.deleteMany({}),
    User.deleteMany({})
  ]);

  await ensureDefaultAdmin();

  const faculty = await User.create([
    {
      name: 'Dr. Ananya Krishnan',
      email: 'ananya.krishnan@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Computer Science',
      designation: 'Associate Professor',
      officeRoom: 'CS Block - Room 304',
      bio: 'Specializes in Distributed Systems, Cloud Computing, and Final-Year Capstone Mentoring.'
    },
    {
      name: 'Prof. Rajeshwari Nair',
      email: 'rajeshwari.nair@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Computer Science',
      designation: 'Assistant Professor',
      officeRoom: 'CS Block - Room 212',
      bio: 'Guides students in Full-Stack Web Engineering, Databases, and Career Readiness.'
    },
    {
      name: 'Dr. Vikramaditya Rao',
      email: 'vikram.rao@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Electronics & Communication',
      designation: 'Professor',
      officeRoom: 'EC Wing - Room 108',
      bio: 'Embedded Systems, IoT Hardware Prototyping, and Research Paper Reviews.'
    },
    {
      name: 'Dr. Meera Deshmukh',
      email: 'meera.deshmukh@university.edu',
      password: 'Password@123',
      role: 'faculty',
      department: 'Mathematics',
      designation: 'Associate Professor',
      officeRoom: 'Science Block - Room 401',
      bio: 'Linear Algebra, Probability Modeling, and Academic Doubt Clarification.'
    }
  ]);

  const students = await User.create([
    {
      name: 'Elakkiyasri S',
      email: 'elakkiya@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Computer Science',
      studentId: 'CS2023042'
    },
    {
      name: 'Arjun Karthik',
      email: 'arjun@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Computer Science',
      studentId: 'CS2023019'
    },
    {
      name: 'Priya Dharshini',
      email: 'priya@student.edu',
      password: 'Password@123',
      role: 'student',
      department: 'Electronics & Communication',
      studentId: 'EC2023088'
    }
  ]);

  const tomorrow = offsetDate(1);
  const dayAfter = offsetDate(2);
  const threeDays = offsetDate(3);
  const pastDay = offsetDate(-3);
  const pastDay2 = offsetDate(-2);

  // Create slots for all faculty members
  const createdSlots = await AvailabilitySlot.insertMany([
    // Dr. Ananya upcoming slots
    { faculty: faculty[0]._id, date: tomorrow, startTime: '10:00', endTime: '10:30', isBooked: false },
    { faculty: faculty[0]._id, date: tomorrow, startTime: '10:30', endTime: '11:00', isBooked: true },
    { faculty: faculty[0]._id, date: tomorrow, startTime: '11:00', endTime: '11:30', isBooked: false },
    { faculty: faculty[0]._id, date: dayAfter, startTime: '14:00', endTime: '14:30', isBooked: true },
    { faculty: faculty[0]._id, date: dayAfter, startTime: '14:30', endTime: '15:00', isBooked: false },

    // Prof. Rajeshwari upcoming slots
    { faculty: faculty[1]._id, date: tomorrow, startTime: '09:30', endTime: '10:00', isBooked: false },
    { faculty: faculty[1]._id, date: tomorrow, startTime: '10:00', endTime: '10:30', isBooked: true },
    { faculty: faculty[1]._id, date: dayAfter, startTime: '15:00', endTime: '15:30', isBooked: false },
    { faculty: faculty[1]._id, date: threeDays, startTime: '11:00', endTime: '11:30', isBooked: false },

    // Dr. Vikramaditya upcoming slots
    { faculty: faculty[2]._id, date: tomorrow, startTime: '13:00', endTime: '13:30', isBooked: true },
    { faculty: faculty[2]._id, date: tomorrow, startTime: '13:30', endTime: '14:00', isBooked: false },
    { faculty: faculty[2]._id, date: threeDays, startTime: '16:00', endTime: '16:30', isBooked: false },

    // Dr. Meera upcoming slots
    { faculty: faculty[3]._id, date: dayAfter, startTime: '10:00', endTime: '10:30', isBooked: false },
    { faculty: faculty[3]._id, date: threeDays, startTime: '10:30', endTime: '11:00', isBooked: false },

    // Historical slots for completed appointments
    { faculty: faculty[0]._id, date: pastDay, startTime: '10:00', endTime: '10:30', isBooked: true },
    { faculty: faculty[1]._id, date: pastDay, startTime: '11:00', endTime: '11:30', isBooked: true },
    { faculty: faculty[2]._id, date: pastDay2, startTime: '15:00', endTime: '15:30', isBooked: true }
  ]);

  const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

  // Create sample appointments across all lifecycle stages
  const acceptedApt = await Appointment.create({
    student: students[0]._id,
    faculty: faculty[0]._id,
    slot: createdSlots[1]._id,
    date: tomorrow,
    startTime: '10:30',
    endTime: '11:00',
    purpose: 'Final-year project architecture review and cloud deployment plan.',
    status: 'Accepted',
    facultyRemarks: 'Please bring your ER diagram and API specifications.'
  });

  // Recent pending request (< 48h)
  const freshPendingApt = await Appointment.create({
    student: students[1]._id,
    faculty: faculty[0]._id,
    slot: createdSlots[3]._id,
    date: dayAfter,
    startTime: '14:00',
    endTime: '14:30',
    purpose: 'Doubt clarification regarding distributed consensus algorithms.',
    status: 'Pending'
  });

  // Overdue pending request (> 48h) - ready for automated/manual escalation check!
  const overduePendingApt = await Appointment.create({
    student: students[0]._id,
    faculty: faculty[1]._id,
    slot: createdSlots[6]._id,
    date: tomorrow,
    startTime: '10:00',
    endTime: '10:30',
    purpose: 'Need approval signature for summer internship credit transfer.',
    status: 'Pending',
    createdAt: hoursAgo(54),
    updatedAt: hoursAgo(54)
  });

  // Another overdue pending request already flagged for admin review demo
  const escalatedApt = await Appointment.create({
    student: students[2]._id,
    faculty: faculty[2]._id,
    slot: createdSlots[9]._id,
    date: tomorrow,
    startTime: '13:00',
    endTime: '13:30',
    purpose: 'Hardware lab access permission for IoT capstone prototype.',
    status: 'Pending',
    isEscalated: true,
    escalatedAt: hoursAgo(3),
    createdAt: hoursAgo(52),
    updatedAt: hoursAgo(3)
  });

  // Completed & rated appointments
  await Appointment.create([
    {
      student: students[0]._id,
      faculty: faculty[0]._id,
      slot: createdSlots[14]._id,
      date: pastDay,
      startTime: '10:00',
      endTime: '10:30',
      purpose: 'Capstone topic selection and literature survey feedback.',
      status: 'Completed',
      facultyRemarks: 'Topic approved. Proceed with problem statement draft.',
      completedAt: hoursAgo(60),
      rating: 5,
      feedback: 'Very clear guidance and practical project milestones!',
      ratedAt: hoursAgo(55)
    },
    {
      student: students[1]._id,
      faculty: faculty[1]._id,
      slot: createdSlots[15]._id,
      date: pastDay,
      startTime: '11:00',
      endTime: '11:30',
      purpose: 'Career guidance on software engineering internship preparation.',
      status: 'Completed',
      facultyRemarks: 'Shared resume checklist and mock interview resources.',
      completedAt: hoursAgo(48),
      rating: 4,
      feedback: 'Helpful tips on structuring system design answers.',
      ratedAt: hoursAgo(45)
    },
    {
      student: students[2]._id,
      faculty: faculty[2]._id,
      slot: createdSlots[16]._id,
      date: pastDay2,
      startTime: '15:00',
      endTime: '15:30',
      purpose: 'Assignment 3 circuit simulation troubleshooting.',
      status: 'Completed',
      facultyRemarks: 'Resolved timing mismatch in the simulation testbench.',
      completedAt: hoursAgo(36),
      rating: 5,
      feedback: 'Patiently walked through every step of debugging.',
      ratedAt: hoursAgo(34)
    }
  ]);

  await AvailabilitySlot.findByIdAndUpdate(createdSlots[1]._id, { currentAppointment: acceptedApt._id });
  await AvailabilitySlot.findByIdAndUpdate(createdSlots[3]._id, { currentAppointment: freshPendingApt._id });
  await AvailabilitySlot.findByIdAndUpdate(createdSlots[6]._id, { currentAppointment: overduePendingApt._id });
  await AvailabilitySlot.findByIdAndUpdate(createdSlots[9]._id, { currentAppointment: escalatedApt._id });

  // Recalculate faculty average ratings
  for (const member of faculty) {
    await recalculateFacultyRating(member._id);
  }

  console.log('[Seed] Seeded Admin, 4 Faculty, 3 Students, Availability Slots, and Appointments.');
  console.log('[Seed] Demo Credentials:');
  console.log(`       Admin:   ${env.adminEmail} / ${env.adminPassword}`);
  console.log('       Faculty: ananya.krishnan@university.edu / Password@123');
  console.log('       Student: elakkiya@student.edu / Password@123');

  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error('[Seed] Error:', error);
  await disconnectDatabase();
  process.exit(1);
});
