import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy, BookOpen, Calendar, Zap, UserPlus, Check, Repeat, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ClubCrest, ClubJersey } from '../components/ClubVisuals';
import { StickerCard } from '../components/StickerCard';
import type { Sticker } from '../types';

export const PublicTeamPage: React.FC = () => {
  const { username } = useParams();
  const { user, notify } = useApp();
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [friendStatus, setFriendStatus] = useState<'NONE' | 'FRIEND' | 'SENT' | 'RECEIVED'>('NONE');
  const [pendingFriendshipId, setPendingFriendshipId] = useState<string>('');
  const [friendBusy, setFriendBusy] = useState(false);

  const loadFriendStatus = async (targetUserId: string) => {
    if (!user || user.id === targetUserId) return;
    try {
      const res = await api<any>('/api/friends');
      if ((res.friends || []).some((f: any) => f.id === targetUserId)) {
        setFriendStatus('FRIEND');
        return;
      }
      const inc = (res.incomingRequests || []).find((r: any) => r.user?.id === targetUserId);
      if (inc) {
        setFriendStatus('RECEIVED');
        setPendingFriendshipId(inc.friendshipId);
        return;
      }
      if ((res.outgoingRequests || []).some((r: any) => r.user?.id === targetUserId)) {
        setFriendStatus('SENT');
        return;
      }
      setFriendStatus('NONE');
    } catch {
      // ignore if unauthenticated
    }
  };

  useEffect(() => {
    if (!username) return;
    api(`/api/team/public/${username}`)
      .then((res) => {
        setProfile(res.profile);
        if (res.profile?.id) loadFriendStatus(res.profile.id);
      })
      .catch((err) => setError(err.message || 'Clube não encontrado.'))
      .finally(() => setLoading(false));
  }, [username, user?.id]);

  const handleAddFriend = async () => {
    if (!profile) return;
    setFriendBusy(true);
    try {
      const res = await api<{ message: string; autoAccepted?: boolean }>('/api/friends/request', {
        method: 'POST',
        body: JSON.stringify({ tagOrUsername: profile.friendTag || profile.username }),
      });
      notify(res.message || 'Solicitação enviada!');
      setFriendStatus(res.autoAccepted ? 'FRIEND' : 'SENT');
    } catch (err: any) {
      notify(err.message || 'Erro ao adicionar amigo.', 'error');
    } finally {
      setFriendBusy(false);
    }
  };

  const handleAcceptFriend = async () => {
    if (!pendingFriendshipId) return;
    setFriendBusy(true);
    try {
      await api(`/api/friends/${pendingFriendshipId}/accept`, { method: 'POST' });
      notify(`Amizade com @${profile.username} aceita!`);
      setFriendStatus('FRIEND');
    } catch (err: any) {
      notify(err.message || 'Erro ao aceitar amizade.', 'error');
    } finally {
      setFriendBusy(false);
    }
  };

  if (loading) return <div className="h-96 comic-card bg-white animate-pulse" />;

  if (error || !profile) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <h2 className="font-display text-3xl mb-2">CLUBE NÃO ENCONTRADO</h2>
        <p className="text-sm text-[#111315]/65 mb-5">{error}</p>
        <Link to="/rankings" className="comic-btn px-5 py-2.5 rounded-xl bg-[#111315] text-[#F9C80E] font-bold text-sm">
          Voltar aos Rankings
        </Link>
      </div>
    );
  }

  const showcase: Sticker[] = profile.showcaseStickers || [];

  return (
    <div className="space-y-6">
      <Link
        to="/rankings"
        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#111315]/70 hover:text-[#0E7C3A]"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar aos Rankings
      </Link>

      {/* Club Showcase Banner */}
      <div className="comic-card p-6 sm:p-8 bg-[#111315] text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 20% 25%, ${profile.team.primaryColor}, transparent 55%), radial-gradient(circle at 80% 80%, ${profile.team.secondaryColor}, transparent 55%)`,
          }}
        />
        <div className="absolute inset-0 halftone-light opacity-15 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <ClubCrest team={profile.team} size={110} />
            <ClubJersey team={profile.team} size={116} />
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold uppercase tracking-widest">
                Clube Oficial da Comunidade
              </span>
              <h1 className="font-display text-4xl sm:text-5xl tracking-wide text-white mt-1">
                {profile.team.clubName}
              </h1>
              {profile.team.visualConfig?.motto && (
                <p className="text-sm italic text-[#F9C80E] mt-0.5">
                  “{profile.team.visualConfig.motto}”
                </p>
              )}
              <p className="text-sm text-white/75 font-semibold mt-1">
                Presidente: <strong>{profile.name}</strong> (@{profile.username})
                {profile.friendTag && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-white/15 text-[#F9C80E] text-xs font-extrabold">
                    TAG: {profile.friendTag}
                  </span>
                )}
              </p>

              {user && user.id !== profile.id && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                  {friendStatus === 'FRIEND' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> Amigo no Grupo
                    </span>
                  ) : friendStatus === 'RECEIVED' ? (
                    <button
                      type="button"
                      onClick={handleAcceptFriend}
                      disabled={friendBusy}
                      className="comic-btn px-3.5 py-1.5 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Aceitar Amizade
                    </button>
                  ) : friendStatus === 'SENT' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-white/15 text-white/80 text-xs font-extrabold inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Solicitação Enviada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddFriend}
                      disabled={friendBusy}
                      className="comic-btn px-3.5 py-1.5 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" /> Adicionar como Amigo
                    </button>
                  )}

                  <Link
                    to={`/mercado?tab=trocas&recipientId=${profile.id}`}
                    className="comic-btn px-3.5 py-1.5 rounded-xl bg-[#00B4D8] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Repeat className="w-4 h-4" /> Propor Troca Direta
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15">
              <Trophy className="w-5 h-5 mx-auto text-[#F9C80E] mb-1" />
              <p className="font-display text-2xl">{profile.topScore?.points ?? 0}</p>
              <p className="text-[10px] uppercase font-bold text-white/65">Pontos</p>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15">
              <BookOpen className="w-5 h-5 mx-auto text-[#00B4D8] mb-1" />
              <p className="font-display text-2xl">{profile.stats.stickersCollected}</p>
              <p className="text-[10px] uppercase font-bold text-white/65">Figurinhas</p>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15">
              <Calendar className="w-5 h-5 mx-auto text-[#0E7C3A] mb-1" />
              <p className="font-display text-2xl">{profile.stats.totalBets}</p>
              <p className="text-[10px] uppercase font-bold text-white/65">Palpites</p>
            </div>
          </div>
        </div>
      </div>

      {/* Club Trophy Room / Recent Stickers */}
      <div className="comic-card p-6 bg-white">
        <div className="flex items-center justify-between mb-5">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A] flex items-center gap-1">
              <Zap className="w-4 h-4" /> Galeria do Colecionador
            </span>
            <h2 className="font-display text-2xl sm:text-3xl">FIGURINHAS EM DESTAQUE</h2>
          </div>
        </div>
        {showcase.length === 0 ? (
          <p className="text-sm text-[#111315]/55">Este clube ainda não colecionou figurinhas.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 items-center">
            {showcase.map((st) => (
              <StickerCard key={st.id} sticker={st} size="md" showQuantityBadge={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
