import { useEffect, useEffectEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBackward,
  faForward,
  faPlay,
} from "@fortawesome/free-solid-svg-icons";
import { getEventList } from "../api/event";
import { Loading } from "./Loading";

export const EventList = ({
  telescope,
  eventName,
  setEventName,
}: {
  telescope: string | null;
  eventName: string | null;
  setEventName: (name: string | null) => void;
}) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["eventList"],
    queryFn: async () => await getEventList(telescope!),
  });

  const switchEvent = (offset: number) => {
    if (!data?.length || !eventName) return;
    const index = data.findIndex((event) => event.name === eventName);
    const target = index === -1 ? null : data[index + offset];
    if (target) setEventName(target.name);
  };

  const switchEventOnKey = useEffectEvent(switchEvent);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") switchEventOnKey(-1);
      else if (event.key === "ArrowRight") switchEventOnKey(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="event-list">
      <h1>События</h1>
      {isLoading && (
        <div className="panel-message">
          <Loading />
        </div>
      )}
      {isError && (
        <div className="panel-message">Ошибка при загрузке событий</div>
      )}
      {!isLoading && data?.length === 0 && (
        <div className="panel-message">Нет событий</div>
      )}
      {!isLoading && data && data.length > 0 && (
        <ul>
          {data.map((event) => (
            <li
              key={event.name}
              className={event.name === eventName ? "selected" : undefined}
            >
              <button onClick={() => setEventName(event.name)}>
                {event.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="event-list-controls">
        <button onClick={() => switchEvent(-1)} title="Предыдущее событие">
          <FontAwesomeIcon icon={faBackward} />
        </button>
        <button title="Воспроизвести/пауза">
          <FontAwesomeIcon icon={faPlay} />
        </button>
        <button onClick={() => switchEvent(1)} title="Следующее событие">
          <FontAwesomeIcon icon={faForward} />
        </button>
      </div>
    </div>
  );
};
