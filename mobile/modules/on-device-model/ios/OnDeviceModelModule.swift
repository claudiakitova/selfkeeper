// Answers for Ask, written by the model on the phone: Apple Intelligence's on-device model (Foundation Models, iOS 26 and
// later). Ask gives it the instructions and the few records it found, and gets the answer back; nothing leaves the phone.
// Only SystemLanguageModel.default is used, the model on the device, never Apple's Private Cloud Compute.

import ExpoModulesCore
#if canImport(FoundationModels)
import FoundationModels
#endif

public class OnDeviceModelModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OnDeviceModel")

    // "ready", "off" (Apple Intelligence is turned off in Settings), "downloading" (the model isn't on the phone yet), or
    // "none" (this phone can't run it)
    AsyncFunction("status") { () -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        switch SystemLanguageModel.default.availability {
        case .available:
          return "ready"
        case .unavailable(.appleIntelligenceNotEnabled):
          return "off"
        case .unavailable(.modelNotReady):
          return "downloading"
        default:
          return "none"
        }
      }
      #endif
      return "none"
    }

    // The instructions and the prompt in, the answer out. Greedy: the same question about the same records gets the same
    // answer.
    AsyncFunction("write") { (instructions: String, prompt: String) async throws -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        let session = LanguageModelSession(instructions: instructions)
        let options = GenerationOptions(sampling: .greedy, maximumResponseTokens: 500)
        let response = try await session.respond(to: prompt, options: options)
        return response.content
      }
      #endif
      throw Exception(name: "NoModel", description: "This phone has no model to write answers.")
    }
  }
}
