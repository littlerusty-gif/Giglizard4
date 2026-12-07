import React from "react";
import { X, Music, CheckCircle2, ChevronRight, Zap } from "lucide-react";
import { CalendarIngestSummary } from "../utils/calendarCrawler";

export interface CalendarIngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: CalendarIngestSummary | null;
  onNavigateToBands?: () => void;
}

export default function CalendarIngestModal({
  isOpen,
  onClose,
  summary,
  onNavigateToBands
}: CalendarIngestModalProps) {
  if (!isOpen || !summary) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0E11]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#11161C] rounded-3xl max-w-2xl w-full shadow-2xl border border-white/10 border-t-2 border-t-[#4ADE80] overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-[#0B0E11] text-white p-5 sm:p-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/30 flex items-center justify-center text-[#4ADE80]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-white tracking-tight">
                  Monthly Calendar Ingestion Complete
                </h3>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-[#4ADE80]">
                  · Live Synced
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Verified stage calendars crawled, concert lineups extracted, and directory updated.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Calendars Scanned
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-white">
                  {summary.scannedVenuesCount}
                </span>
                <span className="text-xs text-slate-400">stages</span>
              </div>
            </div>

            <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                New Bands Added
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-[#4ADE80]">
                  +{summary.newBandsAddedCount}
                </span>
                <span className="text-xs text-slate-400">verified</span>
              </div>
            </div>

            <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Shows Logged
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-white">
                  {summary.existingBandsUpdatedCount + summary.newBandsAddedCount}
                </span>
                <span className="text-xs text-slate-400">lineups</span>
              </div>
            </div>

            <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Rooms Indexed
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-[#4ADE80]">
                  {summary.newVenuesIndexedCount > 0 ? `+${summary.newVenuesIndexedCount}` : "Verified"}
                </span>
                <span className="text-xs text-slate-400">stages</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[#4ADE80]" />
                <span>Newly Discovered Touring Acts ({summary.discoveredBands.length})</span>
              </h4>
              <span className="text-[11px] text-slate-400">
                Added directly to Directory
              </span>
            </div>

            {summary.discoveredBands.length > 0 ? (
              <div className="border border-white/10 rounded-2xl divide-y divide-white/[0.07] max-h-64 overflow-y-auto bg-[#0B0E11]">
                {summary.discoveredBands.map((band, idx) => (
                  <div key={idx} className="p-3 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="font-bold text-white text-sm truncate">
                          {band.name}
                        </strong>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4ADE80]">
                          {band.touring_tier}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>{band.city_state}</span>
                        <span>·</span>
                        <span className="text-slate-300 truncate">
                          At: {band.sourceVenue}
                        </span>
                        {band.showDate && (
                          <>
                            <span>·</span>
                            <span>{band.showDate}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 shrink-0 text-right">
                      {band.genres.slice(0, 2).join(" · ")}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-[#0B0E11] border border-white/10 rounded-2xl text-center text-xs text-slate-300">
                <CheckCircle2 className="w-8 h-8 text-[#4ADE80] mx-auto mb-2" />
                <p className="font-bold text-white">All active calendar acts are already registered in the directory!</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Existing records have been checked and confirmed up to date.
                </p>
              </div>
            )}
          </div>

          <div className="p-4 bg-[#0B0E11] text-slate-200 rounded-2xl text-xs space-y-1.5 border border-white/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span>Next Recommended Run</span>
              <span className="text-[#4ADE80] font-mono">
                {new Date(Date.now() + 30 * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              The regional concert ingestion engine checks stage websites, ticketing feeds, and Schema.org concert markup every 30 days to keep GigLizard lineups perpetually fresh.
            </p>
          </div>
        </div>

        <div className="p-4 bg-[#0B0E11] border-t border-white/10 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Synced {new Date(summary.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
          </span>

          <div className="flex items-center gap-2">
            {onNavigateToBands && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToBands();
                }}
                className="px-5 py-2 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>View Bands Directory</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] text-white rounded-full text-xs font-semibold transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
