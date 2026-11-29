const express = require('express');
const conexao = require('../config/database');
const verificarLogin = require('../middlewares/autenticacao');

const router = express.Router();

// Todas as rotas de tarefas exigem login
router.use(verificarLogin);

// Validar data no formato AAAA-MM-DD (recusa datas como 30/02)
function validarData(data) {
    if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        return false;
    }

    const [ano, mes, dia] = data.split('-').map(Number);

    if (ano < 1000) {
        return false;
    }

    const dataVerificada = new Date(Date.UTC(ano, mes - 1, dia));

    return (
        dataVerificada.getUTCFullYear() === ano &&
        dataVerificada.getUTCMonth() === mes - 1 &&
        dataVerificada.getUTCDate() === dia
    );
}

// Validar dados recebidos (RN03). Devolve a mensagem de erro ou null
function validarTarefa(tarefa) {
    const { titulo, tipo, data_entrega, descricao, lembrete } = tarefa;

    if (
        typeof titulo !== 'string' ||
        !titulo.trim() ||
        !tipo ||
        !data_entrega
    ) {
        return 'Preencha título, tipo e data de entrega!';
    }

    if (titulo.trim().length > 150) {
        return 'O título deve ter no máximo 150 caracteres.';
    }

    if (!['Prova', 'Trabalho', 'Outra'].includes(tipo)) {
        return 'Tipo de tarefa inválido!';
    }

    if (!validarData(data_entrega)) {
        return 'Data de entrega inválida!';
    }

    if (lembrete !== undefined && typeof lembrete !== 'boolean') {
        return 'Opção de lembrete inválida!';
    }

    if (
        descricao !== undefined &&
        descricao !== null &&
        (typeof descricao !== 'string' || descricao.length > 2000)
    ) {
        return 'A descrição deve ser um texto de até 2000 caracteres.';
    }

    return null;
}

// Organiza os dados para salvar no banco
function prepararTarefa(corpo) {
    return {
        titulo: corpo.titulo.trim(),
        tipo: corpo.tipo,
        data_entrega: corpo.data_entrega,
        descricao: (corpo.descricao || '').trim() || null,
        lembrete_email: corpo.lembrete === true ? 1 : 0
    };
}

// O número da tarefa na URL precisa ser um inteiro positivo
router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d{0,9}$/.test(id)) {
        return res.status(404).json({ mensagem: 'Tarefa não encontrada.' });
    }

    next();
});

// Listar tarefas do aluno logado (RN04)
router.get('/', async (req, res) => {
    try {
        const [tarefas] = await conexao.query(
            `SELECT id, titulo, tipo, data_entrega, descricao, lembrete_email
             FROM tarefas
             WHERE aluno_id = ?
             ORDER BY data_entrega ASC, id ASC`,
            [req.session.alunoId]
        );

        res.json(tarefas);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao buscar tarefas.'
        });
    }
});

// Cadastrar tarefa (RN03 e RN06)
router.post('/', async (req, res) => {
    try {
        const corpo = req.body || {};
        const erroValidacao = validarTarefa(corpo);

        if (erroValidacao) {
            return res.status(400).json({ mensagem: erroValidacao });
        }

        const tarefa = prepararTarefa(corpo);

        const [resultado] = await conexao.query(
            `INSERT INTO tarefas
             (aluno_id, titulo, tipo, data_entrega, descricao, lembrete_email)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.session.alunoId, // o dono vem da sessão, nunca do formulário
                tarefa.titulo,
                tarefa.tipo,
                tarefa.data_entrega,
                tarefa.descricao,
                tarefa.lembrete_email
            ]
        );

        res.status(201).json({
            mensagem: 'Tarefa cadastrada com sucesso!',
            tarefa: { id: resultado.insertId, ...tarefa }
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao cadastrar tarefa.'
        });
    }
});

// Editar tarefa (RN05)
router.put('/:id', async (req, res) => {
    try {
        const corpo = req.body || {};
        const erroValidacao = validarTarefa(corpo);

        if (erroValidacao) {
            return res.status(400).json({ mensagem: erroValidacao });
        }

        const id = Number(req.params.id);
        const tarefa = prepararTarefa(corpo);

        // "AND aluno_id = ?" impede alterar tarefa de outra conta
        const [resultado] = await conexao.query(
            `UPDATE tarefas
             SET titulo = ?, tipo = ?, data_entrega = ?,
                 descricao = ?, lembrete_email = ?
             WHERE id = ? AND aluno_id = ?`,
            [
                tarefa.titulo,
                tarefa.tipo,
                tarefa.data_entrega,
                tarefa.descricao,
                tarefa.lembrete_email,
                id,
                req.session.alunoId
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Tarefa não encontrada.'
            });
        }

        res.json({
            mensagem: 'Tarefa atualizada com sucesso!',
            tarefa: { id, ...tarefa }
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao atualizar tarefa.'
        });
    }
});

// Excluir tarefa (RN05)
router.delete('/:id', async (req, res) => {
    try {
        const [resultado] = await conexao.query(
            'DELETE FROM tarefas WHERE id = ? AND aluno_id = ?',
            [Number(req.params.id), req.session.alunoId]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Tarefa não encontrada.'
            });
        }

        res.json({
            mensagem: 'Tarefa excluída com sucesso!'
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao excluir tarefa.'
        });
    }
});

module.exports = router;
