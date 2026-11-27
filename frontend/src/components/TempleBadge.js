import { API } from '../utils/api';

/**
 * Temple card shown on the devotee screens: logo on top, temple name and place centred below.
 * The same layout for every temple, whatever the length of its name.
 */
export default function TempleBadge({ temple, size = 'md', className = '' }) {
  if (!temple) return null;
  const big = size === 'lg';
  const small = size === 'sm';
  return (
    <div className={`mx-auto w-full max-w-xl rounded-2xl border-2 border-[#F4C430] bg-[#FFF9E6] px-4 text-center shadow-xl ${small ? 'py-3' : 'py-5 sm:py-6'} ${className}`}>
      {temple.logo_path && (
        <img
          src={`${API}/files/${temple.logo_path}`}
          alt={`${temple.name} logo`}
          className={`mx-auto mb-3 rounded-full border-[3px] border-[#721C24] bg-white object-contain p-1 shadow-md ${
            big ? 'h-24 w-24 sm:h-28 sm:w-28' : small ? 'h-14 w-14 sm:h-16 sm:w-16' : 'h-20 w-20 sm:h-24 sm:w-24'
          }`}
        />
      )}
      <p className={`font-bold leading-snug text-[#721C24] [overflow-wrap:anywhere] ${big ? 'text-2xl sm:text-3xl' : small ? 'text-base sm:text-xl' : 'text-xl sm:text-2xl'}`}>
        {temple.name}
      </p>
      {temple.location && <p className={`mt-1 text-[#4A5568] ${small ? 'text-xs sm:text-sm' : 'text-sm sm:text-lg'}`}>{temple.location}</p>}
    </div>
  );
}
