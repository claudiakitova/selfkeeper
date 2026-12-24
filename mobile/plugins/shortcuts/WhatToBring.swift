// "Days of messages" and "Days of notes", two actions for the Shortcuts app. The shortcut "Bring to Selfkeeper" asks them
// how many days back to look, so one shortcut serves the first time, every time after, and a run that nobody asked for.
// The app writes what it wants into its own folder (src/data/shortcuts.ts: want.json); these read it. Nothing wanted, or
// everything deleted, is 0 days: then the shortcut finds nothing, and nothing comes in. What was asked is written down
// beside it (asked), so "Add to Selfkeeper" can say which answer it is.

import AppIntents
import Foundation
import UIKit

// Apple turns a build away when a text of an action names one of its products (ITMS-90626), so none here does.
enum Wanted {
  /// How many days back, counted from now. want.json has for each kind the second it starts at, and the second before
  /// which it wants nothing new.
  static func days(_ kind: String) async -> Int {
    guard let folder = try? place() else { return 0 }
    var days = 0
    let now = Date().timeIntervalSince1970
    if let data = try? Data(contentsOf: folder.appendingPathComponent("want.json")),
      let want = (try? JSONSerialization.jsonObject(with: data)) as? [String: [Double]],
      let times = want[kind], times.count == 2, now >= times[1]
    {
      days = min(36_500, max(1, Int(((now - times[0]) / 86_400).rounded(.up))))
    }
    // Whether Selfkeeper is on the screen now. A shortcut I start puts Shortcuts there first, so only the phone's own
    // automation asks while Selfkeeper is
    let open = await MainActor.run { UIApplication.shared.applicationState == .active }
    // no folder: everything was deleted, and there is nothing to write down
    try? Data("\(kind)-\(days)\(open ? "-open" : "")".utf8).write(to: folder.appendingPathComponent("asked"), options: locked)
    return days
  }

  /// The name for what is handed over now: what was asked for last, once, and the time. Without a question before it, it is
  /// from a shortcut of the person's own.
  static func name(in folder: URL) -> String {
    let asked = folder.appendingPathComponent("asked")
    guard let data = try? Data(contentsOf: asked), let words = String(data: data, encoding: .utf8) else { return "\(UUID().uuidString).txt" }
    try? FileManager.default.removeItem(at: asked)
    return "\(words)-\(Int(Date().timeIntervalSince1970 * 1000)).txt"
  }

  /// What was asked for is here: nothing more is wanted of that kind until the app has read it and says so. The phone may
  /// run the shortcut again the moment the app opens, before that, and would find all of it once more.
  static func answered(by name: String, in folder: URL) {
    let said = name.split(separator: "-")
    let file = folder.appendingPathComponent("want.json")
    guard said.count >= 3, said[1] != "0", let data = try? Data(contentsOf: file),
      var want = (try? JSONSerialization.jsonObject(with: data)) as? [String: [Double]]
    else { return }
    want[String(said[0])] = nil
    if let left = try? JSONSerialization.data(withJSONObject: want) { try? left.write(to: file, options: locked) }
  }

  static func place() throws -> URL {
    try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent("lifekeeper", isDirectory: true)
      .appendingPathComponent("from-shortcuts", isDirectory: true)
  }

  // a shortcut can run by itself while the phone is locked, so these files open after the first unlock
  static let locked: Data.WritingOptions = [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
}

struct DaysOfMessages: AppIntent {
  static let title: LocalizedStringResource = "Days of messages"
  static let description = IntentDescription("How many days back Selfkeeper wants messages from. 0 when it wants none.")
  static let openAppWhenRun = false

  func perform() async throws -> some IntentResult & ReturnsValue<Int> {
    .result(value: await Wanted.days("messages"))
  }
}

struct DaysOfNotes: AppIntent {
  static let title: LocalizedStringResource = "Days of notes"
  static let description = IntentDescription("How many days back Selfkeeper wants notes from. 0 when it wants none.")
  static let openAppWhenRun = false

  func perform() async throws -> some IntentResult & ReturnsValue<Int> {
    .result(value: await Wanted.days("notes"))
  }
}
