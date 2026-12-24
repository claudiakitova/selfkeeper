import XCTest

/// Apple's own accessibility check over the app's screens, on the made-up life: what has no name, what is too small to
/// tap, what has too little contrast, what is cut off, what doesn't grow with the text.
final class Audit: Base {
  var how: String { ProcessInfo.processInfo.environment["HOW"] ?? "light" }

  let screens: [(String, String)] = [
    ("today", "today"), ("story", "story"), ("people", "people"), ("me", ""), ("ask", "ask"), ("ask-year", "ask?q=What%20will%20my%202027%20be%20like%3F"),
    ("ask-march", "ask?q=What%20will%20March%20be%20like%3F"), ("ask-leo", "ask?q=How%20did%20I%20meet%20Leo%3F"), ("ahead", "ahead"), ("bet", "bet"), ("person", "person/Anna%20Berg"), ("year", "year/2023"), ("month", "month/2023-07"),
    ("day", "day/2021-03-14"), ("calendar", "calendar"), ("think", "think"), ("self", "self"), ("about", "about"), ("more", "more"), ("settings", "settings"),
    ("sofar", "sofar"), ("kept", "kept"), ("homes", "homes"), ("question", "question"), ("remembered", "remembered"), ("well", "well"), ("health", "health"),
    ("good", "good"), ("hard", "hard"), ("help", "help"), ("contacts", "contacts"), ("reminders", "reminders"), ("undated", "undated"), ("shortcuts", "shortcuts?what=messages"), ("add", "add"), ("note", "note"), ("twin", "twin"),
  ]

  func kind(_ type: XCUIAccessibilityAuditType) -> String {
    let all: [(XCUIAccessibilityAuditType, String)] = [(.contrast, "contrast"), (.elementDetection, "element"), (.hitRegion, "small to tap"), (.sufficientElementDescription, "no name"), (.dynamicType, "text size"), (.textClipped, "cut off"), (.trait, "trait")]
    return all.first { $0.0 == type }?.1 ?? "\(type.rawValue)"
  }

  func test1Start() {
    start(keeper); sleep(6); look("welcome")
    for _ in 1...5 where !named(keeper, ["Look around a made-up life first"]).isHittable { if !tap(keeper, ["Next"], wait: 3) { break }; sleep(1) }
    look("where-to-start")
    reach(keeper, ["Look around a made-up life first"], wait: 6); sleep(6); look("made-up")
  }

  func test2Screens() {
    for (name, address) in screens {
      go("selfkeeper://\(address)"); usleep(700_000); press(["Open"]); sleep(3)
      look("\(how)-\(name)")
      if how == "large" { keeper.swipeUp(); sleep(1); look("\(how)-\(name)-more", tree: false); continue }
      do {
        try keeper.performAccessibilityAudit { issue in
          let on = issue.element.map { "\($0.elementType.rawValue) '\($0.label.prefix(90))' \($0.frame)" } ?? "?"
          self.say("audit \(self.how) \(name): \(self.kind(issue.auditType)) | \(issue.compactDescription) | \(on)")
          return true
        }
      } catch { say("audit \(how) \(name): \(error)") }
    }
  }
}
