import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';

interface CategorySelectFieldProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  defaultCategories: string[];
  extraCategories?: string[];
  storageKey?: string;
  className?: string;
}

export const CategorySelectField: React.FC<CategorySelectFieldProps> = ({
  label = 'Categoria',
  value,
  onChange,
  defaultCategories,
  extraCategories = [],
  storageKey = 'af_custom_categories',
  className = '',
}) => {
  const [customList, setCustomList] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(customList));
    } catch {
      // ignore storage errors
    }
  }, [customList, storageKey]);

  const allCategories = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    const push = (item?: string) => {
      const clean = (item || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(clean);
      }
    };
    defaultCategories.forEach(push);
    extraCategories.forEach(push);
    customList.forEach(push);
    push(value);
    return result;
  }, [defaultCategories, extraCategories, customList, value]);

  const handleConfirmNew = () => {
    const clean = newCat.trim();
    if (!clean) return;
    if (!allCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setCustomList((prev) => [...prev, clean]);
    }
    onChange(clean);
    setNewCat('');
    setAdding(false);
  };

  return (
    <div className={className}>
      {label && <label className="block text-xs font-extrabold uppercase mb-1">{label}</label>}
      {!adding ? (
        <div className="flex gap-1.5">
          <select
            value={value}
            onChange={(e) => {
              if (e.target.value === '__ADD_NEW__') {
                setAdding(true);
              } else {
                onChange(e.target.value);
              }
            }}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
          >
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__ADD_NEW__">+ Adicionar nova categoria...</option>
          </select>
          <button
            type="button"
            onClick={() => setAdding(true)}
            title="Adicionar nova categoria"
            className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 hover:bg-[#ffe066]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex gap-1.5">
          <input
            autoFocus
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirmNew();
              } else if (e.key === 'Escape') {
                setAdding(false);
                setNewCat('');
              }
            }}
            placeholder="Nova categoria..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-[#0E7C3A] bg-white text-xs font-bold"
          />
          <button
            type="button"
            onClick={handleConfirmNew}
            title="Confirmar categoria"
            className="px-2.5 py-2 rounded-xl bg-[#0E7C3A] text-white border-2 border-[#111315] text-xs font-extrabold cursor-pointer shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setNewCat('');
            }}
            title="Cancelar"
            className="px-2.5 py-2 rounded-xl bg-white text-[#111315] border-2 border-[#111315] text-xs font-extrabold cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
