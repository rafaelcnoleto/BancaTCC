import { Link } from 'react-router-dom';
import type { TemaApp } from '../../contexts/ThemeContext';
import type { PerfilUsuario } from '../../models';
import { Button } from '../Button';

export interface NavbarProps {
  usuarioNome: string;
  perfil: PerfilUsuario;
  periodoDescricao: string;
  naoLidas: number;
  tema: TemaApp;
  onAlternarTema: () => void;
  onSair: () => void;
}

const LABEL_PERFIL: Record<PerfilUsuario, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
};

export const Navbar = ({
  usuarioNome,
  perfil,
  periodoDescricao,
  naoLidas,
  tema,
  onAlternarTema,
  onSair,
}: NavbarProps) => {
  const inicial = usuarioNome.trim().charAt(0).toUpperCase() || 'U';
  const ehEscuro = tema === 'dark';

  return (
    <header className="navbar btcc-topbar no-print">
      <div className="container-fluid px-0 d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-2">
          <span className="text-body-secondary small">Período letivo</span>
          <span className="badge btcc-badge-neutral fw-semibold px-2 py-1">
            {periodoDescricao}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2 gap-sm-3">
          <Button
            variant="outline-secondary"
            size="sm"
            className="btcc-theme-toggle"
            onClick={onAlternarTema}
            aria-label={ehEscuro ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={ehEscuro ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          >
            <i className={`bi ${ehEscuro ? 'bi-sun' : 'bi-moon-stars'}`} aria-hidden="true" />
            <span className="d-none d-md-inline ms-1">
              {ehEscuro ? 'Claro' : 'Escuro'}
            </span>
          </Button>

          <Link
            to="/notificacoes"
            className="btn btn-sm position-relative btcc-icon-btn"
            title="Notificações"
            aria-label="Notificações"
          >
            <i className="bi bi-bell fs-5" aria-hidden="true" />
            {naoLidas > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                {naoLidas}
              </span>
            )}
          </Link>

          <div className="d-flex align-items-center gap-2">
            <div className="text-end lh-sm">
              <div className="fw-semibold small text-body">{usuarioNome}</div>
              <div className="text-body-secondary" style={{ fontSize: '0.75rem' }}>
                {LABEL_PERFIL[perfil]}
              </div>
            </div>
            <div className="btcc-avatar" aria-hidden="true">
              {inicial}
            </div>
          </div>

          <Button
            variant="outline-secondary"
            size="sm"
            icon="bi-box-arrow-right"
            onClick={onSair}
            title="Sair do sistema"
          >
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
};
