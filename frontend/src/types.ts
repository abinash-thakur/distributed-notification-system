export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH';
export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'DLQ';

export interface QueueCounts {
  name: string;
  waiting: number;
  active: number;
  delayed: number;
  failed: number;
  completed: number;
  paused: number;
  queued: number;
  inFlight: number;
}

export interface QueueMetricsResponse {
  queues: QueueCounts[];
  totals: {
    waiting: number;
    active: number;
    delayed: number;
    failed: number;
    completed: number;
    paused: number;
    queued: number;
    inFlight: number;
  };
}

export interface User {
  id: string;
  email: string;
  phoneNumber?: string | null;
  pushToken?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Preference {
  id: string;
  userId: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface NotificationRecord {
  id: string;
  requestId: string;
  userId: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  priority: NotificationPriority;
  payload: Record<string, unknown>;
  attempts?: number;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SendNotificationResponse {
  requestId: string;
  acceptedChannels: NotificationChannel[];
}

export interface NotificationSummary {
  total: number;
  sent: number;
  pending: number;
  failed: number;
  dlq: number;
}

export interface QueueConfig {
  id: string;
  channel: NotificationChannel;
  max: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  data: NotificationRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateUserInput {
  email: string;
  phoneNumber?: string;
  pushToken?: string;
}

export interface UpsertPreferenceInput {
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
}

export interface SendNotificationInput {
  userId: string;
  channels: NotificationChannel[];
  message: string;
  priority: NotificationPriority;
  requestId: string;
}

export interface LoadEnqueueResponse {
  accepted: number;
  breakdown: {
    email: number;
    sms: number;
    push: number;
    dlq?: number;
  };
}

export interface LoadEnqueueRequest {
  count: number;
  userIds?: string[];
  userId?: string; // backward compatibility
  emailCount?: number;
  smsCount?: number;
  pushCount?: number;
  dlqCount?: number;
}

export interface DlqEnqueueRequest {
  count: number;
}
