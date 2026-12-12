import React, { useState } from 'react';
import { Upload, Link as LinkIcon, Images, X, Check, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

interface GalleryImageItem {
  url: string;
  label: string;
  source?: 'page' | 'upload' | 'asset';
}

interface ImageUploaderFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  enableGallery?: boolean;
}

export const ImageUploaderField: React.FC<ImageUploaderFieldProps> = ({
  label,
  value,
  onChange,
  enableGallery = false,
}) => {
  const { notify } = useApp();
  const [uploading, setUploading] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState<GalleryImageItem[]>([]);
  const [search, setSearch] = useState('');

  const loadGallery = async () => {
    setLoadingGallery(true);
    try {
      const res = await api<{ images: GalleryImageItem[] }>('/api/admin/uploads');
      setGalleryImages(res.images || []);
    } catch (err: any) {
      notify(err.message || 'Erro ao carregar imagens existentes.', 'error');
    } finally {
      setLoadingGallery(false);
    }
  };

  const toggleGallery = () => {
    const next = !galleryOpen;
    setGalleryOpen(next);
    if (next) {
      loadGallery();
    }
  };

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
      if (galleryOpen) {
        loadGallery();
      }
      notify('Imagem enviada com sucesso!');
    } catch (err: any) {
      notify(err.message || 'Erro ao enviar imagem.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const filteredImages = galleryImages.filter((img) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return img.label.toLowerCase().includes(q) || img.url.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-2">
      <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
        {label}
      </label>
      <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
        {enableGallery && value && (
          <img
            src={value}
            alt="Prévia"
            className="w-9 h-9 rounded-lg object-cover border-2 border-[#111315] bg-white shrink-0"
          />
        )}
        <div className="relative flex-1 min-w-[160px]">
          <LinkIcon className="w-3.5 h-3.5 text-[#111315]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/generated/... ou https://..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
          />
        </div>
        {enableGallery && (
          <button
            type="button"
            onClick={toggleGallery}
            className={`px-3 py-2 rounded-xl border-2 border-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
              galleryOpen
                ? 'bg-[#111315] text-[#F9C80E]'
                : 'bg-white text-[#111315] hover:bg-[#FAF8F2]'
            }`}
            title="Reutilizar uma imagem já enviada"
          >
            <Images className="w-3.5 h-3.5" />
            <span>Existentes</span>
          </button>
        )}
        <label className="comic-btn px-3 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? '...' : 'Upload'}</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
      </div>

      {enableGallery && galleryOpen && (
        <div className="p-3 rounded-xl border-2 border-[#111315] bg-white shadow-[3px_3px_0px_#111315] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#111315]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar imagens existentes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#111315]/30 bg-[#FAF8F2] text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              className="p-1.5 rounded-lg border border-[#111315]/25 hover:bg-[#FAF8F2] cursor-pointer"
              title="Fechar galeria"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {loadingGallery ? (
            <p className="text-xs font-bold text-[#111315]/60 py-4 text-center">
              Carregando imagens disponíveis...
            </p>
          ) : filteredImages.length === 0 ? (
            <p className="text-xs font-bold text-[#111315]/60 py-4 text-center">
              Nenhuma imagem encontrada. Faça upload de uma nova acima.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredImages.map((img) => {
                const isSelected = img.url === value;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      onChange(img.url);
                      setGalleryOpen(false);
                    }}
                    className={`group relative rounded-xl border-2 overflow-hidden text-left cursor-pointer transition ${
                      isSelected
                        ? 'border-[#0E7C3A] ring-2 ring-[#0E7C3A]/40 bg-[#0E7C3A]/5'
                        : 'border-[#111315]/20 hover:border-[#111315] bg-[#FAF8F2]'
                    }`}
                    title={img.label}
                  >
                    <div className="aspect-video w-full bg-[#111315]/5 overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                        loading="lazy"
                      />
                    </div>
                    <div className="px-1.5 py-1">
                      <p className="text-[10px] font-bold truncate text-[#111315]">
                        {img.label}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#0E7C3A] text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
