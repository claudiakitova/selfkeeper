// The actions for the Shortcuts app on iPhone (plugins/shortcuts): "Add to Selfkeeper", "Days of messages" and "Days of
// notes". The phone only finds an app's actions when they are part of the app itself, so the files go into the app and not
// into a module.
const fs = require('fs');
const path = require('path');

const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

const FILES = ['AddToSelfkeeper.swift', 'WhatToBring.swift'];

module.exports = function withShortcuts(config) {
  return withXcodeProject(config, (c) => {
    const { platformProjectRoot, projectName } = c.modRequest;
    for (const file of FILES) {
      fs.copyFileSync(path.join(__dirname, 'shortcuts', file), path.join(platformProjectRoot, projectName, file));
      const filepath = `${projectName}/${file}`;
      if (!c.modResults.hasFile(filepath)) {
        c.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath, groupName: projectName, project: c.modResults });
      }
    }
    return c;
  });
};
