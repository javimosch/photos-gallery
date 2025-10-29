import { useState, useEffect, useRef } from 'react';
import { ImageData } from '../types';
import VirtualImageGrid from './VirtualImageGrid';
import './ImageGrid.css';

interface ImageGridProps {
  images: ImageData[];
  selectedImages: Set<string>;
  onImageClick: (image: ImageData) => void;
  starredPaths?: Set<string>;
  onToggleStar?: (imagePath: string) => void;
}

function ImageGrid({ images, selectedImages, onImageClick, starredPaths, onToggleStar }: ImageGridProps) {
  const [fullscreenImage, setFullscreenImage] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    if (fullscreenImage === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenImage(null);
      } else if (e.key === 'ArrowLeft') {
        setFullscreenImage(prev => prev === null ? null : Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setFullscreenImage(prev => prev === null ? null : Math.min(images.length - 1, prev + 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        if (fullscreenImage !== null) {
          onImageClick(images[fullscreenImage]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenImage, images, onImageClick]);

  if (images.length === 0) {
    return (
      <div className="image-grid-empty">
        <p>No images found</p>
      </div>
    );
  }

  return (
    <>
      <div className="image-grid-container" ref={containerRef}>
        {dimensions.width > 0 && dimensions.height > 0 && (
          <VirtualImageGrid
            images={images}
            selectedImages={selectedImages}
            onImageClick={onImageClick}
            onImageDoubleClick={setFullscreenImage}
            containerWidth={dimensions.width}
            containerHeight={dimensions.height}
            starredPaths={starredPaths}
            onToggleStar={onToggleStar}
          />
        )}
      </div>

      {fullscreenImage !== null && (
        <div className="fullscreen-viewer" onClick={() => setFullscreenImage(null)}>
          <button className="fullscreen-close" onClick={() => setFullscreenImage(null)}>
            × ESC
          </button>
          <button
            className="fullscreen-nav fullscreen-prev"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenImage(Math.max(0, fullscreenImage - 1));
            }}
            disabled={fullscreenImage === 0}
          >
            ‹
          </button>
          <img
            src={`local-image://${encodeURIComponent(images[fullscreenImage].path)}`}
            alt={images[fullscreenImage].name}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="fullscreen-nav fullscreen-next"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenImage(Math.min(images.length - 1, fullscreenImage + 1));
            }}
            disabled={fullscreenImage === images.length - 1}
          >
            ›
          </button>
          <div className="fullscreen-info">
            <span>{images[fullscreenImage].name}</span>
            <span>{fullscreenImage + 1} / {images.length}</span>
            <span className={selectedImages.has(images[fullscreenImage].path) ? 'selected-badge' : ''}>
              {selectedImages.has(images[fullscreenImage].path) ? '✓ Selected' : 'Press SPACE to select'}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default ImageGrid;