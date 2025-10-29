import { useState, useEffect, useCallback, useRef } from 'react';
import { ImageData } from '../types';
import './ImageGrid.css';

interface VirtualImageGridProps {
  images: ImageData[];
  selectedImages: Set<string>;
  onImageClick: (image: ImageData) => void;
  onImageDoubleClick?: (index: number) => void;
  containerWidth: number;
  containerHeight: number;
  starredPaths?: Set<string>;
  onToggleStar?: (imagePath: string) => void;
}

const ITEM_SIZE = 216;
const MIN_COLUMNS = 3;
const OVERSCAN = 2; // Load 2 extra rows above and below

function VirtualImageGrid({
  images,
  selectedImages,
  onImageClick,
  onImageDoubleClick,
  containerWidth,
  containerHeight,
  starredPaths,
  onToggleStar
}: VirtualImageGridProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  const columnCount = Math.max(MIN_COLUMNS, Math.floor(containerWidth / ITEM_SIZE));
  const rowCount = Math.ceil(images.length / columnCount);
  const totalHeight = rowCount * ITEM_SIZE;

  // Calculate visible range with overscan
  const startRow = Math.max(0, Math.floor(scrollTop / ITEM_SIZE) - OVERSCAN);
  const endRow = Math.min(rowCount, Math.ceil((scrollTop + containerHeight) / ITEM_SIZE) + OVERSCAN);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // Mark images as loaded when they should be visible
  useEffect(() => {
    const newLoadedImages = new Set(loadedImages);
    for (let row = startRow; row < endRow; row++) {
      for (let col = 0; col < columnCount; col++) {
        const index = row * columnCount + col;
        if (index < images.length) {
          newLoadedImages.add(images[index].path);
        }
      }
    }
    setLoadedImages(newLoadedImages);
  }, [startRow, endRow, columnCount, images]);

  if (images.length === 0) {
    return (
      <div className="image-grid-empty">
        <p>No images found</p>
      </div>
    );
  }

  const visibleImages = [];
  for (let row = startRow; row < endRow; row++) {
    for (let col = 0; col < columnCount; col++) {
      const index = row * columnCount + col;
      if (index >= images.length) break;

      const image = images[index];
      const isSelected = selectedImages.has(image.path);
      const shouldLoad = loadedImages.has(image.path);
      const isStarred = starredPaths?.has(image.path) || false;

      visibleImages.push(
        <div
          key={image.path}
          style={{
            position: 'absolute',
            top: row * ITEM_SIZE + 8,
            left: col * ITEM_SIZE + 8,
            width: ITEM_SIZE - 16,
            height: ITEM_SIZE - 16
          }}
        >
          <div
            className={`image-item ${isSelected ? 'selected' : ''}`}
            onClick={() => onImageClick(image)}
            onDoubleClick={() => onImageDoubleClick?.(index)}
          >
            {shouldLoad ? (
              <img
                src={`local-image://${encodeURIComponent(image.path)}`}
                alt={image.name}
                loading="lazy"
                decoding="async"
                style={{
                  width: '200px',
                  height: '200px',
                  objectFit: 'cover',
                  imageRendering: 'auto'
                }}
              />
            ) : (
              <div style={{ 
                width: '200px', 
                height: '200px', 
                background: '#2a2a2a' 
              }} />
            )}
            {onToggleStar && (
              <button
                className="star-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(image.path);
                }}
                title={isStarred ? 'Unstar' : 'Star'}
              >
                {isStarred ? '⭐' : '☆'}
              </button>
            )}
            {isSelected && (
              <div className="selection-indicator">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="11" fill="#4a9eff" stroke="white" strokeWidth="2"/>
                  <path d="M7 12l3 3 7-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            )}
            <div className="image-overlay">
              <span className="image-name">{image.name}</span>
              <span className="image-date">
                {image.date.toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      style={{
        width: '100%',
        height: containerHeight,
        overflow: 'auto',
        position: 'relative'
      }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {visibleImages}
      </div>
    </div>
  );
}

export default VirtualImageGrid;