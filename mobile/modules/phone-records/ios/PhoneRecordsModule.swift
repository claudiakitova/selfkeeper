// Reads Health, the calendar, reminders and contacts on this phone, once each is turned on in Selfkeeper and allowed in
// the phone's own question. It only reads: nothing here writes, changes or deletes anything in them, and nothing leaves
// the phone. What it reads goes to src/core/phone.ts, which turns it into days.

import Contacts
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
      let workouts = try await self.workouts(from)
      return ["steps": steps, "sleep": sleep, "moods": moods, "flow": flow, "workouts": workouts]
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

    // ---------- reminders ----------

    Function("remindersAccess") { () -> String in
      Self.access(.reminder)
    }

    AsyncFunction("askReminders") { (promise: Promise) in
      let done: (Bool, Error?) -> Void = { _, _ in promise.resolve(Self.access(.reminder)) }
      if #available(iOS 17.0, *) {
        EKEventStore().requestFullAccessToReminders(completion: done)
      } else {
        EKEventStore().requestAccess(to: .reminder, completion: done)
      }
    }

    // The reminders I ticked off from a time on, and the ones not done yet that are due before `until` (milliseconds)
    AsyncFunction("reminders") { (since: Double, until: Double) async -> [String: Any] in
      guard Self.access(.reminder) == "all" else { return ["done": [], "due": []] }
      let store = EKEventStore()
      let lists = store.calendars(for: .reminder)
      if lists.isEmpty { return ["done": [], "due": []] }
      let from = Date(timeIntervalSince1970: since / 1000)
      let done = await Self.reminders(store, store.predicateForCompletedReminders(withCompletionDateStarting: from, ending: nil, calendars: lists)) { reminder in
        guard let at = reminder.completionDate else { return nil }
        return ["title": reminder.title ?? "", "at": Self.ms(at)]
      }
      let end = Date(timeIntervalSince1970: until / 1000)
      let due = await Self.reminders(store, store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: end, calendars: lists)) { reminder in
        guard let parts = reminder.dueDateComponents, let at = Calendar.current.date(from: parts) else { return nil }
        return ["title": reminder.title ?? "", "at": Self.ms(at), "allDay": parts.hour == nil]
      }
      return ["done": done, "due": due]
    }

    // The reminders not done yet that have no day, each with the day it was made: "It has been on my list since October 18", and the
    // name of its list, so that what I want to buy isn't taken for something to do
    AsyncFunction("waitingReminders") { () async -> [[String: Any]] in
      guard Self.access(.reminder) == "all" else { return [] }
      let store = EKEventStore()
      let lists = store.calendars(for: .reminder)
      if lists.isEmpty { return [] }
      return await Self.reminders(store, store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: lists)) { reminder in
        guard reminder.dueDateComponents == nil, let made = reminder.creationDate else { return nil }
        return ["id": reminder.calendarItemIdentifier, "title": reminder.title ?? "", "made": Self.ms(made), "list": reminder.calendar?.title ?? ""]
      }
    }

    // ---------- contacts ----------

    Function("contactsAccess") { () -> String in
      Self.contactsAccess()
    }

    AsyncFunction("askContacts") { (promise: Promise) in
      CNContactStore().requestAccess(for: .contacts) { _, _ in promise.resolve(Self.contactsAccess()) }
    }

    // Everyone in my contacts who has a birthday or a phone number: the name, the birthday (year 0 when there is none) and
    // the numbers. No address, no note, no picture.
    AsyncFunction("contacts") { () throws -> [[String: Any]] in
      guard Self.contactsAccess() == "all" else { return [] }
      let keys: [CNKeyDescriptor] = [
        CNContactFormatter.descriptorForRequiredKeys(for: .fullName),
        CNContactOrganizationNameKey as CNKeyDescriptor,
        CNContactBirthdayKey as CNKeyDescriptor,
        CNContactPhoneNumbersKey as CNKeyDescriptor,
      ]
      var out: [[String: Any]] = []
      try CNContactStore().enumerateContacts(with: CNContactFetchRequest(keysToFetch: keys)) { contact, _ in
        let name = CNContactFormatter.string(from: contact, style: .fullName) ?? contact.organizationName
        let phones = contact.phoneNumbers.map { $0.value.stringValue }
        var born: [Int] = []
        if let day = contact.birthday, let month = day.month, let number = day.day {
          born = [day.year ?? 0, month, number]
        }
        if name.isEmpty || (phones.isEmpty && born.isEmpty) { return }
        out.append(["name": name, "born": born, "phones": phones])
      }
      return out
    }

    // ---------- the phone ----------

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
    var kinds: Set<HKObjectType> = [HKQuantityType(.stepCount), HKCategoryType(.sleepAnalysis), HKCategoryType(.menstrualFlow), HKObjectType.workoutType()]
    Self.distances.forEach { kinds.insert(HKQuantityType($0)) } // how far a workout went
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

  private static let distances: [HKQuantityTypeIdentifier] = [.distanceWalkingRunning, .distanceCycling, .distanceSwimming]

  /// My workouts: when, what it was in a word, and how far in meters (0 when it doesn't say). Never where: the route on a
  /// map isn't read.
  private func workouts(_ from: Date) async throws -> [[Any]] {
    try await samples(HKObjectType.workoutType(), from).compactMap { sample in
      guard let workout = sample as? HKWorkout else { return nil }
      let far = Self.distances.compactMap { workout.statistics(for: HKQuantityType($0))?.sumQuantity()?.doubleValue(for: .meter()) }.max() ?? 0
      return [Self.ms(workout.startDate), Self.ms(workout.endDate), Self.word(workout.workoutActivityType), far]
    }
  }

  private static func word(_ type: HKWorkoutActivityType) -> String {
    switch type {
    case .running: return "Running"
    case .walking: return "Walking"
    case .hiking: return "Hiking"
    case .cycling: return "Cycling"
    case .swimming: return "Swimming"
    case .yoga: return "Yoga"
    case .pilates: return "Pilates"
    case .barre: return "Barre"
    case .cardioDance, .socialDance: return "Dancing"
    case .traditionalStrengthTraining, .functionalStrengthTraining: return "Strength training"
    case .coreTraining: return "Core training"
    case .highIntensityIntervalTraining: return "Interval training"
    case .elliptical: return "Elliptical"
    case .rowing: return "Rowing"
    case .stairClimbing, .stairs, .stepTraining: return "Stairs"
    case .tennis: return "Tennis"
    case .tableTennis: return "Table tennis"
    case .badminton: return "Badminton"
    case .basketball: return "Basketball"
    case .soccer: return "Soccer"
    case .volleyball: return "Volleyball"
    case .golf: return "Golf"
    case .climbing: return "Climbing"
    case .boxing, .kickboxing: return "Boxing"
    case .martialArts: return "Martial arts"
    case .taiChi: return "Tai chi"
    case .skatingSports: return "Skating"
    case .downhillSkiing, .crossCountrySkiing: return "Skiing"
    case .snowboarding: return "Snowboarding"
    case .surfingSports: return "Surfing"
    case .sailing: return "Sailing"
    case .paddleSports: return "Paddling"
    case .equestrianSports: return "Riding"
    case .jumpRope: return "Jump rope"
    case .flexibility: return "Stretching"
    case .mindAndBody: return "Mind and body"
    case .cooldown: return "Cooldown"
    default: return "Workout"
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
    access(.event)
  }

  private static func access(_ what: EKEntityType) -> String {
    let status = EKEventStore.authorizationStatus(for: what)
    if status == .notDetermined { return "not asked" }
    if #available(iOS 17.0, *) { return status == .fullAccess ? "all" : "none" }
    return status == .authorized ? "all" : "none"
  }

  /// The phone hands reminders over on a thread of its own, so they are turned into plain words there.
  private static func reminders(_ store: EKEventStore, _ which: NSPredicate, _ plain: @escaping (EKReminder) -> [String: Any]?) async -> [[String: Any]] {
    await withCheckedContinuation { (next: CheckedContinuation<[[String: Any]], Never>) in
      _ = store.fetchReminders(matching: which) { found in
        next.resume(returning: (found ?? []).compactMap(plain))
      }
    }
  }

  // ---------- contacts ----------

  /// Only the contacts I picked (iOS 18 and later) count as allowed too: those are the ones it reads.
  private static func contactsAccess() -> String {
    let status = CNContactStore.authorizationStatus(for: .contacts)
    if status == .notDetermined { return "not asked" }
    if #available(iOS 18.0, *), status == .limited { return "all" }
    return status == .authorized ? "all" : "none"
  }

  // ---------- events ----------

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
