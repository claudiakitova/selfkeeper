; The Windows installer (Inno Setup): Selfkeeper in the Start menu and on the desktop, for this person only, so no
; administrator password is asked for. Uninstalling removes the program and leaves the person's exports and pages alone.
; Built by .github/workflows/release.yml: iscc /DVersion=0.2.0 packaging\windows.iss
#ifndef Version
  #define Version "0.0.0"
#endif

[Setup]
AppId={{6B5E9D0C-2B0F-4C57-9C0E-5E1F4B7A9D31}
AppName=Selfkeeper
AppVersion={#Version}
AppVerName=Selfkeeper {#Version}
AppPublisher=Claudia Kitova
AppPublisherURL=https://selfkeeper.app
AppSupportURL=https://github.com/claudiakitova/selfkeeper/issues
VersionInfoVersion={#Version}
DefaultDirName={autopf}\Selfkeeper
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
DisableDirPage=yes
DisableReadyPage=yes
DisableWelcomePage=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
SourceDir=..
OutputDir=.
OutputBaseFilename=Selfkeeper-Setup
SetupIconFile=toolkit\lifekeeper\icon.ico
UninstallDisplayIcon={app}\Selfkeeper.exe
UninstallDisplayName=Selfkeeper
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
CloseApplications=yes

[Tasks]
Name: desktopicon; Description: "Put an icon on the desktop"

[InstallDelete]
; files of the version before that this one no longer has
Type: filesandordirs; Name: "{app}\_internal"

[Files]
Source: "dist\Selfkeeper\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{autoprograms}\Selfkeeper"; Filename: "{app}\Selfkeeper.exe"
Name: "{autodesktop}\Selfkeeper"; Filename: "{app}\Selfkeeper.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Selfkeeper.exe"; Description: "Open Selfkeeper"; Flags: nowait postinstall skipifsilent
