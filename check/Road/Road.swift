import XCTest

final class Road: Base {
  func test1Messages() {
    start(cuts); sleep(5); tap(cuts, ["Continue", "Get Started"], wait: 3); look("cuts", tree: false)
    start(talk); sleep(4); tap(talk, ["Continue"], wait: 3)
    for (chat, words) in [(0, ["Are you coming on Saturday?", "I made the pie", "See you at six"]), (1, ["Happy birthday!"])] {
      let one = talk.cells.element(boundBy: chat)
      guard one.waitForExistence(timeout: 8) else { say("no chat \(chat)"); look("no-chat"); continue }
      one.tap(); sleep(2)
      let field = named(talk, ["messageBodyField"])
      guard field.waitForExistence(timeout: 6) else { say("no field"); look("no-field"); continue }
      for line in words { field.tap(); tap(talk, ["Continue"], wait: 1); field.typeText(line); tap(talk, ["sendButton", "Send"], wait: 3); sleep(1) }
      look("chat-\(chat)", tree: chat == 0)
      tap(talk, ["BackButton"], wait: 3); sleep(1)
    }
  }

  func test2Start() throws {
    try XCTSkipUnless(hasApp)
    start(keeper); sleep(6); look("welcome")
    for _ in 1...4 where !named(keeper, ["Start with my photos"]).isHittable { if !tap(keeper, ["Next"], wait: 3) { break }; sleep(1) }
    look("where-to-start")
    tap(keeper, ["Start with my photos"], wait: 5)
    var said: String?
    for _ in 1...60 where said == nil { sleep(1); said = press(["Allow Full Access", "Allow Access to All Photos"]) }
    if said == nil { look("no-photo-question") }
    sleep(10); look("my-life")
  }

  /// The shortcut from the file inside the app, as on a day when Apple's server doesn't answer: the link first, back in the
  /// app "I don't have the shortcut yet", "Open the file", Shortcuts in the sheet, Add Shortcut.
  func test3Add() throws {
    try XCTSkipUnless(hasApp)
    go("selfkeeper://shortcuts?what=messages"); sleep(4); press(["Open"]); sleep(2); look("page")
    let add = named(cuts, ["Add Shortcut", "Add Untrusted Shortcut"])
    if tap(keeper, ["Open Shortcuts"], wait: 8) { say("the link shows Add Shortcut: \(add.waitForExistence(timeout: 45))"); look("import") }
    cuts.terminate(); sleep(2); keeper.activate(); sleep(5); look("back")
    guard reach(keeper, having: "have the shortcut yet", wait: 15) else { look("no-second-way"); return }
    sleep(2); look("two-ways")
    for time in 1...3 {
      guard reach(keeper, ["Open the file"], wait: 10) else { break }
      say("the sheet has Shortcuts: \(named(keeper, ["Shortcuts"]).waitForExistence(timeout: 60))"); sleep(20); look("sheet-\(time)")
      tap(keeper, ["Shortcuts"], wait: 5)
      let there = add.waitForExistence(timeout: 150)
      say("try \(time): the file shows Add Shortcut: \(there), in front: \(front())"); look("file-\(time)")
      if there { break }
      keeper.activate(); sleep(4)
    }
    tap(cuts, ["Add Shortcut", "Add Untrusted Shortcut"], wait: 5); sleep(8); look("added")
  }

  func test4Bring() throws {
    try XCTSkipUnless(hasApp)
    keeper.activate(); sleep(3); look("step2")
    if !named(keeper, ["Bring my messages"]).exists { page() }
    guard tap(keeper, ["Bring my messages"], wait: 6) else { look("no-bring"); return }
    through("first", seconds: 900)
    say("where I am after it: \(place())")
  }

  /// The simulator finds no messages: the app says so and offers to look further back, and from the second run on made-up
  /// ones come (pretend.py). Four pieces: does one follow another without a hand?
  func test5Pieces() throws {
    try XCTSkipUnless(hasApp)
    if place() != "My messages" { page() }
    guard tap(keeper, ["Go back a year"], wait: 10) else { look("no-further"); return }
    through("year", seconds: 900)
    keeper.swipeUp(); sleep(1); look("year-more")
  }

  /// I start the shortcut by hand in Shortcuts, and am back in Selfkeeper before it is done. That is no automation, and the
  /// page may not say that new ones come by themselves.
  func test6ByHand() throws {
    try XCTSkipUnless(hasApp)
    for wait in [0.3, 1.5, 2.2, 2.8] {
      go("shortcuts://run-shortcut?name=Bring%20to%20Selfkeeper"); usleep(UInt32(wait * 1_000_000))
      keeper.activate()
      for _ in 1...9 { press(["Always Allow", "Allow", "OK"], in: [("board", board)]); sleep(1) }
      let kept = road()
      say("by hand, back after \(wait) s: auto \((kept["auto"] as? Bool) ?? false), asked \((kept["asked"] as? Double) ?? -1)")
    }
    page(); look("after-by-hand")
    say("the page says it comes by itself: \(keeper.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'by themselves when I open'")).firstMatch.exists)")
    keeper.swipeUp(); sleep(1); look("after-by-hand-more")
  }

  /// The phone closes the app while Shortcuts works, as it does when it needs the room: where am I when it comes back?
  /// The app closes itself right after it told the shortcut how far back to look (pretend.py).
  func test6Closed() throws {
    try XCTSkipUnless(hasApp)
    page()
    guard let kept = ProcessInfo.processInfo.environment["KEPT"] else { return }
    try Data("yes".utf8).write(to: URL(fileURLWithPath: kept + "/close-me"))
    guard reach(keeper, ["Bring new messages", "Try again", "Go on", "Start it again"], wait: 10) else { look("nothing-to-bring"); return }
    for _ in 1...80 where keeper.state != .notRunning { usleep(100_000) }
    say("the app is closed: \(keeper.state == .notRunning)")
    through("closed", seconds: 100)
    if keeper.state != .runningForeground {
      // the phone left me on another screen: I open the app myself
      keeper.activate(); sleep(8); look("closed-by-hand")
    }
    say("where I am after it: \(place())")
    say("it closed itself: \(!FileManager.default.fileExists(atPath: kept + "/close-me"))")
  }

  /// What starts it by itself, set up the way the app says: "Selfkeeper is Opened", without asking.
  func test7Automation() throws {
    try XCTSkipUnless(hasApp)
    start(cuts); sleep(2)
    let tab = cuts.tabBars.buttons["Automation"]
    if tab.waitForExistence(timeout: 4) {
      tab.tap(); sleep(2); look("auto-tab")
      if !tap(cuts, ["New Automation"], wait: 4) { tap(cuts, ["Create Personal Automation", "Create Automation", "Add"], wait: 4) }
      sleep(2); look("auto-new")
      reach(cuts, ["App"], wait: 6); sleep(2); look("auto-app")
      tap(cuts, ["Choose"], wait: 5); sleep(3); look("auto-choose")
      let find = cuts.searchFields.firstMatch
      if find.waitForExistence(timeout: 4) { find.tap(); find.typeText("Selfkeeper"); sleep(2) }
      tap(cuts, ["Selfkeeper"], wait: 8); sleep(1); look("auto-chosen")
      tap(cuts, ["Done"], wait: 4); sleep(1)
      tap(cuts, ["Run Immediately"], wait: 4); sleep(1); look("auto-when")
      tap(cuts, ["Next"], wait: 4); sleep(3); look("auto-what")
      tap(cuts, ["Bring to Selfkeeper"], wait: 6); sleep(3); look("auto-done")
      tap(cuts, ["Done"], wait: 2); sleep(1); look("auto-list")
    } else {
      go("shortcuts://open-shortcut?name=Bring%20to%20Selfkeeper"); sleep(6); look("auto-editor")
      // where the phone can describe a shortcut in words, that page comes first, and its steps are behind Edit
      let edit = cuts.navigationBars.buttons.matching(NSPredicate(format: "label IN {'Edit', 'Editor'}")).firstMatch
      if edit.waitForExistence(timeout: 3) { say("Edit is there"); edit.tap(); sleep(4); look("auto-edit") }
      let find = named(cuts, ["Search"])
      if find.waitForExistence(timeout: 6) {
        say("the box with Search: \(find.frame), the screen \(cuts.frame)")
        // never from the edge of the screen: a swipe from there leaves the app
        let y = min(find.frame.minY + 6, cuts.frame.height - 70)
        let from = cuts.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: cuts.frame.midX, dy: y))
        from.press(forDuration: 0.1, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -420))); sleep(2); look("auto-box")
      }
      reach(cuts, ["Automation"], wait: 5); sleep(2); look("auto-new")
      reach(cuts, ["App"], wait: 5); sleep(2); look("auto-app")
      // the new block is at the top: its word App leads to the choice, its arrow in the circle to the switches
      let word = cuts.buttons.matching(NSPredicate(format: "label == 'App' AND identifier == 'enum'")).firstMatch
      if word.waitForExistence(timeout: 5) { word.tap() } else { say("no word App") }
      sleep(3); look("auto-choose")
      let list = cuts.tables.firstMatch
      if list.waitForExistence(timeout: 4) { list.swipeUp(); sleep(2) } else { say("no list of apps") }
      look("auto-found")
      let mine = cuts.tables.staticTexts["Selfkeeper"].firstMatch
      if mine.waitForExistence(timeout: 6) { say("Selfkeeper in the list: \(mine.frame), \(mine.isHittable)"); mine.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).tap() } else { say("Selfkeeper isn't in the list") }
      sleep(1); look("auto-chosen")
      tap(cuts, ["Done"], wait: 4); sleep(2); look("auto-block")
      let more = cuts.buttons["Expand"].firstMatch
      if more.waitForExistence(timeout: 4) { more.tap() } else { say("no arrow in the circle") }
      sleep(2); look("auto-switches")
      for (name, on) in [("Enabled", "1"), ("Notify", "0"), ("Notify When Run", "0")] {
        let one = cuts.switches[name].firstMatch
        guard one.exists else { say("no switch \(name)"); continue }
        say("switch \(name): \(one.value as? String ?? "?")")
        if (one.value as? String) != on { let knob = one.switches.firstMatch; (knob.exists ? knob : one).tap(); sleep(1); say("switch \(name), after a tap: \(one.value as? String ?? "?")") }
      }
      look("auto-done")
      tap(cuts, ["BackButton"], wait: 3); sleep(2); look("auto-list")
    }
  }

  /// I open the app: does it run by itself, and does the app say so? Then I bring new ones by hand while it is on, so two
  /// runs come at once.
  func test8Opened() throws {
    try XCTSkipUnless(hasApp)
    for time in 1...3 {
      XCUIDevice.shared.press(.home); sleep(time == 1 ? 3 : 62)
      keeper.activate()
      for _ in 1...10 { press(["Always Allow", "Allow", "OK"], in: [("board", board)]); sleep(2) }
      let kept = road()
      say("opened \(time): auto \((kept["auto"] as? Bool) ?? false), asked \((kept["asked"] as? Double) ?? -1), at \((kept["at"] as? Double) ?? -1), started \((kept["started"] as? Double) ?? -1)")
      if time < 3 { look("opened-\(time)") }
    }
    page(); look("after-open")
    say("the page says it comes by itself: \(keeper.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'by themselves when I open'")).firstMatch.exists)")
    if reach(keeper, ["Bring new messages", "Try again", "Go on", "Start it again"], wait: 6) { through("both", seconds: 400); say("where I am after it: \(place())") }
    go("selfkeeper://people"); sleep(4); look("people")
  }
}
