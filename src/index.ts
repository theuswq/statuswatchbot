import 'dotenv/config';
import { DiscordBot } from './bot/client';
import { DatabaseManager } from './database/Database';
import { MonitorRepository } from './database/MonitorRepository';
import { MonitorService } from './monitoring/MonitorService';
import { MonitorScheduler } from './scheduler/MonitorScheduler';
import { Logger, LogLevel } from './utils/Logger';
import MonitorCommand from './bot/commands/monitor.command';

// Validar variáveis de ambiente
const requiredEnvVars = ['DISCORD_BOT_TOKEN', 'DISCORD_CLIENT_ID'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    Logger.error(`Variável de ambiente ${envVar} não definida`);
    process.exit(1);
  }
}

// Configurar nível de log
if (process.env.LOG_LEVEL) {
  Logger.setLogLevel(process.env.LOG_LEVEL);
}

async function main(): Promise<void> {
  try {
    Logger.info('🚀 Iniciando StatusWatchBot...');

    // Inicializar banco de dados
    const dbPath = process.env.DATABASE_PATH || './data/statuswatch.db';
    const dbManager = new DatabaseManager(dbPath);
    const db = dbManager.getDatabase();
    const repository = new MonitorRepository(db);

    // Inicializar bot Discord
    const bot = new DiscordBot();

    // Registrar comandos no Discord primeiro
    const token = process.env.DISCORD_BOT_TOKEN!;
    const clientId = process.env.DISCORD_CLIENT_ID!;
    const guildId = process.env.DISCORD_GUILD_ID;

    // Fazer login no Discord
    await bot.login(token);

    // Aguardar bot estar pronto
    await new Promise((resolve) => bot.client.once('ready', resolve));

    // Inicializar serviços após bot estar pronto
    const monitorService = new MonitorService(repository, bot.client);
    const scheduler = new MonitorScheduler(repository, monitorService);

    // Registrar comando de monitor
    const monitorCommand = new MonitorCommand(repository, monitorService, scheduler);
    bot.commands.set('monitor', monitorCommand);

    // Carregar outros comandos (se houver)
    await bot.loadCommands();

    // Registrar comandos no Discord
    await bot.registerCommands(token, clientId, guildId);

    // Iniciar scheduler
    scheduler.start();

    Logger.info('✅ StatusWatchBot iniciado com sucesso!');

    // Limpar histórico antigo a cada 24 horas
    setInterval(() => {
      const deleted = repository.cleanOldHistory(30);
      if (deleted > 0) {
        Logger.info(`Histórico limpo: ${deleted} entradas removidas`);
      }
    }, 24 * 60 * 60 * 1000);

    // Tratamento de encerramento gracioso
    process.on('SIGINT', () => {
      Logger.info('Encerrando bot...');
      scheduler.stop();
      dbManager.close();
      bot.client.destroy();
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      Logger.info('Encerrando bot...');
      scheduler.stop();
      dbManager.close();
      bot.client.destroy();
      process.exit(0);
    });
  } catch (error) {
    Logger.error('Erro fatal ao iniciar bot', error);
    process.exit(1);
  }
}

main();

