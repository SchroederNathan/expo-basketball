Pod::Spec.new do |s|
  s.name           = 'WindowRegions'
  s.version        = '1.0.0'
  s.summary        = 'Observe the tab viewport and its active iOS display division.'
  s.author         = 'Lob'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = { :type => 'MIT', :file => '../LICENSE' }
  s.platform       = :ios, '16.4'
  s.source         = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '*.swift'
end
