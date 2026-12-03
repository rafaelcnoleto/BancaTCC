import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type TemaApp = 'dark' | 'light';

interface ThemeContextValue {
  tema: TemaApp;
  alternarTema: () => void;
  definirTema: (novoTema: TemaApp) => void;
}

const STORAGE_TEMA_KEY = 'bancatcc_tema';

const ThemeContext = createContext<ThemeContextValue | null>(null);

const obterTemaInicial = (): TemaApp => {
  try {
    const salvo = localStorage.getItem(STORAGE_TEMA_KEY);
    if (salvo === 'light' || salvo === 'dark') {
      return salvo;
    }
  } catch {
    // Ignora indisponibilidade de storage
  }
  return 'dark';
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [tema, setTema] = useState<TemaApp>(obterTemaInicial);

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', tema);
    document.documentElement.setAttribute('data-theme', tema);
    try {
      localStorage.setItem(STORAGE_TEMA_KEY, tema);
    } catch {
      // Ignora indisponibilidade de storage
    }
  }, [tema]);

  const alternarTema = () => {
    setTema((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const definirTema = (novoTema: TemaApp) => {
    setTema(novoTema);
  };

  return (
    <ThemeContext.Provider value={{ tema, alternarTema, definirTema }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve ser utilizado dentro de ThemeProvider.');
  }
  return ctx;
};
