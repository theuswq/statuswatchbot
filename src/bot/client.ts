import { Client, GatewayIntentBits, Collection, REST, Routes } from 'discord.js';
import { Logger } from '../utils/Logger';
import { SlashCommand } from './commands/types';
import * as fs from 'fs';
import * as path from 'path';

export class DiscordBot {
  public client: Client;
  public commands: Collection<string, SlashCommand> = new Collection();

  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
      ],
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.once('ready', () => {
      Logger.info(`Bot conectado como ${this.client.user?.tag}`);
      Logger.info(`Bot está em ${this.client.guilds.cache.size} servidor(es)`);
    });

    this.client.on('interactionCreate', async (interaction) => {
      if (!interaction.isChatInputCommand()) return;

      const command = this.commands.get(interaction.commandName);
      if (!command) {
        Logger.warn(`Comando não encontrado: ${interaction.commandName}`);
        return;
      }

      try {
        await command.execute(interaction);
      } catch (error) {
        Logger.error(`Erro ao executar comando ${interaction.commandName}`, error);
        
        const errorMessage = 'Ocorreu um erro ao executar este comando.';
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: errorMessage, ephemeral: true });
        } else {
          await interaction.reply({ content: errorMessage, ephemeral: true });
        }
      }
    });

    this.client.on('error', (error) => {
      Logger.error('Erro no cliente Discord', error);
    });
  }

  /**
   * Carrega comandos da pasta commands
   */
  async loadCommands(): Promise<void> {
    const commandsPath = path.join(__dirname, 'commands');
    const commandFiles = fs
      .readdirSync(commandsPath)
      .filter((file) => file.endsWith('.command.ts') || file.endsWith('.js'));

    for (const file of commandFiles) {
      const filePath = path.join(commandsPath, file);
      const command = require(filePath);

      if ('data' in command && 'execute' in command) {
        this.commands.set(command.data.name, command);
        Logger.debug(`Comando carregado: ${command.data.name}`);
      } else {
        Logger.warn(`Comando em ${filePath} não possui 'data' ou 'execute'`);
      }
    }
  }

  /**
   * Registra comandos slash no Discord
   */
  async registerCommands(token: string, clientId: string, guildId?: string): Promise<void> {
    const commands = Array.from(this.commands.values()).map((cmd) => cmd.data.toJSON());

    const rest = new REST().setToken(token);

    try {
      Logger.info('Registrando comandos slash...');

      if (guildId) {
        // Comandos de guild (mais rápido para desenvolvimento)
        await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
          body: commands,
        });
        Logger.info(`Comandos registrados para a guild ${guildId}`);
      } else {
        // Comandos globais (podem levar até 1 hora para aparecer)
        await rest.put(Routes.applicationCommands(clientId), {
          body: commands,
        });
        Logger.info('Comandos registrados globalmente');
      }
    } catch (error) {
      Logger.error('Erro ao registrar comandos', error);
      throw error;
    }
  }

  async login(token: string): Promise<void> {
    try {
      await this.client.login(token);
    } catch (error) {
      Logger.error('Erro ao fazer login no Discord', error);
      throw error;
    }
  }
}

