import { getTelescopeLayout } from "../../api/telescope";
import { getEventData, getEventSummary } from "../../api/event";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { usePanZoom } from "./usePanZoom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCrosshairs } from "@fortawesome/free-solid-svg-icons";
import { Pixel } from "./Pixel";
import { Loading } from "../Loading";
import { buildHeatmapFills } from "./heatmap";

export const TelescopeLayout = ({
  telescope,
  eventName,
  selectedPixels,
  onPixelClick,
}: {
  telescope: string | null;
  eventName: string | null;
  selectedPixels: number[];
  onPixelClick: (index: number) => void;
}) => {
  const {
    svgRef,
    setPixelsRef,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleReset,
    wasPanningRef,
  } = usePanZoom();

  const defaultPixelFill = window
    .getComputedStyle(document.querySelector(":root")!)
    .getPropertyValue("--pixel-fill");

  const { data: telescopeLayout, isLoading: isTelescopeLayoutLoading } =
    useQuery({
      enabled: !!telescope,
      queryKey: ["telescopeLayout", telescope],
      queryFn: async () => await getTelescopeLayout(telescope!),
      staleTime: "static",
      // Drop the layout from the memory as soon as it's no longer displayed.
      gcTime: 0,
    });

  const { data: eventSummary } = useQuery({
    enabled: !!telescope && !!eventName,
    queryKey: ["eventSummary", telescope, eventName],
    queryFn: async () => await getEventSummary(telescope!, eventName!),
    staleTime: "static",
    gcTime: 0,
  });

  // Fetch the full event in parallel. Plot reads it from the same cache entry
  // when a pixel is selected, so the request is not duplicated.
  useQuery({
    enabled: !!telescope && !!eventName,
    queryKey: ["event", telescope, eventName],
    queryFn: async () => await getEventData(telescope!, eventName!),
    staleTime: "static",
    gcTime: 0,
  });

  const heatmapFills = useMemo(() => {
    const pixels = telescopeLayout?.pixels;
    if (!telescopeLayout || !eventSummary || !pixels?.length) {
      return null;
    }
    if (eventSummary.length !== pixels.length) {
      return null;
    }
    return buildHeatmapFills(eventSummary, telescopeLayout.heatmapMode);
  }, [eventSummary, telescopeLayout]);

  if (isTelescopeLayoutLoading) {
    return (
      <div className="panel-message">
        <Loading />
      </div>
    );
  }

  if (!telescopeLayout?.pixels?.length) {
    return <div className="panel-message">Нет данных о пикселях</div>;
  }

  const pixelSize = telescopeLayout.pixelSize || 5;
  const padding = pixelSize * 2;

  const xs = telescopeLayout.pixels.map((p) => p.x);
  const ys = telescopeLayout.pixels.map((p) => p.y);
  const minX = Math.min(...xs) - padding;
  const maxX = Math.max(...xs) + padding;
  const minY = Math.min(...ys) - padding;
  const maxY = Math.max(...ys) + padding;

  const viewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  return (
    <div className="telescope-layout">
      <svg
        ref={svgRef}
        viewBox={viewBox}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <g ref={setPixelsRef} className="pixels">
          {telescopeLayout.pixels.map((pixel, index) => {
            return (
              <Pixel
                shape={telescopeLayout.pixelShape}
                size={pixelSize}
                pixelData={pixel}
                fill={heatmapFills?.[index] ?? defaultPixelFill}
                selected={selectedPixels.includes(index)}
                onClick={() => {
                  if (!wasPanningRef.current) {
                    onPixelClick(index);
                  }
                }}
                key={index}
              />
            );
          })}
        </g>
      </svg>
      <button
        type="button"
        className="home-button"
        onClick={handleReset}
        title="Сбросить отображение"
      >
        <FontAwesomeIcon icon={faCrosshairs} />
      </button>
    </div>
  );
};
