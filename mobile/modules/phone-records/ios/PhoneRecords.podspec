Pod::Spec.new do |s|
  s.name           = 'PhoneRecords'
  s.version        = '1.0.0'
  s.summary        = 'Reads Health, the calendar, reminders and contacts on this phone'
  s.description    = 'Sleep, steps, workouts, mood and cycle from Health, calendar events, reminders, and birthdays and numbers from contacts, for Selfkeeper. It only reads.'
  s.author         = ''
  s.homepage       = 'https://github.com/claudiakitova/selfkeeper'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Contacts', 'EventKit', 'HealthKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
