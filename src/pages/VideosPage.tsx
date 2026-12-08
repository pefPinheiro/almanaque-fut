import React, { useEffect, useState } from 'react';
import { Play, PlaySquare, Search, X, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { VideoItem } from '../types';

export const VideosPage: React.FC = () => {
  const { config } = useApp();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [playing, setPlaying] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== 'Todos') params.set('category', selectedCategory);
    if (query.trim()) params.set('q', query.trim());

    api(`/api/videos?${params.toString()}`)
      .then((res) => {
        setVideos(res.videos || []);
        setCategories(['Todos', ...(res.categories || [])]);
      })
      .finally(() => setLoading(false));
  }, [selectedCategory, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-red-600">
            <PlaySquare className="w-4 h-4" /> Canal Oficial no YouTube
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.videos?.title || 'VÍDEOS DO CANAL'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.videos?.subtitle}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#111315]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar vídeo ou tema..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0E7C3A]"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl border-2 border-[#111315] text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#111315] text-[#F9C80E] shadow-[3px_3px_0px_#0E7C3A]'
                : 'bg-white hover:bg-[#FAF8F2]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Videos Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-white animate-pulse" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="comic-card p-10 text-center text-sm text-[#111315]/60">
          Nenhum vídeo encontrado para este filtro.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((v) => (
            <button
              key={v.id}
              onClick={() => setPlaying(v)}
              className="comic-card overflow-hidden text-left group hover:-translate-y-1 transition cursor-pointer flex flex-col bg-white"
            >
              <div className="relative aspect-video bg-[#111315] overflow-hidden">
                <img
                  src={v.thumbnailUrl}
                  alt={v.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 flex items-center justify-center transition">
                  <div className="w-14 h-14 rounded-full bg-[#F9C80E] border-2 border-[#111315] shadow-xl flex items-center justify-center group-hover:scale-110 transition">
                    <Play className="w-6 h-6 text-[#111315] fill-[#111315] ml-0.5" />
                  </div>
                </div>
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#111315]/90 text-[#F9C80E] text-[10px] font-extrabold uppercase tracking-wider">
                    {v.category}
                  </span>
                  {v.featured && (
                    <span className="px-2 py-0.5 rounded-md bg-[#0E7C3A] text-white text-[10px] font-extrabold uppercase flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Destaque
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-base leading-snug group-hover:text-[#0E7C3A] transition">
                    {v.title}
                  </h3>
                  <p className="text-xs text-[#111315]/65 mt-1.5 line-clamp-2 leading-relaxed">
                    {v.description}
                  </p>
                </div>
                <p className="text-[11px] font-bold text-[#111315]/45 mt-3">
                  Publicado em {new Date(v.publishedAt).toLocaleDateString('pt-BR')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Embedded Player Modal */}
      {playing && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPlaying(null)}
        >
          <div
            className="w-full max-w-4xl comic-card bg-[#111315] text-white overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15">
              <div className="min-w-0 pr-4">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#F9C80E]">
                  {playing.category}
                </span>
                <h3 className="font-bold text-sm sm:text-base truncate">{playing.title}</h3>
              </div>
              <button
                onClick={() => setPlaying(null)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                src={`${playing.embedUrl}?autoplay=1`}
                title={playing.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
            {playing.description && (
              <div className="p-4 text-xs sm:text-sm text-white/80 bg-[#181C20]">
                {playing.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
