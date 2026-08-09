import express from 'express';
import triggerWorkflowRun from './trigger-workflow-run';
import approveStep from './approve-step';
import webhookTrigger from './webhook-trigger';
import onNotify from './events/on-notify';
import onDbEvent from './events/on-db-event';
import scheduledTrigger from './cron/scheduled-trigger';

const app = express();
app.use(express.json());

// CORS for frontend
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Routes matching Nhost functions endpoints
app.post('/trigger-workflow-run', triggerWorkflowRun as any);
app.post('/approve-step', approveStep as any);
app.post('/webhook-trigger', webhookTrigger as any);
app.post('/events/on-notify', onNotify as any);
app.post('/events/on-db-event', onDbEvent as any);
app.post('/cron/scheduled-trigger', scheduledTrigger as any);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.send(`
    <html>
    <head><title>AI Workflow Builder - Functions API</title>
    <style>body{font-family:system-ui;background:#0a0a0f;color:#f8fafc;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
    .card{background:rgba(18,18,26,0.9);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:2rem 3rem;max-width:500px}
    h1{background:linear-gradient(135deg,#6366f1,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:0 0 1rem}
    .endpoint{background:rgba(0,0,0,0.3);padding:0.5rem 1rem;border-radius:8px;margin:0.25rem 0;font-family:monospace;font-size:0.85rem;color:#94a3b8}
    .status{color:#10b981;font-weight:600}</style></head>
    <body><div class="card">
    <h1>⚡ Functions API</h1>
    <p class="status">● Server Online</p>
    <p style="color:#94a3b8;font-size:0.9rem">AI Workflow Builder serverless functions</p>
    <h3 style="margin:1.5rem 0 0.5rem;font-size:0.9rem;color:#64748b">ENDPOINTS</h3>
    <div class="endpoint">POST /trigger-workflow-run</div>
    <div class="endpoint">POST /approve-step</div>
    <div class="endpoint">POST /webhook-trigger</div>
    <div class="endpoint">POST /events/on-notify</div>
    <div class="endpoint">POST /events/on-db-event</div>
    <div class="endpoint">POST /cron/scheduled-trigger</div>
    <div class="endpoint">GET  /health</div>
    </div></body></html>
  `);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Serverless Functions server running on http://localhost:${PORT}`);
});
