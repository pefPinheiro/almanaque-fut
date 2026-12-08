import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { PalpitesPage } from './pages/PalpitesPage';
import { AlbunsPage } from './pages/AlbunsPage';
import { MercadoPage } from './pages/MercadoPage';
import { RankingsPage } from './pages/RankingsPage';
import { VideosPage } from './pages/VideosPage';
import { MeuTimePage } from './pages/MeuTimePage';
import { PublicTeamPage } from './pages/PublicTeamPage';
import { AdminPage } from './pages/admin/AdminPage';
import type { SiteConfig } from './types';

const ModuleGate: React.FC<{
  moduleKey: keyof SiteConfig['modules'];
  children: React.ReactNode;
}> = ({ moduleKey, children }) => {
  const { config } = useApp();
  const enabled = config?.modules?.[moduleKey]?.enabled ?? true;
  if (!enabled) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <h2 className="font-display text-3xl mb-2">MÓDULO TEMPORARIAMENTE EM MANUTENÇÃO</h2>
        <p className="text-sm text-[#111315]/70">
          O administrador do canal desativou temporariamente esta seção nas configurações do portal. Volte em breve!
        </p>
      </div>
    );
  }
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/cadastro" element={<AuthPage initialMode="register" />} />
        <Route
          path="/palpites"
          element={
            <ModuleGate moduleKey="palpites">
              <PalpitesPage />
            </ModuleGate>
          }
        />
        <Route
          path="/albuns"
          element={
            <ModuleGate moduleKey="albuns">
              <AlbunsPage />
            </ModuleGate>
          }
        />
        <Route
          path="/mercado"
          element={
            <ModuleGate moduleKey="mercado">
              <MercadoPage />
            </ModuleGate>
          }
        />
        <Route
          path="/meu-time"
          element={
            <ModuleGate moduleKey="meuTime">
              <MeuTimePage />
            </ModuleGate>
          }
        />
        <Route
          path="/rankings"
          element={
            <ModuleGate moduleKey="rankings">
              <RankingsPage />
            </ModuleGate>
          }
        />
        <Route
          path="/videos"
          element={
            <ModuleGate moduleKey="videos">
              <VideosPage />
            </ModuleGate>
          }
        />
        <Route path="/clube/:username" element={<PublicTeamPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
