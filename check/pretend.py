# Only for this test build: the simulator finds none of the phone's messages, so made-up ones come in their place, the way
# the phone gives them (at most 500 at once, the oldest first). The very first run stays empty. python3 pretend.py FILE
import sys
path = sys.argv[1]
text = open(path, encoding='utf-8').read()
old = 'try Data((text ?? "").utf8).write('
assert text.count(old) == 1
text = text.replace(old, 'try Data(Pretend.text(name, text ?? "").utf8).write(')
text += '''
enum Pretend {
  static func text(_ name: String, _ given: String) -> String {
    let said = name.split(separator: "-")
    let keep = UserDefaults.standard
    let now = Date().timeIntervalSince1970
    let base = keep.double(forKey: "pretend-base") > 0 ? keep.double(forKey: "pretend-base") : now
    keep.set(base, forKey: "pretend-base")
    guard given.isEmpty, said.count >= 3, said[0] == "messages", let days = Double(said[1]), days > 0 else {
      log("\\(name): \\(given.utf8.count) bytes, as they came")
      return given
    }
    let runs = keep.integer(forKey: "pretend-runs")
    keep.set(runs + 1, forKey: "pretend-runs")
    if runs == 0 { log("\\(name): empty, and stays so"); return "" }
    let day = 86_400.0
    let people = ["Anna Berg", "Leo Hart", "Mom", "Sofia Lind"]
    var at: [Double] = []
    for n in 0..<400 { at.append(base - 360 * day + Double(n) * 325 * day / 400) }
    for n in 0..<1300 { at.append(base - 29 * day + Double(n) * 28.9 * day / 1300) }
    // every later run finds one more, as a new message would come in
    for n in 1...20 where base + Double(n) * 60 < now { at.append(base + Double(n) * 60) }
    let some = at.enumerated().filter { $0.element >= now - days * day }.prefix(500)
    log("\\(name): \\(some.count) messages put in")
    return some.map { n, time in
      let chat = people[n % 4]
      return "{\\"date\\": \\(Int(time)), \\"chat\\": \\"\\(chat)\\", \\"from\\": \\"\\(n % 3 == 0 ? "Irene Brooks" : chat)\\", \\"text\\": \\"Made-up message \\(n)\\"}"
    }.joined(separator: "\\n")
  }

  static func log(_ words: String) {
    guard let folder = try? FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return }
    let file = folder.appendingPathComponent("pretend.log")
    let before = (try? String(contentsOf: file, encoding: .utf8)) ?? ""
    let time = DateFormatter(); time.dateFormat = "HH:mm:ss.SSS"; time.timeZone = TimeZone(identifier: "UTC")
    try? (before + time.string(from: Date()) + " " + words + "\\n").write(to: file, atomically: true, encoding: .utf8)
  }
}
'''
open(path, 'w', encoding='utf-8', newline='\n').write(text)

# and the phone closes the app right after it answered the shortcut's first question, when the test asks for it with a file
path = path.replace('AddToSelfkeeper', 'WhatToBring')
text = open(path, encoding='utf-8').read()
old = '    return days\n'
assert text.count(old) == 1
text = text.replace(old, '''    if kind == "messages", let documents = try? FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true) {
      let asked = documents.appendingPathComponent("close-me")
      if FileManager.default.fileExists(atPath: asked.path) {
        try? FileManager.default.removeItem(at: asked)
        Pretend.log("closes itself now")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { exit(0) }
      }
    }
    return days
''')
open(path, 'w', encoding='utf-8', newline='\n').write(text)

# and what Shortcuts says when it comes back is written down
path = 'src/data/shortcuts.ts'
text = open(path, encoding='utf-8').read()
old = 'export function tellBack(back: Back): void {\n'
assert text.count(old) == 1
text = text.replace(old, old + '''  try {
    const file = new File(Paths.document, 'back.log');
    file.write(`${file.exists ? file.textSync() : ''}${new Date().toISOString()} ${back.how} ${back.said}\\n`);
  } catch {
    // only in this test build
  }
''')
open(path, 'w', encoding='utf-8', newline='\n').write(text)
