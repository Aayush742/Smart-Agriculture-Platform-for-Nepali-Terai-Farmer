import { Search, Filter, LayoutList, GitBranch } from 'lucide-react';

export function AuditFilterBar({
  search,
  onSearchChange,
  eventType,
  onEventType,
  severity,
  onSeverity,
  roleFilter,
  onRoleFilter,
  moduleFilter,
  onModuleFilter,
  outcomeTab,
  onOutcomeTab,
  suspiciousOnly,
  onSuspiciousOnly,
  viewMode,
  onViewMode,
  suggestionsId,
  suggestionValues,
  labels,
  eventTypes,
  severities,
  roles,
  modules,
}) {
  return (
    <div className="sticky top-0 z-20 -mx-1 mb-6 rounded-[18px] border border-slate-100/90 bg-white/90 px-3 py-3 shadow-card backdrop-blur-md sm:px-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={labels.searchPh}
            list={suggestionsId}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-agri-400 focus:outline-none focus:ring-2 focus:ring-agri-500/20"
          />
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1">
          <TogglePill active={outcomeTab === 'all'} onClick={() => onOutcomeTab('all')} label={labels.allEvents} />
          <TogglePill active={outcomeTab === 'success'} onClick={() => onOutcomeTab('success')} label={labels.successTab} />
          <TogglePill active={outcomeTab === 'failure'} onClick={() => onOutcomeTab('failure')} label={labels.failureTab} />
        </div>
        <button
          type="button"
          onClick={() => onSuspiciousOnly(!suspiciousOnly)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            suspiciousOnly
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
          }`}
        >
          <Filter className="h-3.5 w-3.5" aria-hidden />
          {labels.suspiciousOnly}
        </button>
        <div className="ml-auto flex gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1">
          <button
            type="button"
            onClick={() => onViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              viewMode === 'cards' ? 'bg-white text-agri-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" aria-hidden />
            {labels.viewCards}
          </button>
          <button
            type="button"
            onClick={() => onViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              viewMode === 'timeline' ? 'bg-white text-agri-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" aria-hidden />
            {labels.viewTimeline}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <SelectMini label={labels.eventType} value={eventType} onChange={onEventType} options={eventTypes} />
        <SelectMini label={labels.severity} value={severity} onChange={onSeverity} options={severities} />
        <SelectMini label={labels.actorRole} value={roleFilter} onChange={onRoleFilter} options={roles} />
        <SelectMini label={labels.module} value={moduleFilter} onChange={onModuleFilter} options={modules} />
      </div>

      {suggestionValues?.length > 0 && (
        <datalist id={suggestionsId}>
          {suggestionValues.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      )}
    </div>
  );
}

function TogglePill({ active, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
        active ? 'bg-white text-agri-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {label}
    </button>
  );
}

function SelectMini({ label, value, onChange, options }) {
  return (
    <label className="flex min-w-[140px] flex-1 flex-col gap-0.5 sm:max-w-[200px]">
      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-agri-400 focus:outline-none focus:ring-2 focus:ring-agri-500/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
