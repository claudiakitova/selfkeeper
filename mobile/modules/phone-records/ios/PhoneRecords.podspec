Pod::Spec.new do |s|
  s.name           = 'PhoneRecords'
  s.version        = '1.0.0'
  s.summary        = 'Reads Health and the calendar on this phone'
  s.description    = 'Sleep, steps, mood and cycle from Health, and calendar events, for Selfkeeper. It only reads.'
  s.author         = ''
  s.homepage       = 'https://github.com/claudiakitova/selfkeeper'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'EventKit', 'HealthKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
