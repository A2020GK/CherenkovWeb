import { useEffect, useEffectEvent, useState } from "react";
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

  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const events = query
    ? data?.filter((event) => event.name.toLowerCase().includes(query))
    : data;

  const switchEvent = (offset: number) => {
    if (!events?.length) return;
    const index = events.findIndex((event) => event.name === eventName);
    const target =
      index === -1
        ? events[offset > 0 ? 0 : events.length - 1]
        : events[index + offset];
    if (target) setEventName(target.name);
  };

  const switchEventOnKey = useEffectEvent(switchEvent);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft") switchEventOnKey(-1);
      else if (event.key === "ArrowRight") switchEventOnKey(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="event-list">
      <h1>События</h1>
      <div className="event-list-search">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Поиск событий"
        />
      </div>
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
      {!isLoading && data && data.length > 0 && events?.length === 0 && (
        <div className="panel-message">Ничего не найдено</div>
      )}
      {!isLoading && events && events.length > 0 && (
        <ul>
          {events.map((event) => (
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
