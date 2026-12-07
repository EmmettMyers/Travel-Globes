import { useEffect } from 'react';
import L from 'leaflet';

interface LeafletMapInternal extends L.Map {
  _stop: () => void;
  _moveStart: (zoomChanged?: boolean, noMoveStart?: boolean) => this;
  _move: (
    center: L.LatLngExpression,
    zoom?: number,
    data?: { pinch?: boolean; round?: boolean },
    suppressEvent?: boolean
  ) => this;
  _moveEnd: (zoomChanged?: boolean) => this;
  _animatingZoom?: boolean;
}

const PINCH_SENSITIVITY = 0.014;
const SCROLL_SENSITIVITY = 0.0055;
const MAX_EVENT_ZOOM_DELTA = 1.5;
const SMOOTHING_SPEED = 20;
const SETTLE_EPSILON = 0.002;
const SETTLE_IDLE_MS = 80;

/**
 * Replaces Leaflet's stepped ScrollWheelZoom (which drops trackpad events during
 * its 250ms CSS zoom animation lock) with continuous, frame-rate-independent
 * zooming around the cursor for trackpad pinch, two-finger scroll, and mouse wheel.
 */
export function useSmoothWheelZoom(map: L.Map): void {
  useEffect(() => {
    const internalMap = map as LeafletMapInternal;
    const container = map.getContainer();

    let isZooming = false;
    let isOurMoveStart = false;
    let targetZoom = map.getZoom();
    let currentZoom = targetZoom;
    let cursorPoint: L.Point | null = null;
    let anchorLatLng: L.LatLng | null = null;
    let rafId: number | null = null;
    let lastFrameTime = 0;
    let lastWheelTime = 0;

    const cancelZoomLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      isZooming = false;
    };

    const computeAnchoredCenter = (zoom: number): L.LatLng => {
      const viewHalf = map.getSize().divideBy(2);
      const offset = cursorPoint!.subtract(viewHalf);
      return map.unproject(
        map.project(anchorLatLng!, zoom).subtract(offset),
        zoom
      );
    };

    const step = (now: number) => {
      if (!isZooming || !cursorPoint || !anchorLatLng) {
        rafId = null;
        return;
      }

      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      const diff = targetZoom - currentZoom;
      const isSettled =
        Math.abs(diff) < SETTLE_EPSILON && now - lastWheelTime > SETTLE_IDLE_MS;

      if (isSettled) {
        currentZoom = targetZoom;
        const finalCenter = computeAnchoredCenter(currentZoom);
        isZooming = false;
        rafId = null;
        internalMap._move(finalCenter, currentZoom, { round: false });
        internalMap._moveEnd(true);
        return;
      }

      const alpha = 1 - Math.exp(-dt * SMOOTHING_SPEED);
      currentZoom = Math.abs(diff) < 0.001 ? targetZoom : currentZoom + diff * alpha;

      const nextCenter = computeAnchoredCenter(currentZoom);
      internalMap._move(nextCenter, currentZoom, { pinch: true, round: false });
      rafId = window.requestAnimationFrame(step);
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (internalMap._animatingZoom) return;

      let rawDeltaY = e.deltaY;
      if (e.deltaMode === 1) {
        rawDeltaY *= 33;
      } else if (e.deltaMode === 2) {
        rawDeltaY *= 300;
      }

      if (rawDeltaY === 0) return;

      const sensitivity = e.ctrlKey ? PINCH_SENSITIVITY : SCROLL_SENSITIVITY;
      const zoomDelta = Math.max(
        -MAX_EVENT_ZOOM_DELTA,
        Math.min(MAX_EVENT_ZOOM_DELTA, -rawDeltaY * sensitivity)
      );

      const minZoom = map.getMinZoom();
      const maxZoom = map.getMaxZoom();
      const clampZoom = (z: number) => Math.max(minZoom, Math.min(maxZoom, z));

      const point = map.mouseEventToContainerPoint(e);
      cursorPoint = point;
      anchorLatLng = map.containerPointToLatLng(point);

      if (!isZooming) {
        currentZoom = map.getZoom();
        targetZoom = clampZoom(currentZoom + zoomDelta);
        if (Math.abs(targetZoom - currentZoom) < 1e-4) return;

        isZooming = true;
        internalMap._stop();
        isOurMoveStart = true;
        internalMap._moveStart(true, false);
        isOurMoveStart = false;

        lastFrameTime = performance.now();
        lastWheelTime = lastFrameTime;
        rafId = window.requestAnimationFrame(step);
      } else {
        targetZoom = clampZoom(targetZoom + zoomDelta);
        lastWheelTime = performance.now();
      }
    };

    const handleExternalMove = () => {
      if (isZooming && !isOurMoveStart) {
        cancelZoomLoop();
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    map.on('dragstart', cancelZoomLoop);
    map.on('movestart', handleExternalMove);

    return () => {
      cancelZoomLoop();
      container.removeEventListener('wheel', handleWheel);
      map.off('dragstart', cancelZoomLoop);
      map.off('movestart', handleExternalMove);
    };
  }, [map]);
}
