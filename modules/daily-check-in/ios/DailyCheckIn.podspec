Pod::Spec.new do |s|
  s.name = 'DailyCheckIn'
  s.version = '1.0.0'
  s.summary = 'Hardline daily check-in App Intents'
  s.description = s.summary
  s.homepage = 'https://github.com/proyecto-legendario/75-hard-challenge'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'Hardline'
  s.source = { :git => 'https://github.com/proyecto-legendario/75-hard-challenge.git' }
  s.platform = :ios, '16.4'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
