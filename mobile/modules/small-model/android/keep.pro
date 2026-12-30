# ONNX Runtime's C++ half finds its Java half by name, so none of it may be renamed or left out: without this the app closes at the first check.
-keep class ai.onnxruntime.** { *; }
