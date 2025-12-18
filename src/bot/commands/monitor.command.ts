import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import { SlashCommand } from './types';
import { MonitorRepository } from '../../database/MonitorRepository';
import { MonitorService } from '../../monitoring/MonitorService';
import { MonitorScheduler } from '../../scheduler/MonitorScheduler';
import { MonitorType, MonitorStatus } from '../../database/entities/MonitorEntity';
import { TimeUtils } from '../../utils/TimeUtils';
import { Logger } from '../../utils/Logger';

export class MonitorCommand implements SlashCommand {
  public data: SlashCommandBuilder;

  constructor(
    private repository: MonitorRepository,
    private monitorService: MonitorService,
    private scheduler?: MonitorScheduler
  ) {
    this.data = new SlashCommandBuilder()
      .setName('monitor')
      .setDescription('Gerencia monitores de status')
      .addSubcommand((subcommand) =>
        subcommand
          .setName('add')
          .setDescription('Adiciona um novo monitor')
          .addStringOption((option) =>
            option
              .setName('nome')
              .setDescription('Nome do monitor')
              .setRequired(true)
          )
          .addStringOption((option) =>
            option
              .setName('url')
              .setDescription('URL ou endereço do servidor')
              .setRequired(true)
          )
          .addStringOption((option) =>
            option
              .setName('tipo')
              .setDescription('Tipo de monitor')
              .setRequired(true)
              .addChoices(
                { name: 'HTTP/HTTPS', value: 'http' },
                { name: 'Minecraft', value: 'minecraft' }
              )
          )
          .addIntegerOption((option) =>
            option
              .setName('intervalo')
              .setDescription('Intervalo de verificação em minutos (padrão: 5)')
              .setMinValue(1)
              .setMaxValue(1440)
          )
          .addIntegerOption((option) =>
            option
              .setName('timeout')
              .setDescription('Timeout em segundos (padrão: 10)')
              .setMinValue(1)
              .setMaxValue(60)
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('remove')
          .setDescription('Remove um monitor')
          .addStringOption((option) =>
            option
              .setName('nome')
              .setDescription('Nome do monitor a remover')
              .setRequired(true)
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('list')
          .setDescription('Lista todos os monitores')
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('status')
          .setDescription('Mostra status detalhado de um monitor')
          .addStringOption((option) =>
            option
              .setName('nome')
              .setDescription('Nome do monitor')
              .setRequired(true)
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('check')
          .setDescription('Força verificação imediata de um monitor')
          .addStringOption((option) =>
            option
              .setName('nome')
              .setDescription('Nome do monitor')
              .setRequired(true)
          )
      );
  }

  public async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    // Verificar permissões
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ Você precisa de permissão de Administrador para usar este comando.',
        ephemeral: true,
      });
      return;
    }

    const subcommand = interaction.options.getSubcommand();

    try {
      switch (subcommand) {
        case 'add':
          await this.handleAdd(interaction);
          break;
        case 'remove':
          await this.handleRemove(interaction);
          break;
        case 'list':
          await this.handleList(interaction);
          break;
        case 'status':
          await this.handleStatus(interaction);
          break;
        case 'check':
          await this.handleCheck(interaction);
          break;
        default:
          await interaction.reply({
            content: '❌ Subcomando inválido.',
            ephemeral: true,
          });
      }
    } catch (error) {
      Logger.error('Erro ao executar comando monitor', error);
      await interaction.reply({
        content: '❌ Ocorreu um erro ao executar o comando.',
        ephemeral: true,
      });
    }
  }

  private async handleAdd(interaction: ChatInputCommandInteraction): Promise<void> {
    const nome = interaction.options.getString('nome', true);
    const url = interaction.options.getString('url', true);
    const tipo = interaction.options.getString('tipo', true) as MonitorType;
    const intervaloMinutos = interaction.options.getInteger('intervalo') || 5;
    const timeoutSegundos = interaction.options.getInteger('timeout') || 10;

    const guildId = interaction.guildId!;
    const channelId = interaction.channelId;

    // Verificar se já existe monitor com este nome
    const existing = this.repository.findByNameAndGuild(nome, guildId);
    if (existing) {
      await interaction.reply({
        content: `❌ Já existe um monitor com o nome "${nome}" neste servidor.`,
        ephemeral: true,
      });
      return;
    }

    // Validar tipo
    let monitorType: MonitorType;
    if (tipo === 'http' || tipo === 'https') {
      monitorType = url.startsWith('https://') ? MonitorType.HTTPS : MonitorType.HTTP;
    } else if (tipo === 'minecraft') {
      monitorType = MonitorType.MINECRAFT;
    } else {
      await interaction.reply({
        content: '❌ Tipo de monitor inválido.',
        ephemeral: true,
      });
      return;
    }

    // Criar monitor
    const monitor = this.repository.create({
      name: nome,
      url: url,
      type: monitorType,
      checkInterval: intervaloMinutos * 60 * 1000,
      timeout: timeoutSegundos * 1000,
      guildId: guildId,
      channelId: channelId,
      createdAt: Math.floor(Date.now() / 1000),
    });

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle('✅ Monitor Adicionado')
          .setDescription(`Monitor **${nome}** foi adicionado com sucesso!`)
          .addFields(
            { name: '🔗 URL', value: url, inline: false },
            { name: '📊 Tipo', value: monitorType.toUpperCase(), inline: true },
            {
              name: '⏱️ Intervalo',
              value: `${intervaloMinutos} minutos`,
              inline: true,
            },
            {
              name: '⏳ Timeout',
              value: `${timeoutSegundos}s`,
              inline: true,
            }
          )
          .setColor(0x00ff00)
          .setTimestamp(),
      ],
    });

    // Adicionar ao scheduler
    if (this.scheduler) {
      this.scheduler.addMonitor(monitor);
    }

    // Verificar imediatamente
    await this.monitorService.checkMonitor(monitor);
  }

  private async handleRemove(interaction: ChatInputCommandInteraction): Promise<void> {
    const nome = interaction.options.getString('nome', true);
    const guildId = interaction.guildId!;

    const monitor = this.repository.findByNameAndGuild(nome, guildId);
    if (!monitor) {
      await interaction.reply({
        content: `❌ Monitor "${nome}" não encontrado.`,
        ephemeral: true,
      });
      return;
    }

    const deleted = this.repository.delete(monitor.id);
    if (deleted) {
      // Remover do scheduler
      if (this.scheduler) {
        this.scheduler.removeMonitor(monitor.id);
      }

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setTitle('✅ Monitor Removido')
            .setDescription(`Monitor **${nome}** foi removido com sucesso.`)
            .setColor(0x00ff00)
            .setTimestamp(),
        ],
      });
    } else {
      await interaction.reply({
        content: '❌ Erro ao remover monitor.',
        ephemeral: true,
      });
    }
  }

  private async handleList(interaction: ChatInputCommandInteraction): Promise<void> {
    const guildId = interaction.guildId!;
    const monitors = this.repository.findByGuild(guildId);

    if (monitors.length === 0) {
      await interaction.reply({
        content: '📋 Nenhum monitor configurado neste servidor.',
        ephemeral: true,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('📋 Monitores Configurados')
      .setDescription(`Total: ${monitors.length} monitor(es)`)
      .setColor(0x0099ff)
      .setTimestamp();

    for (const monitor of monitors) {
      const statusEmoji = this.getStatusEmoji(monitor.status);
      const uptimePercentage = TimeUtils.calculateUptimePercentage(
        monitor.successfulChecks,
        monitor.totalChecks || 1
      );

      embed.addFields({
        name: `${statusEmoji} ${monitor.name}`,
        value: [
          `**URL:** ${monitor.url}`,
          `**Tipo:** ${monitor.type.toUpperCase()}`,
          `**Status:** ${this.getStatusText(monitor.status)}`,
          `**Uptime:** ${uptimePercentage}%`,
          `**Última verificação:** ${TimeUtils.formatDate(new Date(monitor.lastCheck * 1000))}`,
        ].join('\n'),
        inline: false,
      });
    }

    await interaction.reply({ embeds: [embed] });
  }

  private async handleStatus(interaction: ChatInputCommandInteraction): Promise<void> {
    const nome = interaction.options.getString('nome', true);
    const guildId = interaction.guildId!;

    const monitor = this.repository.findByNameAndGuild(nome, guildId);
    if (!monitor) {
      await interaction.reply({
        content: `❌ Monitor "${nome}" não encontrado.`,
        ephemeral: true,
      });
      return;
    }

    const status = await this.monitorService.getMonitorStatus(monitor);

    const embed = new EmbedBuilder()
      .setTitle(`📊 Status: ${monitor.name}`)
      .setDescription(`Informações detalhadas do monitor`)
      .addFields(
        { name: '🔗 URL', value: monitor.url, inline: false },
        { name: '📊 Tipo', value: monitor.type.toUpperCase(), inline: true },
        {
          name: '🟢 Status Atual',
          value: this.getStatusText(monitor.status),
          inline: true,
        },
        {
          name: '📈 Uptime',
          value: `${status.uptimePercentage}%`,
          inline: true,
        },
        {
          name: '⏱️ Tempo Online',
          value: TimeUtils.formatDuration(status.uptime),
          inline: true,
        },
        {
          name: '⏱️ Tempo Offline',
          value: TimeUtils.formatDuration(status.downtime),
          inline: true,
        },
        {
          name: '⚡ Tempo Médio de Resposta',
          value: `${Math.round(status.averageResponseTime)}ms`,
          inline: true,
        },
        {
          name: '📊 Total de Verificações',
          value: monitor.totalChecks.toString(),
          inline: true,
        },
        {
          name: '✅ Verificações Bem-sucedidas',
          value: monitor.successfulChecks.toString(),
          inline: true,
        },
        {
          name: '🕐 Última Verificação',
          value: TimeUtils.formatDate(status.lastCheck),
          inline: false,
        }
      )
      .setColor(this.getStatusColor(monitor.status))
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }

  private async handleCheck(interaction: ChatInputCommandInteraction): Promise<void> {
    const nome = interaction.options.getString('nome', true);
    const guildId = interaction.guildId!;

    const monitor = this.repository.findByNameAndGuild(nome, guildId);
    if (!monitor) {
      await interaction.reply({
        content: `❌ Monitor "${nome}" não encontrado.`,
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      await this.monitorService.checkMonitor(monitor);
      const updatedMonitor = this.repository.findById(monitor.id)!;

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setTitle('✅ Verificação Concluída')
            .setDescription(`Monitor **${nome}** foi verificado.`)
            .addFields(
              {
                name: '🟢 Status',
                value: this.getStatusText(updatedMonitor.status),
                inline: true,
              },
              {
                name: '⏱️ Tempo de Resposta',
                value: `${updatedMonitor.lastResponseTime}ms`,
                inline: true,
              }
            )
            .setColor(this.getStatusColor(updatedMonitor.status))
            .setTimestamp(),
        ],
      });
    } catch (error) {
      Logger.error('Erro ao verificar monitor', error);
      await interaction.editReply({
        content: '❌ Erro ao verificar monitor.',
      });
    }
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

  private getStatusColor(status: MonitorStatus): number {
    switch (status) {
      case MonitorStatus.ONLINE:
        return 0x00ff00;
      case MonitorStatus.OFFLINE:
        return 0xff0000;
      case MonitorStatus.TIMEOUT:
        return 0xffff00;
      case MonitorStatus.UNSTABLE:
        return 0xff8800;
      default:
        return 0x808080;
    }
  }
}

// Exportar classe e instância para uso no bot
export default MonitorCommand;
export { MonitorCommand };

