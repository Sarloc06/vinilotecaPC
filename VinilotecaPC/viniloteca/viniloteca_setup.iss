#define MyAppName "VINILOTECA"
#define MyAppVersion "1.0"
#define MyAppPublisher "VINILOTECA S.L."
#define MyAppExeName "viniloteca.exe"

[Setup]
AppId={{8B9C8E4F-3D2A-4B5C-9E1F-7A6B5C4D3E2F}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}

; Privilegios de usuario estándar (sin contraseña de administrador)
PrivilegesRequired=none
DefaultDirName={autopf}\{#MyAppName}

DisableProgramGroupPage=yes
LicenseFile=LICENSE.txt

; --- CAMBIO DE ICONO AQUÍ ---
SetupIconFile=windows\runner\resources\icon.ico
; ----------------------------

OutputDir=Windows
OutputBaseFilename=setup_miapp_v1.0
Compression=lzma
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "build\windows\x64\runner\Release\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
; Incluimos el icono en la carpeta de instalación por si fuera necesario
Source: "windows\runner\resources\icon.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "build\windows\x64\runner\Release\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\icon.ico"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon; IconFilename: "{app}\icon.ico"

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent