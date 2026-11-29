// ---------- Funções usadas em todas as telas ----------

// Envia um pedido à API e devolve a resposta.
// O endereço é relativo ("/api/..."), por isso funciona no computador e no celular.
async function chamarApi(url, metodo = "GET", dados) {
    let resposta;

    try {
        resposta = await fetch(url, {
            method: metodo,
            headers: dados ? { "Content-Type": "application/json" } : {},
            body: dados ? JSON.stringify(dados) : undefined
        });
    } catch {
        throw new Error("Não foi possível conectar ao servidor.");
    }

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        const erro = new Error(resultado.mensagem || "Algo deu errado. Tente novamente.");
        erro.status = resposta.status;
        throw erro;
    }

    return resultado;
}

// Mostra uma mensagem na página: tipo "sucesso" (verde) ou "erro" (vermelho)
function mostrarMensagem(texto, tipo, id = "mensagem") {
    const caixa = document.getElementById(id);
    caixa.textContent = texto;
    caixa.className = `mensagem ${tipo}`;
    caixa.hidden = false;
    caixa.scrollIntoView({ block: "nearest" });
}

// Cria um elemento. textContent mostra o texto sem executá-lo como HTML (proteção contra XSS)
function criarElemento(tag, texto, classe) {
    const elemento = document.createElement(tag);
    if (texto) elemento.textContent = texto;
    if (classe) elemento.className = classe;
    return elemento;
}

// ---------- Tela de login ----------

function iniciarLogin(form) {
    if (new URLSearchParams(location.search).get("cadastro") === "ok") {
        mostrarMensagem("Conta criada com sucesso! Faça seu login.", "sucesso");
    }

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const botao = form.querySelector("button");
        botao.disabled = true;

        try {
            await chamarApi("/api/usuarios/login", "POST", {
                email: document.getElementById("email").value,
                senha: document.getElementById("senha").value
            });
            location.href = "agenda.html";
        } catch (erro) {
            mostrarMensagem(erro.message, "erro");
            botao.disabled = false;
        }
    });
}

// ---------- Tela de cadastro ----------

function iniciarCadastro(form) {
    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const botao = form.querySelector("button");
        botao.disabled = true;

        try {
            await chamarApi("/api/usuarios/cadastro", "POST", {
                nome: document.getElementById("nome").value,
                email: document.getElementById("email").value,
                senha: document.getElementById("senha").value
            });
            location.href = "login.html?cadastro=ok";
        } catch (erro) {
            mostrarMensagem(erro.message, "erro");
            botao.disabled = false;
        }
    });
}

// ---------- Tela da agenda ----------

function iniciarAgenda(form) {
    const lista = document.getElementById("lista-tarefas");
    const titulo = document.getElementById("form-titulo");
    const btnCancelar = document.getElementById("btn-cancelar");
    const btnSalvar = form.querySelector('button[type="submit"]');
    const previa = document.getElementById("previa-lembrete");
    const campo = (id) => document.getElementById(id);
    let emailAluno = "";

    // Sem sessão válida, volta para o login
    function tratarErro(erro, idMensagem) {
        if (erro.status === 401) {
            location.replace("login.html");
            return;
        }
        mostrarMensagem(erro.message, "erro", idMensagem);
    }

    // "2026-12-05" vira "05/12/2026"
    function formatarData(data) {
        return data.split("-").reverse().join("/");
    }

    // Monta a prévia do e-mail simulado (RN06)
    function preencherPrevia(caixa, tarefa) {
        caixa.replaceChildren(
            criarElemento("h3", "Lembrete solicitado"),
            criarElemento("p", `Destinatário: ${emailAluno}`),
            criarElemento("p", `Título: ${tarefa.titulo}`),
            criarElemento("p", `Data de entrega: ${formatarData(tarefa.data_entrega)}`),
            criarElemento("p", `Mensagem: Olá! Lembre-se da tarefa "${tarefa.titulo}", com entrega em ${formatarData(tarefa.data_entrega)}.`),
            criarElemento("p", "Simulação: nenhum e-mail foi enviado.")
        );
    }

    // Volta o formulário para o modo "Nova tarefa"
    function limparFormulario() {
        form.reset();
        campo("tarefa-id").value = "";
        titulo.textContent = "Nova tarefa";
        btnCancelar.hidden = true;
    }

    // Reutiliza o formulário para editar
    function editarTarefa(tarefa) {
        campo("tarefa-id").value = tarefa.id;
        campo("titulo").value = tarefa.titulo;
        campo("tipo").value = tarefa.tipo;
        campo("data").value = tarefa.data_entrega;
        campo("descricao").value = tarefa.descricao || "";
        campo("lembrete").checked = Boolean(tarefa.lembrete_email);
        titulo.textContent = "Editar tarefa";
        btnCancelar.hidden = false;
        campo("mensagem").hidden = true;
        previa.hidden = true;
        titulo.scrollIntoView({ behavior: "smooth" });
        campo("titulo").focus({ preventScroll: true });
    }

    async function excluirTarefa(tarefa) {
        // Se o aluno cancelar, a tarefa é mantida (RN05)
        if (!confirm(`Tem certeza que deseja excluir a tarefa "${tarefa.titulo}"?`)) return;

        try {
            const resultado = await chamarApi(`/api/tarefas/${tarefa.id}`, "DELETE");
            if (campo("tarefa-id").value === String(tarefa.id)) limparFormulario();
            previa.hidden = true;
            campo("mensagem").hidden = true;
            await carregarTarefas();
            mostrarMensagem(resultado.mensagem, "sucesso", "mensagem-lista");
        } catch (erro) {
            tratarErro(erro, "mensagem-lista");
        }
    }

    function criarCartao(tarefa) {
        const cartao = criarElemento("article", "", "cartao-tarefa");
        cartao.append(
            criarElemento("h3", tarefa.titulo),
            criarElemento("p", `Tipo: ${tarefa.tipo}`),
            criarElemento("p", `Entrega: ${formatarData(tarefa.data_entrega)}`)
        );

        if (tarefa.descricao) {
            cartao.append(criarElemento("p", tarefa.descricao, "descricao"));
        }

        const botoes = criarElemento("div", "", "cartao-botoes");

        if (tarefa.lembrete_email) {
            const caixa = criarElemento("div", "", "previa");
            caixa.hidden = true;
            preencherPrevia(caixa, tarefa);

            const btnPrevia = criarElemento("button", "Ver prévia", "btn-secundario");
            btnPrevia.type = "button";
            btnPrevia.addEventListener("click", () => {
                caixa.hidden = !caixa.hidden;
                btnPrevia.textContent = caixa.hidden ? "Ver prévia" : "Ocultar prévia";
            });

            cartao.append(criarElemento("p", "Lembrete solicitado", "status-lembrete"), caixa);
            botoes.append(btnPrevia);
        }

        const btnEditar = criarElemento("button", "Editar", "btn-principal");
        btnEditar.type = "button";
        btnEditar.addEventListener("click", () => editarTarefa(tarefa));

        const btnExcluir = criarElemento("button", "Excluir", "btn-excluir");
        btnExcluir.type = "button";
        btnExcluir.addEventListener("click", () => excluirTarefa(tarefa));

        botoes.append(btnEditar, btnExcluir);
        cartao.append(botoes);
        return cartao;
    }

    async function carregarTarefas() {
        try {
            const tarefas = await chamarApi("/api/tarefas");

            if (tarefas.length === 0) {
                lista.replaceChildren(criarElemento("p", "Você ainda não tem tarefas cadastradas"));
                return;
            }

            lista.replaceChildren(...tarefas.map(criarCartao));
        } catch (erro) {
            lista.replaceChildren();
            tratarErro(erro, "mensagem-lista");
        }
    }

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        btnSalvar.disabled = true;
        previa.hidden = true;
        campo("mensagem-lista").hidden = true;

        const id = campo("tarefa-id").value;
        const dados = {
            titulo: campo("titulo").value,
            tipo: campo("tipo").value,
            data_entrega: campo("data").value,
            descricao: campo("descricao").value,
            lembrete: campo("lembrete").checked
        };

        try {
            const resultado = await chamarApi(
                id ? `/api/tarefas/${id}` : "/api/tarefas",
                id ? "PUT" : "POST",
                dados
            );

            limparFormulario();
            await carregarTarefas();

            if (resultado.tarefa.lembrete_email) {
                preencherPrevia(previa, resultado.tarefa);
                previa.hidden = false;
            }
            mostrarMensagem(resultado.mensagem, "sucesso");
        } catch (erro) {
            tratarErro(erro);
        } finally {
            btnSalvar.disabled = false;
        }
    });

    btnCancelar.addEventListener("click", limparFormulario);

    // Sair encerra a sessão no servidor (RN02)
    campo("btn-sair").addEventListener("click", async () => {
        try {
            await chamarApi("/api/usuarios/logout", "POST");
            location.replace("login.html");
        } catch (erro) {
            tratarErro(erro);
        }
    });

    // Busca o e-mail do aluno e depois as tarefas
    chamarApi("/api/usuarios/eu")
        .then((aluno) => {
            emailAluno = aluno.email;
            return carregarTarefas();
        })
        .catch((erro) => tratarErro(erro, "mensagem-lista"));
}

// ---------- Início: descobre em qual tela está ----------

const formLogin = document.getElementById("form-login");
const formCadastro = document.getElementById("form-cadastro");
const formTarefa = document.getElementById("form-tarefa");

if (formLogin) iniciarLogin(formLogin);
if (formCadastro) iniciarCadastro(formCadastro);
if (formTarefa) iniciarAgenda(formTarefa);

// Ao usar o botão "Voltar" do navegador, recarrega a agenda para conferir o login
window.addEventListener("pageshow", (evento) => {
    if (evento.persisted && formTarefa) location.reload();
});
