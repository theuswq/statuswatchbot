import { status } from 'minecraft-server-util';
import { MonitorResult } from './MonitorResult';
import { MonitorStatus } from '../database/entities/MonitorEntity';
import { Logger } from '../utils/Logger';

export class MinecraftMonitor {
  /**
   * Monitora um servidor Minecraft
   */
  static async check(host: string, port: number = 25565, timeout: number = 10000): Promise<MonitorResult> {
    const startTime = Date.now();

    try {
      // Parse host:port se necessário
      let serverHost = host;
      let serverPort = port;

      if (host.includes(':')) {
        const parts = host.split(':');
        serverHost = parts[0];
        serverPort = parseInt(parts[1], 10) || 25565;
      }

      const result = await status(serverHost, {
        port: serverPort,
        timeout: timeout,
        enableSRV: true,
      });

      const responseTime = Date.now() - startTime;

      return {
        status: MonitorStatus.ONLINE,
        responseTime,
        message: `${result.players.online}/${result.players.max} jogadores online`,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;

      if (error instanceof Error) {
        if (error.message.includes('timeout') || error.message.includes('timed out')) {
          return {
            status: MonitorStatus.TIMEOUT,
            responseTime,
            message: 'Timeout ao conectar ao servidor',
          };
        }

        if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
          return {
            status: MonitorStatus.OFFLINE,
            responseTime,
            message: 'Servidor não encontrado ou offline',
          };
        }
      }

      Logger.error('Erro ao monitorar servidor Minecraft', error);
      return {
        status: MonitorStatus.OFFLINE,
        responseTime,
        message: 'Servidor offline ou inacessível',
      };
    }
  }
}

