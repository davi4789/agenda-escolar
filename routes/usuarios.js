const express = require('express');
const bcrypt = require('bcrypt');
const conexao = require('../config/database');
const verificarLogin = require('../middlewares/autenticacao');

const router = express.Router();

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Confere se o valor é um texto preenchido
function preenchido(valor) {
    return typeof valor === 'string' && valor.trim() !== '';
}

// Cadastro de aluno (RN01)
router.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, senha } = req.body || {};

        if (!preenchido(nome) || !preenchido(email) || !preenchido(senha)) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos!'
            });
        }

        const nomeLimpo = nome.trim();
        const emailLimpo = email.trim().toLowerCase();

        if (nomeLimpo.length > 100) {
            return res.status(400).json({
                mensagem: 'O nome deve ter no máximo 100 caracteres.'
            });
        }

        if (emailLimpo.length > 150 || !EMAIL_VALIDO.test(emailLimpo)) {
            return res.status(400).json({
                mensagem: 'Informe um e-mail válido.'
            });
        }

        // O bcrypt só considera os primeiros 72 bytes da senha
        if (Buffer.byteLength(senha, 'utf8') > 72) {
            return res.status(400).json({
                mensagem: 'A senha é muito longa (máximo de 72 caracteres simples).'
            });
        }

        // Verificar se o e-mail já está cadastrado
        const [alunos] = await conexao.query(
            'SELECT id FROM alunos WHERE email = ?',
            [emailLimpo]
        );

        if (alunos.length > 0) {
            return res.status(409).json({
                mensagem: 'Este e-mail já está cadastrado!'
            });
        }

        // Gerar o hash da senha (a senha pura nunca é salva)
        const senhaHash = await bcrypt.hash(senha, 10);

        // Salvar aluno no banco
        await conexao.query(
            'INSERT INTO alunos (nome, email, senha_hash) VALUES (?, ?, ?)',
            [nomeLimpo, emailLimpo, senhaHash]
        );

        res.status(201).json({
            mensagem: 'Conta criada com sucesso!'
        });

    } catch (erro) {
        // Dois cadastros com o mesmo e-mail ao mesmo tempo
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este e-mail já está cadastrado!'
            });
        }

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro interno no servidor.'
        });
    }
});

// Login de aluno (RN02)
router.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body || {};

        if (!preenchido(email) || !preenchido(senha)) {
            return res.status(400).json({
                mensagem: 'Informe o e-mail e a senha!'
            });
        }

        const [alunos] = await conexao.query(
            'SELECT id, senha_hash FROM alunos WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        const aluno = alunos[0];
        const senhaCorreta = aluno
            ? await bcrypt.compare(senha, aluno.senha_hash)
            : false;

        // Mesma mensagem nos dois casos: não revela se o e-mail existe
        if (!senhaCorreta) {
            return res.status(401).json({
                mensagem: 'E-mail ou senha incorretos!'
            });
        }

        // Gerar uma sessão nova para aumentar a segurança
        req.session.regenerate((erro) => {
            if (erro) {
                console.error(erro);

                return res.status(500).json({
                    mensagem: 'Erro ao iniciar sessão.'
                });
            }

            req.session.alunoId = aluno.id;

            res.json({
                mensagem: 'Login realizado com sucesso!'
            });
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro interno no servidor.'
        });
    }
});

// Dados do aluno que está logado
router.get('/eu', verificarLogin, async (req, res) => {
    try {
        const [alunos] = await conexao.query(
            'SELECT nome, email FROM alunos WHERE id = ?',
            [req.session.alunoId]
        );

        if (alunos.length === 0) {
            return res.status(401).json({
                mensagem: 'Conta não encontrada. Faça login novamente.'
            });
        }

        res.json(alunos[0]);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro interno no servidor.'
        });
    }
});

// Sair (RN02)
router.post('/logout', (req, res) => {
    req.session.destroy((erro) => {
        if (erro) {
            console.error(erro);

            return res.status(500).json({
                mensagem: 'Erro ao encerrar sessão.'
            });
        }

        res.clearCookie('connect.sid');

        res.json({
            mensagem: 'Você saiu da agenda.'
        });
    });
});

module.exports = router;
