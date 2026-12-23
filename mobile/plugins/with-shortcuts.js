// The action "Add to Selfkeeper" for the Shortcuts app (plugins/shortcuts/AddToSelfkeeper.swift), on iPhone. The phone only
// finds an app's actions when they are part of the app itself, so the file goes into the app and not into a module.
const fs = require('fs');
const path = require('path');

const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

const FILE = 'AddToSelfkeeper.swift';

module.exports = function withShortcuts(config) {
  return withXcodeProject(config, (c) => {
    const { platformProjectRoot, projectName } = c.modRequest;
    fs.copyFileSync(path.join(__dirname, 'shortcuts', FILE), path.join(platformProjectRoot, projectName, FILE));
    const filepath = `${projectName}/${FILE}`;
    if (!c.modResults.hasFile(filepath)) {
      c.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath, groupName: projectName, project: c.modResults });
    }
    return c;
  });
};
