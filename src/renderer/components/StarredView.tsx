import { useMemo, useRef, useState, useEffect } from 'react';
import { ImageData } from '../types';
import VirtualImageGrid from './VirtualImageGrid';
import './StarredView.css';

interface StarredViewProps {
  images: ImageData[];
  starredPaths: Set<string>;
  selectedImages: Set<string>;
  setSelectedImages: (images: Set<string>) => void;
  onToggleStar: (imagePath: string) => void;
}

function StarredView({
  images,
  starredPaths,
  selectedImages,
  setSelectedImages,
  onToggleStar
}: StarredViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const starredImages = useMemo(() => {
    return images.filter(img => starredPaths.has(img.path));
  }, [images, starredPaths]);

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

  const handleImageClick = (image: ImageData) => {
    const newSelected = new Set(selectedImages);
    if (newSelected.has(image.path)) {
      newSelected.delete(image.path);
    } else {
      newSelected.add(image.path);
    }
    setSelectedImages(newSelected);
  };

  return (
    <div className="starred-view">
      <div className="starred-header">
        <h2>⭐ Starred Photos</h2>
        <div className="starred-actions">
          <span className="image-count">
            {starredImages.length} {starredImages.length === 1 ? 'image' : 'images'}
          </span>
          {selectedImages.size > 0 && (
            <button 
              className="clear-selection-btn" 
              onClick={() => setSelectedImages(new Set())}
            >
              Clear Selection ({selectedImages.size})
            </button>
          )}
        </div>
      </div>

      <div className="starred-grid" ref={containerRef}>
        {starredImages.length === 0 ? (
          <div className="starred-empty">
            <p>No starred photos yet</p>
            <p className="hint">Click the star icon (☆) on any photo to add it here</p>
          </div>
        ) : dimensions.width > 0 && dimensions.height > 0 ? (
          <VirtualImageGrid
            images={starredImages}
            selectedImages={selectedImages}
            onImageClick={handleImageClick}
            containerWidth={dimensions.width}
            containerHeight={dimensions.height}
            starredPaths={starredPaths}
            onToggleStar={onToggleStar}
          />
        ) : (
          <div className="loading">Loading...</div>
        )}
      </div>
    </div>
  );
}

export default StarredView;
