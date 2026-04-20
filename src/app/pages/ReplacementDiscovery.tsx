import { motion } from 'motion/react';
import { CheckCircle, MapPin, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-500">{label}</span>
        <span className="text-xs text-slate-400">{value}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
}

export default function ReplacementDiscovery() {
  const { replacementCandidates } = useApp();

  if (replacementCandidates.length === 0) {
    return (
      <div className="p-5 max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-red-700">No Eligible Replacements Found</p>
          <p className="text-xs text-red-500 mt-1">All physicians are either unavailable or have conflicting schedules. This session has been escalated to admin for manual assignment.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {replacementCandidates.map((candidate, i) => {
        const physician = physicians.find(p => p.id === candidate.physicianId)!;

        return (
          <motion.div
            key={candidate.physicianId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-4"
          >
            {/* Name + Availability + Location */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-800">{physician.name}</p>
                  {physician.isAvailable ? (
                    <span className="text-xs bg-emerald-50 text-emerald-600 border border-emerald-200 px-1.5 py-0.5 rounded-full">Available</span>
                  ) : (
                    <span className="text-xs bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded-full">Unavailable</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{physician.specialization} · {physician.department}</p>
                <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-400">
                  <MapPin className="w-3 h-3" />
                  {physician.location}
                </div>
              </div>
              <div className="text-center shrink-0">
                <div className={`text-xl font-bold ${
                  candidate.matchScore >= 90 ? 'text-violet-600' :
                  candidate.matchScore >= 75 ? 'text-teal-600' :
                  'text-amber-600'
                }`}>
                  {candidate.matchScore}%
                </div>
                <p className="text-xs text-slate-400">Match</p>
              </div>
            </div>

            {/* Score breakdown: Availability, Specialization, Location, Workload, Fairness */}
            <div className="mt-3 space-y-2">
              <ScoreBar label="Availability" value={candidate.availabilityScore} color="bg-emerald-400" />
              <ScoreBar label="Location Match" value={candidate.distanceScore} color="bg-teal-400" />
              <ScoreBar label="Workload Balance" value={100 - candidate.workloadScore} color="bg-blue-400" />
              <ScoreBar label="Fairness Score" value={candidate.fairnessScore} color="bg-violet-400" />
            </div>

            {/* Tags: Specialization + Conflicts */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {candidate.specializationMatch ? (
                <span className="text-xs bg-teal-50 text-teal-600 border border-teal-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Specialization Match
                </span>
              ) : (
                <span
                  title={`${physician.specialization} does not fully match the required specialization for this session`}
                  className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1 cursor-help"
                >
                  <AlertCircle className="w-3 h-3" /> Partial Specialization
                </span>
              )}
              {candidate.conflictingSessions === 0 ? (
                <span className="text-xs bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-full">
                  No Conflicts
                </span>
              ) : (
                <span
                  title={`${candidate.conflictingSessions} overlapping session(s) found in ${physician.name}'s schedule during the requested time slot`}
                  className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full cursor-help"
                >
                  {candidate.conflictingSessions} Conflict(s)
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
      </div>
    </div>
  );
}
