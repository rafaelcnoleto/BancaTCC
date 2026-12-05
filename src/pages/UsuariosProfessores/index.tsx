import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Select,
  Spinner,
  Table,
  type TableColumn,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import {
  formatarDataHoraBR,
  prefixoTitulacao,
  type Aluno,
  type Curso,
  type MembroBanca,
  type Professor,
  type Tcc,
  type TitulacaoProfessor,
  type Usuario,
} from '../../models';
import {
  alunoService,
  authService,
  cursoService,
  membroBancaService,
  professorService,
  tccService,
  usuarioService,
} from '../../services';

export const UsuariosProfessores = () => {
  const { sessao, atualizarContadores } = useAuth();
  const [aba, setAba] = useState<'aprovacoes' | 'professores' | 'cursos' | 'alunos'>('professores');

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [membros, setMembros] = useState<MembroBanca[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Estado formulário Professor
  const [editProfId, setEditProfId] = useState<number | null>(null);
  const [profNome, setProfNome] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [profSenha, setProfSenha] = useState('123');
  const [profSiape, setProfSiape] = useState('');
  const [profTitulacao, setProfTitulacao] = useState<TitulacaoProfessor>('DOUTOR');
  const [profArea, setProfArea] = useState('');
  const [profExterno, setProfExterno] = useState(false);
  const [profInstituicao, setProfInstituicao] = useState('Universidade Federal Modelo');
  const [errosProf, setErrosProf] = useState<Record<string, string>>({});

  // Estado formulário Curso
  const [editCursoId, setEditCursoId] = useState<number | null>(null);
  const [cursoNome, setCursoNome] = useState('');
  const [cursoCodigo, setCursoCodigo] = useState('');
  const [errosCurso, setErrosCurso] = useState<Record<string, string>>({});

  // Estado formulário Aluno
  const [editAlunoId, setEditAlunoId] = useState<number | null>(null);
  const [alunoNome, setAlunoNome] = useState('');
  const [alunoEmail, setAlunoEmail] = useState('');
  const [alunoSenha, setAlunoSenha] = useState('123');
  const [alunoMatricula, setAlunoMatricula] = useState('');
  const [alunoCursoId, setAlunoCursoId] = useState('');
  const [errosAluno, setErrosAluno] = useState<Record<string, string>>({});

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [u, p, c, a, t, m] = await Promise.all([
        usuarioService.listar(),
        professorService.listar(),
        cursoService.listar(),
        alunoService.listar(),
        tccService.listar(),
        membroBancaService.listar(),
      ]);
      setUsuarios(u);
      setProfessores(p);
      setCursos(c);
      setAlunos(a);
      setTccs(t);
      setMembros(m);
      if (c[0]) setAlunoCursoId((prev) => prev || String(c[0].id));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar usuários e cursos.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (carregando) return <Spinner label="Carregando professores, cursos e alunos..." />;

  const userMap = new Map(usuarios.map((u) => [u.id, u]));
  const cursoMap = new Map(cursos.map((c) => [c.id, c]));

  // ---------------- CRUD PROFESSOR (RF04) ----------------
  const limparProf = () => {
    setEditProfId(null);
    setProfNome('');
    setProfEmail('');
    setProfSenha('123');
    setProfSiape('');
    setProfTitulacao('DOUTOR');
    setProfArea('');
    setProfExterno(false);
    setProfInstituicao('Universidade Federal Modelo');
    setErrosProf({});
  };

  const validarProf = (): boolean => {
    const errs: Record<string, string> = {};
    const emailLimpo = profEmail.trim().toLowerCase();
    const siapeLimpo = profSiape.trim().toLowerCase();
    const profEmEdicao = editProfId !== null ? professores.find((p) => p.id === editProfId) : null;

    if (!profNome.trim()) errs.nome = 'Informe o nome do professor.';
    if (!emailLimpo || !emailLimpo.includes('@')) {
      errs.email = 'Informe um e-mail válido.';
    } else if (
      usuarios.some(
        (u) => u.id !== profEmEdicao?.usuarioId && u.email.trim().toLowerCase() === emailLimpo
      )
    ) {
      errs.email = 'Já existe um usuário cadastrado com este e-mail.';
    }

    if (!editProfId && !profSenha.trim()) errs.senha = 'Informe a senha inicial.';

    if (!siapeLimpo) {
      errs.siape = 'Informe o SIAPE / registro.';
    } else if (
      professores.some(
        (p) => p.id !== editProfId && p.siape.trim().toLowerCase() === siapeLimpo
      )
    ) {
      errs.siape = 'Já existe um professor cadastrado com este SIAPE.';
    }

    if (!profArea.trim()) errs.area = 'Informe a área de atuação.';
    if (!profInstituicao.trim()) errs.instituicao = 'Informe a instituição de origem.';
    setErrosProf(errs);
    return Object.keys(errs).length === 0;
  };

  const salvarProfessor = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    if (!validarProf()) return;

    setSalvando(true);
    try {
      if (editProfId !== null) {
        const profAtual = professores.find((p) => p.id === editProfId);
        if (!profAtual) return;
        await usuarioService.atualizar(profAtual.usuarioId, {
          nome: profNome.trim(),
          email: profEmail.trim().toLowerCase(),
          ...(profSenha.trim() ? { senha: profSenha } : {}),
        });
        await professorService.atualizar(profAtual.id, {
          siape: profSiape.trim(),
          titulacao: profTitulacao,
          areaAtuacao: profArea.trim(),
          externo: profExterno,
          instituicaoOrigem: profInstituicao.trim(),
        });
        setSucesso('Professor atualizado com sucesso.');
      } else {
        const novoUsuario = await usuarioService.criar({
          nome: profNome.trim(),
          email: profEmail.trim().toLowerCase(),
          senha: profSenha.trim() || '123',
          perfil: 'PROFESSOR',
          ativo: true,
          criadoEm: new Date().toISOString().slice(0, 19),
        });
        await professorService.criar({
          usuarioId: novoUsuario.id,
          siape: profSiape.trim(),
          titulacao: profTitulacao,
          areaAtuacao: profArea.trim(),
          externo: profExterno,
          instituicaoOrigem: profInstituicao.trim(),
        });
        setSucesso('Professor cadastrado com sucesso.');
      }
      limparProf();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar professor.');
    } finally {
      setSalvando(false);
    }
  };

  const editarProfessor = (p: Professor) => {
    const u = userMap.get(p.usuarioId);
    setEditProfId(p.id);
    setProfNome(u?.nome ?? '');
    setProfEmail(u?.email ?? '');
    setProfSenha('');
    setProfSiape(p.siape);
    setProfTitulacao(p.titulacao);
    setProfArea(p.areaAtuacao);
    setProfExterno(p.externo);
    setProfInstituicao(p.instituicaoOrigem);
    setErrosProf({});
  };

  const excluirProfessor = async (p: Professor) => {
    setErro(null);
    setSucesso(null);
    const temVinculo =
      tccs.some((t) => t.orientadorId === p.id || t.coorientadorId === p.id) ||
      membros.some((m) => m.professorId === p.id);
    if (temVinculo) {
      setErro('Não é possível excluir um professor vinculado a TCCs ou bancas.');
      return;
    }
    try {
      await professorService.excluir(p.id);
      await usuarioService.excluir(p.usuarioId);
      if (editProfId === p.id) limparProf();
      setSucesso('Professor removido com sucesso.');
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir professor.');
    }
  };

  // ---------------- CRUD CURSO ----------------
  const limparCurso = () => {
    setEditCursoId(null);
    setCursoNome('');
    setCursoCodigo('');
    setErrosCurso({});
  };

  const salvarCurso = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    const errs: Record<string, string> = {};
    const codigoLimpo = cursoCodigo.trim().toUpperCase();
    if (!cursoNome.trim()) errs.nome = 'Informe o nome do curso.';
    if (!codigoLimpo) {
      errs.codigo = 'Informe a sigla/código (ex.: BCC).';
    } else if (
      cursos.some(
        (c) => c.id !== editCursoId && c.codigo.trim().toUpperCase() === codigoLimpo
      )
    ) {
      errs.codigo = 'Já existe um curso cadastrado com este código.';
    }
    setErrosCurso(errs);
    if (Object.keys(errs).length > 0) return;

    setSalvando(true);
    try {
      const payload = {
        nome: cursoNome.trim(),
        codigo: cursoCodigo.trim().toUpperCase(),
        coordenadorId: sessao?.usuario.id ?? 12,
      };
      if (editCursoId !== null) {
        await cursoService.atualizar(editCursoId, payload);
        setSucesso('Curso atualizado.');
      } else {
        await cursoService.criar(payload);
        setSucesso('Curso cadastrado.');
      }
      limparCurso();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar curso.');
    } finally {
      setSalvando(false);
    }
  };

  const excluirCurso = async (c: Curso) => {
    setErro(null);
    setSucesso(null);
    if (alunos.some((a) => a.cursoId === c.id)) {
      setErro('Não é possível excluir um curso com alunos matriculados.');
      return;
    }
    try {
      await cursoService.excluir(c.id);
      setSucesso('Curso excluído.');
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir curso.');
    }
  };

  // ---------------- CRUD ALUNO ----------------
  const limparAluno = () => {
    setEditAlunoId(null);
    setAlunoNome('');
    setAlunoEmail('');
    setAlunoSenha('123');
    setAlunoMatricula('');
    setErrosAluno({});
  };

  const salvarAluno = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    const errs: Record<string, string> = {};
    const emailLimpo = alunoEmail.trim().toLowerCase();
    const matriculaLimpa = alunoMatricula.trim().toLowerCase();
    const alunoEmEdicao = editAlunoId !== null ? alunos.find((a) => a.id === editAlunoId) : null;

    if (!alunoNome.trim()) errs.nome = 'Informe o nome do aluno.';
    if (!emailLimpo || !emailLimpo.includes('@')) {
      errs.email = 'Informe um e-mail válido.';
    } else if (
      usuarios.some(
        (u) => u.id !== alunoEmEdicao?.usuarioId && u.email.trim().toLowerCase() === emailLimpo
      )
    ) {
      errs.email = 'Já existe um usuário cadastrado com este e-mail.';
    }

    if (!matriculaLimpa) {
      errs.matricula = 'Informe a matrícula.';
    } else if (
      alunos.some(
        (a) => a.id !== editAlunoId && a.matricula.trim().toLowerCase() === matriculaLimpa
      )
    ) {
      errs.matricula = 'Já existe um aluno cadastrado com esta matrícula.';
    }

    if (!alunoCursoId) errs.curso = 'Selecione o curso.';
    setErrosAluno(errs);
    if (Object.keys(errs).length > 0) return;

    setSalvando(true);
    try {
      if (editAlunoId !== null) {
        const atual = alunos.find((a) => a.id === editAlunoId);
        if (!atual) return;
        await usuarioService.atualizar(atual.usuarioId, {
          nome: alunoNome.trim(),
          email: alunoEmail.trim().toLowerCase(),
          ...(alunoSenha.trim() ? { senha: alunoSenha } : {}),
        });
        await alunoService.atualizar(atual.id, {
          matricula: alunoMatricula.trim(),
          cursoId: Number(alunoCursoId),
        });
        setSucesso('Aluno atualizado.');
      } else {
        const novoU = await usuarioService.criar({
          nome: alunoNome.trim(),
          email: alunoEmail.trim().toLowerCase(),
          senha: alunoSenha.trim() || '123',
          perfil: 'ALUNO',
          ativo: true,
          criadoEm: new Date().toISOString().slice(0, 19),
        });
        await alunoService.criar({
          usuarioId: novoU.id,
          cursoId: Number(alunoCursoId),
          matricula: alunoMatricula.trim(),
        });
        setSucesso('Aluno cadastrado.');
      }
      limparAluno();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar aluno.');
    } finally {
      setSalvando(false);
    }
  };

  const excluirAluno = async (a: Aluno) => {
    setErro(null);
    setSucesso(null);
    if (tccs.some((t) => t.alunoId === a.id)) {
      setErro('Não é possível excluir um aluno que já possui TCC cadastrado.');
      return;
    }
    try {
      await alunoService.excluir(a.id);
      await usuarioService.excluir(a.usuarioId);
      setSucesso('Aluno excluído.');
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir aluno.');
    }
  };

  const aprovarCadastroUsuario = async (usuario: Usuario) => {
    setErro(null);
    setSucesso(null);
    setSalvando(true);
    try {
      await authService.aprovarCadastro(usuario.id);
      setSucesso(`Cadastro de ${usuario.nome} (${usuario.perfil}) aprovado com acesso liberado.`);
      await Promise.all([carregar(), atualizarContadores()]);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao aprovar cadastro.');
    } finally {
      setSalvando(false);
    }
  };

  const recusarCadastroUsuario = async (usuario: Usuario) => {
    setErro(null);
    setSucesso(null);
    setSalvando(true);
    try {
      await authService.recusarCadastro(usuario.id);
      setSucesso(`Solicitação de cadastro de ${usuario.nome} recusada e removida.`);
      await Promise.all([carregar(), atualizarContadores()]);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao recusar cadastro.');
    } finally {
      setSalvando(false);
    }
  };

  const pendentes = usuarios
    .filter((u) => !u.ativo && (u.perfil === 'ALUNO' || u.perfil === 'PROFESSOR'))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const profPorUsuarioMap = new Map(professores.map((p) => [p.usuarioId, p]));
  const alunoPorUsuarioMap = new Map(alunos.map((a) => [a.usuarioId, a]));

  const colsPendentes: TableColumn<Usuario>[] = [
    {
      header: 'Solicitante',
      accessor: (u) => (
        <div>
          <div className="fw-semibold">{u.nome}</div>
          <div className="small text-muted">{u.email}</div>
        </div>
      ),
    },
    {
      header: 'Perfil',
      accessor: (u) => (
        <Badge variant={u.perfil === 'PROFESSOR' ? 'primary' : 'info'}>{u.perfil}</Badge>
      ),
    },
    {
      header: 'Dados informados',
      accessor: (u) => {
        if (u.perfil === 'ALUNO') {
          const al = alunoPorUsuarioMap.get(u.id);
          const curso = al ? cursoMap.get(al.cursoId) : undefined;
          return (
            <div className="small">
              <div>
                <strong>Matrícula:</strong> {al?.matricula ?? '—'}
              </div>
              <div className="text-muted">{curso ? `${curso.nome} (${curso.codigo})` : '—'}</div>
            </div>
          );
        }
        const pr = profPorUsuarioMap.get(u.id);
        return (
          <div className="small">
            <div>
              <strong>{pr ? prefixoTitulacao(pr.titulacao) : 'Docente'}</strong> · SIAPE{' '}
              {pr?.siape ?? '—'}
            </div>
            <div className="text-muted">
              {pr?.areaAtuacao ?? '—'} · {pr?.externo ? `Externo (${pr.instituicaoOrigem})` : pr?.instituicaoOrigem ?? '—'}
            </div>
          </div>
        );
      },
    },
    {
      header: 'Solicitado em',
      accessor: (u) => <span className="small">{formatarDataHoraBR(u.criadoEm)}</span>,
    },
  ];

  const colsProf: TableColumn<Professor>[] = [
    {
      header: 'Professor',
      accessor: (p) => {
        const u = userMap.get(p.usuarioId);
        return (
          <div>
            <div className="fw-semibold d-flex align-items-center gap-2">
              <span>{u?.nome ?? '—'}</span>
              {u && !u.ativo && <Badge variant="warning">Pendente</Badge>}
            </div>
            <div className="small text-muted">{u?.email}</div>
          </div>
        );
      },
    },
    { header: 'SIAPE', accessor: (p) => p.siape },
    {
      header: 'Titulação',
      accessor: (p) => <Badge variant="primary">{p.titulacao}</Badge>,
    },
    {
      header: 'Vínculo',
      accessor: (p) => (
        <span className="small">
          {p.externo ? (
            <Badge variant="warning">Externo · {p.instituicaoOrigem}</Badge>
          ) : (
            <Badge variant="light">Interno</Badge>
          )}
        </span>
      ),
    },
    { header: 'Área de atuação', accessor: (p) => <span className="small">{p.areaAtuacao}</span> },
  ];

  const colsCurso: TableColumn<Curso>[] = [
    { header: 'Código', accessor: (c) => <Badge variant="primary">{c.codigo}</Badge> },
    { header: 'Nome', accessor: (c) => <span className="fw-semibold">{c.nome}</span> },
  ];

  const colsAluno: TableColumn<Aluno>[] = [
    {
      header: 'Aluno',
      accessor: (a) => {
        const u = userMap.get(a.usuarioId);
        return (
          <div>
            <div className="fw-semibold d-flex align-items-center gap-2">
              <span>{u?.nome ?? '—'}</span>
              {u && !u.ativo && <Badge variant="warning">Pendente</Badge>}
            </div>
            <div className="small text-muted">{u?.email}</div>
          </div>
        );
      },
    },
    { header: 'Matrícula', accessor: (a) => a.matricula },
    {
      header: 'Curso',
      accessor: (a) => cursoMap.get(a.cursoId)?.nome ?? '—',
    },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1">Professores, Cursos e Alunos</h1>
          <p className="text-muted mb-0">
            Cadastre docentes internos e externos, cursos e discentes aptos ao sistema.
          </p>
        </div>

        <div className="btn-group" role="group" aria-label="Gerenciamento acadêmico">
          <Button
            size="sm"
            variant={aba === 'aprovacoes' ? 'primary' : 'outline-primary'}
            onClick={() => setAba('aprovacoes')}
          >
            Aprovações ({pendentes.length})
          </Button>
          <Button
            size="sm"
            variant={aba === 'professores' ? 'primary' : 'outline-primary'}
            onClick={() => setAba('professores')}
          >
            Professores ({professores.length})
          </Button>
          <Button
            size="sm"
            variant={aba === 'cursos' ? 'primary' : 'outline-primary'}
            onClick={() => setAba('cursos')}
          >
            Cursos ({cursos.length})
          </Button>
          <Button
            size="sm"
            variant={aba === 'alunos' ? 'primary' : 'outline-primary'}
            onClick={() => setAba('alunos')}
          >
            Alunos ({alunos.length})
          </Button>
        </div>
      </div>

      {pendentes.length > 0 && aba !== 'aprovacoes' && (
        <Alert variant="warning" title={`${pendentes.length} cadastro(s) aguardando aprovação`}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span>Existem novos alunos ou professores aguardando liberação de acesso.</span>
            <Button size="sm" variant="primary" onClick={() => setAba('aprovacoes')}>
              Revisar aprovações
            </Button>
          </div>
        </Alert>
      )}

      {erro && (
        <Alert variant="danger" onClose={() => setErro(null)}>
          {erro}
        </Alert>
      )}
      {sucesso && (
        <Alert variant="success" onClose={() => setSucesso(null)}>
          {sucesso}
        </Alert>
      )}

      {aba === 'aprovacoes' && (
        <Card title="Cadastros pendentes de aprovação">
          <Table
            columns={colsPendentes}
            data={pendentes}
            keyExtractor={(u) => u.id}
            emptyMessage="Nenhum cadastro aguardando aprovação no momento."
            renderActions={(u) => (
              <div className="d-inline-flex gap-1">
                <Button
                  size="sm"
                  variant="success"
                  disabled={salvando}
                  onClick={() => void aprovarCadastroUsuario(u)}
                >
                  Aprovar
                </Button>
                <Button
                  size="sm"
                  variant="outline-danger"
                  disabled={salvando}
                  onClick={() => void recusarCadastroUsuario(u)}
                >
                  Recusar
                </Button>
              </div>
            )}
          />
        </Card>
      )}

      {aba === 'professores' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <Card title={editProfId ? 'Editar professor' : 'Novo professor'}>
              <form onSubmit={(e) => void salvarProfessor(e)} noValidate>
                <Input
                  id="prof-nome"
                  label="Nome completo"
                  value={profNome}
                  onChange={setProfNome}
                  error={errosProf.nome}
                  required
                />
                <Input
                  id="prof-email"
                  label="E-mail institucional"
                  type="email"
                  value={profEmail}
                  onChange={setProfEmail}
                  error={errosProf.email}
                  required
                />
                <Input
                  id="prof-senha"
                  label={editProfId ? 'Nova senha (opcional)' : 'Senha de acesso'}
                  type="password"
                  value={profSenha}
                  onChange={setProfSenha}
                  error={errosProf.senha}
                  required={!editProfId}
                />
                <div className="row">
                  <div className="col-6">
                    <Input
                      id="prof-siape"
                      label="SIAPE"
                      value={profSiape}
                      onChange={setProfSiape}
                      error={errosProf.siape}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <Select
                      id="prof-titulacao"
                      label="Titulação"
                      value={profTitulacao}
                      onChange={(v) => setProfTitulacao(v as TitulacaoProfessor)}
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
                  id="prof-area"
                  label="Área de atuação"
                  value={profArea}
                  onChange={setProfArea}
                  error={errosProf.area}
                  required
                />
                <div className="form-check mb-3">
                  <input
                    id="prof-externo"
                    type="checkbox"
                    className="form-check-input"
                    checked={profExterno}
                    onChange={(e) => setProfExterno(e.target.checked)}
                  />
                  <label htmlFor="prof-externo" className="form-check-label small">
                    Membro externo à instituição
                  </label>
                </div>
                <Input
                  id="prof-instituicao"
                  label="Instituição de origem"
                  value={profInstituicao}
                  onChange={setProfInstituicao}
                  error={errosProf.instituicao}
                  required
                />

                <div className="d-flex gap-2">
                  {editProfId && (
                    <Button variant="outline-secondary" className="flex-fill" onClick={limparProf}>
                      Cancelar
                    </Button>
                  )}
                  <Button type="submit" variant="primary" className="flex-fill" disabled={salvando}>
                    {salvando ? 'Salvando...' : editProfId ? 'Atualizar' : 'Cadastrar'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <div className="col-lg-8">
            <Card title="Corpo docente cadastrado">
              <Table
                columns={colsProf}
                data={professores}
                keyExtractor={(p) => p.id}
                emptyMessage="Nenhum professor cadastrado."
                renderActions={(p) => (
                  <div className="d-inline-flex gap-1">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      onClick={() => editarProfessor(p)}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => void excluirProfessor(p)}
                    >
                      Excluir
                    </Button>
                  </div>
                )}
              />
            </Card>
          </div>
        </div>
      )}

      {aba === 'cursos' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <Card title={editCursoId ? 'Editar curso' : 'Novo curso'}>
              <form onSubmit={(e) => void salvarCurso(e)} noValidate>
                <Input
                  id="curso-nome"
                  label="Nome do curso"
                  value={cursoNome}
                  onChange={setCursoNome}
                  placeholder="Ex.: Engenharia de Software"
                  error={errosCurso.nome}
                  required
                />
                <Input
                  id="curso-codigo"
                  label="Código / Sigla"
                  value={cursoCodigo}
                  onChange={setCursoCodigo}
                  placeholder="Ex.: BES"
                  error={errosCurso.codigo}
                  required
                />
                <div className="d-flex gap-2">
                  {editCursoId && (
                    <Button variant="outline-secondary" className="flex-fill" onClick={limparCurso}>
                      Cancelar
                    </Button>
                  )}
                  <Button type="submit" variant="primary" className="flex-fill" disabled={salvando}>
                    {salvando ? 'Salvando...' : editCursoId ? 'Atualizar' : 'Cadastrar'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <div className="col-lg-8">
            <Card title="Cursos cadastrados">
              <Table
                columns={colsCurso}
                data={cursos}
                keyExtractor={(c) => c.id}
                emptyMessage="Nenhum curso cadastrado."
                renderActions={(c) => (
                  <div className="d-inline-flex gap-1">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      onClick={() => {
                        setEditCursoId(c.id);
                        setCursoNome(c.nome);
                        setCursoCodigo(c.codigo);
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => void excluirCurso(c)}
                    >
                      Excluir
                    </Button>
                  </div>
                )}
              />
            </Card>
          </div>
        </div>
      )}

      {aba === 'alunos' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <Card title={editAlunoId ? 'Editar aluno' : 'Novo aluno'}>
              <form onSubmit={(e) => void salvarAluno(e)} noValidate>
                <Input
                  id="aluno-nome"
                  label="Nome completo"
                  value={alunoNome}
                  onChange={setAlunoNome}
                  error={errosAluno.nome}
                  required
                />
                <Input
                  id="aluno-email"
                  label="E-mail institucional"
                  type="email"
                  value={alunoEmail}
                  onChange={setAlunoEmail}
                  error={errosAluno.email}
                  required
                />
                <Input
                  id="aluno-senha"
                  label={editAlunoId ? 'Nova senha (opcional)' : 'Senha de acesso'}
                  type="password"
                  value={alunoSenha}
                  onChange={setAlunoSenha}
                />
                <Input
                  id="aluno-matricula"
                  label="Matrícula"
                  value={alunoMatricula}
                  onChange={setAlunoMatricula}
                  error={errosAluno.matricula}
                  required
                />
                <Select
                  id="aluno-curso"
                  label="Curso"
                  value={alunoCursoId}
                  onChange={setAlunoCursoId}
                  options={cursos.map((c) => ({ value: c.id, label: `${c.codigo} — ${c.nome}` }))}
                  error={errosAluno.curso}
                  required
                />

                <div className="d-flex gap-2">
                  {editAlunoId && (
                    <Button variant="outline-secondary" className="flex-fill" onClick={limparAluno}>
                      Cancelar
                    </Button>
                  )}
                  <Button type="submit" variant="primary" className="flex-fill" disabled={salvando}>
                    {salvando ? 'Salvando...' : editAlunoId ? 'Atualizar' : 'Cadastrar'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <div className="col-lg-8">
            <Card title="Alunos cadastrados">
              <Table
                columns={colsAluno}
                data={alunos}
                keyExtractor={(a) => a.id}
                emptyMessage="Nenhum aluno cadastrado."
                renderActions={(a) => {
                  const u = userMap.get(a.usuarioId);
                  return (
                    <div className="d-inline-flex gap-1">
                      <Button
                        size="sm"
                        variant="outline-primary"
                        onClick={() => {
                          setEditAlunoId(a.id);
                          setAlunoNome(u?.nome ?? '');
                          setAlunoEmail(u?.email ?? '');
                          setAlunoSenha('');
                          setAlunoMatricula(a.matricula);
                          setAlunoCursoId(String(a.cursoId));
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => void excluirAluno(a)}
                      >
                        Excluir
                      </Button>
                    </div>
                  );
                }}
              />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
