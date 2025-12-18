import { MonitorStatus } from '../database/entities/MonitorEntity';

export interface MonitorResult {
  status: MonitorStatus;
  responseTime: number;
  message?: string;
  statusCode?: number;
}

