# Agenda Escolar

Sistema de agenda escolar para alunos cadastrarem provas, trabalhos e outras tarefas, com lembretes por e-mail simulados.

**Tecnologias:** HTML, CSS, JavaScript, Node.js, Express e MySQL.

## Requisitos

- Windows 10 ou superior.
- Node.js 18 ou superior.
- MySQL 8.0.16 ou superior.
- MySQL Workbench (recomendado).

## Como executar o projeto

### 1. Criar o banco de dados

1. Abra o MySQL Workbench.
2. Conecte-se ao servidor MySQL.
3. Abra o arquivo `database/agenda_escolar.sql`.
4. Execute o script clicando no ícone de raio.

**Atenção:** o script apaga o banco `agenda_escolar`, caso exista, e cria tudo novamente. Não execute se quiser preservar os dados atuais.

### 2. Criar o usuário do banco

No MySQL Workbench, abra uma nova aba SQL e execute os comandos abaixo, substituindo a senha de exemplo por uma senha própria:

```sql
CREATE USER IF NOT EXISTS 'agenda_user'@'localhost'
IDENTIFIED BY 'SUA_SENHA';

ALTER USER 'agenda_user'@'localhost'
IDENTIFIED BY 'SUA_SENHA';

GRANT SELECT, INSERT, UPDATE, DELETE
ON agenda_escolar.*
TO 'agenda_user'@'localhost';
```

Use a mesma senha nos dois comandos.

### 3. Configurar o arquivo .env

Na pasta principal do projeto:

1. Faça uma cópia do arquivo `.env.example`.
2. Renomeie a cópia para `.env`.
3. Abra o `.env` e configure os dados de conexão:

```env
DB_HOST=localhost
DB_USER=agenda_user
DB_PASSWORD=SUA_SENHA
DB_NAME=agenda_escolar
SESSION_SECRET=COLOQUE_UMA_CHAVE_SECRETA
```

Utilize a mesma senha definida no passo anterior. Defina também uma chave secreta própria para as sessões.

**Importante:** nunca envie o arquivo `.env` ao GitHub.

### 4. Instalar as dependências

Abra o terminal na pasta do projeto e execute:

```bash
npm install
```

### 5. Iniciar o servidor

Para iniciar normalmente:

```bash
npm start
```

Para iniciar em modo de desenvolvimento:

```bash
npm run dev
```

Após iniciar, abra o navegador no endereço:

http://localhost:3000

## Abrir no celular

1. Conecte o computador e o celular à mesma rede Wi-Fi.
2. No Windows, abra o Prompt de Comando e execute `ipconfig`.
3. Localize o endereço IPv4 da conexão Wi-Fi.
4. No navegador do celular, acesse `http://IP_DO_COMPUTADOR:3000`.
5. Se não abrir, confira as permissões do Firewall do Windows.

## Estrutura do projeto

| Pasta ou arquivo | Função |
|---|---|
| `server.js` | Inicia o servidor Express e configura as sessões |
| `config/database.js` | Configura a conexão com o MySQL |
| `middlewares/autenticacao.js` | Protege as rotas que exigem login |
| `routes/usuarios.js` | Cadastro, login e logout |
| `routes/tarefas.js` | Cadastro, listagem, edição e exclusão de tarefas |
| `public/` | Telas, estilos e JavaScript do navegador |
| `database/agenda_escolar.sql` | Criação do banco e das tabelas |
| `.env.example` | Modelo de configuração da conexão |
| `.gitignore` | Arquivos e pastas ignorados pelo Git |

## Bibliotecas utilizadas

| Biblioteca | Função |
|---|---|
| `express` | Criação do servidor e gerenciamento das rotas |
| `mysql2` | Comunicação entre o sistema e o banco de dados MySQL |
| `bcrypt` | Criptografia das senhas dos usuários |
| `express-session` | Gerenciamento das sessões de login |
| `dotenv` | Leitura das configurações armazenadas no arquivo `.env` |
| `cors` | Controle de acesso às requisições entre diferentes origens |
| `nodemon` | Reinicialização automática do servidor durante o desenvolvimento |

## Observações

- Os lembretes por e-mail são simulados. O sistema apresenta uma prévia do lembrete, sem realizar o envio de mensagens reais.
- Cada aluno visualiza e gerencia somente as próprias tarefas.
- O arquivo `.env` contém configurações privadas e não deve ser compartilhado.
- A pasta `node_modules/` é criada automaticamente pelo comando `npm install`.