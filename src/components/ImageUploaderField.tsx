import React, { useState } from 'react';
import { Upload, Link as LinkIcon } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

interface ImageUploaderFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
}

export const ImageUploaderField: React.FC<ImageUploaderFieldProps> = ({
  label,
  value,
  onChange,
}) => {
  const { notify } = useApp();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      onChange(res.url);
      notify('Imagem enviada com sucesso!');
    } catch (err: any) {
      notify(err.message || 'Erro ao enviar imagem.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="w-3.5 h-3.5 text-[#111315]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/generated/... ou https://..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
          />
        </div>
        <label className="comic-btn px-3 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? '...' : 'Upload'}</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
      </div>
    </div>
  );
};
