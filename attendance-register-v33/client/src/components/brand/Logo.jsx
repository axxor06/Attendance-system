import clsx from 'clsx';

// Official artwork, trimmed of empty margin only (aspect ratio 372:384 is preserved; never stretched).
const ASPECT = 372 / 384;
const HEIGHTS = { xs: 28, sm: 40, md: 56, lg: 96, xl: 144 };

function pickAsset(height) {
  // Choose the smallest file that still covers 2x pixel density.
  if (height * 2 <= 96) return 96;
  if (height * 2 <= 192) return 192;
  return 384;
}

/**
 * The official Attendance Register logo.
 *  plate="auto"   a soft ivory tile appears in dark theme only (the art has a transparent
 *                 background and dark-blue details that need a light ground there)
 *  plate="always" always on the tile, for permanently dark surfaces such as the sidebar
 *  plate="never"  artwork alone
 */
export default function Logo({ size = 'md', plate = 'auto', className, priority = false, alt = 'Attendance Register' }) {
  const height = HEIGHTS[size] || HEIGHTS.md;
  const asset = pickAsset(height);
  const plated = plate !== 'never';
  const imageHeight = plated ? Math.round(height * 0.78) : height;
  const imageWidth = Math.round(imageHeight * ASPECT);
  return (
    <span
      className={clsx(plated && 'logo-plate', className)}
      data-plate={plated ? plate : undefined}
      style={plated ? { width: height, height } : undefined}
    >
      <picture className="contents">
        <source srcSet={`/brand/logo-${asset}.webp`} type="image/webp" />
        <img
          src={`/brand/logo-${asset}.png`}
          alt={alt}
          width={imageWidth}
          height={imageHeight}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          draggable={false}
          className="block select-none"
          style={{ width: imageWidth, height: imageHeight, maxWidth: 'none' }}
        />
      </picture>
    </span>
  );
}
