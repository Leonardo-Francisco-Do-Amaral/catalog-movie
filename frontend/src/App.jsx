import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import Dashboard from './pages/Dashboard';
import PinLockScreen from './components/PinLockScreen';
import {
  API_BASE_URL,
  AUTH_REQUIRED_EVENT,
  clearStoredPinToken,
  getStoredPinToken,
} from './utils/apiConfig';

function App() {
  const [authStatus, setAuthStatus] = useState(() =>
    getStoredPinToken() ? 'checking' : 'locked'
  );
  const [lockReason, setLockReason] = useState('');

  // Valida sessão salva no navegador contra o backend ao iniciar
  useEffect(() => {
    let cancelled = false;
    const token = getStoredPinToken();
    if (!token) {
      setAuthStatus('locked');
      return;
    }

    axios
      .get(`${API_BASE_URL}/auth/status`, { timeout: 25000 })
      .then((res) => {
        if (cancelled) return;
        if (res.data?.authenticated) {
          setAuthStatus('unlocked');
          setLockReason('');
        } else {
          clearStoredPinToken();
          setAuthStatus('locked');
          setLockReason('Sessão expirada ou PIN alterado. Digite o PIN novamente.');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuthStatus('locked');
        setLockReason(
          'Não foi possível validar sua sessão salva. Informe o PIN para entrar novamente.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Escuta respostas 401 AUTH_REQUIRED de qualquer requisição da API
  useEffect(() => {
    const handleAuthRequired = () => {
      setAuthStatus('locked');
      setLockReason('Sua sessão foi encerrada. Digite o PIN novamente para salvar alterações.');
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
  }, []);

  const handleUnlocked = useCallback(() => {
    setLockReason('');
    setAuthStatus('unlocked');
  }, []);

  const handleLockApp = useCallback(() => {
    clearStoredPinToken();
    setLockReason('');
    setAuthStatus('locked');
  }, []);

  if (authStatus === 'checking') {
    return (
      <div className="min-h-screen w-full bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="w-9 h-9 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-amber-300">
          Verificando Acesso ao Cofre...
        </span>
      </div>
    );
  }

  if (authStatus !== 'unlocked') {
    return <PinLockScreen onUnlocked={handleUnlocked} reasonMessage={lockReason} />;
  }

  return (
    <div className="bg-zinc-950 min-h-screen text-zinc-100 selection:bg-amber-500/30 selection:text-amber-400">
      <Dashboard onLockApp={handleLockApp} />
    </div>
  );
}

export default App;
