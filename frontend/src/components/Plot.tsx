import { useEffect, useRef, useState } from "react";
import PlotlyPlot from "react-plotly.js";
import { useQuery } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { getEventData, getEventWaveform } from "../api/event";
import { getTelescopeLayout } from "../api/telescope";
import { Loading } from "./Loading";

const scientificAxis = {
  showline: true,
  linecolor: "black",
  linewidth: 1,
  mirror: true,
  ticks: "inside",
  ticklen: 6,
  tickwidth: 1,
  tickcolor: "black",
  showgrid: false,
  zeroline: false,
  tickfont: { size: 12, color: "black" },
  // Render large values as "1.2×10^6" rather than suffixes like "1.2M".
  exponentformat: "power",
};

export const Plot = ({
  telescope,
  eventName,
  pixelIndex,
  onClose,
}: {
  telescope: string | null;
  eventName: string | null;
  pixelIndex: number | null;
  onClose?: () => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [revision, setRevision] = useState(0);

  // Plotly only reacts to window resizes, so re-render it whenever its
  // container changes size (e.g. when a panel separator is dragged).
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRevision((value) => value + 1));
    });

    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const { data: telescopeLayout, isLoading: isLayoutLoading } = useQuery({
    enabled: !!telescope,
    queryKey: ["telescopeLayout", telescope],
    queryFn: async () => await getTelescopeLayout(telescope!),
    staleTime: "static",
    gcTime: 0,
  });

  // Same as in TelescopeLayout for cache hit
  const { data: eventData, isLoading: isEventDataLoading } = useQuery({
    enabled: !!telescope && !!eventName,
    queryKey: ["event", telescope, eventName],
    queryFn: async () => await getEventData(telescope!, eventName!),
    staleTime: "static",
    gcTime: 0,
  });

  // If the full event data is not ready, we will request a single waveform
  const shouldFetchWaveform =
    !!telescope && !!eventName && pixelIndex !== null && !eventData;

  const { data: waveform, isLoading: isWaveformLoading } = useQuery({
    enabled: shouldFetchWaveform,
    queryKey: ["eventWaveform", telescope, eventName, pixelIndex],
    queryFn: async () =>
      await getEventWaveform(telescope!, eventName!, pixelIndex!),
    staleTime: "static",
    gcTime: 0,
  });

  const renderContent = () => {
    if (!telescope) {
      return <div className="plot-message">Выберите телескоп</div>;
    }

    if (pixelIndex === null) {
      return (
        <div className="plot-message">
          Нажмите на пиксель, чтобы построить график
        </div>
      );
    }

    if (isLayoutLoading) {
      return (
        <div className="plot-message">
          <Loading />
        </div>
      );
    }

    const pixel = telescopeLayout?.pixels?.[pixelIndex];
    if (!pixel) {
      return <div className="plot-message">Нет данных о пикселе</div>;
    }

    if (!eventName) {
      return <div className="plot-message">Выберите событие</div>;
    }

    const pixelEvent = eventData ? eventData[pixelIndex] : waveform;

    if (!pixelEvent?.length) {
      if (isEventDataLoading || isWaveformLoading) {
        return (
          <div className="plot-message">
            <Loading />
          </div>
        );
      }
      return <div className="plot-message">Нет данных о событии</div>;
    }

    const traces = pixelEvent.map((samples, channelIndex) => ({
      x: samples.map((_, sampleIndex) => sampleIndex),
      y: samples,
      type: "scatter",
      mode: "lines",
      name:
        telescopeLayout?.channels?.[channelIndex] ??
        `Канал ${channelIndex + 1}`,
    }));

    return (
      <PlotlyPlot
        revision={revision}
        useResizeHandler
        style={{ width: "100%", height: "100%" }}
        data={traces}
        layout={{
          title: {
            text: `Пиксель ${pixel.name}`,
            font: { size: 16, color: "black" },
          },
          autosize: true,
          // Keeps zoom/pan when the plot is re-rendered on panel resize, but
          // resets it when another pixel or event is selected.
          uirevision: `${telescope}:${eventName}:${pixelIndex}`,
          font: {
            family: "Arial, Helvetica, sans-serif",
            size: 12,
            color: "black",
          },
          margin: { t: 50, b: 60, r: 30, l: 70 },
          xaxis: {
            ...scientificAxis,
            title: { text: "Отсчёт", font: { size: 14, color: "black" } },
          },
          yaxis: {
            ...scientificAxis,
            title: { text: "Амплитуда", font: { size: 14, color: "black" } },
          },
          showlegend: pixelEvent.length > 1,
          legend: { font: { size: 12, color: "black" } },
        }}
        config={{
          responsive: true,
          displaylogo: false,
          toImageButtonOptions: { format: "png", scale: 2 },
        }}
      />
    );
  };

  return (
    <div className="plot" ref={containerRef}>
      {pixelIndex !== null && onClose && (
        <button
          type="button"
          className="plot-close"
          onClick={onClose}
          title="Закрыть график"
          aria-label="Закрыть график"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      )}
      {renderContent()}
    </div>
  );
};
