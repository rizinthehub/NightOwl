import type { BehaviorCategory } from './enums';
import type { QuickStats } from './charts';
import type { NightOwlExport } from './export';

export const MessageType = {
  MSG_GET_QUICK_STATS: 'MSG_GET_QUICK_STATS',
  MSG_GET_TRACKING_ENABLED: 'MSG_GET_TRACKING_ENABLED',
  MSG_SET_TRACKING_ENABLED: 'MSG_SET_TRACKING_ENABLED',
  MSG_OPEN_DASHBOARD: 'MSG_OPEN_DASHBOARD',
  MSG_EXPORT_ALL_DATA: 'MSG_EXPORT_ALL_DATA',
  MSG_DELETE_ALL_DATA: 'MSG_DELETE_ALL_DATA',
  MSG_SET_DOMAIN_OVERRIDE: 'MSG_SET_DOMAIN_OVERRIDE',
  MSG_GET_STORAGE_QUOTA: 'MSG_GET_STORAGE_QUOTA',
  MSG_SETTINGS_CHANGED: 'MSG_SETTINGS_CHANGED',
} as const;
export type MessageType = (typeof MessageType)[keyof typeof MessageType];

export interface QuickStatsRequest {
  asOfTimestamp: number;
  windowSize: 'today' | 'thisWeek' | 'lastWeek';
}

export interface SetTrackingEnabledRequest {
  enabled: boolean;
}

export interface OpenDashboardRequest {
  route?: string;
}

export interface DeleteAllDataRequest {
  confirmation: 'DELETE';
}

export interface SetDomainOverrideRequest {
  domain: string;
  category: BehaviorCategory | null;
}

export interface SettingsChangedBroadcast {
  keys: string[];
}

export interface QuickStatsResponse {
  stats: QuickStats;
}

export interface GetTrackingEnabledResponse {
  enabled: boolean;
}

export interface SetTrackingEnabledResponse {
  enabled: boolean;
}

export interface OpenDashboardResponse {
  opened: boolean;
  tabId: number;
}

export interface ExportAllDataResponse {
  export: NightOwlExport;
}

export interface DeleteAllDataResponse {
  deletedAt: number;
  countsBeforeDelete: {
    visits: number;
    domainOverrides: number;
    weeklyReports: number;
    settings: number;
  };
}

export interface SetDomainOverrideResponse {
  domain: string;
  applied: BehaviorCategory | null;
}

export interface GetStorageQuotaResponse {
  usageBytes: number;
  quotaBytes: number;
  fraction: number;
  warning: boolean;
}

export type Message =
  | { type: typeof MessageType.MSG_GET_QUICK_STATS; payload: QuickStatsRequest }
  | { type: typeof MessageType.MSG_GET_TRACKING_ENABLED; payload: Record<string, never> }
  | { type: typeof MessageType.MSG_SET_TRACKING_ENABLED; payload: SetTrackingEnabledRequest }
  | { type: typeof MessageType.MSG_OPEN_DASHBOARD; payload: OpenDashboardRequest }
  | { type: typeof MessageType.MSG_EXPORT_ALL_DATA; payload: Record<string, never> }
  | { type: typeof MessageType.MSG_DELETE_ALL_DATA; payload: DeleteAllDataRequest }
  | { type: typeof MessageType.MSG_SET_DOMAIN_OVERRIDE; payload: SetDomainOverrideRequest }
  | { type: typeof MessageType.MSG_GET_STORAGE_QUOTA; payload: Record<string, never> }
  | { type: typeof MessageType.MSG_SETTINGS_CHANGED; payload: SettingsChangedBroadcast };

export type Response<TData> =
  | { ok: true; data: TData }
  | { ok: false; error: { code: MessageErrorCode; message: string } };

export const MessageErrorCode = {
  UNKNOWN_MESSAGE_TYPE: 'UNKNOWN_MESSAGE_TYPE',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  CONFIRMATION_MISMATCH: 'CONFIRMATION_MISMATCH',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  INTERNAL: 'INTERNAL',
} as const;
export type MessageErrorCode = (typeof MessageErrorCode)[keyof typeof MessageErrorCode];

export type MessageResponseMap = {
  [MessageType.MSG_GET_QUICK_STATS]: QuickStatsResponse;
  [MessageType.MSG_GET_TRACKING_ENABLED]: GetTrackingEnabledResponse;
  [MessageType.MSG_SET_TRACKING_ENABLED]: SetTrackingEnabledResponse;
  [MessageType.MSG_OPEN_DASHBOARD]: OpenDashboardResponse;
  [MessageType.MSG_EXPORT_ALL_DATA]: ExportAllDataResponse;
  [MessageType.MSG_DELETE_ALL_DATA]: DeleteAllDataResponse;
  [MessageType.MSG_SET_DOMAIN_OVERRIDE]: SetDomainOverrideResponse;
  [MessageType.MSG_GET_STORAGE_QUOTA]: GetStorageQuotaResponse;
  [MessageType.MSG_SETTINGS_CHANGED]: never;
};
