import { useState, useEffect } from 'react';
import { ImageData } from '../types';
import './ImageGrid.css';

interface ImageGridProps {
  images: ImageData[];
  selectedImages: Set<string>;
  onImageClick: (image: ImageData) => void;
}

function ImageGrid({ images, selectedImages, onImageClick }: ImageGridProps) {
  const [fullscreenImage, setFullscreenImage] = useState<number | null>(null);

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
      <div className="image-grid-container">
        <div className="image-grid">
          {images.map((image, index) => (
            <div
              key={image.path}
              className={`image-item ${selectedImages.has(image.path) ? 'selected' : ''}`}
              onClick={() => onImageClick(image)}
              onDoubleClick={() => setFullscreenImage(index)}
            >
            <img
              src={`local-image://${encodeURIComponent(image.path)}`}
              alt={image.name}
              loading="lazy"
            />
            {selectedImages.has(image.path) && (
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
          ))}
        </div>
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