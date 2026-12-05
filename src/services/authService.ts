import type { Aluno, Professor, TitulacaoProfessor, Usuario } from '../models';
import { alunoService } from './alunoService';
import { notificacaoService } from './notificacaoService';
import { professorService } from './professorService';
import { usuarioService } from './usuarioService';

const STORAGE_KEY = 'bancatcc_sessao';

export interface SessaoUsuario {
  usuario: Usuario;
  aluno: Aluno | null;
  professor: Professor | null;
}

export interface CadastroAlunoParams {
  nome: string;
  email: string;
  senha: string;
  cursoId: number;
  matricula: string;
  lembrar?: boolean;
}

export interface CadastroProfessorParams {
  nome: string;
  email: string;
  senha: string;
  siape: string;
  titulacao: TitulacaoProfessor;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
  lembrar?: boolean;
}

const limparStorages = (): void => {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
};

const salvarSessao = (sessao: SessaoUsuario, lembrar: boolean): void => {
  limparStorages();
  const destino = lembrar ? localStorage : sessionStorage;
  destino.setItem(STORAGE_KEY, JSON.stringify(sessao));
};

export const authService = {
  login: async (email: string, senha: string, lembrar = true): Promise<SessaoUsuario> => {
    const emailLimpo = email.trim().toLowerCase();
    const encontrados = await usuarioService.buscarPorEmail(emailLimpo);
    const usuario = encontrados.find(
      (u) => u.email.toLowerCase() === emailLimpo && u.senha === senha
    );

    if (!usuario) {
      throw new Error('E-mail ou senha inválidos.');
    }
    if (!usuario.ativo) {
      throw new Error('Seu cadastro ainda aguarda aprovação da coordenação do curso.');
    }

    const aluno =
      usuario.perfil === 'ALUNO' ? await alunoService.buscarPorUsuarioId(usuario.id) : null;
    const professor =
      usuario.perfil === 'PROFESSOR'
        ? await professorService.buscarPorUsuarioId(usuario.id)
        : null;

    const sessao: SessaoUsuario = { usuario, aluno, professor };
    salvarSessao(sessao, lembrar);
    return sessao;
  },

  obterSessao: (): SessaoUsuario | null => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SessaoUsuario;
    } catch {
      return null;
    }
  },

  recarregarSessao: async (usuarioId: number): Promise<SessaoUsuario | null> => {
    const usuario = await usuarioService.buscarPorId(usuarioId);
    if (!usuario || !usuario.ativo) {
      limparStorages();
      return null;
    }
    const aluno =
      usuario.perfil === 'ALUNO' ? await alunoService.buscarPorUsuarioId(usuario.id) : null;
    const professor =
      usuario.perfil === 'PROFESSOR'
        ? await professorService.buscarPorUsuarioId(usuario.id)
        : null;
    const sessao: SessaoUsuario = { usuario, aluno, professor };
    const lembrar = localStorage.getItem(STORAGE_KEY) !== null;
    salvarSessao(sessao, lembrar);
    return sessao;
  },

  logout: (): void => {
    limparStorages();
  },

  cadastrarAluno: async (params: CadastroAlunoParams): Promise<Usuario> => {
    const emailLimpo = params.email.trim().toLowerCase();
    const matriculaLimpa = params.matricula.trim();

    const [existentesEmail, todosAlunos, coordenadores] = await Promise.all([
      usuarioService.buscarPorEmail(emailLimpo),
      alunoService.listar(),
      usuarioService.listarPorPerfil('COORDENADOR'),
    ]);

    if (existentesEmail.some((u) => u.email.toLowerCase() === emailLimpo)) {
      throw new Error('Já existe um usuário cadastrado com este e-mail.');
    }
    if (todosAlunos.some((a) => a.matricula.trim().toLowerCase() === matriculaLimpa.toLowerCase())) {
      throw new Error('Já existe um aluno cadastrado com esta matrícula.');
    }

    const agora = new Date().toISOString().slice(0, 19);
    const usuario = await usuarioService.criar({
      nome: params.nome.trim(),
      email: emailLimpo,
      senha: params.senha,
      perfil: 'ALUNO',
      ativo: false,
      criadoEm: agora,
    });

    try {
      await alunoService.criar({
        usuarioId: usuario.id,
        cursoId: params.cursoId,
        matricula: matriculaLimpa,
      });
    } catch (err) {
      await usuarioService.excluir(usuario.id).catch(() => undefined);
      throw err;
    }

    await Promise.all(
      coordenadores.map((coord) =>
        notificacaoService.criar({
          usuarioId: coord.id,
          tipo: 'LEMBRETE',
          mensagem: `Novo cadastro de aluno (${usuario.nome}) aguardando aprovação.`,
          lida: false,
          enviadaEm: agora,
        })
      )
    );

    return usuario;
  },

  cadastrarProfessor: async (params: CadastroProfessorParams): Promise<Usuario> => {
    const emailLimpo = params.email.trim().toLowerCase();
    const siapeLimpo = params.siape.trim();

    const [existentesEmail, todosProfessores, coordenadores] = await Promise.all([
      usuarioService.buscarPorEmail(emailLimpo),
      professorService.listar(),
      usuarioService.listarPorPerfil('COORDENADOR'),
    ]);

    if (existentesEmail.some((u) => u.email.toLowerCase() === emailLimpo)) {
      throw new Error('Já existe um usuário cadastrado com este e-mail.');
    }
    if (todosProfessores.some((p) => p.siape.trim().toLowerCase() === siapeLimpo.toLowerCase())) {
      throw new Error('Já existe um professor cadastrado com este SIAPE.');
    }

    const agora = new Date().toISOString().slice(0, 19);
    const usuario = await usuarioService.criar({
      nome: params.nome.trim(),
      email: emailLimpo,
      senha: params.senha,
      perfil: 'PROFESSOR',
      ativo: false,
      criadoEm: agora,
    });

    try {
      await professorService.criar({
        usuarioId: usuario.id,
        siape: siapeLimpo,
        titulacao: params.titulacao,
        areaAtuacao: params.areaAtuacao.trim(),
        externo: params.externo,
        instituicaoOrigem: params.instituicaoOrigem.trim(),
      });
    } catch (err) {
      await usuarioService.excluir(usuario.id).catch(() => undefined);
      throw err;
    }

    await Promise.all(
      coordenadores.map((coord) =>
        notificacaoService.criar({
          usuarioId: coord.id,
          tipo: 'LEMBRETE',
          mensagem: `Novo cadastro de professor (${usuario.nome}) aguardando aprovação.`,
          lida: false,
          enviadaEm: agora,
        })
      )
    );

    return usuario;
  },

  aprovarCadastro: async (usuarioId: number): Promise<Usuario> => {
    const atualizado = await usuarioService.atualizar(usuarioId, { ativo: true });
    const agora = new Date().toISOString().slice(0, 19);
    await notificacaoService.criar({
      usuarioId: atualizado.id,
      tipo: 'LEMBRETE',
      mensagem: 'Seu cadastro foi aprovado pela coordenação. Bem-vindo ao BancaTCC!',
      lida: false,
      enviadaEm: agora,
    });
    return atualizado;
  },

  recusarCadastro: async (usuarioId: number): Promise<void> => {
    const [aluno, professor] = await Promise.all([
      alunoService.buscarPorUsuarioId(usuarioId),
      professorService.buscarPorUsuarioId(usuarioId),
    ]);
    if (aluno) {
      await alunoService.excluir(aluno.id);
    }
    if (professor) {
      await professorService.excluir(professor.id);
    }
    await usuarioService.excluir(usuarioId);
  },
};
