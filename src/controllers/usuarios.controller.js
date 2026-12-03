const prisma = require("../data/prisma");
const bcrypt = require('bcrypt');

const cadastrar = async (req, res) => {
    try {
        const { nome, email, senha, rm } = req.body;

        const item = await prisma.usuarios.create({
            data: {
                nome,
                email,
                rm,
                senha: await bcrypt.hash(senha, 10),
                funcao: "ALUNO"   // quem se cadastra sempre é aluno
            }
        });
        const { senha: _, ...usuario } = item;

        res.status(201).json(usuario);
    } catch (err) {
        console.error(err);
        res.status(400).json({ erro: 'Não foi possível cadastrar o usuário' });
    }
};

const listar = async (req, res) => {
    const lista = await prisma.usuarios.findMany({
        select: { id: true, nome: true, email: true, rm: true, funcao: true }
    });

    return res.status(200).json(lista);
};

const buscar = async (req, res) => {
    const { id } = req.params;
    
    const item = await prisma.usuarios.findUnique({
        where: { id: Number(id) },
        select: {
            id: true, nome: true, email: true, rm: true, funcao: true
        }
    });

    if (!item) return res.status(404).json({ mensagem: "Usuário não encontrado." });
    return res.status(200).json(item);
};

const atualizar = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ mensagem: "ID do usuário inválido." });
        }

        if (req.usuario.funcao !== "ADM" && req.usuario.id !== id) {
            return res.status(403).json({ mensagem: "Acesso não autorizado." });
        }
        const permitidos = req.usuario.funcao === "ADM"
        ? ["nome", "email", "rm", "funcao", "fotoPerfil"]
        : ["rm", "fotoPerfil"];
        const data = Object.fromEntries(
            Object.entries(req.body || {}).filter(([chave]) => permitidos.includes(chave))
        );

        /*if (typeof data.fotoPerfil === "string" && data.fotoPerfil.length > 2_500_000) {
            return res.status(413).json({ mensagem: "A foto é muito grande. Escolha uma imagem menor." });
        }*/

        const item = await prisma.usuarios.update({
            where: { id },
            data,
            select: {
            id: true, nome: true, email: true, rm: true, funcao: true, fotoPerfil: true
        }
        });

        return res.status(200).json(item);
    } catch (error) {
        console.error("Erro ao atualizar usuário:", error);
        return res.status(500).json({ mensagem: "Erro ao atualizar usuário." });
    }
};

const excluir = async (req, res) => {
    try {
        const id = Number(req.params.id);

        const ativos = await prisma.emprestimos.count({
            where: { usuarioId: id, devolvido: false }
        });
        if (ativos > 0) {
            return res.status(400).json({ mensagem: "Este usuário ainda tem livros emprestados. Marque como entregue antes de excluir." });
        }

        await prisma.$transaction([
            prisma.feedbacks.deleteMany({ where: { usuarioId: id } }),
            prisma.fila.deleteMany({ where: { usuarioId: id } }),
            prisma.emprestimos.deleteMany({ where: { usuarioId: id } }),
            prisma.usuarios.delete({ where: { id: id } })
        ]);

        return res.status(200).json({ mensagem: "Usuário excluído." });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao excluir usuário." });
    }
};

module.exports = {
    cadastrar,
    listar,
    buscar,
    atualizar,
    excluir
}
