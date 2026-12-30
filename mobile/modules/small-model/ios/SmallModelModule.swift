// The small model that comes with the app (small-check.onnx): the pieces of a question and a text in, a number out, how well the text answers.
// ONNX Runtime runs it on the phone (SmallModelRunner.mm); nothing leaves the phone. The file is opened when it is first needed.

import ExpoModulesCore

public class SmallModelModule: Module {
  private var runner: SmallModelRunner?

  /// The functions of a module run one after another, so it is made once.
  private func model() throws -> SmallModelRunner {
    if let runner { return runner }
    guard let place = Bundle(for: SmallModelRunner.self).url(forResource: "SmallModel", withExtension: "bundle"),
      let file = Bundle(url: place)?.path(forResource: "small-check", ofType: "onnx")
    else { throw Exception(name: "NoModel", description: "The small model isn't in the app.") }
    let made = try SmallModelRunner(path: file)
    runner = made
    return made
  }

  public func definition() -> ModuleDefinition {
    Name("SmallModel")

    AsyncFunction("judge") { (pieces: [Int64]) throws -> Double in
      try self.model().judge(pieces.map { NSNumber(value: $0) }).doubleValue
    }
  }
}
