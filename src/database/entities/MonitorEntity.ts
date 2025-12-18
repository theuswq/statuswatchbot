export enum MonitorType {
  HTTP = 'http',
  HTTPS = 'https',
  MINECRAFT = 'minecraft',
}

export enum MonitorStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  TIMEOUT = 'timeout',
  UNSTABLE = 'unstable',
}

export interface Monitor {
  id: number;
  name: string;
  url: string;
  type: MonitorType;
  status: MonitorStatus;
  lastCheck: number;
  lastStatusChange: number;
  checkInterval: number;
  timeout: number;
  guildId: string;
  channelId: string;
  createdAt: number;
  totalChecks: number;
  successfulChecks: number;
  averageResponseTime: number;
  lastResponseTime: number;
}

export interface MonitorHistory {
  id: number;
  monitorId: number;
  status: MonitorStatus;
  responseTime: number;
  timestamp: number;
  message?: string;
}

