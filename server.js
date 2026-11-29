require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');

const conexao = require('./config/database');
const usuariosRoutes = require('./routes/usuarios');
const tarefasRoutes = require('./routes/tarefas');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
    console.error('Defina SESSION_SECRET no arquivo .env');
    process.exit(1);
}

// Receber dados em JSON
app.use(express.json());

// Configuração de sessão
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,   // o JavaScript da página não consegue ler o cookie
        sameSite: 'lax',  // o cookie não vai em envios feitos por outros sites
        secure: false,    // false porque o projeto roda em HTTP (sem HTTPS)
        maxAge: 1000 * 60 * 60 // 1 hora
    }
}));

// Página inicial: leva para a agenda ou para o login
app.get('/', (req, res) => {
    res.redirect(req.session.alunoId ? '/agenda.html' : '/login.html');
});

// A agenda só abre para quem fez login
app.get('/agenda.html', (req, res, next) => {
    if (!req.session.alunoId) {
        return res.redirect('/login.html');
    }

    res.set('Cache-Control', 'no-store'); // não guardar a página após sair
    next();
});

// Arquivos das telas (HTML, CSS e JavaScript)
app.use(express.static(path.join(__dirname, 'public')));

// Rotas da API
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/tarefas', tarefasRoutes);

// Tratamento de erros (ex.: JSON mal formado)
app.use((erro, req, res, next) => {
    console.error(erro.message);
    const status = erro.status || 500;

    res.status(status).json({
        mensagem: status < 500 ? 'Dados inválidos.' : 'Erro interno no servidor.'
    });
});

// Testar o banco antes de iniciar o servidor
async function iniciar() {
    try {
        await conexao.query('SELECT id FROM alunos LIMIT 1');
        console.log('Conectado ao MySQL.');
    } catch (erro) {
        console.error('Não foi possível usar o MySQL:', erro.code, erro.message);
        console.error('Confira o arquivo .env e se o script SQL foi executado.');
        process.exit(1);
    }

    app.listen(PORT, () => {
        console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
}

iniciar();
