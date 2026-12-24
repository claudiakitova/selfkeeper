import XCTest

class Base: XCTestCase {
  let out = ProcessInfo.processInfo.environment["OUT"] ?? "/tmp"
  static var n = 0
  let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let cuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
  let ui = XCUIApplication(bundleIdentifier: "com.apple.ShortcutsUI")
  let web = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let talk = XCUIApplication(bundleIdentifier: "com.apple.MobileSMS")
  let keeper = XCUIApplication(bundleIdentifier: "io.github.claudiakitova.selfkeeper")
  let link = "https://www.icloud.com/shortcuts/295144ecae114563868b84fee972a683"
  var hasApp: Bool { ProcessInfo.processInfo.environment["APP"] == "yes" }

  override func setUp() { continueAfterFailure = true }

  func say(_ words: String) {
    let file = out + "/log.txt"
    let time = ISO8601DateFormatter().string(from: Date()).suffix(9).dropLast()
    let line = "\(time) \(words)\n"
    if let h = FileHandle(forWritingAtPath: file) { h.seekToEndOfFile(); h.write(Data(line.utf8)); try? h.close() }
    else { try? line.write(toFile: file, atomically: true, encoding: .utf8) }
  }

  var all: [(String, XCUIApplication)] { [("board", board), ("cuts", cuts), ("ui", ui), ("keeper", keeper), ("web", web), ("talk", talk)] }

  /// The apps that can be asked something now. On iOS 27 one that just went behind another still says it is in front, and a
  /// question to it hangs for minutes.
  var awake: [(String, XCUIApplication)] {
    let here = all.filter { $0.1.state == .runningForeground }
    let other = here.contains { $0.0 == "cuts" || $0.0 == "talk" || $0.0 == "web" }
    return here.filter { $0.0 != "keeper" || !other }
  }

  func look(_ name: String, tree: Bool = true) {
    Base.n += 1
    let file = out + String(format: "/%02d-", Base.n) + name
    try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: file + ".png"))
    say("look \(Base.n) \(name)")
    guard tree else { return }
    var words = ""
    for (who, app) in awake { words += "=== \(who)\n" + app.debugDescription + "\n" }
    try? words.write(toFile: file + ".txt", atomically: true, encoding: .utf8)
  }

  /// By its words. A button with an icon is called by the icon's name first: "camera, Start with my photos".
  func words(_ labels: [String]) -> NSPredicate {
    NSCompoundPredicate(orPredicateWithSubpredicates: [NSPredicate(format: "label IN %@ OR identifier IN %@", labels, labels)] + labels.map { NSPredicate(format: "label ENDSWITH %@", ", " + $0) })
  }

  func named(_ app: XCUIApplication, _ labels: [String]) -> XCUIElement {
    app.descendants(matching: .any).matching(words(labels)).firstMatch
  }

  /// Starts an app; the first time after the phone was turned on may take longer than the test waits.
  func start(_ app: XCUIApplication) {
    let slow = XCTExpectedFailure.Options(); slow.isStrict = false
    for _ in 1...3 where app.state != .runningForeground { XCTExpectFailure("the first start takes long", options: slow) { app.launch() }; sleep(3) }
  }

  @discardableResult func tap(_ app: XCUIApplication, _ labels: [String], wait: TimeInterval = 6) -> Bool {
    let found = named(app, labels)
    guard found.waitForExistence(timeout: wait) else { say("no \(labels)"); return false }
    say("tap \(found.label) \(found.frame)")
    if found.isHittable { found.tap() } else { found.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    return true
  }

  /// A tap on something that may be further down the page, scrolled to as a hand would.
  @discardableResult func reach(_ app: XCUIApplication, _ labels: [String], wait: TimeInterval = 6) -> Bool { reach(app, named(app, labels), "\(labels)", wait) }

  /// The same for something with these words anywhere in its label, as a line that opens.
  @discardableResult func reach(_ app: XCUIApplication, having words: String, wait: TimeInterval = 6) -> Bool {
    reach(app, app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch, words, wait)
  }

  @discardableResult func reach(_ app: XCUIApplication, _ found: XCUIElement, _ called: String, _ wait: TimeInterval) -> Bool {
    guard found.waitForExistence(timeout: wait) else { say("no \(called)"); return false }
    let end = app.frame.height - 60
    for _ in 1...16 {
      let y = found.frame.midY
      if y > end { app.swipeUp() } else if y < 60 { app.swipeDown() } else { break }
      usleep(500_000)
    }
    say("reach \(found.label) \(found.frame)")
    if found.isHittable { found.tap() } else { found.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    return true
  }

  /// The first of these buttons that is on the screen, whoever shows it; the first of the words before the next.
  @discardableResult func press(_ labels: [String], in asked: [(String, XCUIApplication)]? = nil) -> String? {
    for (who, app) in asked ?? awake {
      guard app.buttons.matching(words(labels)).firstMatch.exists else { continue }
      for label in labels {
        let found = app.buttons.matching(words([label])).firstMatch
        if found.exists {
          say("press \(found.label) in \(who)")
          look("asks", tree: asked == nil)
          if found.exists { found.tap() }
          return label
        }
      }
    }
    return nil
  }

  func go(_ address: String) {
    let slow = XCTExpectedFailure.Options(); slow.isStrict = false
    XCTExpectFailure("the first time takes long", options: slow) { XCUIDevice.shared.system.open(URL(string: address)!) }
  }

  func front() -> String { all.filter { $0.1.state == .runningForeground }.map { $0.0 }.joined(separator: " ") }

  /// What the app kept about bringing my messages in, from its own folder: a question to an app that just went behind
  /// another can hang for minutes, and a file never does.
  func road(_ kind: String = "messages") -> [String: Any] {
    guard let kept = ProcessInfo.processInfo.environment["KEPT"], let data = FileManager.default.contents(atPath: kept + "/lifekeeper/phone.json"),
      let all = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let roads = all["roads"] as? [String: Any] else { return [:] }
    return roads[kind] as? [String: Any] ?? [:]
  }

  func page() { go("selfkeeper://shortcuts?what=messages"); sleep(4); press(["Open"], in: [("board", board)]); sleep(2) }

  /// Says yes to whatever is asked until all the pieces are in, or the time is over.
  func through(_ name: String, seconds: Double) {
    let begun = Date(), end = begun.addingTimeInterval(seconds)
    var before = "", said = "", still = 0
    while Date() < end {
      if press(["Always Allow", "Allow", "Allow Once", "OK"], in: [("board", board)]) != nil { sleep(1); still = 0; continue }
      let now = front()
      if now != before { say("front: \(now)"); if still < 3 { look("\(name)-\(now.replacingOccurrences(of: " ", with: "+"))", tree: false) }; before = now }
      let kept = road()
      func number(_ key: String) -> Double { (kept[key] as? NSNumber)?.doubleValue ?? 0 }
      func yes(_ key: String) -> Bool { (kept[key] as? Bool) ?? false }
      func day(_ key: String) -> String {
        let ms = number(key)
        if ms == 0 { return "never" }
        return String(ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: ms / 1000)).dropLast(4))
      }
      var parts: [String] = []
      parts.append(number("started") > 0 ? "waiting" : "not waiting")
      parts.append("from " + day("from") + " to " + day("at"))
      if number("to") > 0 { parts.append("a stretch from " + day("begin") + " to " + day("to")) }
      parts.append("more \(yes("more")), going \(yes("going")), own \(yes("own")), auto \(yes("auto"))")
      parts.append("took \(Int(number("took") / 1000)) s")
      parts.append("end " + ((kept["end"] as? String) ?? "none"))
      let words: String = parts.joined(separator: ", ")
      if words != said { say("kept: \(words)"); said = words; still = 0 }
      let busy = number("started") > 0 || (yes("going") && (yes("more") || number("to") > 0))
      still = busy ? 0 : still + 1
      if still > 14 { break }
      usleep(400_000)
    }
    say("\(name) took \(Int(Date().timeIntervalSince(begun))) seconds\(Date() < end ? "" : ", and wasn't over")")
    sleep(2); look("\(name)-end")
  }

  /// Which page is open, by the words that are only there.
  func place() -> String {
    for words in ["My messages", "Add a line about me", "Add to my digital self"] where keeper.staticTexts[words].exists || keeper.buttons[words].exists { return words }
    return "another page"
  }
}
