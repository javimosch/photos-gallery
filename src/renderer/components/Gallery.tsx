import { useState, useMemo } from 'react';
import { ImageData } from '../types';
import ImageGrid from './ImageGrid';
import SelectionPanel from './SelectionPanel';
import './Gallery.css';

interface GalleryProps {
  images: ImageData[];
  targetFolder: string;
  loading: boolean;
  onRefresh: () => void;
  maxImages: number;
  selectedImages: Set<string>;
  setSelectedImages: (images: Set<string>) => void;
  selectionBasket: ImageData[];
  setSelectionBasket: (basket: ImageData[]) => void;
  selectionMode: boolean;
  setSelectionMode: (mode: boolean) => void;
  starredPaths: Set<string>;
  onToggleStar: (imagePath: string) => void;
}

function Gallery({ 
  images, 
  targetFolder, 
  loading, 
  onRefresh, 
  maxImages,
  selectedImages,
  setSelectedImages,
  selectionBasket,
  setSelectionBasket,
  selectionMode,
  setSelectionMode,
  starredPaths,
  onToggleStar
}: GalleryProps) {
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  // Extract available years and months
  const { years, months } = useMemo(() => {
    const yearSet = new Set<number>();
    const monthMap = new Map<number, Set<number>>();

    images.forEach(img => {
      const year = img.date.getFullYear();
      const month = img.date.getMonth();
      
      yearSet.add(year);
      
      if (!monthMap.has(year)) {
        monthMap.set(year, new Set());
      }
      monthMap.get(year)!.add(month);
    });

    return {
      years: Array.from(yearSet).sort((a, b) => b - a),
      months: selectedYear !== 'all' 
        ? Array.from(monthMap.get(parseInt(selectedYear)) || new Set()).sort((a, b) => b - a)
        : []
    };
  }, [images, selectedYear]);

  // Filter images with max limit
  const filteredImages = useMemo(() => {
    const filtered = images.filter(img => {
      const year = img.date.getFullYear();
      const month = img.date.getMonth();

      if (selectedYear !== 'all' && year !== parseInt(selectedYear)) {
        return false;
      }

      if (selectedMonth !== 'all' && month !== parseInt(selectedMonth)) {
        return false;
      }

      return true;
    });

    // Apply max images limit
    return filtered.slice(0, maxImages);
  }, [images, selectedYear, selectedMonth, maxImages]);

  const handleImageClick = (image: ImageData) => {
    if (!selectionMode) {
      setSelectionMode(true);
    }
    
    const newSelected = new Set(selectedImages);
    if (newSelected.has(image.path)) {
      newSelected.delete(image.path);
    } else {
      newSelected.add(image.path);
    }
    setSelectedImages(newSelected);
  };

  const handleAddToSelection = () => {
    const imagesToAdd = filteredImages.filter(img => selectedImages.has(img.path));
    const existingPaths = new Set(selectionBasket.map(img => img.path));
    const uniqueImages = imagesToAdd.filter(img => !existingPaths.has(img.path));
    setSelectionBasket([...selectionBasket, ...uniqueImages]);
    setSelectedImages(new Set());
  };

  const handleRemoveFromBasket = (index: number) => {
    setSelectionBasket(selectionBasket.filter((_, i) => i !== index));
  };

  const handleClearBasket = () => {
    setSelectionBasket([]);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (loading) {
    return (
      <div className="gallery loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading images...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="gallery">
      <div className={`gallery-main ${selectionMode ? 'selection-active' : ''}`}>
        <div className="gallery-header">
          <div className="filters">
            <div className="filter-group">
              <label>Year:</label>
              <select value={selectedYear} onChange={(e) => {
                setSelectedYear(e.target.value);
                setSelectedMonth('all');
              }}>
                <option value="all">All Years</option>
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            {selectedYear !== 'all' && months.length > 0 && (
              <div className="filter-group">
                <label>Month:</label>
                <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
                  <option value="all">All Months</option>
                  {months.map(month => (
                    <option key={month} value={month}>{monthNames[month]}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="gallery-actions">
            <span className="image-count">
              {filteredImages.length} {filteredImages.length === 1 ? 'image' : 'images'}
              {images.filter(img => {
                const year = img.date.getFullYear();
                const month = img.date.getMonth();
                if (selectedYear !== 'all' && year !== parseInt(selectedYear)) return false;
                if (selectedMonth !== 'all' && month !== parseInt(selectedMonth)) return false;
                return true;
              }).length > maxImages && (
                <span className="limit-warning"> (showing max {maxImages})</span>
              )}
            </span>
            {selectedImages.size > 0 && (
              <>
                <button className="add-to-selection-btn" onClick={handleAddToSelection}>
                  Add {selectedImages.size} to Selection
                </button>
                <button className="clear-selection-btn" onClick={() => setSelectedImages(new Set())}>
                  Clear Selection
                </button>
              </>
            )}
            <button className="refresh-btn" onClick={onRefresh}>
              ↻ Refresh
            </button>
          </div>
        </div>

        <ImageGrid
          images={filteredImages}
          selectedImages={selectedImages}
          onImageClick={handleImageClick}
          starredPaths={starredPaths}
          onToggleStar={onToggleStar}
        />
      </div>

      {selectionMode && (
        <SelectionPanel
          images={selectionBasket}
          targetFolder={targetFolder}
          onRemove={handleRemoveFromBasket}
          onClear={handleClearBasket}
          onClose={() => {
            setSelectionMode(false);
            setSelectedImages(new Set());
          }}
        />
      )}
    </div>
  );
}

export default Gallery;