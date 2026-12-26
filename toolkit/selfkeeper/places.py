"""Where you've been: photo and phone locations named as towns, grouped into visits, and visits away from home into trips.

Towns come from GeoNames (geonames.org, CC BY 4.0): every place with more than 15,000 people, in cities.tsv.gz next to
this file. A location takes the name of the town that best explains it: a big city 15 km away beats a small suburb 3 km
away, but a real town of its own isn't swallowed by a city 30 km off.

Home is worked out for each month from where most of your located days are around it. You can say where you lived in
my_homes.csv (place,from,until), and that wins.
"""
import csv
import gzip
import io
import math
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

if __package__:
    from . import words
else:
    import words

GAP_DAYS = 4          # more days than this between two days in one town starts a new visit
SEARCH_KM = 60        # towns farther than this don't name a location ("near ..." up to NEAR_KM)
NEAR_KM = 150
HOME_KM = 30          # towns this close to home count as home: a day in the next town isn't a trip
_towns, _grid = [], defaultdict(list)


def load():
    if _towns:
        return
    path = Path(__file__).with_name("cities.tsv.gz")
    if not path.is_file():
        return
    for line in gzip.decompress(path.read_bytes()).decode("utf-8").splitlines():
        name, lat, lon, country, people = line.split("\t")
        town = (name, float(lat), float(lon), country, int(people))
        _grid[(math.floor(town[1]), math.floor(town[2]))].append(len(_towns))
        _towns.append(town)


def distance_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1.0, a)))


def town_at(lat, lon):
    """(town, country, km) for a location, or None if no town is within NEAR_KM (or the list is missing)."""
    load()
    if not _towns:
        return None
    reach = 2 if abs(lat) < 60 else 4  # degrees of longitude shrink toward the poles
    best, nearest = None, None
    for dlat in (-1, 0, 1, 2) if NEAR_KM > 111 else (-1, 0, 1):
        for dlon in range(-reach, reach + 1):
            for index in _grid.get((math.floor(lat) + dlat, math.floor(lon) + dlon), ()):
                name, tlat, tlon, country, people = _towns[index]
                km = distance_km(lat, lon, tlat, tlon)
                if nearest is None or km < nearest[2]:
                    nearest = (name, country, km)
                if km <= SEARCH_KM:
                    pull = people / (km + 2) ** 2  # the town that best explains the spot: big and close
                    if best is None or pull > best[0]:
                        best = (pull, name, country, km)
    if best:
        return best[1], best[2], best[3]
    if nearest and nearest[2] <= NEAR_KM:
        return nearest
    return None


def place_label(lat, lon):
    """What the page calls a location: "Lisbon", "near Évora", or coordinates far from any town."""
    found = town_at(lat, lon)
    if found is None:
        return f"{lat:.1f}°, {lon:.1f}°"
    name, _, km = found
    return name if km <= SEARCH_KM else f"near {name}"


_named = defaultdict(list)


def named(place):
    """The towns that have a name, the biggest first: Valencia is one in Venezuela and one in Spain."""
    load()
    if not _named:
        for town in _towns:
            _named[town[0]].append(town)
    return _named.get(place, [])


def spot_of(place, lat, lon):
    """Which of the towns of one name a location is in. None when there is only one of that name."""
    towns = named(place) if place else []
    return min(towns, key=lambda town: distance_km(lat, lon, town[1], town[2])) if len(towns) > 1 and lat is not None and lon is not None else None


def meant(spots):
    """town → the one of that name I was in, by most of my days there. spots: town → {the town of that name: days}."""
    return {place: max(seen, key=seen.get) for place, seen in spots.items() if seen}


def country_of(place, mine=None):
    """The country of a town: of the one I was in (meant), or of the biggest one of that name."""
    town = (mine or {}).get(place) or next(iter(named(place)), None)
    return town[3] if town else ""


_where = {}


def where(place, mine=None):
    """(lat, lon) of a town by its name, the one I was in (meant) or the biggest town of that name, or else the first town
    whose name starts with it ("New York" → New York City), or by another name of it ("Cologne" → Köln). None for a name
    the list doesn't know."""
    town = (mine or {}).get(place) or next(iter(named(place)), None)
    if town:
        return town[1], town[2]
    if place not in _where:
        start = next((t for t in _towns if t[0].startswith(place + " ")), None) \
            or next((town for name in words.town_spellings(place) for town in named(name)), None)
        _where[place] = (start[1], start[2]) if start else None
    return _where[place]


def near_home(place, home, mine=None):
    """Home, or a town within HOME_KM of it: Brooklyn when home is New York, the next town over."""
    if home is None or place == home:
        return place == home
    a, b = where(home, mine), where(place, mine)
    return a is not None and b is not None and distance_km(a[0], a[1], b[0], b[1]) <= HOME_KM


def visits(days_by_place):
    """{place: {day: photos}} → [{place, start, end, days, photos}]: one place's days, split where more than GAP_DAYS
    pass, or where every day in between was spent only somewhere else."""
    places_on = defaultdict(set)
    for place, by_day in days_by_place.items():
        for day in by_day:
            places_on[day].add(place)

    def away_between(place, first, last):
        day = date.fromisoformat(first)
        while (day := day + timedelta(days=1)) < date.fromisoformat(last):
            there = places_on.get(day.isoformat(), set())
            if there and place not in there:
                return True
        return False

    result = []
    for place, by_day in days_by_place.items():
        ordered = sorted(by_day)
        start = previous = ordered[0]
        photos = 0
        for day in ordered + [None]:
            if day is not None and day == start:
                photos += by_day[day]
                continue
            if day is not None and (date.fromisoformat(day) - date.fromisoformat(previous)).days <= GAP_DAYS \
                    and not away_between(place, previous, day):
                photos += by_day[day]
                previous = day
                continue
            result.append({"place": place, "start": start, "end": previous, "photos": photos,
                           "days": (date.fromisoformat(previous) - date.fromisoformat(start)).days + 1})
            if day is not None:
                start = previous = day
                photos = by_day[day]
    return sorted(result, key=lambda visit: visit["start"])


# Home, month by month: each month a town earns HOME_MAIN if most of that month's photo days were there, HOME_SEEN if
# some were, and every move costs MOVE. So another town becomes home after about three months as the main one (two at
# the start or end of your photos), and a trip stays a trip even when it runs over into a second month.
HOME_MAIN = 7
HOME_SEEN = 5
MOVE = 9
# The photos show a home only when they were in one town in three months, or in two with ten days there: a few holidays,
# and nothing else with a place, are no home.
HOME_MONTHS = 3
HOME_DAYS = 10


def said_towns(told, days_by_place):
    """Homes I said, each by the name my photos have for the town: "Питер" and "St Petersburg" are Saint Petersburg,
    "Cologne" is Köln. The beginning of its name stays as I wrote it: New York, for New York City."""
    out = []
    for place, start, end in told:
        same = words.town_among(place, days_by_place)
        out.append((place if not same or same.startswith(place + " ") else same, start, end))
    return out


def months_between(first, last):
    """Every month from first to last ("1982-01" to "1982-03"), both included."""
    year, month = int(first[:4]), int(first[5:7])
    out = []
    while f"{year:04d}-{month:02d}" <= last:
        out.append(f"{year:04d}-{month:02d}")
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return out


def homes(days_by_place, told=(), through=""):
    """month → home town. What you wrote in my_homes.csv wins, for every month of the time you gave, with photos or
    without: a childhood home has no photos with a place, and is home all the same. A home with no end runs to the last
    month there is anything from (`through`, or the last month with photos). Otherwise home is the town your photos keep
    coming back to, month after month: the run of homes that earns the most (see HOME_MAIN), found by trying every town
    in every month."""
    per_month = defaultdict(Counter)
    for place, by_day in days_by_place.items():
        for day in by_day:
            per_month[day[:7]][place] += 1
    months = sorted(per_month)
    months_in, days_in = Counter(), Counter()
    for month in months:
        for place, n in per_month[month].items():
            months_in[place] += 1
            days_in[place] += n
    # the towns in more months first, then more days, so a tie goes to the more familiar town
    towns = sorted(months_in, key=lambda place: (-months_in[place], -days_in[place]))
    score = [0] * len(towns)  # the most a run of homes can earn, ending with each town
    stayed, before = [], []  # month → town → whether that best run had the same home the month before; the best town the month before
    for month in months:
        seen = per_month[month]
        most = max(seen.values())
        best = max(range(len(towns)), key=lambda t: score[t])
        keep = [total >= score[best] - MOVE for total in score]
        score = [(0 if not seen.get(town) else HOME_MAIN if seen[town] == most else HOME_SEEN)
                 + (score[t] if keep[t] else score[best] - MOVE) for t, town in enumerate(towns)]
        stayed.append(keep)
        before.append(best)
    home = [None] * len(months)
    t = max(range(len(towns)), key=lambda u: score[u]) if towns else 0
    for i in range(len(months) - 1, -1, -1):
        home[i] = towns[t]
        if not stayed[i][t]:
            t = before[i]
    lived = any(months_in[town] >= HOME_MONTHS or (months_in[town] == 2 and days_in[town] >= HOME_DAYS) for town in towns)
    result = dict(zip(months, home)) if lived else {}
    newest = max([through[:7]] + months[-1:])
    mine = set()
    for place, start, end in said_towns(told, days_by_place):
        first = start[:7] if len(start) >= 7 else start + "-01"
        last = end[:7] if len(end) >= 7 else (end + "-12" if end else max(newest, first))
        if len(first) != 7 or not first[:4].isdigit() or not first[5:7].isdigit():
            continue
        for month in months_between(first, last):
            result[month] = place
            mine.add(month)
    # months with no photos between two in one town were spent there; when a home I said takes the town on one side of
    # them, the rest of its time stays
    for i in range(1, len(months) if lived else 0):
        if home[i] == home[i - 1] and (months[i] in mine) != (months[i - 1] in mine):
            for month in months_between(months[i - 1], months[i]):
                result.setdefault(month, home[i])
    return dict(sorted(result.items()))


PASSED = 3  # photos


def places_of(visits, mine=None):
    """The places of one trip, in the order I came to them, and after them those I only passed through, like an airport on
    the way: one day, a photo or three, in a country where I stopped nowhere else. A trip is named after its first places,
    and Doha isn't where I went."""
    places = list(dict.fromkeys(visit["place"] for visit in visits))
    brief = {place for place in places
             if all(visit["start"] == visit["end"] and visit["photos"] <= PASSED for visit in visits if visit["place"] == place)}
    country = {place: country_of(place, mine) for place in places}
    passed = [place for place in places if place in brief and country[place]
              and all(country[other] != country[place] for other in places if other != place)]
    stayed = [place for place in places if place not in passed]
    return stayed + passed if any(place not in brief for place in stayed) else places  # only when the rest is more than that


def trips(days_by_place, told_homes=(), notes=(), told_trips=(), mine=None):
    """Visits away from home, joined into trips when one starts within GAP_DAYS of the last one's end.
    notes: (day, text) of your own; one that falls inside a trip describes it.
    told_trips: (from, until, note) from my_trips.csv: visits within those days are one trip, however long the gaps
    between them, and the note, if there is one, describes it.
    mine: which town a name means in this life (meant)."""
    home = homes(days_by_place, told_homes)
    # where a village I said lies isn't known: the town my photos show then is next to it, or all of life there would be trips
    lost = {place for place in home.values() if place not in days_by_place and where(place, mine) is None}
    guess = homes(days_by_place) if lost else home
    away = [visit for visit in visits(days_by_place) for month in [visit["start"][:7]]
            if not near_home(visit["place"], (guess if home.get(month) in lost else home).get(month), mine)]
    journeys = []
    for visit in away:
        if journeys and ((date.fromisoformat(visit["start"]) - date.fromisoformat(journeys[-1]["end"])).days <= GAP_DAYS
                         or any(start <= journeys[-1]["start"] and visit["end"] <= end for start, end, _ in told_trips)):
            journey = journeys[-1]
            journey["end"] = max(journey["end"], visit["end"])
            journey["visits"].append(visit)
        else:
            journeys.append({"start": visit["start"], "end": visit["end"], "visits": [visit]})
    for journey in journeys:
        places = places_of(journey["visits"], mine)
        countries = list(dict.fromkeys(filter(None, (country_of(place, mine) for place in places))))
        journey.update(places=places, countries=countries, photos=sum(visit["photos"] for visit in journey["visits"]),
                       days=(date.fromisoformat(journey["end"]) - date.fromisoformat(journey["start"])).days + 1,
                       note=next((note for start, end, note in told_trips if note and start <= journey["start"] and journey["end"] <= end),
                                 next((text for day, text in notes if len(day) == 10 and journey["start"] <= day <= journey["end"]), "")))
    return journeys


def read_trips(text):
    """my_trips.csv: from,until,note. The days from "from" to "until" (2023-06-02, 2023-06-20) were one trip; the note is
    optional and describes it."""
    told = []
    for row in csv.DictReader(io.StringIO(text)):
        start, end, note = ((row.get(key) or "").strip() for key in ("from", "until", "note"))
        try:
            date.fromisoformat(start), date.fromisoformat(end)
        except ValueError:
            continue
        if start <= end:
            told.append((start, end, note))
    return told


def read_homes(text):
    """my_homes.csv: place,from,until (until can be empty: you still live there). Dates as 2019, 2019-05 or 2019-05-01."""
    told = []
    for row in csv.DictReader(io.StringIO(text)):
        place, start, end = ((row.get(key) or "").strip() for key in ("place", "from", "until"))
        if place and start:
            told.append((place, start, end))
    return told
