import React, { useState } from 'react';
import { AlertTriangle, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';

const CLEANUP_OPTIONS = [
  {
    id: 'teams',
    label: 'Times Oficiais',
    desc: 'Remove todos os times cadastrados para ligas e confrontos.',
  },
  {
    id: 'competitions',
    label: 'Campeonatos, Rodadas, Jogos & Palpites',
    desc: 'Remove todas as ligas, rodadas, partidas, palpites e pontuações.',
  },
  {
    id: 'albums',
    label: 'Álbuns, Páginas & Figurinhas',
    desc: 'Remove álbuns, páginas diagramadas, figurinhas, coleções dos usuários, anúncios e trocas.',
  },
  {
    id: 'stickers',
    label: 'Apenas Figurinhas (mantém Álbuns e Páginas)',
    desc: 'Remove figurinhas cadastradas, coleções, anúncios e trocas, preservando os álbuns e páginas.',
  },
  {
    id: 'packs',
    label: 'Pacotes & Inventário de Pacotes',
    desc: 'Remove todos os pacotes da loja e pacotes fechados no inventário dos usuários.',
  },
  {
    id: 'videos',
    label: 'Vídeos do YouTube',
    desc: 'Remove todos os vídeos cadastrados na galeria.',
  },
  {
    id: 'promos',
    label: 'Códigos Promocionais',
    desc: 'Remove todos os cupons promocionais e históricos de resgate.',
  },
  {
    id: 'test_users',
    label: 'Contas de Jogadores de Teste (USER)',
    desc: 'Remove todas as contas comuns (preserva todas as contas ADMIN).',
  },
];

export const AdminCleanupTab: React.FC<{ onDone?: () => void }> = ({ onDone }) => {
  const { notify } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmText, setConfirmText] = useState('');
  const [running, setRunning] = useState(false);
  const [lastSummary, setLastSummary] = useState<Record<string, number> | null>(null);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCleanup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) {
      notify('Selecione pelo menos um item para remover.', 'error');
      return;
    }
    if (confirmText.trim().toUpperCase() !== 'LIMPAR') {
      notify('Digite LIMPAR no campo de confirmação.', 'error');
      return;
    }
    if (
      !window.confirm(
        `Atenção! Você está prestes a apagar permanentemente os dados selecionados (${selected.join(
          ', '
        )}). Deseja continuar?`
      )
    ) {
      return;
    }

    setRunning(true);
    try {
      const res = await api<{ ok: boolean; summary: Record<string, number> }>(
        '/api/admin/cleanup-data',
        {
          method: 'POST',
          body: JSON.stringify({ targets: selected, confirmationText: confirmText }),
        }
      );
      setLastSummary(res.summary);
      setSelected([]);
      setConfirmText('');
      notify('Dados selecionados removidos com sucesso!');
      onDone?.();
    } catch (err: any) {
      notify(err.message || 'Erro ao limpar dados.', 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="comic-card p-6 bg-white space-y-5 max-w-4xl">
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 border-2 border-red-600 text-red-800">
        <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
        <div>
          <h2 className="font-display text-2xl leading-none mb-1">
            LIMPEZA DE DADOS PARA LANÇAMENTO
          </h2>
          <p className="text-xs font-semibold">
            Escolha exatamente quais conjuntos de dados de teste deseja apagar antes do lançamento oficial.
            Esta ação é irreversível. Contas <strong>ADMIN</strong> e configurações visuais do portal são preservadas.
          </p>
        </div>
      </div>

      <form onSubmit={handleCleanup} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#111315]/70">
            Selecione o que deseja remover ({selected.length} selecionado(s))
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected(CLEANUP_OPTIONS.map((o) => o.id))}
              className="px-3 py-1 rounded-lg border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold cursor-pointer hover:bg-[#F9C80E]"
            >
              Selecionar Tudo
            </button>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="px-3 py-1 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold cursor-pointer"
            >
              Limpar Seleção
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {CLEANUP_OPTIONS.map((opt) => {
            const checked = selected.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${
                  checked
                    ? 'border-red-600 bg-red-50/70'
                    : 'border-[#111315]/20 bg-[#FAF8F2] hover:border-[#111315]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(opt.id)}
                  className="mt-1 w-4 h-4 accent-red-600 shrink-0"
                />
                <div>
                  <p className="text-sm font-extrabold text-[#111315]">{opt.label}</p>
                  <p className="text-xs text-[#111315]/70 mt-0.5">{opt.desc}</p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-[#FAF8F2] border-2 border-[#111315] flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-extrabold uppercase tracking-wider mb-1 text-red-700">
              Confirmação de Segurança — Digite <span className="underline">LIMPAR</span> abaixo
            </label>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="LIMPAR"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-extrabold uppercase tracking-widest"
            />
          </div>

          <button
            type="submit"
            disabled={running || selected.length === 0 || confirmText.trim().toUpperCase() !== 'LIMPAR'}
            className="comic-btn px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display text-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-5 h-5" />
            {running ? 'REMOVENDO...' : 'REMOVER DADOS SELECIONADOS'}
          </button>
        </div>
      </form>

      {lastSummary && (
        <div className="p-4 rounded-xl bg-[#0E7C3A]/10 border-2 border-[#0E7C3A] text-[#0E7C3A] text-xs font-bold space-y-1">
          <p className="font-extrabold flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4" /> Limpeza concluída! Registros removidos:
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {Object.entries(lastSummary).map(([k, v]) => (
              <span key={k} className="px-2 py-0.5 rounded bg-white border border-[#0E7C3A]/30">
                {k}: <strong>{v}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
