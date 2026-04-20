import { physicians } from '../../data/mockData';

interface Props {
  physicianId: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  showRole?: boolean;
}

const sizeMap = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function PhysicianAvatar({ physicianId, size = 'md', showName = false, showRole = false }: Props) {
  const physician = physicians.find(p => p.id === physicianId);
  if (!physician) return null;

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizeMap[size]} rounded-full flex items-center justify-center text-white font-medium shrink-0`}
        style={{ backgroundColor: physician.color }}
      >
        {physician.initials}
      </div>
      {showName && (
        <div>
          <p className="text-sm font-medium text-slate-800">{physician.name}</p>
          {showRole && (
            <p className="text-xs text-slate-500">{physician.specialization}</p>
          )}
        </div>
      )}
    </div>
  );
}
