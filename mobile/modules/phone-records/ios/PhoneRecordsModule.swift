// Reads Health and the calendar on this phone, once they are turned on in Selfkeeper and allowed in the phone's own
// question. It only reads: nothing here writes, changes or deletes anything in Health or in a calendar, and nothing
// leaves the phone. The numbers go to src/core/phone.ts, which turns them into days.

import EventKit
import ExpoModulesCore
import HealthKit

public class PhoneRecordsModule: Module {
  private let health = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("PhoneRecords")

    // ---------- Health ----------

    Function("hasHealth") { () -> Bool in
      HKHealthStore.isHealthDataAvailable()
    }

    // The phone asks what I allow. It never says what I chose: what I didn't allow reads as empty.
    AsyncFunction("askHealth") { (promise: Promise) in
      self.health.requestAuthorization(toShare: [], read: self.kinds()) { _, error in
        if let error {
          promise.reject("HealthNotAsked", error.localizedDescription)
        } else {
          promise.resolve(nil)
        }
      }
    }

    // Everything from a time on (milliseconds; 0 for all the years there are). Each kind by itself, so one that can't be
    // read (the phone was locked meanwhile, say) fails the whole reading and what was kept stays.
    AsyncFunction("readHealth") { (since: Double) async throws -> [String: Any] in
      let from = Date(timeIntervalSince1970: since / 1000)
      let steps = try await self.steps(from)
      let sleep = try await self.sleep(from)
      let moods = try await self.moods(from)
      let flow = try await self.flow(from)
      return ["steps": steps, "sleep": sleep, "moods": moods, "flow": flow]
    }

    // ---------- calendar ----------

    Function("calendarAccess") { () -> String in
      Self.calendarAccess()
    }

    AsyncFunction("askCalendar") { (promise: Promise) in
      let done: (Bool, Error?) -> Void = { _, _ in promise.resolve(Self.calendarAccess()) }
      if #available(iOS 17.0, *) {
        EKEventStore().requestFullAccessToEvents(completion: done)
      } else {
        EKEventStore().requestAccess(to: .event, completion: done)
      }
    }

    // The calendars I have, without the one the phone makes of my contacts' birthdays
    AsyncFunction("calendars") { () -> [[String: Any]] in
      EKEventStore().calendars(for: .event).filter { $0.type != .birthday }.map {
        ["id": $0.calendarIdentifier, "title": $0.title, "mine": $0.allowsContentModifications && $0.type != .subscription]
      }
    }

    // Events between two times (milliseconds). `each`: every time a repeating event comes; without it the event is there
    // once, with the last time it came as `last`. Canceled ones and the ones I declined are left out.
    AsyncFunction("events") { (from: Double, until: Double, each: Bool) -> [[String: Any]] in
      Self.events(Date(timeIntervalSince1970: from / 1000), Date(timeIntervalSince1970: until / 1000), each: each)
    }

    // Whether the phone says 13:00 or 1:00 PM
    Function("clock24") { () -> Bool in
      !(DateFormatter.dateFormat(fromTemplate: "j", options: 0, locale: Locale.current) ?? "").contains("a")
    }

    // Leaves a file out of the phone's iCloud backup: what comes from Health is never kept in iCloud
    AsyncFunction("leaveOutOfBackup") { (path: URL) throws in
      var file = path
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try file.setResourceValues(values)
    }
  }

  // ---------- Health ----------

  private func kinds() -> Set<HKObjectType> {
    var kinds: Set<HKObjectType> = [HKQuantityType(.stepCount), HKCategoryType(.sleepAnalysis), HKCategoryType(.menstrualFlow)]
    if #available(iOS 18.0, *) {
      kinds.insert(HKObjectType.stateOfMindType())
    }
    return kinds
  }

  /// Steps a day, added up by Health itself: it knows which steps the phone and the watch both counted.
  private func steps(_ from: Date) async throws -> [[Double]] {
    let calendar = Calendar.current
    let start = calendar.startOfDay(for: from)
    return try await withCheckedThrowingContinuation { (next: CheckedContinuation<[[Double]], Error>) in
      let query = HKStatisticsCollectionQuery(
        quantityType: HKQuantityType(.stepCount),
        quantitySamplePredicate: HKQuery.predicateForSamples(withStart: start, end: nil),
        options: .cumulativeSum,
        anchorDate: start,
        intervalComponents: DateComponents(day: 1)
      )
      query.initialResultsHandler = { _, found, error in
        if let error, !Self.isEmpty(error) {
          next.resume(throwing: error)
          return
        }
        next.resume(returning: (found?.statistics() ?? []).compactMap { day in
          day.sumQuantity().map { [Self.ms(day.startDate), $0.doubleValue(for: .count())] }
        })
      }
      self.health.execute(query)
    }
  }

  /// When I was asleep, and which watch or app says so.
  private func sleep(_ from: Date) async throws -> [[Double]] {
    let asleep = Set(HKCategoryValueSleepAnalysis.allAsleepValues.map(\.rawValue))
    var sources: [String: Double] = [:]
    return try await samples(HKCategoryType(.sleepAnalysis), from).compactMap { sample in
      guard let sample = sample as? HKCategorySample, asleep.contains(sample.value) else { return nil }
      let source = sample.sourceRevision.source.bundleIdentifier
      let number = sources[source] ?? Double(sources.count)
      sources[source] = number
      return [Self.ms(sample.startDate), Self.ms(sample.endDate), number]
    }
  }

  /// Moods logged in Health (iOS 18 and later): from 1, very unpleasant, to 7, very pleasant, and whether it is a whole day's.
  private func moods(_ from: Date) async throws -> [[Double]] {
    guard #available(iOS 18.0, *) else { return [] }
    return try await samples(HKObjectType.stateOfMindType(), from).compactMap { sample in
      guard let sample = sample as? HKStateOfMind else { return nil }
      return [Self.ms(sample.startDate), Double(sample.valenceClassification.rawValue), sample.kind == .dailyMood ? 1 : 0]
    }
  }

  /// The days of my period.
  private func flow(_ from: Date) async throws -> [Double] {
    try await samples(HKCategoryType(.menstrualFlow), from).compactMap { sample in
      guard let sample = sample as? HKCategorySample, sample.value != HKCategoryValueMenstrualFlow.none.rawValue else { return nil }
      return Self.ms(sample.startDate)
    }
  }

  private func samples(_ type: HKSampleType, _ from: Date) async throws -> [HKSample] {
    try await withCheckedThrowingContinuation { (next: CheckedContinuation<[HKSample], Error>) in
      let query = HKSampleQuery(
        sampleType: type,
        predicate: HKQuery.predicateForSamples(withStart: from, end: nil),
        limit: HKObjectQueryNoLimit,
        sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]
      ) { _, found, error in
        if let error, !Self.isEmpty(error) {
          next.resume(throwing: error)
        } else {
          next.resume(returning: found ?? [])
        }
      }
      self.health.execute(query)
    }
  }

  /// Not allowed and not there read the same: nothing.
  private static func isEmpty(_ error: Error) -> Bool {
    guard let code = (error as? HKError)?.code else { return false }
    return code == .errorNoData || code == .errorAuthorizationDenied || code == .errorAuthorizationNotDetermined
  }

  private static func ms(_ date: Date) -> Double {
    (date.timeIntervalSince1970 * 1000).rounded()
  }

  // ---------- calendar ----------

  private static func calendarAccess() -> String {
    let status = EKEventStore.authorizationStatus(for: .event)
    if status == .notDetermined { return "not asked" }
    if #available(iOS 17.0, *) { return status == .fullAccess ? "all" : "none" }
    return status == .authorized ? "all" : "none"
  }

  private static func events(_ from: Date, _ until: Date, each: Bool) -> [[String: Any]] {
    guard calendarAccess() == "all" else { return [] }
    let store = EKEventStore()
    let calendars = store.calendars(for: .event).filter { $0.type != .birthday }
    if calendars.isEmpty { return [] } // with none named, the phone would search all of them
    var out: [[String: Any]] = []
    var repeating: [String: Int] = [:] // a repeating event → where it is in `out`
    var seen = Set<String>()
    var begin = from
    // the phone looks at four years at a time at most
    while begin < until {
      let end = min(until, begin.addingTimeInterval(3 * 365 * 86_400))
      let found = store.events(matching: store.predicateForEvents(withStart: begin, end: end, calendars: calendars))
      for event in found.sorted(by: { $0.startDate < $1.startDate }) {
        if event.status == .canceled { continue }
        if event.hasAttendees, event.attendees?.contains(where: { $0.isCurrentUser && $0.participantStatus == .declined }) == true { continue }
        let number = event.calendarItemIdentifier
        let start = ms(event.startDate)
        if !seen.insert("\(number) \(start)").inserted { continue } // one that goes on from one part to the next
        if !each, event.hasRecurrenceRules {
          if let at = repeating[number] {
            out[at]["last"] = start
            continue
          }
          repeating[number] = out.count
        }
        out.append([
          "calendar": event.calendar.calendarIdentifier,
          "title": event.title ?? "",
          "from": start,
          "until": ms(event.endDate),
          "allDay": event.isAllDay,
          "repeats": event.hasRecurrenceRules,
        ])
      }
      begin = end
    }
    return out
  }
}
