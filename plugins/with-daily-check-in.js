/* global __dirname:readonly */
const fs = require('node:fs');
const path = require('node:path');
const { withAppDelegate, withInfoPlist, withXcodeProject } = require('expo/config-plugins');
const { appGroup } = require('../src/config/product.json');

module.exports = function withDailyCheckIn(config) {
  const source = path.join(__dirname, 'daily-check-in');
  config = withInfoPlist(config, (mod) => {
    mod.modResults.HardlineWidgetAppGroup = appGroup;
    return mod;
  });
  config = withAppDelegate(config, (mod) => {
    const declaration = 'struct HardlineAppIntents: AppIntentsPackage';
    if (!mod.modResults.contents.includes(declaration)) {
      mod.modResults.contents = `import AppIntents
internal import DailyCheckIn

${mod.modResults.contents}

@available(iOS 17.0, *)
${declaration} {
  static var includedPackages: [any AppIntentsPackage.Type] {
    [DailyCheckInIntents.self]
  }
}

${fs.readFileSync(path.join(source, 'Shortcuts.swift'), 'utf8')}`;
    }
    return mod;
  });

  return withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const name = mod.modRequest.projectName;
    const app = project.getFirstTarget().uuid;
    const appGroup = project.findPBXGroupKey({ name });
    for (const table of ['AppShortcuts.strings', 'Localizable.strings']) {
      if (project.findPBXVariantGroupKey({ name: table })) continue;
      const group = project.pbxCreateVariantGroup(table);
      project.addToPbxGroup(group, appGroup);
      const resource = {
        uuid: project.generateUuid(),
        fileRef: group,
        basename: table,
        target: app,
      };
      project.addToPbxBuildFileSection(resource);
      project.addToPbxResourcesBuildPhase(resource);
      for (const locale of ['en', 'es']) {
        project.addKnownRegion(locale);
        const relativePath = path.join(locale + '.lproj', table);
        const appPath = path.join(name, relativePath);
        const destination = path.join(mod.modRequest.platformProjectRoot, appPath);
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        fs.copyFileSync(path.join(source, relativePath), destination);
        const file = project.addResourceFile(appPath, { variantGroup: true }, group);
        project.pbxFileReferenceSection()[file.fileRef].name = locale;
      }
    }
    return mod;
  });
};
