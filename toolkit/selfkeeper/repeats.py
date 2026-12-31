"""The days a repeating event of a calendar file comes on: "every Tuesday", "the last Friday of the month", "every two weeks until
June" (RRULE in RFC 5545). A rule with a part this doesn't know gives nothing, and the event stands on its first day alone.

The same in mobile/src/core/repeats.ts."""
import calendar
import re
from datetime import date, timedelta

MOST = 12000  # a day in thirty years
WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"]
KNOWN = {"FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "BYSETPOS", "WKST"}
BY_DAY = re.compile(r"([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)")
INTEGERS = re.compile(r"[+-]?\d+(?:,[+-]?\d+)*")


def integers(value):
    if value is None:
        return []
    return [int(one) for one in value.split(",")] if INTEGERS.fullmatch(value) else None


def repeat_days(rule, start, time, last, until=None):
    """Every day after `start` that the rule names, up to `last`. `until` is the end the rule itself gives, on the event's own clock:
    the day, and the time when it has one. `time` is the event's ("" when it takes the whole day). COUNT counts the first day too."""
    parts = dict(part.partition("=")[::2] for part in rule.strip().upper().split(";") if part)
    if set(parts) - KNOWN:
        return []
    often = parts.get("FREQ", "")
    step, count = parts.get("INTERVAL", "1"), parts.get("COUNT", str(10 ** 9))
    month_days, months, places = (integers(parts.get(key)) for key in ("BYMONTHDAY", "BYMONTH", "BYSETPOS"))
    on = [BY_DAY.fullmatch(one) for one in parts["BYDAY"].split(",")] if "BYDAY" in parts else []
    if often not in ("DAILY", "WEEKLY", "MONTHLY", "YEARLY") or not step.isdigit() or not count.isdigit() or int(step) < 1 or int(count) < 1 \
            or month_days is None or months is None or places is None or not all(on):
        return []
    step, count = int(step), int(count)
    by_day = [(int(one.group(1) or 0), WEEKDAYS.index(one.group(2))) for one in on]
    if any(nth for nth, _ in by_day) and often in ("DAILY", "WEEKLY"):
        return []
    if often == "YEARLY" and by_day and not months:  # the 20th Monday of a year
        return []
    first, end = date.fromisoformat(start), date.fromisoformat(last)
    if until:
        end = min(end, date.fromisoformat(until[0]) - timedelta(days=1 if until[1] and time and time > until[1] else 0))
    monday = WEEKDAYS.index(parts["WKST"]) if parts.get("WKST") in WEEKDAYS else 0
    week = first - timedelta(days=(first.weekday() - monday) % 7)

    def in_month(year, month):
        """The days of a month that the rule names."""
        long = calendar.monthrange(year, month)[1]
        wanted = [long + 1 + n if n < 0 else n for n in month_days] if month_days else None if by_day else [first.day]
        out = []
        for n in range(1, long + 1):
            its = date(year, month, n)
            if wanted is not None and n not in wanted:
                continue
            if by_day and not any(day == its.weekday() and (not nth or ((n + 6) // 7 == nth if nth > 0 else (long - n + 7) // 7 == -nth)) for nth, day in by_day):
                continue
            out.append(its)
        return out

    def period(k):
        if often == "DAILY":
            its = first + timedelta(days=k * step)
            long = calendar.monthrange(its.year, its.month)[1]
            fits = (not by_day or any(day == its.weekday() for _, day in by_day)) and \
                   (not month_days or any((long + 1 + n if n < 0 else n) == its.day for n in month_days))
            return its, [its] if fits else []
        if often == "WEEKLY":
            start_ = week + timedelta(days=7 * k * step)
            its = [day for _, day in by_day] if by_day else [first.weekday()]
            return start_, [one for one in (start_ + timedelta(days=n) for n in range(7)) if one.weekday() in its]
        if often == "MONTHLY":
            year, month = divmod(first.year * 12 + first.month - 1 + k * step, 12)
            return date(year, month + 1, 1), in_month(year, month + 1)
        year = first.year + k * step
        return date(year, 1, 1), [day for month in (sorted(months) if months else range(1, 13) if month_days else [first.month]) if 1 <= month <= 12 for day in in_month(year, month)]

    out, told = [], 1  # the first day is one
    for k in range(MOST):
        try:
            begins, its = period(k)
        except (OverflowError, ValueError):  # past the year 9999
            break
        if begins > end:
            break
        if often != "YEARLY" and months:
            its = [day for day in its if day.month in months]
        if places:
            its = [day for n, day in enumerate(its) if n + 1 in places or n - len(its) in places]
        for day in its:
            if day <= first:
                continue
            if day > end or told >= count or len(out) >= MOST:
                return out
            out.append(day.isoformat())
            told += 1
    return out
