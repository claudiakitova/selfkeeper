Pod::Spec.new do |s|
  s.name           = 'SmallModel'
  s.version        = '1.0.0'
  s.summary        = 'Runs the small model that checks an answer'
  s.description    = 'A small model that comes with the app and says how well a text answers a question, run on the phone by ONNX Runtime.'
  s.author         = ''
  s.homepage       = 'https://github.com/claudiakitova/selfkeeper'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Microsoft's engine for models (MIT license), version 1.24.3, from the package Microsoft.ML.OnnxRuntime on nuget.org: the framework, and
  # its headers in ort/. plugins/small-model/files.js puts it and the model here
  ['onnxruntime.xcframework', 'ort/onnxruntime_cxx_api.h', 'small-check.onnx'].each do |file|
    raise "modules/small-model/ios/#{file} is missing: run npx expo prebuild, which brings it in" unless File.exist?(File.join(__dir__, file))
  end
  s.vendored_frameworks = 'onnxruntime.xcframework'
  s.weak_frameworks = 'CoreML'
  s.libraries = 'c++'
  s.resource_bundles = { 'SmallModel' => ['small-check.onnx'] }

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++20',
    'HEADER_SEARCH_PATHS' => '"$(PODS_TARGET_SRCROOT)/ort"',
  }

  s.source_files = '*.{h,mm,swift}'
  s.public_header_files = 'SmallModelRunner.h'
end
