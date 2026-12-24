package expo.modules.ondevicemodel

// Answers for Ask, written by Gemini Nano, the model Android keeps on some phones (AICore), through Google's ML Kit. Ask
// gives it the instructions and the few records it found, and gets the answer back; the model runs on the phone. ML Kit
// is also built to send Google usage reports, and plugins/with-on-device-model.js removes the part of the app they would
// leave through, so nothing leaves the phone.

import com.google.mlkit.genai.common.DownloadStatus
import com.google.mlkit.genai.common.FeatureStatus
import com.google.mlkit.genai.prompt.GenerateContentRequest
import com.google.mlkit.genai.prompt.Generation
import com.google.mlkit.genai.prompt.GenerativeModel
import com.google.mlkit.genai.prompt.SystemInstruction
import com.google.mlkit.genai.prompt.TextPart
import com.google.mlkit.genai.prompt.generateContentRequest
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.flow.first

class OnDeviceModelModule : Module() {
  private var client: GenerativeModel? = null

  /** Made the first time Ask needs it, so phones without Gemini Nano never start it. */
  private val model: GenerativeModel
    get() = client ?: Generation.getClient().also { client = it }

  override fun definition() = ModuleDefinition {
    Name("OnDeviceModel")

    // "ready", "downloadable" (Android can get it), "downloading", or "none" (this phone can't run it)
    AsyncFunction("status") Coroutine { ->
      try {
        when (model.checkStatus()) {
          FeatureStatus.AVAILABLE -> "ready"
          FeatureStatus.DOWNLOADABLE -> "downloadable"
          FeatureStatus.DOWNLOADING -> "downloading"
          else -> "none"
        }
      } catch (e: Exception) {
        "none"
      }
    }

    // Asks Android for Gemini Nano: AICore downloads it from Google, as it does for the phone's own features. Waits until
    // it's there.
    AsyncFunction("download") Coroutine { ->
      val end = model.download().first { it is DownloadStatus.DownloadCompleted || it is DownloadStatus.DownloadFailed }
      if (end is DownloadStatus.DownloadFailed) throw end.e
      true
    }

    // The instructions and the prompt in, the answer out. Temperature 0 and the likeliest word each time: the same
    // question about the same records gets the same answer.
    AsyncFunction("write") Coroutine { instructions: String, prompt: String ->
      val steady: GenerateContentRequest.Builder.() -> Unit = {
        temperature = 0f
        topK = 1
        maxOutputTokens = 500
      }
      val request = if (model.isSystemPromptAvailable()) {
        generateContentRequest(SystemInstruction(instructions), TextPart(prompt), steady)
      } else {
        generateContentRequest(TextPart("$instructions\n\n$prompt"), steady)
      }
      model.generateContent(request).candidates.firstOrNull()?.text ?: throw NoAnswerException()
    }

    OnDestroy {
      client?.close()
      client = null
    }
  }
}

private class NoAnswerException : CodedException("Gemini Nano gave no answer.")
