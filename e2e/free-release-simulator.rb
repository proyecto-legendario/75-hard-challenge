require "xcodeproj"

project = Xcodeproj::Project.new("HardlineReleaseQA.xcodeproj")
target = project.new_target(:ui_test_bundle, "HardlineReleaseUITests", :ios, "17.0")
%w[HardlineReleaseUITests.swift HardlineLinksUITests.swift].each do |source|
  target.source_build_phase.add_file_reference(project.new_file(source))
end
target.build_configurations.each do |configuration|
  settings = configuration.build_settings
  settings["PRODUCT_BUNDLE_IDENTIFIER"] = "com.legendario.hardline.releaseqa"
  settings["GENERATE_INFOPLIST_FILE"] = "YES"
  settings["TARGETED_DEVICE_FAMILY"] = "1"
  settings["SWIFT_VERSION"] = "5.0"
  settings["CODE_SIGN_IDENTITY"] = "-"
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.add_test_target(target)
scheme.test_action.build_configuration = "Debug"
scheme.save_as(project.path, target.name, true)
