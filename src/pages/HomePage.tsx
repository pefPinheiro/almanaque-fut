import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Play,
  Trophy,
  BookOpen,
  Package,
  Coins,
  CalendarClock,
  Sparkles,
  X,
  Medal,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ClubCrest } from '../components/ClubVisuals';
import { StickerCard } from '../components/StickerCard';
import type { VideoItem } from '../types';

export const HomePage: React.FC = () => {
  const { user, config } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [playingVideo, setPlayingVideo] = useState<VideoItem | null>(null);

  useEffect(() => {
    api('/api/home')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const activeConfig = data?.config || config;
  const featuredVideo: VideoItem | null = data?.featuredVideo || null;
  const activeRound = data?.activeRound || null;
  const topRanking = data?.topRanking || [];
  const albums = data?.albums || [];
  const latestVideos: VideoItem[] = data?.latestVideos || [];
  const userSummary = data?.userSummary || null;

  return (
    <div className="space-y-8">
      {/* HERO BANNER — Urban Graffiti + HQ Halftone Editorial */}
      <section className="relative rounded-2xl border-3 border-[#111315] shadow-[6px_6px_0px_#111315] overflow-hidden bg-[#111315] text-white">
        <img
          src={activeConfig?.heroImageUrl || '/assets/generated/hero-banner.jpg'}
          alt="Almanaque Fut Hero"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/80 to-[#111315]/35" />
        <div className="absolute inset-0 halftone-light opacity-15 pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F9C80E] text-[#111315] border-2 border-[#111315] font-condensed font-extrabold uppercase tracking-wider text-xs shadow-[2px_2px_0px_#111315]">
              <Sparkles className="w-3.5 h-3.5" />
              {activeConfig?.heroBadge || 'BRASILEIRÃO 2027 • PORTAL OFICIAL'}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.98] tracking-wide text-white drop-shadow-[3px_3px_0px_#111315]">
              {activeConfig?.heroTitle ||
                'HISTÓRIA, PALPITES & FIGURINHAS DO FUTEBOL BRASILEIRO'}
            </h1>

            <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed font-medium">
              {activeConfig?.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? '/palpites' : '/cadastro'}
                className="comic-btn bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide px-6 py-3 rounded-xl inline-flex items-center gap-2"
              >
                <Trophy className="w-5 h-5 text-[#F9C80E]" />
                {activeConfig?.heroCtaText || 'Palpitar na Rodada'}
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to={user ? '/albuns' : '/login'}
                className="comic-btn bg-[#F9C80E] hover:bg-[#FFD93D] text-[#111315] font-display text-lg tracking-wide px-6 py-3 rounded-xl inline-flex items-center gap-2"
              >
                <BookOpen className="w-5 h-5" />
                Explorar Álbuns 3D
              </Link>
            </div>
          </div>

          {/* Featured YouTube Video Card inside Hero */}
          {featuredVideo && (
            <div className="lg:col-span-5">
              <div
                onClick={() => setPlayingVideo(featuredVideo)}
                className="group cursor-pointer rounded-2xl border-2 border-[#F9C80E] bg-[#111315]/90 p-3 shadow-[5px_5px_0px_#00B4D8] hover:-translate-y-1 transition"
              >
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#F9C80E] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    Vídeo em Destaque no Canal
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold">
                    {featuredVideo.category}
                  </span>
                </div>
                <div className="relative aspect-video rounded-xl overflow-hidden border border-white/20">
                  <img
                    src={featuredVideo.thumbnailUrl}
                    alt={featuredVideo.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center group-hover:bg-black/20 transition">
                    <div className="w-14 h-14 rounded-full bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center shadow-xl group-hover:scale-110 transition">
                      <Play className="w-6 h-6 text-[#111315] fill-[#111315] ml-0.5" />
                    </div>
                  </div>
                </div>
                <h3 className="mt-2.5 px-1 font-bold text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-[#F9C80E] transition">
                  {featuredVideo.title}
                </h3>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Logged-In User Quick Strip */}
      {user && userSummary && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link
            to="/mercado"
            className="comic-card-sm p-4 bg-[#FFFDF5] hover:-translate-y-0.5 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center shrink-0">
              <Coins className="w-6 h-6 text-[#111315]" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#111315]/55">
                {activeConfig?.currencyName || 'Bolas de Ouro'}
              </p>
              <p className="font-display text-2xl leading-none mt-0.5">
                {user.coins.toLocaleString('pt-BR')}
              </p>
            </div>
          </Link>

          <Link
            to="/albuns"
            className="comic-card-sm p-4 bg-white hover:-translate-y-0.5 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0E7C3A] border-2 border-[#111315] flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#111315]/55">
                Figurinhas Únicas
              </p>
              <p className="font-display text-2xl leading-none mt-0.5">
                {userSummary.collectedStickers}/{userSummary.totalStickers}
              </p>
            </div>
          </Link>

          <Link
            to="/mercado"
            className="comic-card-sm p-4 bg-white hover:-translate-y-0.5 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[#00B4D8] border-2 border-[#111315] flex items-center justify-center shrink-0">
              <Package className="w-6 h-6 text-[#111315]" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#111315]/55">
                Pacotes Fechados
              </p>
              <p className="font-display text-2xl leading-none mt-0.5">
                {userSummary.unopenedPacks}
              </p>
            </div>
          </Link>

          <Link
            to="/palpites"
            className="comic-card-sm p-4 bg-white hover:-translate-y-0.5 transition flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[#111315] border-2 border-[#111315] flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-[#F9C80E]" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#111315]/55">
                Palpites Ativos
              </p>
              <p className="font-display text-2xl leading-none mt-0.5">
                {userSummary.pendingBets}
              </p>
            </div>
          </Link>
        </section>
      )}

      {/* Main Split: Active Round Matches + Top 5 Leaderboard */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Active Round */}
        <section className="lg:col-span-8 comic-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
                <CalendarClock className="w-4 h-4" />
                {activeRound?.competition?.name || 'Brasileirão 2027'}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide mt-0.5">
                {activeRound?.name || 'RODADA EM DESTAQUE'}
              </h2>
            </div>
            <Link
              to="/palpites"
              className="comic-btn px-4 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              Dar Palpites
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-[#F7F5EE] animate-pulse" />
              ))}
            </div>
          ) : activeRound?.matches?.length ? (
            <div className="grid sm:grid-cols-2 gap-3.5">
              {activeRound.matches.slice(0, 4).map((m: any) => {
                const locked = m.status !== 'SCHEDULED' || new Date() >= new Date(m.matchDate);
                return (
                  <Link
                    key={m.id}
                    to="/palpites"
                    className="p-4 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] hover:bg-white hover:shadow-[3px_3px_0px_#111315] transition"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#111315]/60 mb-2.5">
                      <span>
                        {new Date(m.matchDate).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          locked ? 'bg-[#111315]/10 text-[#111315]/60' : 'bg-[#0E7C3A]/15 text-[#0E7C3A]'
                        }`}
                      >
                        {locked ? 'Encerrado' : 'Aberto'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full border-2 border-[#111315] text-white font-display text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: m.homeColor }}
                        >
                          {m.homeTeam.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-bold text-sm truncate">{m.homeTeam}</span>
                      </div>
                      <span className="font-display text-sm text-[#111315]/45">VS</span>
                      <div className="flex items-center gap-2 min-w-0 justify-end">
                        <span className="font-bold text-sm truncate text-right">{m.awayTeam}</span>
                        <span
                          className="w-7 h-7 rounded-full border-2 border-[#111315] text-white font-display text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: m.awayColor }}
                        >
                          {m.awayTeam.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-[#111315]/10 flex items-center justify-between text-[11px] font-extrabold text-[#0E7C3A]">
                      <span>Palpite Grátis (1 • X • 2)</span>
                      <span>+{m.coinsReward} {activeConfig?.currencySymbol || 'FUT'} • +{m.pointsReward} pts</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#111315]/60">Nenhuma partida agendada na rodada atual.</p>
          )}
        </section>

        {/* Top 5 Ranking Teaser */}
        <section className="lg:col-span-4 comic-card p-5 sm:p-6 bg-[#FFFDF8]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#0077B6] flex items-center gap-1">
                <Medal className="w-4 h-4" /> Top Palpiteiros
              </span>
              <h2 className="font-display text-2xl tracking-wide">RANKING GERAL</h2>
            </div>
            <Link to="/rankings" className="text-xs font-extrabold text-[#0E7C3A] hover:underline">
              Ver tudo →
            </Link>
          </div>

          <div className="space-y-2.5">
            {topRanking.map((row: any, idx: number) => (
              <Link
                key={row.id}
                to={`/clube/${row.user.username}`}
                className="flex items-center justify-between p-2.5 rounded-xl border-2 border-[#111315]/15 bg-white hover:border-[#111315] transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full border border-[#111315] font-display text-xs flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#F9C80E] text-[#111315]'
                        : idx === 1
                          ? 'bg-slate-200 text-[#111315]'
                          : idx === 2
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#F7F5EE] text-[#111315]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <ClubCrest team={row.user.team} size={32} />
                  <div className="min-w-0">
                    <p className="font-bold text-xs sm:text-sm truncate">
                      {row.user.team?.clubName || row.user.name}
                    </p>
                    <p className="text-[10px] text-[#111315]/55 truncate">@{row.user.username}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-lg leading-none text-[#0E7C3A]">{row.points} pts</p>
                  <p className="text-[10px] font-bold text-[#111315]/55">{row.hits} acertos</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Collectible Stickers 3D Showcase — ONLY stickers the user actually owns */}
      {user && (
        <section className="comic-card p-5 sm:p-7 bg-gradient-to-br from-white via-[#FAF8F2] to-[#F3EFE1]">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
                Suas Figurinhas Conquistadas
              </span>
              <h2 className="font-display text-3xl tracking-wide mt-0.5">
                DESTAQUES DA SUA COLEÇÃO
              </h2>
            </div>
            <Link
              to="/albuns"
              className="comic-btn px-4 py-2 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              Abrir Meus Álbuns
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {data?.ownedStickers && data.ownedStickers.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {data.ownedStickers.slice(0, 4).map((st: any) => (
                <Link key={st.id} to="/albuns">
                  <StickerCard sticker={st} size="md" showQuantityBadge={false} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-white border-2 border-dashed border-[#111315]/25 text-center space-y-2">
              <p className="font-bold text-sm text-[#111315]/75">
                Você ainda não possui figurinhas na sua coleção.
              </p>
              <Link
                to="/mercado"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F9C80E] border-2 border-[#111315] text-xs font-extrabold text-[#111315]"
              >
                Abrir Pacotes ou Visitar o Mercado <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Latest YouTube Videos */}
      {latestVideos.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
                Direto do YouTube
              </span>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide">
                ÚLTIMOS VÍDEOS DO CANAL
              </h2>
            </div>
            <Link to="/videos" className="text-sm font-extrabold text-[#0E7C3A] hover:underline">
              Ver Galeria Completa →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {latestVideos.map((v) => (
              <button
                key={v.id}
                onClick={() => setPlayingVideo(v)}
                className="comic-card-sm overflow-hidden text-left group hover:-translate-y-1 transition cursor-pointer flex flex-col"
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-90 group-hover:opacity-100">
                    <span className="w-11 h-11 rounded-full bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center">
                      <Play className="w-5 h-5 text-[#111315] fill-[#111315] ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#111315]/90 text-[#F9C80E] text-[10px] font-extrabold uppercase">
                    {v.category}
                  </span>
                </div>
                <div className="p-3.5 flex-1">
                  <h3 className="font-bold text-sm leading-snug line-clamp-2 group-hover:text-[#0E7C3A] transition">
                    {v.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Video Player Modal */}
      {playingVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPlayingVideo(null)}
        >
          <div
            className="w-full max-w-4xl comic-card bg-[#111315] text-white overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/15">
              <div className="min-w-0 pr-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F9C80E]">
                  {playingVideo.category}
                </span>
                <h3 className="font-bold text-sm sm:text-base truncate">{playingVideo.title}</h3>
              </div>
              <button
                onClick={() => setPlayingVideo(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                src={`${playingVideo.embedUrl}?autoplay=1`}
                title={playingVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
