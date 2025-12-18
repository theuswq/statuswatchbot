# 🤖 StatusWatchBot

<div align="center">

![StatusWatchBot](https://img.shields.io/badge/StatusWatchBot-v1.0.0-blue?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-blue?style=for-the-badge&logo=typescript)
![Discord.js](https://img.shields.io/badge/discord.js-14.14+-5865F2?style=for-the-badge&logo=discord)

**Bot Discord profissional para monitoramento de status de sites, APIs e servidores Minecraft**

[Características](#-características) • [Instalação](#-instalação) • [Uso](#-uso) • [Comandos](#-comandos) • [Estrutura](#-estrutura-do-projeto)

</div>

---

## 📋 Sobre o Projeto

O **StatusWatchBot** é um bot Discord completo e profissional desenvolvido em TypeScript que monitora automaticamente o status de serviços externos (sites, APIs e servidores Minecraft) e notifica no Discord quando ocorrem mudanças de status.

### 🎯 Casos de Uso

- **Monitoramento de Sites**: Verifique se seu site está online e respondendo corretamente
- **Monitoramento de APIs**: Monitore endpoints de APIs e receba alertas quando ficarem offline
- **Monitoramento de Servidores Minecraft**: Acompanhe o status de servidores Minecraft e receba notificações quando ficarem indisponíveis
- **Histórico de Uptime**: Acompanhe estatísticas detalhadas de disponibilidade e tempo de resposta

---

## ✨ Características

- ✅ **Monitoramento Multi-tipo**: Suporta HTTP/HTTPS, APIs e servidores Minecraft
- ✅ **Alertas Inteligentes**: Notifica apenas quando o status muda (evita spam)
- ✅ **Histórico Completo**: Mantém histórico de verificações e calcula uptime em porcentagem
- ✅ **Tempo de Resposta**: Monitora e exibe tempo médio de resposta
- ✅ **Comandos Slash**: Interface moderna com comandos slash do Discord
- ✅ **Permissões**: Controle de acesso baseado em permissões de administrador
- ✅ **Configurável**: Intervalo de verificação e timeout personalizáveis por monitor
- ✅ **Banco de Dados**: SQLite para persistência de dados
- ✅ **Código Limpo**: Arquitetura modular e escalável, pronta para expansão
- ✅ **Logs Estruturados**: Sistema de logging completo e configurável

---

## 🚀 Instalação

### Pré-requisitos

- Node.js 18+ instalado
- Bot Discord criado no [Discord Developer Portal](https://discord.com/developers/applications)
- Token do bot Discord

### Passo a Passo

1. **Clone o repositório**
   ```bash
   git clone https://github.com/theuswq/statuswatchbot.git
   cd statuswatchbot
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente**
   
   Crie um arquivo `.env` na raiz do projeto:
   ```env
   DISCORD_BOT_TOKEN=seu_token_do_bot
   DISCORD_CLIENT_ID=seu_client_id
   DISCORD_GUILD_ID=id_do_seu_servidor (opcional, para comandos de guild)
   
   MONITOR_INTERVAL=60000
   MONITOR_TIMEOUT=10000
   DEFAULT_CHECK_INTERVAL=300000
   
   DATABASE_PATH=./data/statuswatch.db
   LOG_LEVEL=info
   ```

4. **Compile o projeto**
   ```bash
   npm run build
   ```

5. **Inicie o bot**
   ```bash
   npm start
   ```

   Ou para desenvolvimento com hot-reload:
   ```bash
   npm run dev
   ```

---

## 📖 Uso

### Adicionando um Monitor

Use o comando `/monitor add` para adicionar um novo monitor:

```
/monitor add nome:Meu Site url:https://exemplo.com tipo:HTTP/HTTPS intervalo:5 timeout:10
```

**Parâmetros:**
- `nome`: Nome identificador do monitor
- `url`: URL do site/API ou endereço do servidor Minecraft
- `tipo`: Tipo de monitor (HTTP/HTTPS ou Minecraft)
- `intervalo`: Intervalo de verificação em minutos (padrão: 5)
- `timeout`: Timeout em segundos (padrão: 10)

### Exemplos

**Monitorar um site:**
```
/monitor add nome:Site Principal url:https://meusite.com tipo:HTTP/HTTPS
```

**Monitorar uma API:**
```
/monitor add nome:API de Usuários url:https://api.exemplo.com/users tipo:HTTP/HTTPS intervalo:2
```

**Monitorar servidor Minecraft:**
```
/monitor add nome:Meu Servidor url:mc.exemplo.com:25565 tipo:Minecraft intervalo:10
```

---

## 🎮 Comandos

Todos os comandos requerem permissão de **Administrador**.

### `/monitor add`
Adiciona um novo monitor.

**Parâmetros:**
- `nome` (obrigatório): Nome do monitor
- `url` (obrigatório): URL ou endereço
- `tipo` (obrigatório): HTTP/HTTPS ou Minecraft
- `intervalo` (opcional): Intervalo em minutos (1-1440)
- `timeout` (opcional): Timeout em segundos (1-60)

### `/monitor remove`
Remove um monitor existente.

**Parâmetros:**
- `nome` (obrigatório): Nome do monitor a remover

### `/monitor list`
Lista todos os monitores configurados no servidor.

### `/monitor status`
Mostra informações detalhadas de um monitor específico.

**Parâmetros:**
- `nome` (obrigatório): Nome do monitor

**Informações exibidas:**
- Status atual (Online/Offline/Timeout)
- Porcentagem de uptime
- Tempo total online/offline
- Tempo médio de resposta
- Total de verificações
- Última verificação

### `/monitor check`
Força uma verificação imediata de um monitor.

**Parâmetros:**
- `nome` (obrigatório): Nome do monitor

---

## 📊 Exemplo de Alertas

Quando o status de um monitor muda, o bot envia automaticamente uma mensagem embed no canal configurado:

```
🟢 Status Alterado: Meu Site

Status anterior: 🔴 Offline
Status atual: 🟢 Online

🔗 URL: https://exemplo.com
⏱️ Tempo de Resposta: 245ms
📊 Tipo: HTTPS
ℹ️ Informação: Status 200
```

---

## 🏗️ Estrutura do Projeto

```
StatusWatchBot/
├── src/
│   ├── bot/
│   │   ├── client.ts              # Cliente Discord
│   │   └── commands/
│   │       ├── monitor.command.ts  # Comandos slash
│   │       └── types.ts            # Tipos de comandos
│   ├── database/
│   │   ├── Database.ts             # Gerenciador de banco
│   │   ├── MonitorRepository.ts    # Repositório de dados
│   │   └── entities/
│   │       └── MonitorEntity.ts    # Entidades e tipos
│   ├── monitoring/
│   │   ├── MonitorService.ts       # Serviço principal
│   │   ├── HttpMonitor.ts          # Monitor HTTP/HTTPS
│   │   ├── MinecraftMonitor.ts     # Monitor Minecraft
│   │   └── MonitorResult.ts        # Tipos de resultado
│   ├── scheduler/
│   │   └── MonitorScheduler.ts     # Agendador de verificações
│   ├── utils/
│   │   ├── Logger.ts               # Sistema de logs
│   │   └── TimeUtils.ts            # Utilitários de tempo
│   └── index.ts                    # Ponto de entrada
├── data/                           # Banco de dados (gerado)
├── dist/                           # Build TypeScript (gerado)
├── .env                            # Variáveis de ambiente
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🔧 Configuração Avançada

### Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DISCORD_BOT_TOKEN` | Token do bot Discord | **Obrigatório** |
| `DISCORD_CLIENT_ID` | ID do cliente Discord | **Obrigatório** |
| `DISCORD_GUILD_ID` | ID do servidor (opcional) | - |
| `MONITOR_INTERVAL` | Intervalo padrão (ms) | 60000 |
| `MONITOR_TIMEOUT` | Timeout padrão (ms) | 10000 |
| `DATABASE_PATH` | Caminho do banco SQLite | `./data/statuswatch.db` |
| `LOG_LEVEL` | Nível de log (debug/info/warn/error) | `info` |

### Permissões do Bot

O bot precisa das seguintes permissões no Discord:
- ✅ Enviar Mensagens
- ✅ Usar Comandos Slash
- ✅ Embed Links
- ✅ Ler Histórico de Mensagens

---

## 🛠️ Tecnologias Utilizadas

- **Node.js** - Runtime JavaScript
- **TypeScript** - Tipagem estática
- **Discord.js v14** - API do Discord
- **better-sqlite3** - Banco de dados SQLite
- **axios** - Cliente HTTP
- **minecraft-server-util** - Ping de servidores Minecraft
- **node-cron** - Agendamento de tarefas

---

## 📈 Roadmap Futuro

- [ ] Dashboard web para visualização de estatísticas
- [ ] Suporte a múltiplos canais de notificação
- [ ] Alertas via webhook
- [ ] Exportação de relatórios (CSV/JSON)
- [ ] Monitoramento de múltiplos servidores Minecraft simultaneamente
- [ ] Suporte a autenticação em APIs protegidas
- [ ] Notificações por email
- [ ] Integração com serviços de monitoramento externos
- [ ] API REST para gerenciamento externo
- [ ] Suporte a PostgreSQL além de SQLite

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer fork do projeto
2. Criar uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abrir um Pull Request

---

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

---

## 👤 Autor

**theuswq**

- GitHub: [@theuswq](https://github.com/theuswq)
- Projeto: [StatusWatchBot](https://github.com/theuswq/statuswatchbot)

---

## 🙏 Agradecimentos

- Comunidade Discord.js
- Todos os contribuidores de código aberto que tornaram este projeto possível

---

<div align="center">

**⭐ Se este projeto foi útil para você, considere dar uma estrela! ⭐**

</div>

