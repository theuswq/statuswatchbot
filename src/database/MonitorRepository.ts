import Database from 'better-sqlite3';
import { Monitor, MonitorHistory, MonitorType, MonitorStatus } from './entities/MonitorEntity';
import { Logger } from '../utils/Logger';

export class MonitorRepository {
  private db: Database.Database;

  constructor(db: Database.Database) {
    this.db = db;
  }

  /**
   * Cria um novo monitor
   */
  create(monitor: Omit<Monitor, 'id' | 'status' | 'lastCheck' | 'lastStatusChange' | 'totalChecks' | 'successfulChecks' | 'averageResponseTime' | 'lastResponseTime'>): Monitor {
    const stmt = this.db.prepare(`
      INSERT INTO monitors (
        name, url, type, checkInterval, timeout, guildId, channelId, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const timestamp = Math.floor(Date.now() / 1000);
    const result = stmt.run(
      monitor.name,
      monitor.url,
      monitor.type,
      monitor.checkInterval,
      monitor.timeout,
      monitor.guildId,
      monitor.channelId,
      timestamp
    );

    return this.findById(result.lastInsertRowid as number)!;
  }

  /**
   * Busca monitor por ID
   */
  findById(id: number): Monitor | null {
    const stmt = this.db.prepare('SELECT * FROM monitors WHERE id = ?');
    const row = stmt.get(id) as any;
    return row ? this.mapRowToMonitor(row) : null;
  }

  /**
   * Busca monitor por nome e guild
   */
  findByNameAndGuild(name: string, guildId: string): Monitor | null {
    const stmt = this.db.prepare('SELECT * FROM monitors WHERE name = ? AND guildId = ?');
    const row = stmt.get(name, guildId) as any;
    return row ? this.mapRowToMonitor(row) : null;
  }

  /**
   * Lista todos os monitores de uma guild
   */
  findByGuild(guildId: string): Monitor[] {
    const stmt = this.db.prepare('SELECT * FROM monitors WHERE guildId = ? ORDER BY createdAt DESC');
    const rows = stmt.all(guildId) as any[];
    return rows.map(row => this.mapRowToMonitor(row));
  }

  /**
   * Lista todos os monitores ativos
   */
  findAllActive(): Monitor[] {
    const stmt = this.db.prepare('SELECT * FROM monitors ORDER BY lastCheck ASC');
    const rows = stmt.all() as any[];
    return rows.map(row => this.mapRowToMonitor(row));
  }

  /**
   * Atualiza status do monitor
   */
  updateStatus(id: number, status: MonitorStatus, responseTime: number): void {
    const monitor = this.findById(id);
    if (!monitor) return;

    const now = Math.floor(Date.now() / 1000);
    const statusChanged = monitor.status !== status;
    const lastStatusChange = statusChanged ? now : monitor.lastStatusChange;

    // Calcular média de tempo de resposta
    const totalTime = monitor.averageResponseTime * monitor.totalChecks;
    const newTotalChecks = monitor.totalChecks + 1;
    const newAverageResponseTime = (totalTime + responseTime) / newTotalChecks;
    const newSuccessfulChecks = status === MonitorStatus.ONLINE 
      ? monitor.successfulChecks + 1 
      : monitor.successfulChecks;

    const stmt = this.db.prepare(`
      UPDATE monitors 
      SET status = ?, 
          lastCheck = ?, 
          lastStatusChange = ?,
          totalChecks = ?,
          successfulChecks = ?,
          averageResponseTime = ?,
          lastResponseTime = ?
      WHERE id = ?
    `);

    stmt.run(
      status,
      now,
      lastStatusChange,
      newTotalChecks,
      newSuccessfulChecks,
      newAverageResponseTime,
      responseTime,
      id
    );
  }

  /**
   * Remove um monitor
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM monitors WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  /**
   * Adiciona entrada no histórico
   */
  addHistory(monitorId: number, status: MonitorStatus, responseTime: number, message?: string): void {
    const stmt = this.db.prepare(`
      INSERT INTO monitor_history (monitorId, status, responseTime, timestamp, message)
      VALUES (?, ?, ?, ?, ?)
    `);

    const timestamp = Math.floor(Date.now() / 1000);
    stmt.run(monitorId, status, responseTime, timestamp, message || null);
  }

  /**
   * Busca histórico de um monitor
   */
  getHistory(monitorId: number, limit: number = 100): MonitorHistory[] {
    const stmt = this.db.prepare(`
      SELECT * FROM monitor_history 
      WHERE monitorId = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);

    const rows = stmt.all(monitorId, limit) as any[];
    return rows.map(row => ({
      id: row.id,
      monitorId: row.monitorId,
      status: row.status as MonitorStatus,
      responseTime: row.responseTime,
      timestamp: row.timestamp,
      message: row.message || undefined,
    }));
  }

  /**
   * Limpa histórico antigo (mais de X dias)
   */
  cleanOldHistory(days: number = 30): number {
    const cutoff = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);
    const stmt = this.db.prepare('DELETE FROM monitor_history WHERE timestamp < ?');
    const result = stmt.run(cutoff);
    return result.changes;
  }

  private mapRowToMonitor(row: any): Monitor {
    return {
      id: row.id,
      name: row.name,
      url: row.url,
      type: row.type as MonitorType,
      status: row.status as MonitorStatus,
      lastCheck: row.lastCheck,
      lastStatusChange: row.lastStatusChange,
      checkInterval: row.checkInterval,
      timeout: row.timeout,
      guildId: row.guildId,
      channelId: row.channelId,
      createdAt: row.createdAt,
      totalChecks: row.totalChecks,
      successfulChecks: row.successfulChecks,
      averageResponseTime: row.averageResponseTime,
      lastResponseTime: row.lastResponseTime,
    };
  }
}

