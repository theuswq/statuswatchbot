import { Monitor, MonitorType, MonitorStatus } from '../database/entities/MonitorEntity';
import { MonitorRepository } from '../database/MonitorRepository';
import { HttpMonitor } from './HttpMonitor';
import { MinecraftMonitor } from './MinecraftMonitor';
import { Logger } from '../utils/Logger';
import { Client, TextChannel } from 'discord.js';
import { TimeUtils } from '../utils/TimeUtils';

export class MonitorService {
  constructor(
    private repository: MonitorRepository,
    private discordClient: Client
  ) {}

  /**
   * Executa verificação de um monitor
   */
  async checkMonitor(monitor: Monitor): Promise<void> {
    Logger.debug(`Verificando monitor: ${monitor.name} (${monitor.url})`);

    let result;
    const startTime = Date.now();

    try {
      switch (monitor.type) {
        case MonitorType.HTTP:
        case MonitorType.HTTPS:
          result = await HttpMonitor.check(monitor.url, monitor.timeout);
          break;

        case MonitorType.MINECRAFT:
          const [host, port] = this.parseMinecraftAddress(monitor.url);
          result = await MinecraftMonitor.check(host, port, monitor.timeout);
          break;

        default:
          Logger.warn(`Tipo de monitor desconhecido: ${monitor.type}`);
          return;
      }

      const previousStatus = monitor.status;
      const statusChanged = previousStatus !== result.status;

      // Atualizar status no banco
      this.repository.updateStatus(monitor.id, result.status, result.responseTime);

      // Adicionar ao histórico
      this.repository.addHistory(
        monitor.id,
        result.status,
        result.responseTime,
        result.message
      );

      // Notificar apenas se o status mudou
      if (statusChanged) {
        await this.notifyStatusChange(monitor, previousStatus, result.status, result);
      }

      Logger.info(
        `Monitor ${monitor.name}: ${result.status} (${result.responseTime}ms)`
      );
    } catch (error) {
      Logger.error(`Erro ao verificar monitor ${monitor.name}`, error);
      
      // Marcar como offline em caso de erro crítico
      const errorResult = {
        status: MonitorStatus.OFFLINE as MonitorStatus,
        responseTime: Date.now() - startTime,
        message: 'Erro ao verificar status',
      };

      if (monitor.status !== MonitorStatus.OFFLINE) {
        await this.notifyStatusChange(monitor, monitor.status, MonitorStatus.OFFLINE, errorResult);
      }

      this.repository.updateStatus(monitor.id, MonitorStatus.OFFLINE, errorResult.responseTime);
      this.repository.addHistory(monitor.id, MonitorStatus.OFFLINE, errorResult.responseTime, errorResult.message);
    }
  }

  /**
   * Notifica mudança de status no Discord
   */
  private async notifyStatusChange(
    monitor: Monitor,
    previousStatus: MonitorStatus,
    newStatus: MonitorStatus,
    result: { responseTime: number; message?: string }
  ): Promise<void> {
    try {
      const channel = (await this.discordClient.channels.fetch(monitor.channelId)) as TextChannel;
      if (!channel) {
        Logger.warn(`Canal ${monitor.channelId} não encontrado para monitor ${monitor.name}`);
        return;
      }

      const statusEmoji = this.getStatusEmoji(newStatus);
      const statusColor = this.getStatusColor(newStatus);
      const statusText = this.getStatusText(newStatus);

      const embed = {
        title: `${statusEmoji} Status Alterado: ${monitor.name}`,
        description: `**Status anterior:** ${this.getStatusText(previousStatus)}\n**Status atual:** ${statusText}`,
        color: statusColor,
        fields: [
          {
            name: '🔗 URL',
            value: monitor.url,
            inline: false,
          },
          {
            name: '⏱️ Tempo de Resposta',
            value: `${result.responseTime}ms`,
            inline: true,
          },
          {
            name: '📊 Tipo',
            value: monitor.type.toUpperCase(),
            inline: true,
          },
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: 'StatusWatchBot',
        },
      };

      if (result.message) {
        embed.fields.push({
          name: 'ℹ️ Informação',
          value: result.message,
          inline: false,
        });
      }

      await channel.send({ embeds: [embed] });
      Logger.info(`Notificação enviada para ${monitor.name} no canal ${channel.name}`);
    } catch (error) {
      Logger.error(`Erro ao enviar notificação para ${monitor.name}`, error);
    }
  }

  /**
   * Gera relatório de status de um monitor
   */
  async getMonitorStatus(monitor: Monitor): Promise<{
    monitor: Monitor;
    uptime: number;
    downtime: number;
    uptimePercentage: number;
    averageResponseTime: number;
    lastStatus: MonitorStatus;
    lastCheck: Date;
  }> {
    const history = this.repository.getHistory(monitor.id, 1000);
    const now = Date.now();

    let uptime = 0;
    let downtime = 0;
    let lastTimestamp = monitor.createdAt * 1000;

    for (const entry of history.reverse()) {
      const duration = (entry.timestamp * 1000) - lastTimestamp;
      
      if (entry.status === MonitorStatus.ONLINE) {
        uptime += duration;
      } else {
        downtime += duration;
      }
      
      lastTimestamp = entry.timestamp * 1000;
    }

    // Adicionar tempo desde última entrada
    const timeSinceLastEntry = now - lastTimestamp;
    if (monitor.status === MonitorStatus.ONLINE) {
      uptime += timeSinceLastEntry;
    } else {
      downtime += timeSinceLastEntry;
    }

    const totalTime = uptime + downtime;
    const uptimePercentage = TimeUtils.calculateUptimePercentage(uptime, totalTime);

    return {
      monitor,
      uptime,
      downtime,
      uptimePercentage,
      averageResponseTime: monitor.averageResponseTime,
      lastStatus: monitor.status,
      lastCheck: new Date(monitor.lastCheck * 1000),
    };
  }

  private parseMinecraftAddress(url: string): [string, number] {
    if (url.includes(':')) {
      const [host, port] = url.split(':');
      return [host, parseInt(port, 10) || 25565];
    }
    return [url, 25565];
  }

  private getStatusEmoji(status: MonitorStatus): string {
    switch (status) {
      case MonitorStatus.ONLINE:
        return '🟢';
      case MonitorStatus.OFFLINE:
        return '🔴';
      case MonitorStatus.TIMEOUT:
        return '🟡';
      case MonitorStatus.UNSTABLE:
        return '🟠';
      default:
        return '⚪';
    }
  }

  private getStatusColor(status: MonitorStatus): number {
    switch (status) {
      case MonitorStatus.ONLINE:
        return 0x00ff00; // Verde
      case MonitorStatus.OFFLINE:
        return 0xff0000; // Vermelho
      case MonitorStatus.TIMEOUT:
        return 0xffff00; // Amarelo
      case MonitorStatus.UNSTABLE:
        return 0xff8800; // Laranja
      default:
        return 0x808080; // Cinza
    }
  }

  private getStatusText(status: MonitorStatus): string {
    switch (status) {
      case MonitorStatus.ONLINE:
        return '🟢 Online';
      case MonitorStatus.OFFLINE:
        return '🔴 Offline';
      case MonitorStatus.TIMEOUT:
        return '🟡 Timeout';
      case MonitorStatus.UNSTABLE:
        return '🟠 Instável';
      default:
        return '⚪ Desconhecido';
    }
  }
}

