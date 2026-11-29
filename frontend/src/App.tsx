import { useLocalStorage } from "./hooks/useLocalStorage";
import { Header } from "./components/Header";
import { useQuery } from "@tanstack/react-query";
import { getTelescopes } from "./api/telescope";
import { TelescopeLayout } from "./components/TelescopeLayout";
import { useEffect, useRef, useState } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { EventList } from "./components/EventList";
import { Plot } from "./components/Plot";

export const App = () => {
  const { data } = useQuery({
    queryKey: ["telescopes"],
    queryFn: getTelescopes,
    staleTime: "static",
  });

  const [telescope, setTelescope] = useLocalStorage<string | null>(
    "telescope",
    null,
  );

  const [eventName, setEventName] = useLocalStorage<string | null>(
    "event",
    null,
  );

  // Pixel indices only make sense within a single telescope's layout, so the
  // stack is stored together with the telescope it belongs to
  const [selectedPixels, setSelectedPixels] = useState<{
    telescope: string | null;
    indices: number[];
  } | null>(null);

  const activePixels =
    selectedPixels?.telescope === telescope ? selectedPixels.indices : [];

  const plotsRef = useRef<HTMLDivElement>(null);

  const handlePixelClick = (index: number) => {
    setSelectedPixels((current) => {
      const indices = current?.telescope === telescope ? current.indices : [];
      
      return {
        telescope,
        indices: [index, ...indices.filter((item) => item !== index)],
      };
    });
    // New plots are prepended, so make sure the top of the stack is visible.
    requestAnimationFrame(() => plotsRef.current?.scrollTo({ top: 0 }));
  };

  const handlePlotClose = (index: number) => {
    setSelectedPixels((current) => {
      if (current?.telescope !== telescope) return current;
      return {
        ...current,
        indices: current.indices.filter((item) => item !== index),
      };
    });
  };

  // Auto-select the first telescope if none is selected, or if the selected one is no longer available
  useEffect(() => {
    if (!data?.length) return;

    const currentIsValid =
      telescope !== null && data.some((item) => item.name === telescope);

    if (!currentIsValid) {
      console.log("Auto-selecting", data[0].name);
      setTelescope(data[0].name);
    }
  }, [telescope, data, setTelescope]);

  return (
    <>
      <Header telescope={telescope} setTelescope={setTelescope} />
      <main>
        <Group className="panel-group">
          <Panel
            className="panel"
            collapsible
            defaultSize="25%"
            minSize={100}
            maxSize="50%"
          >
            <EventList
              telescope={telescope}
              eventName={eventName}
              setEventName={setEventName}
              key={telescope}
            />
          </Panel>

          <Separator className="panel-separator" />

          <Panel
            className="panel"
            collapsible
            minSize={100}
          >
            <TelescopeLayout
              telescope={telescope}
              eventName={eventName}
              selectedPixels={activePixels}
              onPixelClick={handlePixelClick}
              key={telescope}
            />
          </Panel>

          <Separator className="panel-separator" />

          <Panel
            className="panel"
            collapsible
            minSize={250}
          >
            <div className="plots" ref={plotsRef}>
              {activePixels.length === 0 ? (
                <Plot
                  telescope={telescope}
                  eventName={eventName}
                  pixelIndex={null}
                />
              ) : (
                activePixels.map((index) => (
                  <Plot
                    key={index}
                    telescope={telescope}
                    eventName={eventName}
                    pixelIndex={index}
                    onClose={() => handlePlotClose(index)}
                  />
                ))
              )}
            </div>
          </Panel>
        </Group>
      </main>
    </>
  );
};
