export class TimeUtils {
  /**
   * Converte milissegundos para formato legível (ex: "2h 30m 15s")
   */
  static formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;

    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    const parts: string[] = [];

    if (days > 0) parts.push(`${days}d`);
    if (hours % 24 > 0) parts.push(`${hours % 24}h`);
    if (minutes % 60 > 0) parts.push(`${minutes % 60}m`);
    if (seconds % 60 > 0 && days === 0) parts.push(`${seconds % 60}s`);

    return parts.join(' ') || '0s';
  }

  /**
   * Converte formato legível para milissegundos (ex: "2h 30m" -> 9000000)
   */
  static parseDuration(duration: string): number {
    const regex = /(\d+)([dhms])/g;
    let totalMs = 0;
    let match;

    while ((match = regex.exec(duration)) !== null) {
      const value = parseInt(match[1], 10);
      const unit = match[2];

      switch (unit) {
        case 'd':
          totalMs += value * 24 * 60 * 60 * 1000;
          break;
        case 'h':
          totalMs += value * 60 * 60 * 1000;
          break;
        case 'm':
          totalMs += value * 60 * 1000;
          break;
        case 's':
          totalMs += value * 1000;
          break;
      }
    }

    return totalMs || 0;
  }

  /**
   * Calcula porcentagem de uptime
   */
  static calculateUptimePercentage(upTime: number, totalTime: number): number {
    if (totalTime === 0) return 100;
    return Math.round((upTime / totalTime) * 100 * 100) / 100;
  }

  /**
   * Formata data para string legível
   */
  static formatDate(date: Date): string {
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  /**
   * Retorna timestamp atual em segundos
   */
  static getCurrentTimestamp(): number {
    return Math.floor(Date.now() / 1000);
  }
}

