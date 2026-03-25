import axios from 'axios';
import {
  CreateUserInput,
  Preference,
  SendNotificationInput,
  SendNotificationResponse,
  NotificationRecord,
  NotificationSummary,
  NotificationListResponse,
  QueueConfig,
  UpsertPreferenceInput,
  User,
  QueueMetricsResponse,
  LoadEnqueueResponse,
  LoadEnqueueRequest,
  DlqEnqueueRequest,
} from './types';

const api = axios.create({
  baseURL:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
    'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';
    return Promise.reject(Array.isArray(message) ? new Error(message.join(', ')) : new Error(message));
  },
);

export const apiClient = {
  createUser(input: CreateUserInput): Promise<User> {
    return api.post<User>('/users', input).then((r) => r.data);
  },
  getUser(userId: string): Promise<User> {
    return api.get<User>(`/users/${encodeURIComponent(userId.trim())}`).then((r) => r.data);
  },
  getPreferences(userId: string): Promise<Preference> {
    return api
      .get<Preference>(`/preferences/${encodeURIComponent(userId.trim())}`)
      .then((r) => r.data);
  },
  upsertPreferences(userId: string, input: UpsertPreferenceInput): Promise<Preference> {
    return api
      .put<Preference>(`/preferences/${encodeURIComponent(userId.trim())}`, input)
      .then((r) => r.data);
  },
  sendNotification(input: SendNotificationInput): Promise<SendNotificationResponse> {
    return api.post<SendNotificationResponse>('/notifications', input).then((r) => r.data);
  },
  getNotificationsByRequestId(requestId: string): Promise<NotificationRecord[]> {
    return api
      .get<NotificationRecord[]>(`/notifications/request/${encodeURIComponent(requestId.trim())}`)
      .then((r) => r.data);
  },
  getNotificationsByUserId(userId: string): Promise<NotificationRecord[]> {
    return api
      .get<NotificationRecord[]>(`/notifications/user/${encodeURIComponent(userId.trim())}`)
      .then((r) => r.data);
  },
  getNotifications(params: {
    page?: number;
    pageSize?: number;
    channel?: string;
    status?: string;
    userId?: string;
    requestId?: string;
  }): Promise<NotificationListResponse> {
    return api.get<NotificationListResponse>('/notifications', { params }).then((r) => r.data);
  },
  getQueueMetrics(): Promise<QueueMetricsResponse> {
    return api.get<QueueMetricsResponse>('/queues/metrics').then((r) => r.data);
  },
  enqueueLoad(input: LoadEnqueueRequest): Promise<LoadEnqueueResponse> {
    return api.post<LoadEnqueueResponse>('/load/enqueue', input).then((r) => r.data);
  },
  enqueueDlq(input: DlqEnqueueRequest): Promise<LoadEnqueueResponse> {
    return api.post<LoadEnqueueResponse>('/load/enqueue-dlq', input).then((r) => r.data);
  },
  getNotificationSummary(): Promise<NotificationSummary> {
    return api.get<NotificationSummary>('/notifications/summary').then((r) => r.data);
  },
  getQueueConfig(): Promise<QueueConfig[]> {
    return api.get<QueueConfig[]>('/queue-config').then((r) => r.data);
  },
  upsertQueueConfig(input: { channel: string; max: number; duration: number }): Promise<QueueConfig> {
    return api.put<QueueConfig>('/queue-config', input).then((r) => r.data);
  },
  requeueDlq(requestId: string, channel: string) {
    return api.post('/queues/dlq/requeue', null, { params: { requestId, channel } }).then((r) => r.data);
  },
};
