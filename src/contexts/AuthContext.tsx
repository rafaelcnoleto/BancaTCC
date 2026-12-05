import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { PeriodoLetivo, Usuario } from '../models';
import {
  authService,
  notificacaoService,
  periodoService,
  type CadastroAlunoParams,
  type CadastroProfessorParams,
  type SessaoUsuario,
} from '../services';

interface AuthContextValue {
  sessao: SessaoUsuario | null;
  periodoAtivo: PeriodoLetivo | null;
  naoLidas: number;
  carregandoSessao: boolean;
  entrar: (email: string, senha: string, lembrar?: boolean) => Promise<SessaoUsuario>;
  cadastrarAluno: (dados: CadastroAlunoParams) => Promise<Usuario>;
  cadastrarProfessor: (dados: CadastroProfessorParams) => Promise<Usuario>;
  sair: () => void;
  atualizarContadores: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [sessao, setSessao] = useState<SessaoUsuario | null>(() => authService.obterSessao());
  const [periodoAtivo, setPeriodoAtivo] = useState<PeriodoLetivo | null>(null);
  const [naoLidas, setNaoLidas] = useState<number>(0);
  const [carregandoSessao, setCarregandoSessao] = useState<boolean>(false);

  const atualizarContadores = useCallback(async () => {
    const atual = authService.obterSessao();
    try {
      const periodos = await periodoService.listar();
      setPeriodoAtivo(periodos[0] ?? null);
      if (atual) {
        const notificacoes = await notificacaoService.listarPorUsuario(atual.usuario.id);
        setNaoLidas(notificacoes.filter((n) => !n.lida).length);
      } else {
        setNaoLidas(0);
      }
    } catch {
      // Silencia erros de carregamento inicial caso API ainda esteja iniciando
    }
  }, []);

  useEffect(() => {
    void atualizarContadores();
  }, [atualizarContadores, sessao?.usuario.id]);

  const finalizarAutenticacao = async (novaSessao: SessaoUsuario): Promise<SessaoUsuario> => {
    setSessao(novaSessao);
    const [periodos, notificacoes] = await Promise.all([
      periodoService.listar(),
      notificacaoService.listarPorUsuario(novaSessao.usuario.id),
    ]);
    setPeriodoAtivo(periodos[0] ?? null);
    setNaoLidas(notificacoes.filter((n) => !n.lida).length);
    return novaSessao;
  };

  const entrar = async (
    email: string,
    senha: string,
    lembrar = true
  ): Promise<SessaoUsuario> => {
    setCarregandoSessao(true);
    try {
      const novaSessao = await authService.login(email, senha, lembrar);
      return await finalizarAutenticacao(novaSessao);
    } finally {
      setCarregandoSessao(false);
    }
  };

  const cadastrarAluno = async (dados: CadastroAlunoParams): Promise<Usuario> => {
    setCarregandoSessao(true);
    try {
      return await authService.cadastrarAluno(dados);
    } finally {
      setCarregandoSessao(false);
    }
  };

  const cadastrarProfessor = async (dados: CadastroProfessorParams): Promise<Usuario> => {
    setCarregandoSessao(true);
    try {
      return await authService.cadastrarProfessor(dados);
    } finally {
      setCarregandoSessao(false);
    }
  };

  const sair = () => {
    authService.logout();
    setSessao(null);
    setNaoLidas(0);
  };

  return (
    <AuthContext.Provider
      value={{
        sessao,
        periodoAtivo,
        naoLidas,
        carregandoSessao,
        entrar,
        cadastrarAluno,
        cadastrarProfessor,
        sair,
        atualizarContadores,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
};
