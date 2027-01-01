import React, { useState } from 'react';
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { CATEGORY_COLOR_SWATCHES, CATEGORY_ICON_OPTIONS } from '../../data/defaultCategories';
import type { Category } from '../../types/finance';
import { formatIDR } from '../../utils/format';
import { CategoryIcon } from '../common/CategoryIcon';
import { CurrencyInput } from '../common/CurrencyInput';
import { Modal } from '../common/Modal';

export const CategoryManagerModal: React.FC = () => {
  const {
    state,
    categoryManagerOpen,
    setCategoryManagerOpen,
    addCategory,
    updateCategory,
    toggleArchiveCategory,
  } = useFinance();

  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('ShoppingBag');
  const [color, setColor] = useState<string>('#4F46E5');
  const [budget, setBudget] = useState<number>(0);
  const [error, setError] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setIcon('ShoppingBag');
    setColor('#4F46E5');
    setBudget(0);
    setError('');
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setBudget(cat.monthlyBudget ?? 0);
    setError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }
    if (editing) {
      updateCategory(editing.id, {
        name: name.trim(),
        icon,
        color,
        monthlyBudget: budget > 0 ? budget : undefined,
      });
    } else {
      addCategory({
        name: name.trim(),
        icon,
        color,
        monthlyBudget: budget > 0 ? budget : undefined,
      });
    }
    resetForm();
  };

  const activeList = state.categories.filter((c) => !c.isArchived);
  const archivedList = state.categories.filter((c) => c.isArchived);

  return (
    <Modal
      open={categoryManagerOpen}
      onClose={() => {
        resetForm();
        setCategoryManagerOpen(false);
      }}
      title="Manage Categories"
      subtitle="Add custom categories, pick icon & badge color, or archive unused ones"
      maxWidthClass="md:max-w-2xl"
    >
      <div className="space-y-6">
        {/* Form */}
        <form onSubmit={handleSave} className="rounded-xl border border-line bg-subtle p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-sm font-bold text-ink">
              {editing ? `Editing "${editing.name}"` : 'Add Custom Category'}
            </h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-ink-muted hover:text-ink"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-ink-secondary">
                Category Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Pets, Subscriptions, Gym"
                className="w-full rounded-lg border border-line bg-card px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
              />
              {error && <p className="mt-1 text-xs font-medium text-expense">{error}</p>}
            </label>

            <div>
              <span className="mb-1 block text-xs font-semibold text-ink-secondary">
                Monthly Budget (Optional)
              </span>
              <CurrencyInput value={budget} onChange={setBudget} placeholder="250.000" />
            </div>
          </div>

          {/* Color Swatches */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Badge Color
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Select color ${swatch}`}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    color === swatch ? 'ring-2 ring-offset-2 ring-espresso scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">Icon</span>
            <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
              {CATEGORY_ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  aria-label={`Select icon ${ic}`}
                  className={`inline-flex h-9 w-full items-center justify-center rounded-lg border transition-colors ${
                    icon === ic
                      ? 'border-espresso bg-ochre-soft/70'
                      : 'border-line bg-card hover:bg-hover'
                  }`}
                >
                  <CategoryIcon name={ic} className="h-4 w-4" color={icon === ic ? color : undefined} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-espresso px-5 py-2 text-sm font-bold text-on-espresso hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {editing ? 'Update Category' : 'Create Category'}
          </button>
        </form>

        {/* Active Categories List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-headline text-sm font-bold text-ink">
              Active Categories ({activeList.length})
            </h3>
            {archivedList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="text-xs font-semibold text-ochre hover:underline"
              >
                {showArchived ? 'Hide' : 'Show'} Archived ({archivedList.length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeList.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${cat.color}20` }}
                  >
                    <CategoryIcon name={cat.icon} className="h-4 w-4" color={cat.color} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-ink truncate">{cat.name}</span>
                      {cat.isCustom && (
                        <span className="rounded bg-wealth-soft px-1.5 py-0.5 text-[9px] font-bold uppercase text-wealth">
                          Custom
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {cat.monthlyBudget && cat.monthlyBudget > 0
                        ? `Budget: ${formatIDR(cat.monthlyBudget)}`
                        : 'No budget set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleArchiveCategory(cat.id)}
                    aria-label={`Archive ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-warning-soft hover:text-warning"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Archived list */}
        {showArchived && archivedList.length > 0 && (
          <div>
            <h3 className="font-headline text-sm font-bold text-ink-muted mb-2">
              Archived Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {archivedList.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-line bg-subtle px-3 py-2 opacity-80"
                >
                  <span className="flex items-center gap-2 text-sm text-ink-secondary truncate">
                    <CategoryIcon name={cat.icon} className="h-4 w-4" color={cat.color} />
                    {cat.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleArchiveCategory(cat.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 text-xs font-semibold text-income border border-line hover:bg-income-soft"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
