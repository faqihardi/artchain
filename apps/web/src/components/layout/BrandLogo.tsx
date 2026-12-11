import logoUrl from '../../assets/artchain-logo.jpeg'

// Logo brand. Sumber berlatar putih (JPEG): di mode gelap di-invert agar menyatu,
// di hero yang memang gelap permanen dipakai dengan className "invert" tambahan.
export function BrandLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return <img src={logoUrl} alt="Logo ArtChain" draggable={false} className={`shrink-0 rounded-md object-cover ring-1 ring-line dark:invert ${className}`} />
}
