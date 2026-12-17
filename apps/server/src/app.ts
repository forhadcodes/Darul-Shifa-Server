import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { getDb } from './config/db.ts';
import { env } from './config/env.ts';
import { errorHandler, notFound } from './middleware/error.ts';
import { adminRouter } from './routes/admin.routes.ts';
import { aiRouter } from './routes/ai.routes.ts';
import { analyticsRouter } from './routes/analytics.routes.ts';
import { appointmentsRouter } from './routes/appointments.routes.ts';
import { authCheckRouter } from './routes/authCheck.routes.ts';
import { doctorsRouter } from './routes/doctors.routes.ts';
import { miscRouter } from './routes/misc.routes.ts';
import { operatorRouter } from './routes/operator.routes.ts';
import { paymentsRouter, paymentsWebhookRouter } from './routes/payments.routes.ts';
import { slotsRouter } from './routes/slots.routes.ts';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(paymentsWebhookRouter);
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/', async (_req, res) => {
  try {
    await getDb().command({ ping: 1 });
    res.json({ message: 'Darul Shifa Doctor Portal is Running Successfully' });
  } catch {
    res.json({ message: 'Darul Shifa Doctor Portal is running without a database connection' });
  }
});

app.get('/api/health', async (_req, res) => {
  try {
    await getDb().command({ ping: 1 });
    res.json({
      status: 'ok',
      db: 'connected',
      message: 'Darul Shifa Doctor Portal is Running Successfully',
    });
  } catch {
    res.json({ status: 'ok', db: 'disconnected' });
  }
});

app.use(authCheckRouter);
app.use(doctorsRouter);
app.use(slotsRouter);
app.use(appointmentsRouter);
app.use(operatorRouter);
app.use(paymentsRouter);
app.use(analyticsRouter);
app.use(adminRouter);
app.use(miscRouter);
app.use(aiRouter);

app.use(notFound);
app.use(errorHandler);
