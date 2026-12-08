import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

export const ChangePasswordModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { notify } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('A confirmação da nova senha não coincide.');
      return;
    }

    setSaving(true);
    try {
      const res = await api<{ ok: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword }),
      });
      notify(res.message || 'Senha alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar senha.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111315]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md comic-card bg-[#FAF8F2] p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full border-2 border-[#111315] bg-white hover:bg-[#F9C80E] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#111315] text-[#F9C80E] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#0E7C3A]">
              Segurança da Conta
            </span>
            <h3 className="font-display text-2xl leading-none">ALTERAR SENHA</h3>
          </div>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-50 border-2 border-red-600 text-red-700 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-extrabold uppercase mb-1">Senha Atual</label>
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Digite sua senha atual"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase mb-1">Nova Senha</label>
            <input
              required
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase mb-1">Confirmar Nova Senha</label>
            <input
              required
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Repita a nova senha"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full comic-btn py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'SALVANDO...' : 'ATUALIZAR SENHA'}
          </button>
        </form>
      </div>
    </div>
  );
};
