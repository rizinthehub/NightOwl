import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { getAvailableWeeks, getCurrentWeekStart, formatWeekRange } from '../../lib/dateUtils';

export function WeekPicker() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const weeks = getAvailableWeeks();
  const currentWeekId = getCurrentWeekStart();

  let selectedWeekId: string;
  if (location.pathname.startsWith('/week/')) {
    selectedWeekId = location.pathname.replace('/week/', '');
  } else {
    selectedWeekId = currentWeekId;
  }

  const selectedLabel = formatWeekRange(selectedWeekId);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setFocusedIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (focusedIndex >= 0 && itemRefs.current[focusedIndex]) {
      itemRefs.current[focusedIndex]!.scrollIntoView({ block: 'nearest' });
    }
  }, [focusedIndex]);

  function handleSelect(weekId: string) {
    setOpen(false);
    setFocusedIndex(-1);
    if (weekId === currentWeekId) {
      navigate('/');
    } else {
      navigate(`/week/${weekId}`);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
        setFocusedIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(prev + 1, weeks.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < weeks.length) {
          handleSelect(weeks[focusedIndex]!.id);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        setFocusedIndex(-1);
        triggerRef.current?.focus();
        break;
    }
  }

  const displayItems = weeks.map((w, i) => {
    if (i === 0) return { ...w, displayName: 'This week' };
    if (i === 1) return { ...w, displayName: 'Last week' };
    return { ...w, displayName: w.label };
  });

  return (
    <div className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        onClick={() => {
          setOpen(!open);
          if (!open) setFocusedIndex(0);
        }}
        className="flex items-center gap-1 h-[36px] px-3 bg-bg-surface border border-border-default rounded-md text-sm font-mono font-medium text-text-primary hover:bg-bg-surface-hover transition-colors"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select week. Current: ${selectedLabel}`}
      >
        <span>{selectedLabel}</span>
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          ref={dropdownRef}
          role="listbox"
          aria-label="Select a week"
          className="absolute right-0 top-full mt-1 w-56 bg-bg-overlay border border-border-default rounded-md shadow-popup z-50 max-h-[320px] overflow-y-auto animate-weekpicker-enter"
        >
          {displayItems.map((item, i) => (
            <div key={item.id}>
              {i === 2 && <div className="h-px bg-border-subtle my-1" />}
              <div
                ref={(el) => { itemRefs.current[i] = el; }}
                role="option"
                aria-selected={item.id === selectedWeekId}
                tabIndex={focusedIndex === i ? 0 : -1}
                onClick={() => handleSelect(item.id)}
                onMouseEnter={() => setFocusedIndex(i)}
                className={`flex items-center gap-2 h-[40px] px-3 cursor-pointer transition-colors ${
                  focusedIndex === i ? 'bg-bg-surface' : ''
                } ${
                  item.id === selectedWeekId ? 'text-text-primary' : 'text-text-secondary'
                }`}
              >
                {item.isCurrent && (
                  <span className="w-2 h-2 rounded-full bg-accent-mint shrink-0" />
                )}
                {!item.isCurrent && item.id === selectedWeekId && (
                  <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                )}
                {!item.isCurrent && item.id !== selectedWeekId && (
                  <span className="w-2 shrink-0" />
                )}
                <span className="text-sm font-mono font-medium truncate">{item.displayName}</span>
                {item.displayName !== item.label && i < 2 && (
                  <span className="text-xs font-mono text-text-muted ml-auto">{item.label}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}