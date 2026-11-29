// Bloqueia o acesso de quem não fez login
function verificarLogin(req, res, next) {
    if (!req.session.alunoId) {
        return res.status(401).json({
            mensagem: 'Você precisa fazer login para acessar esta página.'
        });
    }

    next();
}

module.exports = verificarLogin;
