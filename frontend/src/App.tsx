import { FormEvent, useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiClient } from './api';
import {
  NotificationChannel,
  NotificationPriority,
  NotificationRecord,
  Preference,
  SendNotificationResponse,
  QueueMetricsResponse,
  User,
  LoadEnqueueRequest,
  NotificationSummary,
  QueueConfig,
} from './types';
import './styles.css';

type FlashTone = 'neutral' | 'success' | 'error';

const channelOptions: NotificationChannel[] = ['EMAIL', 'SMS', 'PUSH'];
const priorityOptions: NotificationPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

export default function App() {
  const [apiBase, setApiBase] = useState(
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:3000/api',
  );
  const [flash, setFlash] = useState<{ tone: FlashTone; title: string; detail: string }>({
    tone: 'neutral',
    title: 'Ready to operate',
    detail: 'Create or fetch a user, tune preferences, dispatch a notification, then trace it.',
  });
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [busy, setBusy] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [preference, setPreference] = useState<Preference | null>(null);
  const [sendResult, setSendResult] = useState<SendNotificationResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [allNotifications, setAllNotifications] = useState<NotificationRecord[]>([]);
  const [notifTotal, setNotifTotal] = useState<number>(0);
  const [notifPage, setNotifPage] = useState<number>(1);
  const [notifPageSize, setNotifPageSize] = useState<number>(20);
  const [notifChannel, setNotifChannel] = useState<string>('ALL');
  const [notifStatus, setNotifStatus] = useState<string>('ALL');
  const [notifUserId, setNotifUserId] = useState<string>('');
  const [notifRequestId, setNotifRequestId] = useState<string>('');
  const [queueConfigs, setQueueConfigs] = useState<QueueConfig[]>([]);
  const [queueForm, setQueueForm] = useState<{ channel: NotificationChannel; max: number; duration: number }>({
    channel: 'EMAIL',
    max: 100,
    duration: 60_000,
  });
  const [metricsHistory, setMetricsHistory] = useState<Record<string, number[]>>({});
  const swaggerUrl = useMemo(
    () => apiBase.replace(/\/api$/, '') + '/docs',
    [apiBase],
  );
  const [queueMetrics, setQueueMetrics] = useState<QueueMetricsResponse | null>(null);
  const [summary, setSummary] = useState<NotificationSummary | null>(null);
  const [page, setPage] = useState<'dashboard' | 'load' | 'users' | 'dispatch' | 'notifications'>(
    'dashboard',
  );

  const [userForm, setUserForm] = useState({
    email: 'abinash@example.com',
    phoneNumber: '+919876543210',
    pushToken: '',
  });
  const [userLookupId, setUserLookupId] = useState('');
  const [prefForm, setPrefForm] = useState({
    userId: '',
    emailEnabled: true,
    smsEnabled: true,
    pushEnabled: false,
  });
  const [notificationForm, setNotificationForm] = useState({
    userId: '',
    channels: ['EMAIL', 'SMS'] as NotificationChannel[],
    message: 'Your OTP is 123456',
    priority: 'HIGH' as NotificationPriority,
    requestId: createRequestId(),
  });
  const [traceRequestId, setTraceRequestId] = useState('');
  const [traceUserId, setTraceUserId] = useState('');
  const [loadCount, setLoadCount] = useState(20000);
  const [loadSplit, setLoadSplit] = useState({ email: 20000, sms: 0, push: 0 });
  const [loadUserIdsText, setLoadUserIdsText] = useState('');
  const [loadDlqCount, setLoadDlqCount] = useState(0);
  const [dlqCount, setDlqCount] = useState(20);

  const stats = useMemo(() => {
    if (summary) {
      return {
        sent: summary.sent,
        pending: summary.pending,
        failed: summary.failed + summary.dlq,
        total: summary.total,
      };
    }
    const sent = notifications.filter((n) => n.status === 'SENT').length;
    const pending = notifications.filter((n) => n.status === 'PENDING').length;
    const failed = notifications.filter((n) => n.status === 'FAILED' || n.status === 'DLQ').length;
    return { sent, pending, failed, total: notifications.length };
  }, [notifications, summary]);

  useEffect(() => {
    const normalized = apiBase.replace(/\/+$/, '');
    const socketBase = normalized.replace(/\/api$/, '');
    const socket: Socket = io(socketBase, { transports: ['websocket', 'polling'] });
    socket.on('queue_metrics', (payload: QueueMetricsResponse) => {
      setQueueMetrics(payload);
      setSocketConnected(true);
    });
    socket.on('connect_error', (err) => {
      console.error('Queue socket error', err);
      setFlash({
        tone: 'error',
        title: 'Live queue feed disconnected',
        detail: 'Falling back to manual refresh — check API base and CORS.',
      });
      setSocketConnected(false);
    });
    socket.on('disconnect', () => {
      setSocketConnected(false);
    });
    return () => {
      socket.disconnect();
    };
  }, [apiBase]);

  // Fallback polling if websocket isn’t delivering
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const [metrics, sums, list, configs] = await Promise.all([
          apiClient.getQueueMetrics(),
          apiClient.getNotificationSummary(),
          apiClient.getNotifications({
            page: notifPage,
            pageSize: notifPageSize,
            channel: notifChannel === 'ALL' ? undefined : notifChannel,
            status: notifStatus === 'ALL' ? undefined : notifStatus,
            userId: notifUserId || undefined,
            requestId: notifRequestId || undefined,
          }),
          apiClient.getQueueConfig(),
        ]);
        if (!cancelled) {
          setQueueMetrics(metrics);
          setSummary(sums);
          setAllNotifications(list.data);
          setNotifTotal(list.total);
          setQueueConfigs(configs);
          // update sparklines
          setMetricsHistory((prev) => {
            const next = { ...prev };
            metrics.queues.forEach((q) => {
              const series = next[q.name] ?? [];
              const updated = [...series, q.inFlight].slice(-30);
              next[q.name] = updated;
            });
            return next;
          });
        }
      } catch (err) {
        if (!cancelled) console.error('Queue metrics polling error', err);
      }
    };
    const id = window.setInterval(poll, 3000);
    poll();
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [apiBase, notifPage, notifPageSize, notifChannel, notifStatus, notifUserId, notifRequestId]);

  const handleEnqueueLoad = (event: FormEvent) => {
    event.preventDefault();
    run('enqueue-load', async () => {
      try {
        const userIds = loadUserIdsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const totalRequested = loadSplit.email + loadSplit.sms + loadSplit.push;
        const fallbackCount = totalRequested || loadCount;
        if (fallbackCount <= 0) {
          throw new Error('Set at least one job to enqueue');
        }
        const payload: LoadEnqueueRequest = {
          count: fallbackCount,
          emailCount: loadSplit.email,
          smsCount: loadSplit.sms,
          pushCount: loadSplit.push,
          dlqCount: loadDlqCount,
          ...(userIds.length ? { userIds } : {}),
        };
        const res = await apiClient.enqueueLoad(payload);
        setSuccess(
          'Burst enqueued',
          `${res.accepted} jobs — email ${res.breakdown.email}, sms ${res.breakdown.sms}, push ${res.breakdown.push}, dlq ${res.breakdown.dlq ?? 0}`,
        );
      } catch (err) {
        setError('Enqueue failed', err);
      }
    });
  };

  const handleEnqueueDlq = (event: FormEvent) => {
    event.preventDefault();
    run('enqueue-dlq', async () => {
      try {
        const res = await apiClient.enqueueDlq({ count: dlqCount });
        setSuccess('DLQ seeded', `${res.accepted} dead-letter jobs added`);
      } catch (err) {
        setError('DLQ enqueue failed', err);
      }
    });
  };

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(label);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  };

  const setSuccess = (title: string, detail: string) =>
    setFlash({ tone: 'success', title, detail });
  const setError = (title: string, error: unknown) =>
    setFlash({
      tone: 'error',
      title,
      detail: error instanceof Error ? error.message : 'Unexpected error',
    });

  const handleCreateUser = (event: FormEvent) => {
    event.preventDefault();
    run('create-user', async () => {
      try {
        const created = await apiClient.createUser(userForm);
        setUser(created);
        setPrefForm((prev) => ({ ...prev, userId: created.id }));
        setNotificationForm((prev) => ({ ...prev, userId: created.id }));
        setTraceUserId(created.id);
        setSuccess('User created', `User ${created.email} is ready for notifications.`);
      } catch (err) {
        setError('Create failed', err);
      }
    });
  };

  const handleFetchUser = (event: FormEvent) => {
    event.preventDefault();
    run('fetch-user', async () => {
      try {
        const fetched = await apiClient.getUser(userLookupId.trim());
        setUser(fetched);
        setPrefForm((prev) => ({ ...prev, userId: fetched.id }));
        setNotificationForm((prev) => ({ ...prev, userId: fetched.id }));
        setTraceUserId(fetched.id);
        setSuccess('User loaded', `User ${fetched.email} loaded successfully.`);
      } catch (err) {
        setError('Fetch failed', err);
      }
    });
  };

  const handleSavePreferences = (event: FormEvent) => {
    event.preventDefault();
    run('save-prefs', async () => {
      try {
        const saved = await apiClient.upsertPreferences(prefForm.userId, {
          emailEnabled: prefForm.emailEnabled,
          smsEnabled: prefForm.smsEnabled,
          pushEnabled: prefForm.pushEnabled,
        });
        setPreference(saved);
        setSuccess('Preferences saved', 'Channel rules updated.');
      } catch (err) {
        setError('Save failed', err);
      }
    });
  };

  const handleSendNotification = (event: FormEvent) => {
    event.preventDefault();
    run('send', async () => {
      try {
        const res = await apiClient.sendNotification(notificationForm);
        setSendResult(res);
        setTraceRequestId(res.requestId);
        const records = await apiClient.getNotificationsByRequestId(res.requestId);
        setNotifications(records);
        setSuccess(
          'Notification queued',
          `Accepted channels: ${res.acceptedChannels.join(', ') || 'none'}. Timeline refreshed.`,
        );
      } catch (err) {
        setError('Send failed', err);
      }
    });
  };

  const handleTraceRequest = (event: FormEvent) => {
    event.preventDefault();
    run('trace-request', async () => {
      try {
        const records = await apiClient.getNotificationsByRequestId(traceRequestId.trim());
        setNotifications(records);
        setSuccess('Request traced', `Found ${records.length} record(s)`);
      } catch (err) {
        setError('Trace failed', err);
      }
    });
  };

  const handleTraceUser = (event: FormEvent) => {
    event.preventDefault();
    run('trace-user', async () => {
      try {
        const records = await apiClient.getNotificationsByUserId(traceUserId.trim());
        setNotifications(records);
        setSuccess('User traced', `Found ${records.length} record(s)`);
      } catch (err) {
        setError('Trace failed', err);
      }
    });
  };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Notification Control Console</p>
          <h1>Operate users, preferences, and notifications from one screen.</h1>
          <p className="lede">
            Point to your API, create or fetch a user, lock in channel rules, dispatch, and trace
            activity with zero code.
          </p>
          <div className="api-bar">
            <label>API Base</label>
            <input
              value={apiBase}
              onChange={(e) => setApiBase(e.target.value)}
              onBlur={(e) => {
                const trimmed = e.target.value.replace(/\/+$/, '');
                setApiBase(trimmed);
                import.meta.env.VITE_API_BASE_URL = trimmed;
              }}
            />
          </div>
        </div>
        <div className={`flash flash-${flash.tone}`}>
          <strong>{flash.title}</strong>
          <p>{flash.detail}</p>
        </div>
      </header>

      <nav className="tabs">
        {(
          [
            ['dashboard', 'Dashboard'],
            ['load', 'Load Test'],
            ['users', 'Users & Prefs'],
            ['dispatch', 'Dispatch & Trace'],
            ['notifications', 'Notifications'],
            ['queue', 'Queue Config'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={page === id ? 'tab active' : 'tab'}
            onClick={() => setPage(id)}
            type="button"
          >
            {label}
          </button>
        ))}
        <button className="tab ghost-link" type="button" onClick={() => window.open(swaggerUrl, '_blank')}>
          Swagger Docs
        </button>
      </nav>

      {page === 'dashboard' && (
        <>
          <section className="cta-row">
            <button className="cta-card" type="button" onClick={() => setPage('dispatch')}>
              <div className="cta-kicker">Send</div>
              <div className="cta-title">Dispatch a notification</div>
              <div className="cta-text">Target a user, set channels, and trace delivery.</div>
            </button>
            <button className="cta-card" type="button" onClick={() => setPage('load')}>
              <div className="cta-kicker">Load</div>
              <div className="cta-title">Run a load burst</div>
              <div className="cta-text">Enqueue up to 200k jobs to stress queues.</div>
            </button>
            <button className="cta-card" type="button" onClick={() => window.open(swaggerUrl, '_blank')}>
              <div className="cta-kicker">Docs</div>
              <div className="cta-title">Open Swagger</div>
              <div className="cta-text">Explore the API surface and test endpoints.</div>
            </button>
          </section>

          <section className="metric-row">
            <Metric label="Sent" value={stats.sent} tone="good" />
            <Metric label="Pending" value={stats.pending} tone="warn" />
            <Metric label="Failed/DLQ" value={stats.failed} tone="bad" />
            <Metric label="Accepted" value={summary?.total ?? stats.total ?? 0} tone="neutral" />
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Queue Metrics</h3>
              <span className="mono" style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                {socketConnected ? 'Live via WebSocket' : 'Live feed offline — retrying & polling'}
              </span>
              <button className="ghost" type="button" onClick={() => setNotifPage((p) => p)}>
                Refresh now
              </button>
            </div>
            {queueMetrics ? (
              <>
                <div className="queue-tiles">
                  {queueMetrics.queues.map((queue) => (
                    <div
                      key={queue.name}
                      className="queue-tile"
                      style={{ background: gradientForQueue(queue.name) }}
                    >
                      <div className="queue-head">
                        <span className="queue-chip">{queue.name}</span>
                        <span className="queue-sub mono">
                          waiting {queue.waiting} · active {queue.active} · failed {queue.failed}
                        </span>
                      </div>
                      <div className="queue-main">
                        <div>
                          <p className="queue-label">In flight</p>
                          <p className="queue-value">{queue.inFlight}</p>
                        </div>
                        <div>
                          <p className="queue-label">Queued</p>
                          <p className="queue-value">{queue.queued}</p>
                        </div>
                      </div>
                      <MiniBars
                        points={metricsHistory[queue.name] ?? []}
                        color={colorForQueue(queue.name)}
                        label="Last 30 samples"
                      />
                    </div>
                  ))}
                </div>
                <p className="mono queue-totals">
                  Totals — queued: {queueMetrics.totals.queued} · in-flight: {queueMetrics.totals.inFlight} · failed: {queueMetrics.totals.failed}
                </p>
              </>
            ) : (
              <p style={{ margin: 0, color: '#6b7280' }}>Loading queue metrics…</p>
            )}
          </section>
        </>
      )}

      {page === 'load' && (
        <>
          <section className="card">
            <div className="card-head">
              <h3>Load Test (bulk enqueue)</h3>
              <span className="mono" style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                Server-side bulk add using BullMQ addBulk
              </span>
            </div>
            <form className="card-body" onSubmit={handleEnqueueLoad}>
              <Field label="Jobs to enqueue (max 200,000)">
                <input
                  type="number"
                  value={loadCount}
                  min={1}
                  max={200000}
                  step={100}
                  onChange={(e) => setLoadCount(Number(e.target.value))}
                  required
                />
              </Field>
              <div className="grid split">
                <Field label="Email jobs">
                  <input
                    type="number"
                    value={loadSplit.email}
                    min={0}
                    max={200000}
                    step={100}
                    onChange={(e) => setLoadSplit((c) => ({ ...c, email: Number(e.target.value) }))}
                  />
                </Field>
                <Field label="SMS jobs">
                  <input
                    type="number"
                    value={loadSplit.sms}
                    min={0}
                    max={200000}
                    step={100}
                    onChange={(e) => setLoadSplit((c) => ({ ...c, sms: Number(e.target.value) }))}
                  />
                </Field>
                <Field label="Push jobs">
                  <input
                    type="number"
                    value={loadSplit.push}
                    min={0}
                    max={200000}
                    step={100}
                    onChange={(e) => setLoadSplit((c) => ({ ...c, push: Number(e.target.value) }))}
                  />
                </Field>
                <Field label="DLQ samples">
                  <input
                    type="number"
                    value={loadDlqCount}
                    min={0}
                    max={5000}
                    step={10}
                    onChange={(e) => setLoadDlqCount(Number(e.target.value))}
                  />
                </Field>
              </div>
              <p className="mono" style={{ margin: 0, color: '#6b7280' }}>
                Split counts override total; fallback total used only if all channel counts are zero.
              </p>
              <Field label="User IDs (optional, comma-separated UUIDs; round-robin)">
                <input
                  value={loadUserIdsText}
                  onChange={(e) => setLoadUserIdsText(e.target.value)}
                  placeholder="id-1, id-2, id-3"
                />
              </Field>
              <button type="submit" disabled={busy === 'enqueue-load'}>
                {busy === 'enqueue-load' ? 'Enqueuing...' : 'Enqueue burst'}
              </button>
              <p className="mono" style={{ margin: 0, color: '#6b7280' }}>
                Tip: fire 5×20k to demonstrate 100K+; watch queue depth above drain over time.
              </p>
            </form>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Seed Dead Letter Queue</h3>
              <span className="mono" style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                Adds synthetic failed jobs for demo
              </span>
            </div>
            <form className="card-body" onSubmit={handleEnqueueDlq}>
              <Field label="DLQ jobs to add (max 500)">
                <input
                  type="number"
                  value={dlqCount}
                  min={1}
                  max={500}
                  step={5}
                  onChange={(e) => setDlqCount(Number(e.target.value))}
                  required
                />
              </Field>
              <button type="submit" disabled={busy === 'enqueue-dlq'}>
                {busy === 'enqueue-dlq' ? 'Seeding...' : 'Seed DLQ'}
              </button>
              <p className="mono" style={{ margin: 0, color: '#6b7280' }}>
                Watch DLQ queue metrics update live.
              </p>
            </form>
          </section>
        </>
      )}

      {page === 'users' && (
        <>
          <section className="grid two-col">
            <Card title="Create User" onSubmit={handleCreateUser} busy={busy === 'create-user'}>
              <Field label="Email">
                <input
                  value={userForm.email}
                  onChange={(e) => setUserForm((c) => ({ ...c, email: e.target.value }))}
                  required
                  type="email"
                />
              </Field>
              <Field label="Phone number">
                <input
                  value={userForm.phoneNumber}
                  onChange={(e) => setUserForm((c) => ({ ...c, phoneNumber: e.target.value }))}
                  placeholder="+919876543210"
                />
              </Field>
              <Field label="Push token">
                <input
                  value={userForm.pushToken}
                  onChange={(e) => setUserForm((c) => ({ ...c, pushToken: e.target.value }))}
                  placeholder="firebase-device-token"
                />
              </Field>
              <button type="submit">{busy === 'create-user' ? 'Creating...' : 'Create user'}</button>
            </Card>

            <Card title="Fetch User" onSubmit={handleFetchUser} busy={busy === 'fetch-user'}>
              <Field label="User id">
                <input
                  value={userLookupId}
                  onChange={(e) => setUserLookupId(e.target.value)}
                  required
                  placeholder="Paste a user UUID"
                />
              </Field>
              <button type="submit">{busy === 'fetch-user' ? 'Loading...' : 'Fetch user'}</button>
              <Snapshot
                title="Active user"
                rows={[
                  ['Email', user?.email ?? 'None'],
                  ['User ID', user?.id ?? '—'],
                  ['Phone', user?.phoneNumber || 'Not provided'],
                  ['Push token', user?.pushToken || 'Not provided'],
                ]}
              />
            </Card>
          </section>

          <section className="grid two-col">
            <Card title="Preferences" onSubmit={handleSavePreferences} busy={busy === 'save-prefs'}>
              <Field label="User id">
                <input
                  value={prefForm.userId}
                  onChange={(e) => setPrefForm((c) => ({ ...c, userId: e.target.value }))}
                  required
                />
              </Field>
              <ToggleRow
                label="Email enabled"
                value={prefForm.emailEnabled}
                onChange={(value) => setPrefForm((c) => ({ ...c, emailEnabled: value }))}
              />
              <ToggleRow
                label="SMS enabled"
                value={prefForm.smsEnabled}
                onChange={(value) => setPrefForm((c) => ({ ...c, smsEnabled: value }))}
              />
              <ToggleRow
                label="Push enabled"
                value={prefForm.pushEnabled}
                onChange={(value) => setPrefForm((c) => ({ ...c, pushEnabled: value }))}
              />
              <button type="submit">{busy === 'save-prefs' ? 'Saving...' : 'Save preferences'}</button>
              <Snapshot
                title="Current rules"
                rows={[
                  ['Email', preference ? (preference.emailEnabled ? 'Enabled' : 'Disabled') : '—'],
                  ['SMS', preference ? (preference.smsEnabled ? 'Enabled' : 'Disabled') : '—'],
                  ['Push', preference ? (preference.pushEnabled ? 'Enabled' : 'Disabled') : '—'],
                ]}
              />
            </Card>
          </section>
        </>
      )}

      {page === 'dispatch' && (
        <>
          <section className="grid two-col">
            <Card
              title="Dispatch notification"
              onSubmit={handleSendNotification}
              busy={busy === 'send'}
            >
              <Field label="User id">
                <input
                  value={notificationForm.userId}
                  onChange={(e) => setNotificationForm((c) => ({ ...c, userId: e.target.value }))}
                  required
                />
              </Field>
              <Field label="Message">
                <textarea
                  value={notificationForm.message}
                  onChange={(e) => setNotificationForm((c) => ({ ...c, message: e.target.value }))}
                  required
                />
              </Field>
              <div className="grid split">
                <Field label="Priority">
                  <select
                    value={notificationForm.priority}
                    onChange={(e) =>
                      setNotificationForm((c) => ({
                        ...c,
                        priority: e.target.value as NotificationPriority,
                      }))
                    }
                  >
                    {priorityOptions.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Request id">
                  <div className="inline-field">
                    <input
                      value={notificationForm.requestId}
                      onChange={(e) =>
                        setNotificationForm((c) => ({ ...c, requestId: e.target.value }))
                      }
                      required
                    />
                    <button
                      type="button"
                      className="ghost"
                      onClick={() =>
                        setNotificationForm((c) => ({ ...c, requestId: createRequestId() }))
                      }
                    >
                      New id
                    </button>
                  </div>
                </Field>
              </div>
              <Field label="Channels">
                <div className="pill-row">
                  {channelOptions.map((channel) => {
                    const checked = notificationForm.channels.includes(channel);
                    return (
                      <label key={channel} className={checked ? 'pill active' : 'pill'}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setNotificationForm((c) => ({
                              ...c,
                              channels: checked
                                ? c.channels.filter((v) => v !== channel)
                                : [...c.channels, channel],
                            }));
                          }}
                        />
                        {channel}
                      </label>
                    );
                  })}
                </div>
              </Field>
              <button type="submit">{busy === 'send' ? 'Dispatching...' : 'Send notification'}</button>
              <Snapshot
                title="Last dispatch"
                rows={[
                  ['Request id', sendResult?.requestId ?? '—'],
                  [
                    'Accepted',
                    sendResult?.acceptedChannels?.length
                      ? sendResult.acceptedChannels.join(', ')
                      : '—',
                  ],
                ]}
              />
            </Card>

            <Card title="Trace by request" onSubmit={handleTraceRequest} busy={busy === 'trace-request'}>
              <Field label="Request id">
                <input
                  value={traceRequestId}
                  onChange={(e) => setTraceRequestId(e.target.value)}
                  placeholder="otp-2026-03-24-001"
                  required
                />
              </Field>
              <button type="submit">
                {busy === 'trace-request' ? 'Loading...' : 'Fetch timeline'}
              </button>
            </Card>
          </section>

          <section className="grid two-col">
            <Card title="Trace by user" onSubmit={handleTraceUser} busy={busy === 'trace-user'}>
              <Field label="User id">
                <input
                  value={traceUserId}
                  onChange={(e) => setTraceUserId(e.target.value)}
                  placeholder="Paste user UUID"
                  required
                />
              </Field>
              <button type="submit">
                {busy === 'trace-user' ? 'Loading...' : 'Fetch user history'}
              </button>
            </Card>
          </section>
        </>
      )}

      {page === 'notifications' && (
        <>
          <section className="card">
            <div className="card-head">
              <div>
                <p className="eyebrow">Timeline</p>
                <h3>Notifications (paged)</h3>
              </div>
              <span className="badge">
                {allNotifications.length} / {notifTotal} records
              </span>
            </div>

            <div className="filter-row">
              <Field label="Channel">
                <select
                  value={notifChannel}
                  onChange={(e) => {
                    setNotifPage(1);
                    setNotifChannel(e.target.value);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="EMAIL">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="PUSH">Push</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={notifStatus}
                  onChange={(e) => {
                    setNotifPage(1);
                    setNotifStatus(e.target.value);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="SENT">Sent</option>
                  <option value="FAILED">Failed</option>
                  <option value="DLQ">DLQ</option>
                </select>
              </Field>
              <Field label="User ID">
                <input
                  value={notifUserId}
                  onChange={(e) => {
                    setNotifPage(1);
                    setNotifUserId(e.target.value);
                  }}
                  placeholder="uuid (optional)"
                />
              </Field>
              <Field label="Request ID">
                <input
                  value={notifRequestId}
                  onChange={(e) => {
                    setNotifPage(1);
                    setNotifRequestId(e.target.value);
                  }}
                  placeholder="request id (optional)"
                />
              </Field>
              <Field label="Page size">
                <select
                  value={notifPageSize}
                  onChange={(e) => {
                    setNotifPage(1);
                    setNotifPageSize(Number(e.target.value));
                  }}
                >
                  {[10, 20, 50, 100].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="filter-actions">
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setNotifStatus('DLQ');
                  setNotifPage(1);
                }}
              >
                View DLQ only
              </button>
            </div>

            {allNotifications.length === 0 ? (
              <div className="empty">
                <p>No notification records yet.</p>
                <p className="muted">Use filters or send/trace to populate this table.</p>
              </div>
            ) : (
              <>
                <div className="table-wrap fixed-height">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>User</th>
                        <th>Channel</th>
                        <th>Status</th>
                        <th>Attempts</th>
                        <th>Last error</th>
                        <th>Priority</th>
                        <th>Request id</th>
                        <th>Message</th>
                        <th>Updated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allNotifications.map((n, idx) => (
                        <tr key={n.id}>
                          <td className="mono">
                            {(notifPage - 1) * notifPageSize + idx + 1}
                          </td>
                          <td className="mono">{n.userId}</td>
                          <td>{n.channel}</td>
                          <td>
                            <span className={`status status-${n.status.toLowerCase()}`}>
                              {n.status}
                            </span>
                          </td>
                          <td>{n.attempts ?? '—'}</td>
                          <td className="mono" style={{ maxWidth: '180px' }}>
                            {n.lastError ?? '—'}
                          </td>
                          <td>{n.priority}</td>
                          <td className="mono">{n.requestId}</td>
                          <td>{String(n.payload.message ?? '')}</td>
                          <td>{new Date(n.updatedAt).toLocaleString()}</td>
                          <td>
                            {n.status === 'DLQ' && (
                              <button
                                type="button"
                                className="ghost"
                                onClick={() =>
                                  run('requeue-dlq', async () => {
                                    await apiClient.requeueDlq(n.requestId, n.channel);
                                    setSuccess('Requeued', `Job ${n.requestId} -> ${n.channel}`);
                                  })
                                }
                              >
                                Requeue
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pagination">
                  <button
                    type="button"
                    className="ghost"
                    disabled={notifPage === 1}
                    onClick={() => setNotifPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </button>
                  <span className="mono">
                    Page {notifPage} / {Math.max(1, Math.ceil(notifTotal / notifPageSize))}
                  </span>
                  <button
                    type="button"
                    className="ghost"
                    disabled={notifPage * notifPageSize >= notifTotal}
                    onClick={() => setNotifPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {page === 'queue' && (
        <>
          <section className="card">
            <div className="card-head">
              <div>
                <p className="eyebrow">Rate limits</p>
                <h3>Queue config per channel</h3>
              </div>
              <span className="badge">{queueConfigs.length} saved</span>
            </div>

            <div className="table-wrap fixed-height">
              <table>
                <thead>
                  <tr>
                    <th>Channel</th>
                    <th>Max</th>
                    <th>Duration (ms)</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {queueConfigs.map((c) => (
                    <tr key={c.id}>
                      <td>{c.channel}</td>
                      <td>{c.max}</td>
                      <td>{c.duration}</td>
                      <td>{new Date(c.updatedAt).toLocaleString()}</td>
                      <td>
                        <button
                          type="button"
                          className="ghost"
                          onClick={() =>
                            setQueueForm({
                              channel: c.channel,
                              max: c.max,
                              duration: c.duration,
                            })
                          }
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  {queueConfigs.length === 0 && (
                    <tr>
                      <td colSpan={5}>No configs yet — save one below.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Update limit</h3>
              <span className="mono" style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                Applies immediately to workers
              </span>
            </div>
            <form
              className="card-body"
              onSubmit={(e) => {
                e.preventDefault();
                run('queue-config', async () => {
                  await apiClient.upsertQueueConfig(queueForm);
                  setSuccess('Queue config saved', `${queueForm.channel} => ${queueForm.max} in ${queueForm.duration}ms`);
                  const refreshed = await apiClient.getQueueConfig();
                  setQueueConfigs(refreshed);
                });
              }}
            >
              <div className="grid split">
                <Field label="Channel">
                  <select
                    value={queueForm.channel}
                    onChange={(e) =>
                      setQueueForm((c) => ({ ...c, channel: e.target.value as NotificationChannel }))
                    }
                  >
                    {channelOptions.map((ch) => (
                      <option key={ch}>{ch}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Max jobs per window">
                  <input
                    type="number"
                    value={queueForm.max}
                    min={1}
                    onChange={(e) => setQueueForm((c) => ({ ...c, max: Number(e.target.value) }))}
                    required
                  />
                </Field>
                <Field label="Window (ms)">
                  <input
                    type="number"
                    value={queueForm.duration}
                    min={1}
                    step={100}
                    onChange={(e) =>
                      setQueueForm((c) => ({ ...c, duration: Number(e.target.value) }))
                    }
                    required
                  />
                </Field>
              </div>
              <button type="submit" disabled={busy === 'queue-config'}>
                {busy === 'queue-config' ? 'Saving...' : 'Save config'}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  setQueueForm({
                    channel: 'EMAIL',
                    max: 100,
                    duration: 60_000,
                  })
                }
              >
                Reset
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Card({
  title,
  children,
  onSubmit,
  busy,
}: {
  title: string;
  children: React.ReactNode;
  onSubmit: (event: FormEvent) => void;
  busy?: boolean;
}) {
  return (
    <form className={`card ${busy ? 'card-busy' : ''}`} onSubmit={onSubmit}>
      <div className="card-head">
        <div>
          <p className="eyebrow">Control</p>
          <h3>{title}</h3>
        </div>
      </div>
      <div className="card-body">{children}</div>
    </form>
  );
}

function Snapshot({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <div className="snapshot">
      <p className="eyebrow">{title}</p>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'good' | 'warn' | 'bad' | 'neutral';
}) {
  return (
    <div className={`metric metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="toggle-row">
      <span>{label}</span>
      <button
        className={`toggle ${value ? 'on' : ''}`}
        onClick={() => onChange(!value)}
        type="button"
        aria-pressed={value}
      >
        <span />
      </button>
    </div>
  );
}

function createRequestId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `notif-${crypto.randomUUID()}`;
  }
  return `notif-${Date.now()}`;
}

function MiniBars({
  points,
  color,
  label,
}: {
  points: number[];
  color?: string;
  label?: string;
}) {
  const history = points.slice(-12);
  const max = Math.max(...history, 1);
  return (
    <div className="sparkline-card">
      <div className="sparkline-header">
        <span className="mono">{label ?? ''}</span>
        <span className="mono">{history.length ? history[history.length - 1] : '—'}</span>
      </div>
      <div className="bars">
        {history.map((v, idx) => {
          const h = (v / max) * 100;
          return (
            <div
              key={idx}
              className="bar-rect"
              style={{ height: `${h}%`, background: color ?? 'var(--accent)' }}
              title={`t-${history.length - idx}: ${v}`}
            />
          );
        })}
        {!history.length && <span className="muted">No data</span>}
      </div>
    </div>
  );
}

function colorForQueue(name: string) {
  if (name.toLowerCase().includes('email')) return '#2563eb';
  if (name.toLowerCase().includes('sms')) return '#f59e0b';
  if (name.toLowerCase().includes('push')) return '#22c55e';
  if (name.toLowerCase().includes('dead')) return '#ef4444';
  return '#8b5cf6';
}

function gradientForQueue(name: string) {
  if (name.toLowerCase().includes('email')) return 'linear-gradient(135deg,#dbeafe,#eff6ff)';
  if (name.toLowerCase().includes('sms')) return 'linear-gradient(135deg,#fff7ed,#fffbeb)';
  if (name.toLowerCase().includes('push')) return 'linear-gradient(135deg,#dcfce7,#ecfdf3)';
  if (name.toLowerCase().includes('dead')) return 'linear-gradient(135deg,#fee2e2,#fef2f2)';
  return 'linear-gradient(135deg,#ede9fe,#f5f3ff)';
}

// Analytics chart removed per request
