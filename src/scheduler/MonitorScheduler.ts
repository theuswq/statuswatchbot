import { Monitor } from '../database/entities/MonitorEntity';
import { MonitorRepository } from '../database/MonitorRepository';
import { MonitorService } from '../monitoring/MonitorService';
import { Logger } from '../utils/Logger';

export class MonitorScheduler {
  private intervals: Map<number, NodeJS.Timeout> = new Map();
  private isRunning: boolean = false;

  constructor(
    private repository: MonitorRepository,
    private monitorService: MonitorService
  ) {}

  /**
   * Inicia o scheduler
   */
  start(): void {
    if (this.isRunning) {
      Logger.warn('Scheduler já está em execução');
      return;
    }

    this.isRunning = true;
    Logger.info('Scheduler de monitoramento iniciado');

    // Carregar monitores existentes
    this.loadMonitors();

    // Verificar novos monitores a cada 30 segundos
    setInterval(() => {
      this.loadMonitors();
    }, 30000);
  }

  /**
   * Para o scheduler
   */
  stop(): void {
    this.isRunning = false;
    
    for (const [monitorId, interval] of this.intervals.entries()) {
      clearInterval(interval);
      Logger.debug(`Intervalo removido para monitor ${monitorId}`);
    }

    this.intervals.clear();
    Logger.info('Scheduler de monitoramento parado');
  }

  /**
   * Carrega e agenda monitores
   */
  private loadMonitors(): void {
    const monitors = this.repository.findAllActive();

    for (const monitor of monitors) {
      // Se já existe intervalo para este monitor, verificar se precisa atualizar
      if (this.intervals.has(monitor.id)) {
        continue;
      }

      // Agendar verificação
      this.scheduleMonitor(monitor);
    }

    // Remover intervalos de monitores que não existem mais
    const activeIds = new Set(monitors.map(m => m.id));
    for (const [monitorId, interval] of this.intervals.entries()) {
      if (!activeIds.has(monitorId)) {
        clearInterval(interval);
        this.intervals.delete(monitorId);
        Logger.debug(`Intervalo removido para monitor ${monitorId} (não existe mais)`);
      }
    }
  }

  /**
   * Agenda verificação de um monitor
   */
  private scheduleMonitor(monitor: Monitor): void {
    // Verificar imediatamente se nunca foi verificado
    if (monitor.lastCheck === 0) {
      this.checkMonitor(monitor);
    }

    // Agendar verificações periódicas
    const interval = setInterval(() => {
      this.checkMonitor(monitor);
    }, monitor.checkInterval);

    this.intervals.set(monitor.id, interval);
    Logger.info(
      `Monitor ${monitor.name} agendado (intervalo: ${monitor.checkInterval}ms)`
    );
  }

  /**
   * Executa verificação de um monitor
   */
  private async checkMonitor(monitor: Monitor): Promise<void> {
    try {
      await this.monitorService.checkMonitor(monitor);
    } catch (error) {
      Logger.error(`Erro ao verificar monitor ${monitor.id}`, error);
    }
  }

  /**
   * Adiciona um novo monitor ao scheduler
   */
  addMonitor(monitor: Monitor): void {
    this.scheduleMonitor(monitor);
  }

  /**
   * Remove um monitor do scheduler
   */
  removeMonitor(monitorId: number): void {
    const interval = this.intervals.get(monitorId);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(monitorId);
      Logger.info(`Monitor ${monitorId} removido do scheduler`);
    }
  }
}

