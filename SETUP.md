# 🚀 Guia de Configuração - StatusWatchBot

Este guia irá te ajudar a configurar o StatusWatchBot do zero.

## 📋 Pré-requisitos

1. Node.js 18 ou superior instalado
2. Conta no Discord
3. Servidor Discord onde você tem permissões de administrador

## 🔧 Passo 1: Criar o Bot no Discord

1. Acesse o [Discord Developer Portal](https://discord.com/developers/applications)
2. Clique em **"New Application"**
3. Dê um nome para sua aplicação (ex: "StatusWatchBot")
4. Clique em **"Create"**

### Configurar o Bot

1. No menu lateral, vá em **"Bot"**
2. Clique em **"Add Bot"** e confirme
3. Em **"Privileged Gateway Intents"**, ative:
   - ✅ **MESSAGE CONTENT INTENT** (se necessário)
4. Em **"Token"**, clique em **"Reset Token"** e copie o token (você precisará dele)
5. Anote o **"Application ID"** (Client ID) que aparece no topo da página

### Configurar Permissões

1. Vá em **"OAuth2" > "URL Generator"**
2. Em **"Scopes"**, selecione:
   - ✅ `bot`
   - ✅ `applications.commands`
3. Em **"Bot Permissions"**, selecione:
   - ✅ `Send Messages`
   - ✅ `Use Slash Commands`
   - ✅ `Embed Links`
   - ✅ `Read Message History`
4. Copie a URL gerada e abra no navegador
5. Selecione o servidor onde deseja adicionar o bot
6. Autorize o bot

## 📦 Passo 2: Instalar o Projeto

```bash
# Clone o repositório
git clone https://github.com/theuswq/statuswatchbot.git
cd statuswatchbot

# Instale as dependências
npm install
```

## ⚙️ Passo 3: Configurar Variáveis de Ambiente

1. Crie um arquivo `.env` na raiz do projeto
2. Copie o conteúdo de `env.example.txt` e preencha:

```env
# Token do bot (obtido no passo 1)
DISCORD_BOT_TOKEN=seu_token_aqui

# Client ID (obtido no passo 1)
DISCORD_CLIENT_ID=seu_client_id_aqui

# ID do servidor Discord (opcional, mas recomendado para desenvolvimento)
# Para obter: Clique com botão direito no servidor > Copiar ID (precisa ter "Modo Desenvolvedor" ativado)
DISCORD_GUILD_ID=id_do_seu_servidor

# Configurações de monitoramento (opcionais)
MONITOR_INTERVAL=60000
MONITOR_TIMEOUT=10000
DEFAULT_CHECK_INTERVAL=300000

# Caminho do banco de dados
DATABASE_PATH=./data/statuswatch.db

# Nível de log (debug, info, warn, error)
LOG_LEVEL=info
```

## 🏗️ Passo 4: Compilar e Executar

```bash
# Compilar o projeto
npm run build

# Executar o bot
npm start
```

Ou para desenvolvimento com hot-reload:

```bash
npm run dev
```

## ✅ Passo 5: Verificar se Funcionou

1. O bot deve aparecer online no seu servidor Discord
2. Digite `/monitor` no chat e você deve ver os comandos disponíveis
3. Teste adicionando um monitor:

```
/monitor add nome:Google url:https://google.com tipo:HTTP/HTTPS
```

## 🐛 Solução de Problemas

### Bot não aparece online
- Verifique se o token está correto no `.env`
- Verifique se o bot foi adicionado ao servidor
- Veja os logs para erros

### Comandos não aparecem
- Aguarde alguns minutos (comandos globais podem levar até 1 hora)
- Use `DISCORD_GUILD_ID` para comandos de guild (aparecem imediatamente)
- Verifique se o bot tem permissão `applications.commands`

### Erro de permissões
- Certifique-se de que você tem permissão de Administrador no servidor
- Verifique se o bot tem as permissões necessárias

### Erro ao conectar ao banco de dados
- Verifique se a pasta `data/` pode ser criada
- Verifique permissões de escrita no diretório

## 📚 Próximos Passos

- Leia o [README.md](README.md) para mais informações sobre comandos
- Configure monitores para seus serviços
- Personalize os intervalos de verificação conforme necessário

---

**Precisa de ajuda?** Abra uma [issue](https://github.com/theuswq/statuswatchbot/issues) no GitHub!

