import XCTest

/// Every field I can type in, on the made-up life: after a tap on it, is it above the keyboard?
final class Fields: Base {
  /// the name for the pictures, the address, and the field's name; what to tap first when the field isn't there yet
  let fields: [(String, String, [String], [String])] = [
    ("me-ask", "", ["My question about my life"], []),
    ("today-line", "today", ["One line about today"], []),
    ("people-find", "people", ["Find someone"], []),
    ("ask", "ask", ["My question"], []),
    ("self", "self", ["A new note to myself"], []),
    ("about", "about", ["A line of my own"], []),
    ("question", "question", ["The year, if I know it"], []),
    ("remembered", "remembered", ["Their name"], []),
    ("note-what", "note", ["What happened"], []),
    ("note-more", "note", ["More about it"], []),
    ("note-year", "note", ["Year"], []),
    ("person-name", "person/Anna%20Berg", [], ["Change the name Anna Berg"]),
    ("person-who", "person/Anna%20Berg", [], ["Who is Anna to me? Say it in my own words"]),
    ("person-names", "person/Anna%20Berg", [], ["Other names I call Anna"]),
    ("person-phone", "person/Anna%20Berg", [], ["Add a phone number for Anna"]),
  ]

  /// A field by its name; a field with no words yet is called by its name and its hint together.
  func field(_ names: [String]) -> XCUIElement {
    let mine = NSCompoundPredicate(orPredicateWithSubpredicates: names.map { NSPredicate(format: "label BEGINSWITH %@", $0) })
    let all = keeper.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@", [XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.textView.rawValue]))
    return names.isEmpty ? all.firstMatch : all.matching(mine).firstMatch
  }

  func drag(by: CGFloat) {
    let at = keeper.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: keeper.frame.width - 12, dy: 330))
    at.press(forDuration: 0.05, thenDragTo: at.withOffset(CGVector(dx: 0, dy: by)), withVelocity: .slow, thenHoldForDuration: 0.3); usleep(500_000)
  }

  func test1Start() {
    start(keeper); sleep(6)
    for _ in 1...5 where !named(keeper, ["Look around a made-up life first"]).isHittable { if !tap(keeper, ["Next"], wait: 3) { break }; sleep(1) }
    reach(keeper, ["Look around a made-up life first"], wait: 6); sleep(6); look("made-up", tree: false)
  }

  func test2Fields() {
    for (name, address, names, first) in fields {
      go("selfkeeper://\(address)"); usleep(700_000); press(["Open"]); sleep(3)
      for one in first { reach(keeper, [one], wait: 3); sleep(2) }
      let found = field(names)
      guard found.waitForExistence(timeout: 4) else { say("field \(name): not found"); look("\(name)-none"); continue }
      let before = found.frame
      // a field low on the page, or under the keyboard that is still up, is scrolled to, as a hand would: a little at a time
      for _ in 1...12 {
        let up = keeper.keyboards.firstMatch.exists ? keeper.keyboards.firstMatch.frame.minY - 8 : keeper.frame.height - 100
        if found.frame.maxY <= up { break }
        drag(by: -min(140, found.frame.maxY - up + 30))
      }
      let from = found.frame
      if found.isHittable { found.tap() } else { found.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
      sleep(2)
      let keys = keeper.keyboards.firstMatch
      _ = keys.waitForExistence(timeout: 3)
      // the row of suggestions over the keys belongs to the keyboard too
      let top = keys.exists ? keys.frame.minY : keeper.frame.height
      let now = found.frame
      let under = now.maxY - top
      say("field \(name): at \(Int(before.minY)), tapped at \(Int(from.minY)), now \(Int(now.minY)) to \(Int(now.maxY)), keyboard from \(Int(top)): \(!keys.exists ? "NO KEYBOARD" : under > 0 ? "COVERED by \(Int(under))" : "seen, \(Int(-under)) above")")
      look(name, tree: true)
      if keys.exists { found.typeText("Lisbon"); sleep(1); look("\(name)-typed", tree: false); say("field \(name) typed: \(Int(found.frame.minY)) to \(Int(found.frame.maxY)), says \(found.value as? String ?? "?")") }
    }
  }

  /// Do letters get lost? The same words at five speeds, with the phone's own keys at the end, in fields of one line and of
  /// several, and in one of Apple's own (Host), to compare.
  func test3Typing() {
    for (name, address, names, first) in fields where ["me-ask", "ask", "note-what", "note-more", "person-names", "people-find"].contains(name) {
      go("selfkeeper://\(address)"); usleep(700_000); press(["Open"]); sleep(3)
      for one in first { reach(keeper, [one], wait: 3); sleep(2) }
      let found = field(names)
      guard found.waitForExistence(timeout: 4) else { say("typing \(name): no field"); continue }
      typing(name, keeper, found)
    }
    let host = XCUIApplication()
    host.launch(); sleep(3)
    for name in ["Plain", "Plain without corrections"] { typing(name, host, host.textFields[name].firstMatch) }
    look("typed-plain")
  }

  func typing(_ name: String, _ app: XCUIApplication, _ field: XCUIElement) {
    field.tap(); sleep(2)
    let word = "Lisbon again"
    for (speed, pause) in [("at once", -1.0), ("at once, 2", -1.0), ("at once, 3", -1.0), ("at once, 4", -1.0), ("at once, 5", -1.0), ("letter by letter", 0), ("0.1 s between", 0.1), ("the keys", -2)] {
      var had = field.value as? String ?? ""
      if had == field.placeholderValue { had = "" }
      for _ in 1...3 where !had.isEmpty {
        field.coordinate(withNormalizedOffset: CGVector(dx: 0.97, dy: 0.5)).tap(); usleep(400_000)
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: had.count)); sleep(1)
        had = field.value as? String ?? ""; if had == field.placeholderValue { had = "" }
      }
      let begun = Date()
      if pause == -1 {
        field.typeText(word)
      } else if pause == -2 {
        for letter in "lisbon" {
          let small = app.keyboards.keys[String(letter)], big = app.keyboards.keys[String(letter).uppercased()]
          if small.exists { small.tap() } else if big.exists { big.tap() }
        }
      } else {
        for letter in word {
          field.typeText(String(letter))
          if pause > 0 { usleep(UInt32(pause * 1_000_000)) }
        }
      }
      let took = Int(Date().timeIntervalSince(begun) * 1000)
      sleep(1)
      let says = (field.value as? String) ?? "?"
      let meant = pause == -2 ? "lisbon" : "lisbon again"
      let whole = says.lowercased() == meant
      say("typing " + name + ", " + speed + ": " + (whole ? "all there" : "NOT ALL") + ", \(took) ms, says " + says)
    }
  }
}
