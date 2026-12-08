import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import type { SiteConfig } from './types';

const PalpitesPage = lazy(() => import('./pages/PalpitesPage').then((m) => ({ default: m.PalpitesPage })));
const AlbunsPage = lazy(() => import('./pages/AlbunsPage').then((m) => ({ default: m.AlbunsPage })));
const MercadoPage = lazy(() => import('./pages/MercadoPage').then((m) => ({ default: m.MercadoPage })));
const RankingsPage = lazy(() => import('./pages/RankingsPage').then((m) => ({ default: m.RankingsPage })));
const VideosPage = lazy(() => import('./pages/VideosPage').then((m) => ({ default: m.VideosPage })));
const MeuTimePage = lazy(() => import('./pages/MeuTimePage').then((m) => ({ default: m.MeuTimePage })));
const PublicTeamPage = lazy(() => import('./pages/PublicTeamPage').then((m) => ({ default: m.PublicTeamPage })));
const AdminPage = lazy(() => import('./pages/admin/AdminPage').then((m) => ({ default: m.AdminPage })));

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
      <Suspense
        fallback={
          <div className="py-16 text-center text-xs font-extrabold uppercase tracking-widest text-[#111315]/50">
            Carregando módulo...
          </div>
        }
      >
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
      </Suspense>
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
