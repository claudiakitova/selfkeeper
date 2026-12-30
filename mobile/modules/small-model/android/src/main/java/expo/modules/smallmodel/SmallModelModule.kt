package expo.modules.smallmodel

// The small model that comes with the app (src/main/assets/small-check.onnx): the pieces of a question and a text in, a number out, how well
// the text answers. ONNX Runtime runs it on the phone. The file stays packed inside the app and is read into memory when it is first needed.

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.nio.LongBuffer

class SmallModelModule : Module() {
  private var session: OrtSession? = null

  /** One question at a time asks for it: the functions of a module run one after another. */
  private fun model(): OrtSession = session ?: run {
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    val file = context.assets.open("small-check.onnx").use { it.readBytes() }
    val options = OrtSession.SessionOptions().apply { setIntraOpNumThreads(2) }
    OrtEnvironment.getEnvironment().createSession(file, options).also { session = it }
  }

  override fun definition() = ModuleDefinition {
    Name("SmallModel")

    AsyncFunction("judge") { pieces: List<Long> ->
      val session = model()
      val env = OrtEnvironment.getEnvironment()
      val shape = longArrayOf(1, pieces.size.toLong())
      OnnxTensor.createTensor(env, LongBuffer.wrap(pieces.toLongArray()), shape).use { ids ->
        OnnxTensor.createTensor(env, LongBuffer.wrap(LongArray(pieces.size) { 1L }), shape).use { mask ->
          session.run(mapOf("input_ids" to ids, "attention_mask" to mask)).use { out ->
            (out[0] as OnnxTensor).floatBuffer.get(0).toDouble()
          }
        }
      }
    }

    OnDestroy {
      session?.close()
      session = null
    }
  }
}
