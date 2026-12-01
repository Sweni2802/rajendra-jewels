import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Play,
  Film,
} from 'lucide-react';
import { isVideoUrl } from '../pages/admin/AdminProductEdit';

export default function ImageZoomModal({
  isOpen,
  images = [],
  initialIndex = 0,
  onClose,
  productTitle = '',
  productSubtitle = '',
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);
  const containerRef = useRef(null);

  // Sync index when opened
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setScale(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, initialIndex]);

  // Lock body scroll when open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const handleZoomIn = useCallback(() => {
    setScale((prev) => Math.min(4, +(prev + 0.5).toFixed(2)));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => {
      const next = Math.max(0.5, +(prev - 0.5).toFixed(2));
      if (next <= 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext, handleZoomIn, handleZoomOut, resetZoom]);

  // Mouse wheel zoom
  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    setScale((prev) => {
      const next = Math.min(4, Math.max(0.5, +(prev + delta).toFixed(2)));
      if (next <= 1) {
        setPosition({ x: 0, y: 0 });
      }
      return next;
    });
  };

  // Dragging to pan when zoomed
  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    didDragRef.current = false;
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!isDragging || scale <= 1) return;
    didDragRef.current = true;
    setPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Click image to toggle zoom
  const handleImageClick = (e) => {
    e.stopPropagation();
    if (didDragRef.current) return;
    if (scale === 1) {
      setScale(2);
    } else {
      resetZoom();
    }
  };

  // Touch support for mobile panning
  const touchStartRef = useRef({ x: 0, y: 0 });
  const handleTouchStart = (e) => {
    if (scale <= 1 || e.touches.length !== 1) return;
    setIsDragging(true);
    didDragRef.current = false;
    touchStartRef.current = {
      x: e.touches[0].clientX - position.x,
      y: e.touches[0].clientY - position.y,
    };
  };

  const handleTouchMove = (e) => {
    if (!isDragging || scale <= 1 || e.touches.length !== 1) return;
    didDragRef.current = true;
    setPosition({
      x: e.touches[0].clientX - touchStartRef.current.x,
      y: e.touches[0].clientY - touchStartRef.current.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex] || images[0];

  return (
    <div
      className="fixed inset-0 z-[200] bg-black/95 text-white flex flex-col justify-between select-none animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      {/* Top Header Controls */}
      <header className="relative z-20 flex items-center justify-between px-4 sm:px-8 py-4 bg-gradient-to-b from-black/80 to-transparent">
        {/* Product Info */}
        <div className="flex flex-col min-w-0 pr-4">
          <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold truncate">
            {productTitle || 'Rajendra Diamond Jewels'}
          </span>
          {productSubtitle && (
            <span className="text-[11px] text-gray-300 truncate">
              {productSubtitle}
            </span>
          )}
        </div>

        {/* Center Toolbar: Zoom Controls for Photos or Video Showcase Badge */}
        {isVideoUrl(currentImage) ? (
          <div className="flex items-center gap-1.5 bg-neutral-900/90 border border-[#D4AF37]/60 px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-lg text-[#D4AF37] text-xs font-semibold uppercase tracking-wider">
            <Film size={14} />
            <span>Video Showcase</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 bg-neutral-900/90 border border-neutral-700/80 px-2 py-1 rounded-full backdrop-blur-md shadow-lg">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={scale <= 0.5}
              className="p-1.5 rounded-full hover:bg-neutral-800 disabled:opacity-30 disabled:hover:bg-transparent text-gray-200 hover:text-white transition-colors cursor-pointer"
              title="Zoom Out (-)"
            >
              <ZoomOut size={16} />
            </button>

            <button
              type="button"
              onClick={resetZoom}
              className="px-2 text-xs font-mono font-medium text-gray-200 hover:text-[#D4AF37] transition-colors cursor-pointer min-w-[50px] text-center"
              title="Reset Zoom (1:1)"
            >
              {Math.round(scale * 100)}%
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={scale >= 4}
              className="p-1.5 rounded-full hover:bg-neutral-800 disabled:opacity-30 disabled:hover:bg-transparent text-gray-200 hover:text-white transition-colors cursor-pointer"
              title="Zoom In (+)"
            >
              <ZoomIn size={16} />
            </button>

            <div className="w-px h-4 bg-neutral-700 mx-1" />

            <button
              type="button"
              onClick={resetZoom}
              className="p-1.5 rounded-full hover:bg-neutral-800 text-gray-300 hover:text-white transition-colors cursor-pointer"
              title="Reset (0)"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        )}

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-neutral-900/80 border border-neutral-700 hover:bg-neutral-800 hover:text-[#D4AF37] transition-all cursor-pointer shadow-md"
          title="Close (Esc)"
          aria-label="Close viewer"
        >
          <X size={20} />
        </button>
      </header>

      {/* Main Stage (Photo Zoom or Full Video Player) */}
      <main
        ref={containerRef}
        onWheel={isVideoUrl(currentImage) ? undefined : handleWheel}
        onMouseDown={isVideoUrl(currentImage) ? undefined : handleMouseDown}
        onMouseMove={isVideoUrl(currentImage) ? undefined : handleMouseMove}
        onMouseUp={isVideoUrl(currentImage) ? undefined : handleMouseUp}
        onTouchStart={isVideoUrl(currentImage) ? undefined : handleTouchStart}
        onTouchMove={isVideoUrl(currentImage) ? undefined : handleTouchMove}
        onTouchEnd={isVideoUrl(currentImage) ? undefined : handleTouchEnd}
        onClick={onClose}
        className={`relative flex-1 w-full flex items-center justify-center overflow-hidden p-4 sm:p-8 ${
          isVideoUrl(currentImage)
            ? 'cursor-default'
            : scale > 1
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-zoom-in'
        }`}
      >
        <div
          onClick={isVideoUrl(currentImage) ? (e) => e.stopPropagation() : handleImageClick}
          style={
            isVideoUrl(currentImage)
              ? undefined
              : {
                  transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                  transition: isDragging ? 'none' : 'transform 0.18s ease-out',
                  transformOrigin: 'center center',
                }
          }
          className="relative max-w-full max-h-full flex items-center justify-center shrink-0"
        >
          {isVideoUrl(currentImage) ? (
            <video
              key={currentImage}
              src={currentImage}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-[82vh] max-w-[90vw] object-contain rounded-xs shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={currentImage}
              alt={productTitle}
              className="max-h-[82vh] max-w-[90vw] object-contain rounded-xs shadow-2xl pointer-events-none"
              draggable={false}
            />
          )}
        </div>

        {/* Previous Button */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-700 text-white hover:text-[#D4AF37] flex items-center justify-center transition-all shadow-xl cursor-pointer z-30"
            title="Previous (Left Arrow)"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        {/* Next Button */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-700 text-white hover:text-[#D4AF37] flex items-center justify-center transition-all shadow-xl cursor-pointer z-30"
            title="Next (Right Arrow)"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </main>

      {/* Bottom Footer / Thumbnail Strip */}
      <footer className="relative z-20 flex flex-col items-center gap-2 px-4 py-3 bg-gradient-to-t from-black/90 to-transparent">
        {images.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 px-2">
            {images.map((imgUrl, idx) => {
              const isThumbVid = isVideoUrl(imgUrl);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    resetZoom();
                  }}
                  className={`relative w-14 h-14 rounded-xs overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                    currentIndex === idx
                      ? 'border-[#D4AF37] scale-105 shadow-md'
                      : 'border-neutral-700 opacity-60 hover:opacity-100 hover:border-neutral-500'
                  }`}
                  title={isThumbVid ? "View video" : "View photo"}
                >
                  {isThumbVid ? (
                    <div className="relative w-full h-full flex items-center justify-center bg-black">
                      <video src={imgUrl} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <Play size={12} className="text-white fill-white" />
                      </div>
                    </div>
                  ) : (
                    <img
                      src={imgUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-3 text-[11px] text-gray-400">
          <span>
            {currentIndex + 1} of {images.length}
          </span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline">
            {isVideoUrl(currentImage)
              ? 'Video playback controls enabled • Esc to exit'
              : 'Click image or scroll to zoom • Drag to pan when zoomed • Esc to exit'}
          </span>
        </div>
      </footer>
    </div>
  );
}
