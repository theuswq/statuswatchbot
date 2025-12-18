import axios, { AxiosError } from 'axios';
import { MonitorResult } from './MonitorResult';
import { MonitorStatus } from '../database/entities/MonitorEntity';
import { Logger } from '../utils/Logger';

export class HttpMonitor {
  /**
   * Monitora um endpoint HTTP/HTTPS
   */
  static async check(url: string, timeout: number = 10000): Promise<MonitorResult> {
    const startTime = Date.now();

    try {
      // Garantir que a URL tenha protocolo
      const normalizedUrl = url.startsWith('http://') || url.startsWith('https://') 
        ? url 
        : `https://${url}`;

      const response = await axios.get(normalizedUrl, {
        timeout,
        validateStatus: () => true, // Aceitar qualquer status code
        maxRedirects: 5,
      });

      const responseTime = Date.now() - startTime;

      // Considerar online se status code entre 200-399
      if (response.status >= 200 && response.status < 400) {
        return {
          status: MonitorStatus.ONLINE,
          responseTime,
          statusCode: response.status,
          message: `Status ${response.status}`,
        };
      } else {
        return {
          status: MonitorStatus.OFFLINE,
          responseTime,
          statusCode: response.status,
          message: `Status ${response.status}`,
        };
      }
    } catch (error) {
      const responseTime = Date.now() - startTime;

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;

        if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
          return {
            status: MonitorStatus.TIMEOUT,
            responseTime,
            message: 'Timeout na requisição',
          };
        }

        if (axiosError.code === 'ENOTFOUND' || axiosError.code === 'ECONNREFUSED') {
          return {
            status: MonitorStatus.OFFLINE,
            responseTime,
            message: 'Servidor não encontrado ou recusou conexão',
          };
        }

        return {
          status: MonitorStatus.OFFLINE,
          responseTime,
          message: axiosError.message || 'Erro desconhecido',
        };
      }

      Logger.error('Erro inesperado ao monitorar HTTP', error);
      return {
        status: MonitorStatus.OFFLINE,
        responseTime,
        message: 'Erro desconhecido',
      };
    }
  }
}

