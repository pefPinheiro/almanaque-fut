import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Save,
  Layers,
  Puzzle,
  Image as ImageIcon,
  RotateCw,
  LayoutGrid,
  Move,
  CheckCircle2,
  Copy,
  X,
  ChevronLeft,
  ChevronRight,
  List,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { StickerCard } from '../../components/StickerCard';
import { ImageUploaderField } from '../../components/ImageUploaderField';
import { CategorySelectField } from '../../components/CategorySelectField';
import { sliceCompositeImage } from '../../lib/sliceCompositeImage';
import {
  RARITY_META,
  STICKER_CATEGORIES,
  type AlbumSlotConfig,
  type CompositeType,
  type Rarity,
  type Sticker,
  type StickerOrientation,
} from '../../types';

const PORTRAIT_W = 16.5;
const LANDSCAPE_W = 22;

export const AdminAlbunsTab: React.FC = () => {
  const { notify } = useApp();
  const [albums, setAlbums] = useState<any[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [selectedPageId, setSelectedPageId] = useState('');

  // Album Form
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [albName, setAlbName] = useState('');
  const [albDesc, setAlbDesc] = useState('');
  const [albCover, setAlbCover] = useState('/assets/generated/sticker-maracana.jpg');
  const [albReward, setAlbReward] = useState(600);
  const [albActive, setAlbActive] = useState(true);

  // Page Meta & Freeform Slot Editor State
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pgNumber, setPgNumber] = useState(1);
  const [pgTitle, setPgTitle] = useState('');
  const [pgSubtitle, setPgSubtitle] = useState('');
  const [pgBgImage, setPgBgImage] = useState('/assets/generated/hero-banner.jpg');
  const [pgBgColor, setPgBgColor] = useState('#FAF6EB');
  const [pgBgOpacity, setPgBgOpacity] = useState(22);
  const [pgTheme, setPgTheme] = useState('EDITORIAL');
  const [pgReward, setPgReward] = useState(100);

  // Active page's live editable slots
  const [draftSlots, setDraftSlots] = useState<AlbumSlotConfig[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [savingLayout, setSavingLayout] = useState(false);
  const [showAllPagesList, setShowAllPagesList] = useState(false);
  const [stickerListPage, setStickerListPage] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ slotId: string; group?: string | null; startX: number; startY: number; origPositions: Record<string, { x: number; y: number }> } | null>(null);

  // Sticker Manager Mode
  const [creatorMode, setCreatorMode] = useState<'SINGLE' | 'COMPOSITE'>('SINGLE');
  const [editingStickerId, setEditingStickerId] = useState<string | null>(null);
  const [stAlbumId, setStAlbumId] = useState('');
  const [stPageId, setStPageId] = useState('');
  const [stNumber, setStNumber] = useState(1);
  const [stName, setStName] = useState('');
  const [stCategory, setStCategory] = useState('Jogador');
  const [stDescription, setStDescription] = useState('');
  const [stImage, setStImage] = useState('/assets/generated/sticker-joia-2027.jpg');
  const [stCuriosity, setStCuriosity] = useState('');
  const [stRarity, setStRarity] = useState<Rarity>('RARE');
  const [stOrientation, setStOrientation] = useState<StickerOrientation>('PORTRAIT');
  const [stUseCrop, setStUseCrop] = useState(false);

  // Composite Generator
  const [compAlbumId, setCompAlbumId] = useState('');
  const [compPageId, setCompPageId] = useState('');
  const [compLocationKey, setCompLocationKey] = useState('__new__');
  const [compType, setCompType] = useState<CompositeType>('DUO_HORIZONTAL');
  const [compStartNum, setCompStartNum] = useState(13);
  const [compBaseName, setCompBaseName] = useState('');
  const [compCategory, setCompCategory] = useState('Estádio');
  const [compCuriosity, setCompCuriosity] = useState('');
  const [compRarity, setCompRarity] = useState<Rarity>('EPIC_GOLD');
  const [compImage, setCompImage] = useState('/assets/generated/hero-banner.jpg');
  const [compSlicing, setCompSlicing] = useState(false);

  const load = async () => {
    const res = await api('/api/admin/albums');
    const list = res.albums || [];
    setAlbums(list);
    if (!selectedAlbumId && list.length > 0) {
      setSelectedAlbumId(list[0].id);
      setStAlbumId(list[0].id);
      setCompAlbumId(list[0].id);
      if (list[0].pages?.[0]) {
        setSelectedPageId(list[0].pages[0].id);
        setStPageId(list[0].pages[0].id);
        setCompPageId(list[0].pages[0].id);
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedAlbum = albums.find((a) => a.id === selectedAlbumId);
  const pages = selectedAlbum?.pages || [];
  const selectedPage = pages.find((p: any) => p.id === selectedPageId) || pages[0];

  // Sync draftSlots whenever selectedPage changes
  useEffect(() => {
    if (selectedPage) {
      setSelectedPageId(selectedPage.id);
      setDraftSlots(Array.isArray(selectedPage.slots) ? selectedPage.slots : []);
      setSelectedSlotId(null);
    } else {
      setDraftSlots([]);
    }
  }, [selectedPage?.id, selectedPage?.slotsJson]);

  useEffect(() => {
    if (selectedAlbum) {
      setStAlbumId(selectedAlbum.id);
      const maxNum = selectedAlbum.stickers?.length
        ? Math.max(...selectedAlbum.stickers.map((s: any) => s.number))
        : 0;
      if (!editingStickerId) {
        setStNumber(maxNum + 1);
        setCompStartNum(maxNum + 1);
      }
      if (!editingPageId) setPgNumber((pages.length || 0) + 1);
    }
  }, [selectedAlbumId, albums.length]);

  const stickerByNumber = useMemo(() => {
    const map = new Map<number, Sticker>();
    for (const s of selectedAlbum?.stickers || []) map.set(s.number, s);
    return map;
  }, [selectedAlbum]);

  // Helper: check which page/slot a given (stAlbumId, stNumber) maps to (Point 4!)
  const targetAlbumForSticker = albums.find((a) => a.id === stAlbumId) || selectedAlbum;
  const matchedSlotInfo = useMemo(() => {
    if (!targetAlbumForSticker) return null;
    for (const p of targetAlbumForSticker.pages || []) {
      const found = (p.slots || []).find((sl: AlbumSlotConfig) => Number(sl.stickerNumber) === Number(stNumber));
      if (found) return { pageNumber: p.pageNumber, pageTitle: p.title, slot: found };
    }
    return null;
  }, [targetAlbumForSticker, stNumber]);

  const nextAvailableSlotNumber = () => {
    const allNums = [
      ...draftSlots.map((s) => Number(s.stickerNumber)),
      ...(selectedAlbum?.pages || []).flatMap((p: any) => (p.slots || []).map((s: any) => Number(s.stickerNumber))),
      ...(selectedAlbum?.stickers || []).map((s: any) => Number(s.number)),
    ];
    return (allNums.length ? Math.max(...allNums) : 0) + 1;
  };

  // Calculate starting number for the active page based on earlier pages
  const pageSlotOffset = useMemo(() => {
    if (!selectedAlbum || !selectedPage) return 0;
    let count = 0;
    for (const p of selectedAlbum.pages || []) {
      if (p.pageNumber < selectedPage.pageNumber) {
        count += (p.slots || []).length;
      }
    }
    return count;
  }, [selectedAlbum, selectedPage]);

  const renumberSlotsSequentially = (list: AlbumSlotConfig[]): AlbumSlotConfig[] => {
    return list.map((sl, idx) => ({
      ...sl,
      stickerNumber: pageSlotOffset + idx + 1,
    }));
  };

  // =====================================
  // FREEFORM CANVAS DRAG & SLOT CONTROLS
  // =====================================
  const addSingleSlot = (orientation: StickerOrientation) => {
    const id = `slot-${Date.now().toString(36)}-${draftSlots.length + 1}`;
    const offset = (draftSlots.length % 5) * 15;
    const newSlot: AlbumSlotConfig = {
      id,
      stickerNumber: pageSlotOffset + draftSlots.length + 1,
      x: Math.min(84, 18 + offset),
      y: draftSlots.length >= 4 ? 72 : 34,
      orientation,
      angle: 0,
      compositeLayout: 'SINGLE',
      compositeGroup: null,
      compositeIndex: null,
    };
    setDraftSlots((prev) => renumberSlotsSequentially([...prev, newSlot]));
    setSelectedSlotId(id);
  };

  const addCompositeGroupSlots = (layout: CompositeType) => {
    const startNum = pageSlotOffset + draftSlots.length + 1;
    const groupCode = `quadro-${Date.now().toString(36)}`;
    const count = layout === 'QUAD_2X2' ? 4 : 2;
    const orientation: StickerOrientation = layout === 'QUAD_2X2' ? 'LANDSCAPE' : 'PORTRAIT';
    const coords =
      layout === 'QUAD_2X2'
        ? [
            { x: 39, y: 34 },
            { x: 61, y: 34 },
            { x: 39, y: 66 },
            { x: 61, y: 66 },
          ]
        : layout === 'DUO_VERTICAL'
          ? [
              { x: 50, y: 31 },
              { x: 50, y: 69 },
            ]
          : [
              { x: 41.5, y: 50 },
              { x: 58.5, y: 50 },
            ];

    const created: AlbumSlotConfig[] = Array.from({ length: count }, (_, idx) => ({
      id: `${groupCode}-${idx + 1}`,
      stickerNumber: startNum + idx,
      x: coords[idx].x,
      y: coords[idx].y,
      orientation,
      angle: 0,
      compositeGroup: groupCode,
      compositeLayout: layout,
      compositeIndex: idx + 1,
    }));

    setDraftSlots((prev) => renumberSlotsSequentially([...prev, ...created]));
    setSelectedSlotId(created[0].id);
    notify(`Quadro composto (${count} cartas #${startNum}..#${startNum + count - 1}) adicionado em ordem! Salve a diagramação.`, 'info');
  };

  const autoArrangeGrid = () => {
    if (draftSlots.length === 0) return;
    const cols = draftSlots.length <= 4 ? draftSlots.length : Math.ceil(draftSlots.length / 2);
    const rows = Math.ceil(draftSlots.length / cols);
    setDraftSlots((prev) =>
      prev.map((sl, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = Math.round(((col + 0.5) / cols) * 86 + 7);
        const y = rows === 1 ? 50 : Math.round(((row + 0.5) / rows) * 76 + 12);
        return { ...sl, x, y, angle: 0 };
      })
    );
  };

  const handlePointerDownSlot = (e: React.PointerEvent, slot: AlbumSlotConfig) => {
    e.stopPropagation();
    setSelectedSlotId(slot.id);
    if (!canvasRef.current) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const origPositions: Record<string, { x: number; y: number }> = {};
    if (slot.compositeGroup) {
      for (const s of draftSlots) {
        if (s.compositeGroup === slot.compositeGroup) origPositions[s.id] = { x: s.x, y: s.y };
      }
    } else {
      origPositions[slot.id] = { x: slot.x, y: slot.y };
    }

    dragRef.current = {
      slotId: slot.id,
      group: slot.compositeGroup,
      startX: e.clientX,
      startY: e.clientY,
      origPositions,
    };
  };

  const handlePointerMoveCanvas = (e: React.PointerEvent) => {
    if (!dragRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
    const orig = dragRef.current.origPositions;

    setDraftSlots((prev) =>
      prev.map((sl) => {
        if (!orig[sl.id]) return sl;
        const nx = Math.max(8, Math.min(92, Math.round(orig[sl.id].x + dxPct)));
        const ny = Math.max(12, Math.min(88, Math.round(orig[sl.id].y + dyPct)));
        return { ...sl, x: nx, y: ny };
      })
    );
  };

  const handlePointerUpCanvas = () => {
    dragRef.current = null;
  };

  const updateSelectedSlot = (patch: Partial<AlbumSlotConfig>, applyToGroup = false) => {
    if (!selectedSlotId) return;
    const target = draftSlots.find((s) => s.id === selectedSlotId);
    if (!target) return;

    setDraftSlots((prev) =>
      prev.map((sl) => {
        const match = applyToGroup && target.compositeGroup
          ? sl.compositeGroup === target.compositeGroup
          : sl.id === selectedSlotId;
        return match ? { ...sl, ...patch } : sl;
      })
    );
  };

  const deleteSelectedSlot = () => {
    if (!selectedSlotId) return;
    setDraftSlots((prev) => renumberSlotsSequentially(prev.filter((s) => s.id !== selectedSlotId)));
    setSelectedSlotId(null);
    notify('Espaço removido e numeração reajustada! Clique em "Salvar Diagramação" para confirmar.', 'info');
  };

  const deleteSelectedGroup = () => {
    const target = draftSlots.find((s) => s.id === selectedSlotId);
    if (!target?.compositeGroup) return;
    setDraftSlots((prev) =>
      renumberSlotsSequentially(prev.filter((s) => s.compositeGroup !== target.compositeGroup))
    );
    setSelectedSlotId(null);
    notify('Quadro composto removido e numeração reajustada! Clique em "Salvar Diagramação" para confirmar.', 'info');
  };

  const handleDuplicatePage = async (pageId: string) => {
    try {
      const res = await api(`/api/admin/album-pages/${pageId}/duplicate`, { method: 'POST' });
      notify(`Página duplicada! Nova Página ${res.page.pageNumber} criada com o mesmo padrão.`);
      await load();
      setSelectedPageId(res.page.id);
    } catch (err: any) {
      notify(err.message || 'Erro ao duplicar página.', 'error');
    }
  };

  const handleSavePageLayout = async () => {
    if (!selectedPage) return;
    setSavingLayout(true);
    try {
      await api(`/api/admin/album-pages/${selectedPage.id}`, {
        method: 'PUT',
        body: JSON.stringify({ slots: draftSlots }),
      });
      notify(`Diagramação da Página ${selectedPage.pageNumber} salva (${draftSlots.length} espaços)!`);
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSavingLayout(false);
    }
  };

  // =====================================
  // ALBUM, PAGE META & STICKER CRUD
  // =====================================
  const resetAlbumForm = () => {
    setEditingAlbumId(null);
    setAlbName('');
    setAlbDesc('');
    setAlbCover('/assets/generated/sticker-maracana.jpg');
    setAlbReward(600);
    setAlbActive(true);
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { name: albName, description: albDesc, coverUrl: albCover, completionReward: Number(albReward), active: albActive };
      if (editingAlbumId) {
        await api(`/api/admin/albums/${editingAlbumId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Álbum atualizado!');
      } else {
        const res = await api('/api/admin/albums', { method: 'POST', body: JSON.stringify(payload) });
        setSelectedAlbumId(res.album.id);
        notify('Novo álbum criado!');
      }
      resetAlbumForm();
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggleAlbum = async (alb: any) => {
    await api(`/api/admin/albums/${alb.id}`, { method: 'PUT', body: JSON.stringify({ active: !alb.active }) });
    await load();
  };

  const handleDeleteAlbum = async (id: string) => {
    if (!confirm('Excluir este álbum, páginas e figurinhas?')) return;
    await api(`/api/admin/albums/${id}`, { method: 'DELETE' });
    if (selectedAlbumId === id) setSelectedAlbumId('');
    await load();
  };

  const resetPageForm = () => {
    setEditingPageId(null);
    setPgNumber((pages.length || 0) + 1);
    setPgTitle('');
    setPgSubtitle('');
    setPgBgImage('/assets/generated/hero-banner.jpg');
    setPgBgColor('#FAF6EB');
    setPgBgOpacity(22);
    setPgTheme('EDITORIAL');
    setPgReward(100);
  };

  const handleSavePageMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlbumId) return;
    try {
      const payload = {
        albumId: selectedAlbumId,
        pageNumber: Number(pgNumber),
        title: pgTitle,
        subtitle: pgSubtitle,
        bgImageUrl: pgBgImage,
        bgColor: pgBgColor,
        bgOpacity: Number(pgBgOpacity),
        themeStyle: pgTheme,
        completionReward: Math.max(0, Number(pgReward)),
      };
      if (editingPageId) {
        await api(`/api/admin/album-pages/${editingPageId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Página atualizada!');
      } else {
        const res = await api('/api/admin/album-pages', { method: 'POST', body: JSON.stringify(payload) });
        setSelectedPageId(res.page.id);
        notify(`Página ${res.page.pageNumber} criada!`);
      }
      resetPageForm();
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeletePage = async (id: string) => {
    if (!confirm('Excluir esta página do álbum?')) return;
    await api(`/api/admin/album-pages/${id}`, { method: 'DELETE' });
    await load();
  };

  const resetStickerForm = () => {
    setEditingStickerId(null);
    setStName('');
    setStCategory('Jogador');
    setStDescription('');
    setStImage('/assets/generated/sticker-joia-2027.jpg');
    setStCuriosity('');
    setStRarity('RARE');
    setStOrientation('PORTRAIT');
    setStUseCrop(false);
  };

  const handleSaveSticker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stAlbumId) return;
    try {
      const isCompositeSlot = Boolean(
        matchedSlotInfo?.slot.compositeLayout && matchedSlotInfo.slot.compositeLayout !== 'SINGLE'
      );
      const payload = {
        albumId: stAlbumId,
        number: Number(stNumber),
        name: stName,
        category: stCategory,
        description: stDescription,
        imageUrl: stImage,
        curiosity: stCuriosity,
        rarity: stRarity,
        orientation: matchedSlotInfo?.slot.orientation || stOrientation,
        compositeType: matchedSlotInfo?.slot.compositeLayout || 'SINGLE',
        compositeGroup: matchedSlotInfo?.slot.compositeGroup || null,
        compositeIndex: matchedSlotInfo?.slot.compositeIndex || null,
        compositeUseCrop: isCompositeSlot ? stUseCrop : false,
      };
      if (editingStickerId) {
        await api(`/api/admin/stickers/${editingStickerId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Figurinha atualizada e sincronizada no álbum!');
      } else {
        const res = await api('/api/admin/stickers', { method: 'POST', body: JSON.stringify(payload) });
        notify(
          res.matchedSlot
            ? `Figurinha #${stNumber} criada e encaixada automaticamente na Página ${res.pageNumber}!`
            : `Figurinha #${stNumber} criada no álbum!`
        );
      }
      resetStickerForm();
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const compTargetAlbum = useMemo(
    () => albums.find((a) => a.id === (compAlbumId || selectedAlbumId)) || selectedAlbum,
    [albums, compAlbumId, selectedAlbumId, selectedAlbum]
  );

  const compPages = compTargetAlbum?.pages || [];

  const compExistingGroups = useMemo(() => {
    if (!compTargetAlbum) return [];
    const groups: Array<{
      key: string;
      pageId: string;
      pageNumber: number;
      pageTitle: string;
      groupId: string;
      layout: CompositeType;
      numbers: number[];
      occupiedCount: number;
    }> = [];
    const stickersByNum = new Map<number, any>(
      (compTargetAlbum.stickers || []).map((s: any) => [Number(s.number), s])
    );

    for (const p of compTargetAlbum.pages || []) {
      const byGroup = new Map<string, AlbumSlotConfig[]>();
      for (const sl of (p.slots || []) as AlbumSlotConfig[]) {
        if (sl.compositeGroup && sl.compositeLayout && sl.compositeLayout !== 'SINGLE') {
          const arr = byGroup.get(sl.compositeGroup) || [];
          arr.push(sl);
          byGroup.set(sl.compositeGroup, arr);
        }
      }
      for (const [groupId, slots] of byGroup.entries()) {
        const sorted = [...slots].sort(
          (a, b) => (a.compositeIndex || a.stickerNumber) - (b.compositeIndex || b.stickerNumber)
        );
        const numbers = sorted.map((s) => Number(s.stickerNumber));
        const occupiedCount = numbers.filter((n) => stickersByNum.has(n)).length;
        groups.push({
          key: `group:${p.id}:${groupId}`,
          pageId: p.id,
          pageNumber: p.pageNumber,
          pageTitle: p.title,
          groupId,
          layout: (sorted[0]?.compositeLayout || 'DUO_HORIZONTAL') as CompositeType,
          numbers,
          occupiedCount,
        });
      }
    }
    return groups.sort((a, b) => a.pageNumber - b.pageNumber || (a.numbers[0] || 0) - (b.numbers[0] || 0));
  }, [compTargetAlbum]);

  const existingStickerCategories = useMemo(() => {
    const cats: string[] = [];
    for (const alb of albums) {
      for (const st of alb.stickers || []) {
        if (st.category) cats.push(st.category);
      }
    }
    return cats;
  }, [albums]);

  const selectedCompGroup = compExistingGroups.find((g) => g.key === compLocationKey) || null;

  const handleCreateComposite = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAlbId = compAlbumId || selectedAlbumId;
    if (!targetAlbId) return;
    setCompSlicing(true);
    try {
      const effectiveLayout = selectedCompGroup ? selectedCompGroup.layout : compType;
      const effectivePageId = selectedCompGroup
        ? selectedCompGroup.pageId
        : compPageId || compPages[0]?.id || null;

      // Split the single uploaded image into 2 or 4 separate image files automatically
      const partImageUrls = await sliceCompositeImage(compImage, effectiveLayout);

      const res = await api('/api/admin/stickers/composite', {
        method: 'POST',
        body: JSON.stringify({
          albumId: targetAlbId,
          pageId: effectivePageId,
          startNumber: selectedCompGroup ? selectedCompGroup.numbers[0] : Number(compStartNum),
          slotNumbers: selectedCompGroup ? selectedCompGroup.numbers : undefined,
          compositeGroup: selectedCompGroup ? selectedCompGroup.groupId : undefined,
          baseName: compBaseName,
          category: compCategory,
          curiosity: compCuriosity,
          rarity: compRarity,
          compositeType: effectiveLayout,
          imageUrl: compImage,
          partImageUrls: partImageUrls || undefined,
        }),
      });
      notify(
        res.slicedImages
          ? `Imagem fatiada pelo sistema e ${res.stickers.length} figurinhas salvas no álbum!`
          : `Quadro composto criado (${res.stickers.length} figurinhas) e posicionado na página!`
      );
      setCompBaseName('');
      setCompCuriosity('');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setCompSlicing(false);
    }
  };

  const handleDeleteSticker = async (id: string) => {
    if (!confirm('Excluir esta figurinha?')) return;
    await api(`/api/admin/stickers/${id}`, { method: 'DELETE' });
    await load();
  };

  const selectedSlot = draftSlots.find((s) => s.id === selectedSlotId) || null;
  const liveStickerPreview: Sticker = {
    id: 'preview',
    albumId: stAlbumId,
    number: Number(stNumber) || 1,
    name: stName || 'Nome da Figurinha',
    category: stCategory || 'Jogador',
    description: stDescription,
    imageUrl: stImage || '/assets/generated/sticker-joia-2027.jpg',
    curiosity: stCuriosity,
    rarity: stRarity,
    orientation: matchedSlotInfo?.slot.orientation || stOrientation,
    compositeType: matchedSlotInfo?.slot.compositeLayout || 'SINGLE',
    compositeIndex: matchedSlotInfo?.slot.compositeIndex || null,
    compositeUseCrop: Boolean(
      matchedSlotInfo?.slot.compositeLayout &&
        matchedSlotInfo.slot.compositeLayout !== 'SINGLE' &&
        stUseCrop
    ),
  };

  const targetAlbumSlots = useMemo(() => {
    if (!targetAlbumForSticker) return [];
    const list: Array<{ pageId: string; pageNumber: number; pageTitle: string; slot: AlbumSlotConfig }> = [];
    for (const p of targetAlbumForSticker.pages || []) {
      for (const sl of p.slots || []) {
        list.push({ pageId: p.id, pageNumber: p.pageNumber, pageTitle: p.title, slot: sl });
      }
    }
    return list.sort((a, b) => a.slot.stickerNumber - b.slot.stickerNumber);
  }, [targetAlbumForSticker]);

  const targetPagesForSticker = targetAlbumForSticker?.pages || [];
  const effectiveStPage =
    targetPagesForSticker.find((p: any) => p.id === stPageId) || targetPagesForSticker[0] || null;
  const pageSlotsForSticker = useMemo(() => {
    if (!effectiveStPage) return [];
    return [...((effectiveStPage.slots || []) as AlbumSlotConfig[])].sort(
      (a, b) => a.stickerNumber - b.stickerNumber
    );
  }, [effectiveStPage]);

  return (
    <div className="space-y-6">
      {/* 1. Albums CRUD */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 comic-card p-5 bg-white">
          <h2 className="font-display text-2xl mb-3">
            {editingAlbumId ? 'EDITAR ÁLBUM' : 'CRIAR NOVO ÁLBUM'}
          </h2>
          <form onSubmit={handleSaveAlbum} className="space-y-3">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Nome do Álbum</label>
              <input
                required
                value={albName}
                onChange={(e) => setAlbName(e.target.value)}
                placeholder="Ex: Copa do Mundo Histórica"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Descrição</label>
              <textarea
                rows={2}
                value={albDesc}
                onChange={(e) => setAlbDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
              />
            </div>
            <ImageUploaderField label="Capa do Álbum" value={albCover} onChange={setAlbCover} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Prêmio 100% (FUT)</label>
                <input
                  type="number"
                  value={albReward}
                  onChange={(e) => setAlbReward(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer font-bold text-xs">
                <input type="checkbox" checked={albActive} onChange={(e) => setAlbActive(e.target.checked)} className="w-4 h-4 accent-[#0E7C3A]" />
                Álbum Ativo
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 comic-btn py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base flex items-center justify-center gap-1.5 cursor-pointer">
                <Save className="w-4 h-4 text-[#F9C80E]" />
                {editingAlbumId ? 'SALVAR ÁLBUM' : 'CRIAR ÁLBUM'}
              </button>
              {editingAlbumId && (
                <button type="button" onClick={resetAlbumForm} className="px-3 py-2 rounded-xl border-2 border-[#111315] text-xs font-bold cursor-pointer">
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 comic-card p-5 bg-white">
          <h2 className="font-display text-2xl mb-3">ÁLBUNS DO PORTAL ({albums.length})</h2>
          <div className="space-y-2.5">
            {albums.map((alb) => (
              <div
                key={alb.id}
                onClick={() => setSelectedAlbumId(alb.id)}
                className={`p-3 rounded-xl border-2 flex items-center justify-between gap-3 cursor-pointer transition ${
                  selectedAlbumId === alb.id
                    ? 'border-[#111315] bg-[#F9C80E]/20 shadow-[3px_3px_0px_#111315]'
                    : 'border-[#111315]/15 bg-[#FAF8F2] hover:border-[#111315]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img src={alb.coverUrl} alt={alb.name} className="w-12 h-16 rounded-lg object-cover border border-[#111315] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm truncate">{alb.name}</p>
                    <p className="text-xs text-[#111315]/60">
                      {alb.pages?.length || 0} página(s) • {alb.stickers.length} figurinhas •{' '}
                      <strong className={alb.active ? 'text-[#0E7C3A]' : 'text-red-600'}>
                        {alb.active ? 'Ativo' : 'Oculto'}
                      </strong>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => handleToggleAlbum(alb)} className="p-2 rounded-lg border border-[#111315]/20 bg-white cursor-pointer">
                    {alb.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => {
                      setEditingAlbumId(alb.id);
                      setAlbName(alb.name);
                      setAlbDesc(alb.description);
                      setAlbCover(alb.coverUrl);
                      setAlbReward(alb.completionReward);
                      setAlbActive(alb.active);
                    }}
                    className="p-2 rounded-lg border border-[#111315]/20 bg-white cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDeleteAlbum(alb.id)} className="p-2 rounded-lg border border-red-300 bg-white text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. INTERACTIVE FREEFORM ALBUM PAGE DESIGNER (Uniform Size, Drag-and-Drop, Angle, Composites!) */}
      {selectedAlbum && (
        <div className="comic-card p-5 bg-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#111315]/10">
            <div>
              <span className="text-xs font-extrabold uppercase text-[#0077B6] flex items-center gap-1">
                <Layers className="w-4 h-4" /> Estúdio Livre de Diagramação (Tamanho Oficial Uniforme)
              </span>
              <h2 className="font-display text-2xl sm:text-3xl">{selectedAlbum.name} — PÁGINAS & POSIÇÕES</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedPage && (
                <button
                  type="button"
                  onClick={() => handleDuplicatePage(selectedPage.id)}
                  className="comic-btn px-3.5 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-4 h-4" /> Copiar Página Atual
                </button>
              )}
              <button
                onClick={handleSavePageLayout}
                disabled={savingLayout || !selectedPage}
                className="comic-btn px-5 py-2 rounded-xl bg-[#0E7C3A] text-white font-display text-base inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-[#F9C80E]" />
                {savingLayout ? 'SALVANDO...' : 'SALVAR DIAGRAMAÇÃO DA PÁGINA'}
              </button>
            </div>
          </div>

          {/* Compact Page Selector & Actions Bar */}
          {pages.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-3 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <button
                    type="button"
                    disabled={!selectedPage || pages.findIndex((p: any) => p.id === selectedPage.id) <= 0}
                    onClick={() => {
                      const idx = pages.findIndex((p: any) => p.id === selectedPage?.id);
                      if (idx > 0) setSelectedPageId(pages[idx - 1].id);
                    }}
                    className="p-2 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] disabled:opacity-35 cursor-pointer shrink-0 transition"
                    title="Página anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="relative flex items-center flex-1 min-w-0 max-w-lg">
                    {selectedPage && (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#111315]/40 shrink-0 absolute left-3 pointer-events-none"
                        style={{ backgroundColor: selectedPage.bgColor }}
                      />
                    )}
                    <select
                      value={selectedPage?.id || ''}
                      onChange={(e) => setSelectedPageId(e.target.value)}
                      aria-label="Selecionar página para diagramar"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs sm:text-sm font-extrabold text-[#111315] cursor-pointer truncate focus:outline-none focus:ring-2 focus:ring-[#0E7C3A]"
                    >
                      {pages.map((p: any) => (
                        <option key={p.id} value={p.id}>
                          Pág. {p.pageNumber}: {p.title} ({p.slots?.length || 0} espaços)
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedPage || pages.findIndex((p: any) => p.id === selectedPage.id) >= pages.length - 1}
                    onClick={() => {
                      const idx = pages.findIndex((p: any) => p.id === selectedPage?.id);
                      if (idx >= 0 && idx < pages.length - 1) setSelectedPageId(pages[idx + 1].id);
                    }}
                    className="p-2 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] disabled:opacity-35 cursor-pointer shrink-0 transition"
                    title="Próxima página"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <span className="text-xs font-extrabold text-[#111315]/70 px-1.5 shrink-0 tabular-nums">
                    {(pages.findIndex((p: any) => p.id === selectedPage?.id) + 1) || 1} / {pages.length}
                  </span>
                </div>

                {selectedPage && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPageId(selectedPage.id);
                        setPgNumber(selectedPage.pageNumber);
                        setPgTitle(selectedPage.title);
                        setPgSubtitle(selectedPage.subtitle);
                        setPgBgImage(selectedPage.bgImageUrl);
                        setPgBgColor(selectedPage.bgColor);
                        setPgBgOpacity(selectedPage.bgOpacity);
                        setPgTheme(selectedPage.themeStyle);
                        setPgReward(selectedPage.completionReward ?? 100);
                      }}
                      className="px-3 py-1.5 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                      title="Editar fundo e título da página"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar Fundo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicatePage(selectedPage.id)}
                      className="px-3 py-1.5 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                      title="Copiar / Duplicar página mantendo padrão"
                    >
                      <Copy className="w-3.5 h-3.5" /> Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePage(selectedPage.id)}
                      className="px-3 py-1.5 rounded-xl border-2 border-red-600/40 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                      title="Excluir esta página"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir
                    </button>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowAllPagesList((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                          showAllPagesList
                            ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                            : 'bg-white border-[#111315]/25 hover:border-[#111315]'
                        }`}
                        title="Expandir ou recolher lista rápida de páginas"
                      >
                        <List className="w-3.5 h-3.5" /> {showAllPagesList ? 'Ocultar Lista' : `Ver Todas (${pages.length})`}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {showAllPagesList && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-2.5 rounded-xl border-2 border-[#111315]/15 bg-[#FAF8F2]">
                  {pages.map((p: any) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedPageId(p.id);
                        setShowAllPagesList(false);
                      }}
                      className={`px-3 py-2 rounded-xl border-2 cursor-pointer flex items-center justify-between gap-2 transition ${
                        selectedPage?.id === p.id
                          ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                          : 'bg-white border-[#111315]/15 hover:border-[#111315]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-3 h-3 rounded-full border border-[#111315]/30 shrink-0" style={{ backgroundColor: p.bgColor }} />
                        <span className="text-xs font-extrabold truncate">
                          Pág. {p.pageNumber}: {p.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold opacity-70 shrink-0">
                        {p.slots?.length || 0} esp.
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Interactive Page Canvas Toolbar */}
          {selectedPage && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => addSingleSlot('PORTRAIT')}
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#111315] text-xs font-extrabold hover:bg-[#F9C80E] cursor-pointer"
                  >
                    + Carta Vertical
                  </button>
                  <button
                    type="button"
                    onClick={() => addSingleSlot('LANDSCAPE')}
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#111315] text-xs font-extrabold hover:bg-[#F9C80E] cursor-pointer"
                  >
                    + Carta Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => addCompositeGroupSlots('DUO_HORIZONTAL')}
                    className="px-3 py-1.5 rounded-lg bg-[#0E7C3A] text-white border-2 border-[#111315] text-xs font-extrabold cursor-pointer"
                  >
                    + Quadro 2 Partes (Lado)
                  </button>
                  <button
                    type="button"
                    onClick={() => addCompositeGroupSlots('DUO_VERTICAL')}
                    className="px-3 py-1.5 rounded-lg bg-[#0077B6] text-white border-2 border-[#111315] text-xs font-extrabold cursor-pointer"
                  >
                    + Quadro 2 Partes (Empilhado)
                  </button>
                  <button
                    type="button"
                    onClick={() => addCompositeGroupSlots('QUAD_2X2')}
                    className="px-3 py-1.5 rounded-lg bg-[#7B2CBF] text-[#F9C80E] border-2 border-[#111315] text-xs font-extrabold cursor-pointer"
                  >
                    + Pôster 4 Partes (2×2)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={autoArrangeGrid}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#111315]/30 text-xs font-bold inline-flex items-center gap-1 hover:border-[#111315] cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Alinhar Grade
                </button>
              </div>

              {/* LIVE DRAGGABLE CANVAS */}
              <div
                ref={canvasRef}
                onPointerMove={handlePointerMoveCanvas}
                onPointerUp={handlePointerUpCanvas}
                onClick={(e) => {
                  if (e.target === canvasRef.current) setSelectedSlotId(null);
                }}
                style={{ backgroundColor: selectedPage.bgColor || '#FAF6EB' }}
                className="relative w-full aspect-[16/9] min-h-[380px] rounded-2xl border-3 border-[#111315] overflow-hidden select-none shadow-inner"
              >
                {selectedPage.bgImageUrl && (
                  <img
                    src={selectedPage.bgImageUrl}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    style={{ opacity: Math.min(0.6, (selectedPage.bgOpacity ?? 22) / 100) }}
                  />
                )}
                {/* Subtle alignment guides */}
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-black/15 pointer-events-none" />
                <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-black/15 pointer-events-none" />

                <div className="absolute top-2.5 left-3 z-20 px-2.5 py-1 rounded-lg bg-[#111315]/85 text-[#F9C80E] text-[10px] font-extrabold flex items-center gap-1.5 pointer-events-none">
                  <Move className="w-3 h-3" /> Clique e arraste qualquer espaço • Clique para girar/agrupar
                </div>

                {draftSlots.map((sl) => {
                  const isSel = sl.id === selectedSlotId;
                  const linked = stickerByNumber.get(sl.stickerNumber);
                  const isLand = sl.orientation === 'LANDSCAPE';
                  const widthPct = isLand ? PORTRAIT_W * (4 / 3) : PORTRAIT_W;

                  return (
                    <div
                      key={sl.id}
                      onPointerDown={(e) => handlePointerDownSlot(e, sl)}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        left: `${sl.x}%`,
                        top: `${sl.y}%`,
                        width: `${widthPct}%`,
                        transform: `translate(-50%, -50%) rotate(${sl.angle || 0}deg)`,
                      }}
                      className={`absolute ${isLand ? 'aspect-[4/3]' : 'aspect-[3/4]'} rounded-xl border-2 cursor-grab active:cursor-grabbing flex flex-col items-center justify-between p-1.5 overflow-visible transition-shadow ${
                        isSel
                          ? 'border-[#F9C80E] ring-4 ring-[#F9C80E]/60 z-30 shadow-2xl bg-[#111315] text-white'
                          : sl.compositeGroup
                            ? 'border-[#00B4D8] bg-[#111315]/85 text-white z-20'
                            : 'border-[#111315] bg-white/92 text-[#111315] z-10'
                      }`}
                    >
                      {isSel && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSelectedSlot();
                          }}
                          title="Remover este espaço"
                          className="absolute -top-2.5 -right-2.5 z-40 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white border-2 border-[#111315] flex items-center justify-center shadow cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                      )}
                      {linked && (
                        <img
                          src={linked.imageUrl}
                          alt={linked.name}
                          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none rounded-[10px]"
                        />
                      )}
                      <div className="relative z-10 w-full flex items-center justify-between text-[10px] font-extrabold">
                        <span className="px-1.5 py-0.5 rounded bg-[#111315] text-[#F9C80E]">
                          #{String(sl.stickerNumber).padStart(2, '0')}
                        </span>
                        <span className="px-1 py-0.5 rounded bg-white/90 text-[#111315] text-[8px]">
                          {isLand ? 'HORIZ' : 'VERT'}
                        </span>
                      </div>
                      <div className="relative z-10 text-center px-1 bg-[#111315]/75 text-white rounded w-full py-0.5">
                        <p className="text-[9px] font-extrabold truncate">
                          {linked ? linked.name : 'Espaço Livre'}
                        </p>
                        {sl.compositeGroup && (
                          <p className="text-[8px] text-[#F9C80E] font-bold">
                            Quadro ({sl.compositeIndex})
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Slot Inspector Controls (Number, Orientation, Angle, Position, Composite!) */}
              {selectedSlot && (
                <div className="p-4 rounded-xl bg-[#111315] text-white grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#F9C80E] mb-1">
                      Número da Figurinha (#)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={selectedSlot.stickerNumber}
                      onChange={(e) => updateSelectedSlot({ stickerNumber: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white text-[#111315] text-xs font-extrabold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#F9C80E] mb-1">
                      Orientação
                    </label>
                    <select
                      value={selectedSlot.orientation}
                      onChange={(e) =>
                        updateSelectedSlot({ orientation: e.target.value as StickerOrientation })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white text-[#111315] text-xs font-extrabold"
                    >
                      <option value="PORTRAIT">Vertical (3:4)</option>
                      <option value="LANDSCAPE">Horizontal (4:3)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#F9C80E] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <RotateCw className="w-3 h-3" /> Angulação ({selectedSlot.angle}°)
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSelectedSlot({ angle: 0 }, true)}
                        className="underline text-[9px] cursor-pointer"
                      >
                        0°
                      </button>
                    </label>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      value={selectedSlot.angle || 0}
                      onChange={(e) => updateSelectedSlot({ angle: Number(e.target.value) }, true)}
                      className="w-full accent-[#F9C80E]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#F9C80E] mb-1">
                      Quadro Composto
                    </label>
                    <select
                      value={selectedSlot.compositeLayout || 'SINGLE'}
                      onChange={(e) => {
                        const val = e.target.value as CompositeType;
                        updateSelectedSlot({
                          compositeLayout: val,
                          compositeGroup: val === 'SINGLE' ? null : selectedSlot.compositeGroup || 'quadro-1',
                          compositeIndex: val === 'SINGLE' ? null : selectedSlot.compositeIndex || 1,
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-white text-[#111315] text-xs font-extrabold"
                    >
                      <option value="SINGLE">Carta Individual</option>
                      <option value="DUO_HORIZONTAL">2 Partes (Horiz)</option>
                      <option value="DUO_VERTICAL">2 Partes (Vert)</option>
                      <option value="QUAD_2X2">4 Partes (2×2)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#F9C80E] mb-1">
                      ID Grupo / Parte
                    </label>
                    <div className="flex gap-1">
                      <input
                        disabled={(selectedSlot.compositeLayout || 'SINGLE') === 'SINGLE'}
                        value={selectedSlot.compositeGroup || ''}
                        onChange={(e) => updateSelectedSlot({ compositeGroup: e.target.value })}
                        placeholder="quadro-1"
                        className="w-full px-2 py-1.5 rounded-lg bg-white text-[#111315] text-[11px] font-bold disabled:opacity-40"
                      />
                      <input
                        disabled={(selectedSlot.compositeLayout || 'SINGLE') === 'SINGLE'}
                        type="number"
                        min={1}
                        max={4}
                        value={selectedSlot.compositeIndex || 1}
                        onChange={(e) => updateSelectedSlot({ compositeIndex: Number(e.target.value) })}
                        className="w-12 px-1 py-1.5 rounded-lg bg-white text-[#111315] text-xs font-extrabold text-center disabled:opacity-40"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 justify-end">
                    <button
                      type="button"
                      onClick={deleteSelectedSlot}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remover Espaço
                    </button>
                    {selectedSlot.compositeGroup && (
                      <button
                        type="button"
                        onClick={deleteSelectedGroup}
                        className="py-1.5 px-2.5 rounded-lg bg-red-900 hover:bg-red-950 text-[#F9C80E] text-[10px] font-extrabold cursor-pointer"
                        title="Remover todas as partes deste quadro composto"
                      >
                        Quadro Todo
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Add/Edit Page Background & Title Meta */}
          <form onSubmit={handleSavePageMeta} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Nº Página</label>
              <input type="number" min={1} value={pgNumber} onChange={(e) => setPgNumber(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Título da Página</label>
              <input required value={pgTitle} onChange={(e) => setPgTitle(e.target.value)} placeholder="Nova página..." className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Subtítulo</label>
              <input value={pgSubtitle} onChange={(e) => setPgSubtitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Tema Visual</label>
              <select value={pgTheme} onChange={(e) => setPgTheme(e.target.value)} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold">
                <option value="EDITORIAL">Editorial Papel</option>
                <option value="ESTADIO">Estádio Verde</option>
                <option value="VINTAGE">Vintage Retrô</option>
                <option value="GRAFITE">Grafite Urbano</option>
                <option value="NOITE">Noite / Gala</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Premiação Página (moedas)</label>
              <input type="number" min={0} value={pgReward} onChange={(e) => setPgReward(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold" />
            </div>
            <div className="sm:col-span-2">
              <ImageUploaderField label="Imagem de Fundo da Página" value={pgBgImage} onChange={setPgBgImage} enableGallery />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-[10px] font-extrabold uppercase">
                Cor Fundo
                <input type="color" value={pgBgColor} onChange={(e) => setPgBgColor(e.target.value)} className="block w-full h-9 rounded-lg border border-[#111315] mt-1 cursor-pointer" />
              </label>
              <label className="flex-1 text-[10px] font-extrabold uppercase">
                Opacidade ({pgBgOpacity}%)
                <input type="range" min={5} max={60} value={pgBgOpacity} onChange={(e) => setPgBgOpacity(Number(e.target.value))} className="block w-full mt-2 accent-[#0E7C3A]" />
              </label>
            </div>
            <div className="flex items-end gap-2">
              <button type="submit" className="flex-1 comic-btn py-2 rounded-xl bg-[#F9C80E] text-[#111315] font-display text-sm cursor-pointer">
                {editingPageId ? 'SALVAR FUNDO' : '+ NOVA PÁGINA'}
              </button>
              {editingPageId && (
                <button type="button" onClick={resetPageForm} className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold cursor-pointer">
                  X
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* 3. CREATE STICKERS & AUTO-BIND BY ALBUM + NUMBER (Point 4!) */}
      {selectedAlbum && (
        <div className="comic-card p-5 sm:p-6 bg-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[#111315]/10">
            <div>
              <span className="text-xs font-extrabold uppercase text-[#0E7C3A]">
                Associação Automática por Álbum + Número da Figurinha
              </span>
              <h2 className="font-display text-3xl">CRIAR & EDITAR FIGURINHAS</h2>
            </div>

            <div className="flex gap-1.5 p-1 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]">
              <button
                type="button"
                onClick={() => setCreatorMode('SINGLE')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                  creatorMode === 'SINGLE' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Figurinha Individual
              </button>
              <button
                type="button"
                onClick={() => setCreatorMode('COMPOSITE')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                  creatorMode === 'COMPOSITE' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
                }`}
              >
                <Puzzle className="w-3.5 h-3.5" /> Gerar Painel 2 ou 4 Partes
              </button>
            </div>
          </div>

          {creatorMode === 'SINGLE' ? (
            <div className="grid lg:grid-cols-12 gap-6 items-center bg-[#FAF8F2] p-4 sm:p-5 rounded-2xl border-2 border-[#111315]/20">
              <form onSubmit={handleSaveSticker} className="lg:col-span-8 space-y-3">
                <div className="grid sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-extrabold uppercase mb-1">1. Álbum Associado</label>
                    <select
                      value={stAlbumId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setStAlbumId(nextId);
                        const nextAlb = albums.find((a) => a.id === nextId);
                        const firstPg = nextAlb?.pages?.[0];
                        setStPageId(firstPg?.id || '');
                        const firstSlot = firstPg?.slots?.[0];
                        if (firstSlot) {
                          setStNumber(firstSlot.stickerNumber);
                          setStOrientation(firstSlot.orientation);
                          setStUseCrop(Boolean(firstSlot.compositeLayout && firstSlot.compositeLayout !== 'SINGLE'));
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      {albums.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-extrabold uppercase mb-1">2. Página do Álbum</label>
                    <select
                      value={effectiveStPage?.id || ''}
                      onChange={(e) => {
                        const pgId = e.target.value;
                        setStPageId(pgId);
                        const pg = targetPagesForSticker.find((p: any) => p.id === pgId);
                        const firstSlot = pg?.slots?.[0];
                        if (firstSlot) {
                          setStNumber(firstSlot.stickerNumber);
                          setStOrientation(firstSlot.orientation);
                          setStUseCrop(Boolean(firstSlot.compositeLayout && firstSlot.compositeLayout !== 'SINGLE'));
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      {targetPagesForSticker.length === 0 && <option value="">Sem páginas</option>}
                      {targetPagesForSticker.map((p: any) => (
                        <option key={p.id} value={p.id}>
                          Pág. {p.pageNumber} — {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-extrabold uppercase mb-1">
                      3. Espaço / Número
                    </label>
                    <select
                      value={
                        pageSlotsForSticker.some((sl) => sl.stickerNumber === stNumber)
                          ? String(stNumber)
                          : '__manual__'
                      }
                      onChange={(e) => {
                        if (e.target.value === '__manual__') return;
                        const num = Number(e.target.value);
                        setStNumber(num);
                        const found = pageSlotsForSticker.find((x) => Number(x.stickerNumber) === num);
                        if (found) {
                          setStOrientation(found.orientation);
                          const isComp = Boolean(
                            found.compositeLayout && found.compositeLayout !== 'SINGLE'
                          );
                          setStUseCrop(isComp);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      <option value="__manual__">Selecionar número...</option>
                      {pageSlotsForSticker.map((slot) => {
                        const fmt =
                          slot.compositeLayout === 'QUAD_2X2'
                            ? `4 Partes 2×2 • Parte ${slot.compositeIndex || 1}/4`
                            : slot.compositeLayout === 'DUO_HORIZONTAL'
                              ? `2 Partes Horiz • Parte ${slot.compositeIndex || 1}/2`
                              : slot.compositeLayout === 'DUO_VERTICAL'
                                ? `2 Partes Vert • Parte ${slot.compositeIndex || 1}/2`
                                : slot.orientation === 'LANDSCAPE'
                                  ? 'Horizontal (4:3)'
                                  : 'Vertical (3:4)';
                        const existing = (targetAlbumForSticker?.stickers || []).find(
                          (s: any) => s.number === slot.stickerNumber
                        );
                        return (
                          <option key={slot.id} value={slot.stickerNumber}>
                            #{String(slot.stickerNumber).padStart(2, '0')} — {fmt}{' '}
                            {existing ? `[Ocupado: ${existing.name}]` : '[Livre]'}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-extrabold uppercase mb-1">Nº #</label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={stNumber}
                      onChange={(e) => setStNumber(Number(e.target.value))}
                      className="w-full px-2 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-extrabold text-center"
                    />
                  </div>
                </div>

                {/* Format Auto-Detection Banner */}
                {matchedSlotInfo ? (
                  <div className="p-2.5 rounded-xl bg-[#0E7C3A]/15 border border-[#0E7C3A] text-[#0E7C3A] text-xs font-extrabold flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Local confirmado: <strong>Página {matchedSlotInfo.pageNumber}</strong> ({matchedSlotInfo.pageTitle}) • Formato:{' '}
                      <strong>
                        {matchedSlotInfo.slot.compositeLayout === 'QUAD_2X2'
                          ? `4 Partes (2×2) — Parte ${matchedSlotInfo.slot.compositeIndex || 1}/4`
                          : matchedSlotInfo.slot.compositeLayout === 'DUO_HORIZONTAL' ||
                              matchedSlotInfo.slot.compositeLayout === 'DUO_VERTICAL'
                            ? `2 Partes — Parte ${matchedSlotInfo.slot.compositeIndex || 1}/2`
                            : matchedSlotInfo.slot.orientation === 'LANDSCAPE'
                              ? 'Horizontal (4:3)'
                              : 'Vertical (3:4)'}
                      </strong>
                    </span>
                    {matchedSlotInfo.slot.compositeLayout && matchedSlotInfo.slot.compositeLayout !== 'SINGLE' && (
                      <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer text-[#111315]">
                        <input
                          type="checkbox"
                          checked={stUseCrop}
                          onChange={(e) => setStUseCrop(e.target.checked)}
                          className="accent-[#0E7C3A]"
                        />
                        Recortar automaticamente esta parte
                      </label>
                    )}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold">
                    Nº #{stNumber} ainda não tem espaço reservado na diagramação acima — escolha um espaço no seletor ou posicione no diagrama.
                  </div>
                )}

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-extrabold uppercase mb-1">Nome da Figurinha</label>
                    <input
                      required
                      value={stName}
                      onChange={(e) => setStName(e.target.value)}
                      placeholder="Jogador, Estádio, Lance, Taça, Escudo..."
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                    />
                  </div>
                  <CategorySelectField
                    label="Categoria"
                    value={stCategory}
                    onChange={setStCategory}
                    defaultCategories={STICKER_CATEGORIES}
                    extraCategories={existingStickerCategories}
                    storageKey="af_custom_sticker_categories"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase mb-1">Raridade (Efeito 3D)</label>
                    <select
                      value={stRarity}
                      onChange={(e) => setStRarity(e.target.value as Rarity)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                        <option key={r} value={r}>
                          {RARITY_META[r].label} — {RARITY_META[r].effectHint}
                        </option>
                      ))}
                    </select>
                  </div>
                  <ImageUploaderField label="Imagem / Arte" value={stImage} onChange={setStImage} />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Descrição Curta (Opcional)</label>
                  <input
                    value={stDescription}
                    onChange={(e) => setStDescription(e.target.value)}
                    placeholder="Opcional..."
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Ficha & Curiosidade Histórica</label>
                  <textarea
                    rows={2}
                    value={stCuriosity}
                    onChange={(e) => setStCuriosity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-semibold"
                  />
                </div>

                <div className="flex gap-2">
                  <button type="submit" className="comic-btn px-6 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base cursor-pointer">
                    {editingStickerId ? 'ATUALIZAR FIGURINHA' : 'SALVAR FIGURINHA NO ÁLBUM'}
                  </button>
                  {editingStickerId && (
                    <button type="button" onClick={resetStickerForm} className="px-4 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold cursor-pointer">
                      Cancelar
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-4 flex flex-col items-center justify-center py-2">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-3">
                  Prévia 3D Ao Vivo (Sem Bolinhas!)
                </p>
                <div className={(matchedSlotInfo?.slot.orientation || stOrientation) === 'LANDSCAPE' ? 'w-68' : 'w-52'}>
                  <StickerCard sticker={liveStickerPreview} size="md" showQuantityBadge={false} />
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateComposite} className="grid lg:grid-cols-12 gap-6 items-center bg-[#FAF8F2] p-5 rounded-2xl border-2 border-[#0E7C3A]">
              <div className="lg:col-span-7 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase mb-1">1. Álbum Associado</label>
                    <select
                      value={compAlbumId || selectedAlbumId}
                      onChange={(e) => {
                        const nextAlbId = e.target.value;
                        setCompAlbumId(nextAlbId);
                        const nextAlb = albums.find((a) => a.id === nextAlbId);
                        setCompPageId(nextAlb?.pages?.[0]?.id || '');
                        setCompLocationKey('__new__');
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      {albums.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold uppercase mb-1">
                      2. Local no Álbum (Quadro / Página)
                    </label>
                    <select
                      value={compLocationKey}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCompLocationKey(val);
                        const grp = compExistingGroups.find((g) => g.key === val);
                        if (grp) {
                          setCompType(grp.layout);
                          setCompPageId(grp.pageId);
                          setCompStartNum(grp.numbers[0] || 1);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      <option value="__new__">+ Criar novos espaços na página</option>
                      {compExistingGroups.map((grp) => {
                        const fmt =
                          grp.layout === 'QUAD_2X2'
                            ? '4 Partes (2×2)'
                            : grp.layout === 'DUO_VERTICAL'
                              ? '2 Partes Vert'
                              : '2 Partes Horiz';
                        return (
                          <option key={grp.key} value={grp.key}>
                            Pág. {grp.pageNumber} • #{grp.numbers.map((n) => String(n).padStart(2, '0')).join('–')} — {fmt}{' '}
                            {grp.occupiedCount > 0 ? '[Substituir]' : '[Livre]'}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {selectedCompGroup ? (
                  <div className="p-2.5 rounded-xl bg-[#0E7C3A]/15 border border-[#0E7C3A] text-[#0E7C3A] text-xs font-extrabold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Local confirmado: <strong>Página {selectedCompGroup.pageNumber}</strong> ({selectedCompGroup.pageTitle}) •{' '}
                      Números <strong>#{selectedCompGroup.numbers.join(', #')}</strong> •{' '}
                      {selectedCompGroup.layout === 'QUAD_2X2' ? '4 Partes (2×2)' : '2 Partes'}
                    </span>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold uppercase mb-1">Página Destino</label>
                      <select
                        value={compPageId || compPages[0]?.id || ''}
                        onChange={(e) => setCompPageId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                      >
                        {compPages.length === 0 && <option value="">Sem páginas</option>}
                        {compPages.map((p: any) => (
                          <option key={p.id} value={p.id}>
                            Pág. {p.pageNumber} — {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase mb-1">Layout Composto</label>
                      <select
                        value={compType}
                        onChange={(e) => setCompType(e.target.value as CompositeType)}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                      >
                        <option value="DUO_HORIZONTAL">Dupla Horizontal (2 Partes)</option>
                        <option value="DUO_VERTICAL">Dupla Vertical (2 Partes)</option>
                        <option value="QUAD_2X2">Pôster Quádruplo (4 Partes 2×2)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase mb-1">Nº Inicial #</label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={compStartNum}
                        onChange={(e) => setCompStartNum(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                      />
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase mb-1">Nome do Painel</label>
                    <input
                      required
                      value={compBaseName}
                      onChange={(e) => setCompBaseName(e.target.value)}
                      placeholder="Ex: Maracanã 1950"
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                    />
                  </div>
                  <CategorySelectField
                    label="Categoria"
                    value={compCategory}
                    onChange={setCompCategory}
                    defaultCategories={STICKER_CATEGORIES}
                    extraCategories={existingStickerCategories}
                    storageKey="af_custom_sticker_categories"
                  />
                  <div>
                    <label className="block text-xs font-extrabold uppercase mb-1">Raridade</label>
                    <select
                      value={compRarity}
                      onChange={(e) => setCompRarity(e.target.value as Rarity)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
                    >
                      {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                        <option key={r} value={r}>
                          {RARITY_META[r].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ImageUploaderField
                  label="Imagem Única (O sistema fatia automaticamente em 2 ou 4 figurinhas)"
                  value={compImage}
                  onChange={setCompImage}
                />
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Curiosidade Histórica</label>
                  <textarea
                    rows={2}
                    value={compCuriosity}
                    onChange={(e) => setCompCuriosity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={compSlicing}
                  className="comic-btn px-6 py-2.5 rounded-xl bg-[#F9C80E] text-[#111315] font-display text-lg inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Puzzle className="w-5 h-5" />
                  {compSlicing ? 'FATIANDO E SALVANDO...' : 'GERAR, FATIAR & POSICIONAR NO ÁLBUM'}
                </button>
              </div>
              <div className="lg:col-span-5">
                <div className={`grid ${compType === 'DUO_VERTICAL' ? 'grid-cols-1 max-w-[180px] mx-auto' : 'grid-cols-2'} gap-1 rounded-xl overflow-hidden border-2 border-[#111315] bg-[#111315] p-1`}>
                  {(compType === 'QUAD_2X2' ? [1, 2, 3, 4] : [1, 2]).map((idx) => (
                    <StickerCard
                      key={idx}
                      seamless
                      sticker={{
                        id: `cp-${idx}`,
                        albumId: compAlbumId || selectedAlbumId,
                        number: selectedCompGroup ? selectedCompGroup.numbers[idx - 1] || compStartNum + idx - 1 : compStartNum + idx - 1,
                        name: `${compBaseName || 'Painel'} (${idx})`,
                        category: compCategory,
                        imageUrl: compImage,
                        curiosity: '',
                        rarity: compRarity,
                        orientation: compType === 'QUAD_2X2' ? 'LANDSCAPE' : 'PORTRAIT',
                        compositeType: compType,
                        compositeIndex: idx,
                        compositeUseCrop: true,
                      }}
                    />
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* All Stickers in Album (Paginated) */}
          {(() => {
            const ALL_STICKERS_PAGE_SIZE = 10;
            const totalStickers = selectedAlbum.stickers.length;
            const totalStickerPages = Math.max(1, Math.ceil(totalStickers / ALL_STICKERS_PAGE_SIZE));
            const safePage = Math.min(stickerListPage, totalStickerPages);
            const pagedStickers = selectedAlbum.stickers.slice(
              (safePage - 1) * ALL_STICKERS_PAGE_SIZE,
              safePage * ALL_STICKERS_PAGE_SIZE
            );

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl">
                    TODAS AS FIGURINHAS DE {selectedAlbum.name} ({totalStickers})
                  </h3>
                  {totalStickerPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setStickerListPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                      >
                        ←
                      </button>
                      <span className="text-xs font-extrabold px-2">
                        {safePage} / {totalStickerPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalStickerPages}
                        onClick={() => setStickerListPage((p) => Math.min(totalStickerPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                      >
                        →
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 items-center">
                  {pagedStickers.map((st: Sticker) => (
                    <div key={st.id} className="space-y-2">
                      <StickerCard sticker={st} size="md" showQuantityBadge={false} />
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setCreatorMode('SINGLE');
                            setEditingStickerId(st.id);
                            setStAlbumId(st.albumId);
                            setStNumber(st.number);
                            setStName(st.name);
                            setStCategory(st.category || 'Jogador');
                            setStDescription(st.description || '');
                            setStImage(st.imageUrl);
                            setStCuriosity(st.curiosity || '');
                            setStRarity(st.rarity);
                            setStOrientation((st.orientation as StickerOrientation) || 'PORTRAIT');
                          }}
                          className="flex-1 py-1.5 rounded-lg border border-[#111315] bg-[#FAF8F2] hover:bg-[#F9C80E] text-xs font-extrabold cursor-pointer"
                        >
                          Editar
                        </button>
                        <button onClick={() => handleDeleteSticker(st.id)} className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
