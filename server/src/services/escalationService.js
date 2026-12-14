import cron from 'node-cron';
import env from '../config/env.js';
import Appointment from '../models/Appointment.js';
import EscalationLog from '../models/EscalationLog.js';

let scheduledTask = null;

/**
 * Scans for pending appointments older than `thresholdHours` (default 48h)
 * that have not yet been escalated, flags them, and stores an audit log entry.
 */
export async function runEscalationCheck({
  triggeredBy = 'scheduler',
  triggeredByUser = null,
  thresholdHours = env.escalationHours
} = {}) {
  const cutoffDate = new Date(Date.now() - thresholdHours * 60 * 60 * 1000);

  const overdueAppointments = await Appointment.find({
    status: 'Pending',
    isEscalated: false,
    createdAt: { $lte: cutoffDate }
  }).select('_id');

  const overdueIds = overdueAppointments.map((doc) => doc._id);
  const checkedAt = new Date();

  if (overdueIds.length > 0) {
    await Appointment.updateMany(
      { _id: { $in: overdueIds } },
      {
        $set: {
          isEscalated: true,
          escalatedAt: checkedAt
        }
      }
    );
  }

  const logEntry = await EscalationLog.create({
    triggeredBy,
    triggeredByUser,
    checkedAt,
    flaggedCount: overdueIds.length,
    flaggedAppointmentIds: overdueIds
  });

  return {
    checkedAt,
    thresholdHours,
    flaggedCount: overdueIds.length,
    flaggedAppointmentIds: overdueIds,
    logId: logEntry._id
  };
}

/**
 * Starts the hourly background escalation cron job (equivalent to Spring @Scheduled every hour).
 */
export function startEscalationScheduler() {
  if (scheduledTask) {
    return scheduledTask;
  }

  // Run at minute 0 of every hour
  scheduledTask = cron.schedule('0 * * * *', async () => {
    try {
      const result = await runEscalationCheck({ triggeredBy: 'scheduler' });
      if (result.flaggedCount > 0) {
        console.log(
          `[EscalationScheduler] Flagged ${result.flaggedCount} overdue pending appointment(s) at ${result.checkedAt.toISOString()}`
        );
      }
    } catch (error) {
      console.error('[EscalationScheduler] Failed to run escalation check:', error.message);
    }
  });

  return scheduledTask;
}

export function stopEscalationScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
