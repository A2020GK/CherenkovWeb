import pandas as pd

from .. import (
    DATA_DIR,
    TELESCOPES_DIR,
    Event,
    EventData,
    EventSummary,
    EventWaveform,
    ParsedEvent,
    Pixel,
    Telescope,
    TelescopeLayout,
    register_telescope,
)

CHANNELS = ("a1", "a2", "a3", "a4", "d1", "d2", "d3", "d4", "trigger")
HISCORE_DATA_DIR = DATA_DIR / "HiSCORE"


class HiSCOREEvent(ParsedEvent):
    def __init__(self, stations: list[tuple[EventWaveform, float] | None]):
        self._stations = stations

    def _sample_count(self) -> int:
        for station in self._stations:
            if station is not None:
                return len(station[0][0])
        return 0

    def event(self) -> EventData:
        sample_count = self._sample_count()
        data: EventData = [
            station[0] if station is not None else [[0.0] * sample_count for _ in CHANNELS]
            for station in self._stations
        ]
        return data

    def compute_summary(self) -> EventSummary:
        summary: EventSummary = [
            station[1] if station is not None else 0.0 for station in self._stations
        ]
        return summary

    def waveform(self, pixel: int) -> EventWaveform:
        if pixel < 0 or pixel >= len(self._stations):
            raise IndexError(pixel)
        station = self._stations[pixel]
        if station is not None:
            return station[0]
        return [[0.0] * self._sample_count() for _ in CHANNELS]


@register_telescope
class HiSCORETelescope(Telescope):
    name: str = "hiscore"
    display_name: str = "HiSCORE"

    def read_event_index(self) -> list[list[tuple[int, int, float]]]:
        lines = [
            line.split()
            for line in (HISCORE_DATA_DIR / "hiscore.draw").read_text().splitlines()
            if line.strip()
        ]
        events = []
        index = 0

        while index < len(lines):
            station_count = int(lines[index][0])
            events.append(
                [
                    (int(row[0]), int(row[1]), float(row[5]))
                    for row in lines[index + 1 : index + station_count + 1]
                ]
            )
            index += station_count + 1

        return events

    @property
    def layout(self) -> TelescopeLayout:
        coords = pd.read_csv(
            TELESCOPES_DIR / "hiscore" / "hiscore_coords.txt",
            sep=r"\s+",
            header=None,
        )

        pixels = []
        for _, row in coords.iterrows():
            pixels.append(
                Pixel(
                    name=str(int(row[0])),
                    x=-row[2],
                    y=-row[1],
                )
            )

        return TelescopeLayout(
            pixels=pixels,
            pixel_size=50,
            pixel_shape="circle",
            channels=list(CHANNELS),
        )

    @property
    def event_list(self) -> list[Event]:
        return [
            Event(name=str(index), timestamp=0.0)
            for index, _ in enumerate(self.read_event_index(), start=1)
        ]

    def _read_station_event(self, station: int, event_id: int) -> EventWaveform:
        path = HISCORE_DATA_DIR / f"station_{station:02d}.dat"
        lines = path.read_text().splitlines()
        index = next(
            index
            for index, line in enumerate(lines)
            if line.split() and line.split()[0] == str(event_id)
        )
        return [
            [float(value) for value in channel.split()[1:]]
            for channel in lines[index + 1 : index + len(CHANNELS) + 1]
        ]

    def parse_event(self, name: str) -> HiSCOREEvent:
        stations = self.read_event_index()[int(name) - 1]
        station_data = {
            station: (self._read_station_event(station, event_id), value)
            for station, event_id, value in stations
        }
        return HiSCOREEvent([station_data.get(int(pixel.name)) for pixel in self.layout.pixels])
