# av/da/vis – avalanche data visualization

Fetches and displays station data operated by the avalanche warning service Tyrol,
and puts it next to the daily [avalanche bulletin](https://avalanche.report/).

- **Danger at the station:** each station is located in its EAWS micro-region
  (point-in-polygon on [@eaws/micro-regions](https://gitlab.com/eaws/eaws-regions)) and shows the
  danger level and avalanche problems that apply at its elevation.
- **Measurements supporting the bulletin:** e.g. new snow for a new snow problem, strong gusts
  for a wind slab problem, warmth for a wet snow problem, a 0 °C snow base for gliding snow.
- **Notable conditions:** surface hoar (snow surface below dew point), rain on snow, heavy
  snowfall, storm.
- **Today in Tyrol:** freezing level and lapse rate (linear fit of air temperature against
  altitude), lowest snow-covered station, and records (most new snow, strongest gust, …).
- **Altitude profile:** snow height, new snow, temperatures or gusts plotted against altitude.
- **Group by bulletin, filter, sort**; the view state is kept in the URL
  (`?date=`, `?sort=`, `?group=bulletin`, `?q=`, `?hints=1`, `?outdated=hide`).

## Usage

- https://avdavis.legner.me/

## Author and License

- Author: [simon04](https://github.com/simon04)
- License: [GPL v3](https://github.com/simon04/avdavis/blob/master/LICENSE)
