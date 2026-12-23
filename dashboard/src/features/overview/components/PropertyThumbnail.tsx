import type { PropertyType } from '../../../types/admin.ts';

const scenes: Record<PropertyType, { sky: string; wall: string; roof: string; accent: string }> = {
  apartment: { sky: '#E8E9DD', wall: '#D4D2BF', roof: '#697C69', accent: '#A67554' },
  condominium: { sky: '#E9E5D8', wall: '#D6D0BE', roof: '#547260', accent: '#B18A5D' },
  house: { sky: '#E5E9DE', wall: '#D5D0C0', roof: '#5D745F', accent: '#9C7052' },
  villa: { sky: '#E8E3D7', wall: '#D8CFBB', roof: '#536B5B', accent: '#B47B57' },
  studio: { sky: '#E7E9E1', wall: '#D3D7CA', roof: '#637868', accent: '#A5795A' },
  room: { sky: '#E8E5DB', wall: '#D5D1C2', roof: '#5C735F', accent: '#A7835E' },
};

export function PropertyThumbnail({ propertyType }: { propertyType: PropertyType }) {
  const scene = scenes[propertyType];
  return (
    <div className="relative aspect-4/3 w-full overflow-hidden rounded-md bg-[#E8E9DD]">
      <svg
        viewBox="0 0 320 220"
        className="absolute inset-0 size-full"
        role="img"
        aria-label="Illustrative property placeholder; no listing photo supplied"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="320" height="220" fill={scene.sky} />
        <circle cx="245" cy="51" r="24" fill="#F4F1E8" opacity=".85" />
        <path d="M0 151 67 101l57 39 70-60 126 79v61H0Z" fill="#B9C2AD" opacity=".72" />
        <path d="M0 169 91 128l67 34 61-31 101 38v51H0Z" fill="#A8B39F" opacity=".68" />
        <path d="M49 208V111l64-46 69 46v97Z" fill={scene.wall} />
        <path d="m40 113 73-56 78 56-10 12-68-48-64 49Z" fill={scene.roof} />
        <path d="M132 208v-50a17 17 0 0 1 34 0v50Z" fill={scene.accent} />
        <rect x="69" y="127" width="28" height="30" rx="2" fill="#F4F1E8" />
        <rect x="138" y="126" width="27" height="25" rx="2" fill="#F4F1E8" />
        <path d="M0 196c43-17 78-18 120-5s77 12 115-1 60-12 85-4v34H0Z" fill="#72846C" />
        <path d="M27 208h266" stroke="#F4F1E8" strokeWidth="2" opacity=".65" />
        <path d="M18 208v-34m17 34v-43m268 43v-32m-17 32v-40" stroke="#566E58" strokeWidth="3" />
      </svg>
      <span className="absolute bottom-2 left-2 rounded-sm bg-[#183A2D]/80 px-1.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-white">
        Illustration
      </span>
    </div>
  );
}
