import SwiftUI
import UIKit

/// A field of Apple's own, as bare as it comes, to compare with.
struct Field: UIViewRepresentable {
  let name: String
  let corrections: Bool
  func makeUIView(context: Context) -> UITextField {
    let field = UITextField()
    field.borderStyle = .roundedRect
    field.accessibilityLabel = name
    if !corrections { field.autocorrectionType = .no }
    return field
  }
  func updateUIView(_ field: UITextField, context: Context) {}
}

@main struct Host: App {
  var body: some Scene {
    WindowGroup {
      VStack(spacing: 20) {
        Text("Host")
        Field(name: "Plain", corrections: true).frame(height: 44)
        Field(name: "Plain without corrections", corrections: false).frame(height: 44)
        Spacer()
      }.padding()
    }
  }
}
