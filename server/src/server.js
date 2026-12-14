import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import env from './config/env.js';
import { ensureDefaultAdmin } from './seed/ensureAdmin.js';
import { startEscalationScheduler, stopEscalationScheduler } from './services/escalationService.js';

async function startServer() {
  try {
    await connectDatabase(env.mongoUri);
    console.log('[Database] Connected to MongoDB');

    await ensureDefaultAdmin();
    startEscalationScheduler();
    console.log(
      `[EscalationScheduler] Hourly 48-hour escalation check active (threshold: ${env.escalationHours}h)`
    );

    const server = app.listen(env.port, () => {
      console.log(`[Server] Staff Appointment Portal API running on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      stopEscalationScheduler();
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('[Server] Startup failed:', error);
    process.exit(1);
  }
}

startServer();
