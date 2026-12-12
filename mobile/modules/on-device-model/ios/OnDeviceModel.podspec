Pod::Spec.new do |s|
  s.name           = 'OnDeviceModel'
  s.version        = '1.0.0'
  s.summary        = 'Answers for Ask, written by the model on the phone'
  s.description    = "Apple Intelligence's on-device model (Foundation Models, iOS 26 and later), for Selfkeeper's Ask."
  s.author         = ''
  s.homepage       = 'https://github.com/claudiakitova/selfkeeper'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Foundation Models comes with iOS 26: linked weakly, so the app still opens on older iPhones
  s.weak_frameworks = 'FoundationModels'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
