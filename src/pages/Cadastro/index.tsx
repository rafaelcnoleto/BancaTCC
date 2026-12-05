import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Input, Select, Spinner } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import type { Curso, TitulacaoProfessor, Usuario } from '../../models';
import { cursoService } from '../../services';

type PerfilCadastro = 'ALUNO' | 'PROFESSOR';

export const Cadastro = () => {
  const { cadastrarAluno, cadastrarProfessor, carregandoSessao } = useAuth();
  const { tema, alternarTema } = useTheme();

  const [perfil, setPerfil] = useState<PerfilCadastro>('ALUNO');
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [carregandoCursos, setCarregandoCursos] = useState(true);

  // Campos comuns
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  // Campos de Aluno
  const [cursoId, setCursoId] = useState('');
  const [matricula, setMatricula] = useState('');

  // Campos de Professor
  const [siape, setSiape] = useState('');
  const [titulacao, setTitulacao] = useState<TitulacaoProfessor>('DOUTOR');
  const [areaAtuacao, setAreaAtuacao] = useState('');
  const [externo, setExterno] = useState(false);
  const [instituicaoOrigem, setInstituicaoOrigem] = useState('Universidade Federal Modelo');

  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [cadastroEnviado, setCadastroEnviado] = useState<Usuario | null>(null);

  useEffect(() => {
    let ativo = true;
    const carregarCursos = async () => {
      try {
        const lista = await cursoService.listar();
        if (!ativo) return;
        setCursos(lista);
        if (lista[0]) {
          setCursoId(String(lista[0].id));
        }
      } catch (err) {
        if (ativo) {
          setErroGeral(
            err instanceof Error ? err.message : 'Não foi possível carregar os cursos disponíveis.'
          );
        }
      } finally {
        if (ativo) setCarregandoCursos(false);
      }
    };
    void carregarCursos();
    return () => {
      ativo = false;
    };
  }, []);

  const trocarPerfil = (novoPerfil: PerfilCadastro) => {
    setPerfil(novoPerfil);
    setErros({});
    setErroGeral(null);
  };

  const validar = (): boolean => {
    const errs: Record<string, string> = {};
    if (nome.trim().length < 3) {
      errs.nome = 'Informe seu nome completo (mínimo 3 caracteres).';
    }
    if (!email.trim() || !email.includes('@')) {
      errs.email = 'Informe um e-mail institucional válido.';
    }
    if (senha.trim().length < 3) {
      errs.senha = 'A senha deve ter pelo menos 3 caracteres.';
    }
    if (confirmarSenha !== senha) {
      errs.confirmarSenha = 'As senhas não coincidem.';
    }

    if (perfil === 'ALUNO') {
      if (!cursoId) {
        errs.cursoId = 'Selecione o seu curso.';
      }
      if (matricula.trim().length < 4) {
        errs.matricula = 'Informe um número de matrícula válido.';
      }
    } else {
      if (siape.trim().length < 4) {
        errs.siape = 'Informe o código SIAPE ou identificador docente.';
      }
      if (areaAtuacao.trim().length < 3) {
        errs.areaAtuacao = 'Informe sua área de atuação.';
      }
      if (!instituicaoOrigem.trim()) {
        errs.instituicaoOrigem = 'Informe a instituição de origem.';
      }
    }

    setErros(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErroGeral(null);
    if (!validar()) return;

    try {
      const criado =
        perfil === 'ALUNO'
          ? await cadastrarAluno({
              nome,
              email,
              senha,
              cursoId: Number(cursoId),
              matricula,
            })
          : await cadastrarProfessor({
              nome,
              email,
              senha,
              siape,
              titulacao,
              areaAtuacao,
              externo,
              instituicaoOrigem,
            });
      setCadastroEnviado(criado);
    } catch (err) {
      setErroGeral(err instanceof Error ? err.message : 'Erro ao realizar cadastro.');
    }
  };

  return (
    <div className="btcc-login-wrapper row g-0">
      <div className="col-lg-6 btcc-login-hero">
        <div className="mx-auto" style={{ maxWidth: '460px' }}>
          <div className="d-flex align-items-center gap-2 mb-3">
            <i className="bi bi-mortarboard-fill fs-2 btcc-login-hero-accent" aria-hidden="true" />
            <h1 className="h2 fw-bold mb-0">BancaTCC</h1>
          </div>
          <p className="fs-5 text-white-50 mb-4">
            Crie sua conta de aluno ou professor para acompanhar orientações, submissões e bancas de TCC.
          </p>
          <ul className="list-unstyled d-flex flex-column gap-2 text-white-50">
            <li className="d-flex align-items-center gap-2">
              <i className="bi bi-check-circle btcc-login-hero-mint" aria-hidden="true" />
              <span>Acesso imediato ao painel do seu perfil</span>
            </li>
            <li className="d-flex align-items-center gap-2">
              <i className="bi bi-check-circle btcc-login-hero-mint" aria-hidden="true" />
              <span>Envio de versões em PDF e aprovação pela orientação</span>
            </li>
            <li className="d-flex align-items-center gap-2">
              <i className="bi bi-check-circle btcc-login-hero-mint" aria-hidden="true" />
              <span>Participação em bancas, avaliações e ata digital</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="col-lg-6 btcc-login-panel">
        <div className="btcc-login-theme-btn">
          <Button
            variant="outline-secondary"
            size="sm"
            className="btcc-theme-toggle"
            icon={tema === 'dark' ? 'bi-sun' : 'bi-moon-stars'}
            onClick={alternarTema}
            aria-label={tema === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          >
            {tema === 'dark' ? 'Modo claro' : 'Modo escuro'}
          </Button>
        </div>

        <div className="w-100 d-flex flex-column align-items-center gap-3">
          <div className="btcc-login-card" style={{ maxWidth: '500px' }}>
            <h2 className="h4 fw-bold mb-1">Criar conta</h2>
            <p className="text-muted small mb-3">
              Solicite seu cadastro e aguarde a aprovação da coordenação para acessar a plataforma
            </p>

            {cadastroEnviado ? (
              <div className="d-flex flex-column gap-3">
                <Alert variant="success" title="Cadastro enviado para aprovação">
                  Olá, <strong>{cadastroEnviado.nome}</strong>! Seu cadastro como{' '}
                  <strong>{cadastroEnviado.perfil}</strong> ({cadastroEnviado.email}) foi
                  registrado e agora aguarda a aprovação do coordenador para liberar seu acesso.
                </Alert>
                <Link to="/login" className="btn btn-primary w-100 py-2 fw-semibold">
                  Voltar para o login
                </Link>
              </div>
            ) : (
              <>
                <div className="btn-group w-100 mb-3" role="group" aria-label="Tipo de cadastro">
              <Button
                variant={perfil === 'ALUNO' ? 'primary' : 'outline-primary'}
                size="sm"
                icon="bi-mortarboard"
                onClick={() => trocarPerfil('ALUNO')}
              >
                Sou Aluno
              </Button>
              <Button
                variant={perfil === 'PROFESSOR' ? 'primary' : 'outline-primary'}
                size="sm"
                icon="bi-person-workspace"
                onClick={() => trocarPerfil('PROFESSOR')}
              >
                Sou Professor
              </Button>
            </div>

            {erroGeral && (
              <Alert variant="danger" onClose={() => setErroGeral(null)}>
                {erroGeral}
              </Alert>
            )}

            {perfil === 'ALUNO' && carregandoCursos ? (
              <Spinner label="Carregando cursos..." />
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} noValidate>
                <Input
                  id="cadastro-nome"
                  label="Nome completo"
                  value={nome}
                  onChange={setNome}
                  placeholder="Ex.: João da Silva"
                  error={erros.nome}
                  required
                />

                <Input
                  id="cadastro-email"
                  label="E-mail institucional"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="nome@univ.edu.br"
                  error={erros.email}
                  required
                />

                <div className="row">
                  <div className="col-sm-6">
                    <Input
                      id="cadastro-senha"
                      label="Senha"
                      type="password"
                      value={senha}
                      onChange={setSenha}
                      placeholder="••••••••"
                      error={erros.senha}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <Input
                      id="cadastro-confirmar-senha"
                      label="Confirmar senha"
                      type="password"
                      value={confirmarSenha}
                      onChange={setConfirmarSenha}
                      placeholder="••••••••"
                      error={erros.confirmarSenha}
                      required
                    />
                  </div>
                </div>

                {perfil === 'ALUNO' ? (
                  <div className="row">
                    <div className="col-sm-7">
                      <Select
                        id="cadastro-curso"
                        label="Curso"
                        value={cursoId}
                        onChange={setCursoId}
                        options={cursos.map((c) => ({
                          value: c.id,
                          label: `${c.nome} (${c.codigo})`,
                        }))}
                        placeholder="Selecione..."
                        error={erros.cursoId}
                        required
                      />
                    </div>
                    <div className="col-sm-5">
                      <Input
                        id="cadastro-matricula"
                        label="Matrícula"
                        value={matricula}
                        onChange={setMatricula}
                        placeholder="20231099"
                        error={erros.matricula}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="row">
                      <div className="col-sm-6">
                        <Input
                          id="cadastro-siape"
                          label="SIAPE / Código"
                          value={siape}
                          onChange={setSiape}
                          placeholder="1234567"
                          error={erros.siape}
                          required
                        />
                      </div>
                      <div className="col-sm-6">
                        <Select
                          id="cadastro-titulacao"
                          label="Titulação"
                          value={titulacao}
                          onChange={(val) => setTitulacao(val as TitulacaoProfessor)}
                          options={[
                            { value: 'ESPECIALISTA', label: 'Especialista' },
                            { value: 'MESTRE', label: 'Mestre' },
                            { value: 'DOUTOR', label: 'Doutor' },
                          ]}
                          required
                        />
                      </div>
                    </div>

                    <Input
                      id="cadastro-area"
                      label="Área de atuação"
                      value={areaAtuacao}
                      onChange={setAreaAtuacao}
                      placeholder="Ex.: Engenharia de Software"
                      error={erros.areaAtuacao}
                      required
                    />

                    <div className="form-check mb-3">
                      <input
                        id="cadastro-externo"
                        type="checkbox"
                        className="form-check-input"
                        checked={externo}
                        onChange={(e) => {
                          const marcado = e.target.checked;
                          setExterno(marcado);
                          if (marcado && instituicaoOrigem === 'Universidade Federal Modelo') {
                            setInstituicaoOrigem('');
                          } else if (!marcado && !instituicaoOrigem.trim()) {
                            setInstituicaoOrigem('Universidade Federal Modelo');
                          }
                        }}
                      />
                      <label htmlFor="cadastro-externo" className="form-check-label small">
                        Sou membro externo à instituição
                      </label>
                    </div>

                    <Input
                      id="cadastro-instituicao"
                      label="Instituição de origem"
                      value={instituicaoOrigem}
                      onChange={setInstituicaoOrigem}
                      placeholder="Ex.: UFG / Universidade Federal Modelo"
                      error={erros.instituicaoOrigem}
                      required
                    />
                  </>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-100 py-2 fw-semibold mt-1"
                  disabled={carregandoSessao}
                >
                  {carregandoSessao ? 'Enviando solicitação...' : 'Solicitar cadastro'}
                </Button>
              </form>
            )}

            <div className="text-center small text-muted mt-3">
              Já possui conta?{' '}
              <Link to="/login" className="text-decoration-none fw-semibold">
                Entrar
              </Link>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
