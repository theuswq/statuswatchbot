import Database from 'better-sqlite3';
import { Logger } from '../utils/Logger';
import * as path from 'path';
import * as fs from 'fs';

export class DatabaseManager {
  private db: Database.Database | null = null;
  private dbPath: string;

  constructor(dbPath: string = './data/statuswatch.db') {
    this.dbPath = dbPath;
    this.ensureDataDirectory();
    this.initialize();
  }

  private ensureDataDirectory(): void {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      Logger.info(`Diretório de dados criado: ${dir}`);
    }
  }

  private initialize(): void {
    try {
      this.db = new Database(this.dbPath);
      this.db.pragma('journal_mode = WAL');
      this.createTables();
      Logger.info('Banco de dados inicializado com sucesso');
    } catch (error) {
      Logger.error('Erro ao inicializar banco de dados', error);
      throw error;
    }
  }

  private createTables(): void {
    if (!this.db) return;

    // Tabela de monitores
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS monitors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('http', 'https', 'minecraft')),
        status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online', 'offline', 'timeout', 'unstable')),
        lastCheck INTEGER NOT NULL DEFAULT 0,
        lastStatusChange INTEGER NOT NULL DEFAULT 0,
        checkInterval INTEGER NOT NULL DEFAULT 300000,
        timeout INTEGER NOT NULL DEFAULT 10000,
        guildId TEXT NOT NULL,
        channelId TEXT NOT NULL,
        createdAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        totalChecks INTEGER NOT NULL DEFAULT 0,
        successfulChecks INTEGER NOT NULL DEFAULT 0,
        averageResponseTime REAL NOT NULL DEFAULT 0,
        lastResponseTime INTEGER NOT NULL DEFAULT 0,
        UNIQUE(guildId, name)
      )
    `);

    // Tabela de histórico
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS monitor_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        monitorId INTEGER NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('online', 'offline', 'timeout', 'unstable')),
        responseTime INTEGER NOT NULL DEFAULT 0,
        timestamp INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        message TEXT,
        FOREIGN KEY (monitorId) REFERENCES monitors(id) ON DELETE CASCADE
      )
    `);

    // Índices para melhor performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_monitors_guild ON monitors(guildId);
      CREATE INDEX IF NOT EXISTS idx_history_monitor ON monitor_history(monitorId);
      CREATE INDEX IF NOT EXISTS idx_history_timestamp ON monitor_history(timestamp);
    `);

    Logger.debug('Tabelas do banco de dados criadas/verificadas');
  }

  getDatabase(): Database.Database {
    if (!this.db) {
      throw new Error('Banco de dados não inicializado');
    }
    return this.db;
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      Logger.info('Conexão com banco de dados fechada');
    }
  }
}

