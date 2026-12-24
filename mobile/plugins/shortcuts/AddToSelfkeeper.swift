// "Add to Selfkeeper", an action for the Shortcuts app: the way in for what the phone hands to no app by itself, messages
// and notes. A shortcut I made or added finds them and passes them on as text, one dictionary a line. The action only puts
// that text into the app's own folder on this phone, and the app reads it when it is open (src/core/shortcut.ts). A run that
// found nothing leaves an empty file, so the app knows it ran.
// Nothing is sent anywhere. "Delete everything" in the app deletes this folder too.

import AppIntents
import Foundation

// Apple turns a build away when a text of an action names one of its products (ITMS-90626), so none here does.
struct AddToSelfkeeper: AppIntent {
  static let title: LocalizedStringResource = "Add to Selfkeeper"
  static let description = IntentDescription("Keeps messages or notes in Selfkeeper on this phone. What is already there counts once.")
  static let openAppWhenRun = false

  @Parameter(title: "Text", description: "One dictionary a line. A message has date, chat, from and text. A note has date, title and note.")
  var text: String?

  static var parameterSummary: some ParameterSummary {
    Summary("Add \(\.$text) to Selfkeeper")
  }

  func perform() async throws -> some IntentResult {
    let folder = try Wanted.place()
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let name = Wanted.name(in: folder)
    try Data((text ?? "").utf8).write(to: folder.appendingPathComponent(name), options: Wanted.locked)
    Wanted.answered(by: name, in: folder)
    return .result()
  }
}
