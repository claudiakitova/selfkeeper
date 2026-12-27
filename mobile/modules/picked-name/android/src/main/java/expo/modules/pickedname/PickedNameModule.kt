package expo.modules.pickedname

// The name of a file I picked. Android's picker hands over an address like content://.../msf%3A1000000175, and the name
// has to be asked for. expo-file-system takes it from the address instead (File.name), so "result.json" was "msf:1000000175"
// and nothing could tell what it was.

import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PickedNameModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PickedName")

    AsyncFunction("nameOf") { uri: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      context.contentResolver.query(Uri.parse(uri), arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { row ->
        if (row.moveToFirst()) row.getString(0) else null
      }
    }
  }
}
