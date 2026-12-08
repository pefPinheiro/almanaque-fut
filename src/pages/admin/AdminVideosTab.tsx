import React, { useEffect, useState } from 'react';
import { Trash2, Edit3, Star, Save, PlaySquare } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { CategorySelectField } from '../../components/CategorySelectField';

function previewYtId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m?.[1]) return m[1];
  }
  return null;
}

export const AdminVideosTab: React.FC = () => {
  const { notify } = useApp();
  const [videos, setVideos] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [category, setCategory] = useState('História');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);

  const load = async () => {
    const res = await api('/api/admin/videos');
    setVideos(res.videos || []);
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setYoutubeUrl('');
    setCategory('História');
    setDescription('');
    setFeatured(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { title, youtubeUrl, category, description, featured };
      if (editingId) {
        await api(`/api/admin/videos/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Vídeo atualizado!');
      } else {
        await api('/api/admin/videos', { method: 'POST', body: JSON.stringify(payload) });
        notify('Vídeo publicado na galeria com embed & thumbnail automáticos!');
      }
      reset();
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remover este vídeo?')) return;
    await api(`/api/admin/videos/${id}`, { method: 'DELETE' });
    notify('Vídeo removido.', 'info');
    await load();
  };

  const parsedPreviewId = previewYtId(youtubeUrl);

  return (
    <div className="space-y-6">
      <div className="comic-card p-5 bg-white">
        <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
          <PlaySquare className="w-6 h-6 text-red-600" />
          {editingId ? 'EDITAR VÍDEO DO YOUTUBE' : 'CADASTRAR VÍDEO DO YOUTUBE'}
        </h2>
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-3">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">
                Link do YouTube (watch, youtu.be, shorts ou embed)
              </label>
              <input
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold uppercase mb-1">Título do Vídeo</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: A Verdadeira História do Brasileirão 1995"
                  className="w-full px-3.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
                />
              </div>
              <CategorySelectField
                label="Categoria"
                value={category}
                onChange={setCategory}
                defaultCategories={['História', 'Curiosidades', 'Análise da Rodada', 'Especial Álbuns']}
                extraCategories={videos.map((v) => v.category)}
                storageKey="af_custom_video_categories"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Descrição</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#0E7C3A]"
                />
                Exibir em Destaque no Hero Banner da Home
              </label>

              <div className="flex gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={reset}
                    className="px-4 py-2 rounded-xl border-2 border-[#111315] text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="comic-btn px-6 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#F9C80E]" />
                  {editingId ? 'ATUALIZAR VÍDEO' : 'PUBLICAR VÍDEO'}
                </button>
              </div>
            </div>
          </form>

          {/* Auto Thumbnail Preview */}
          <div className="lg:col-span-4 bg-[#FAF8F2] p-3.5 rounded-xl border-2 border-[#111315]/20">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-2">
              Captura Automática de Thumbnail
            </p>
            {parsedPreviewId ? (
              <img
                src={`https://img.youtube.com/vi/${parsedPreviewId}/hqdefault.jpg`}
                alt="Preview"
                className="w-full aspect-video object-cover rounded-lg border-2 border-[#111315]"
              />
            ) : (
              <div className="w-full aspect-video rounded-lg border-2 border-dashed border-[#111315]/25 flex items-center justify-center text-xs font-bold text-[#111315]/45 text-center p-4">
                Cole o link do YouTube ao lado para gerar o embed e a thumbnail automaticamente
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Videos List */}
      <div className="comic-card p-5 bg-white">
        <h2 className="font-display text-2xl mb-4">VÍDEOS PUBLICADOS ({videos.length})</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((v) => (
            <div key={v.id} className="p-3 rounded-xl border-2 border-[#111315]/20 bg-[#FAF8F2] flex flex-col justify-between">
              <div>
                <div className="relative aspect-video rounded-lg overflow-hidden border border-[#111315] mb-2.5">
                  <img src={v.thumbnailUrl} alt={v.title} className="w-full h-full object-cover" />
                  {v.featured && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold flex items-center gap-1">
                      <Star className="w-3 h-3 fill-[#111315]" /> DESTAQUE HOME
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-extrabold uppercase text-[#0E7C3A]">{v.category}</span>
                <p className="font-bold text-sm line-clamp-2 mt-0.5">{v.title}</p>
              </div>
              <div className="flex gap-2 mt-3 pt-2 border-t border-[#111315]/10">
                <button
                  onClick={() => {
                    setEditingId(v.id);
                    setTitle(v.title);
                    setYoutubeUrl(v.youtubeUrl);
                    setCategory(v.category);
                    setDescription(v.description);
                    setFeatured(v.featured);
                  }}
                  className="flex-1 py-1.5 rounded-lg border border-[#111315] bg-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Editar
                </button>
                <button
                  onClick={() => handleDelete(v.id)}
                  className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 bg-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
