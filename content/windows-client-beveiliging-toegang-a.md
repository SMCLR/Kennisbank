---
id: windows-applocker-beleid-lokaal-testen
title: AppLocker-beleid lokaal testen en afdwingen
category: windows
subcategory: Beveiliging en toegang
description: AppLocker-regels lokaal opbouwen, in Audit only-modus testen en met PowerShell controleren op Windows-werkstations.
kind: procedure
platform: Windows 10/11 Enterprise/Education, Windows Server 2022/2025
difficulty: gevorderd
tech: [AppLocker, PowerShell, Local Security Policy, Application Identity]
tags: [applocker, allowlisting, whitelisting, applicatiebeheer, audit-only, appidsvc, test-applockerpolicy, secpol, hardening, windows-beveiliging, powershell]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-lokaal-groepsbeleid-gpedit-secpol, event-viewer-get-winevent-wevtutil, services-processen-beheren, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn AppLocker | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/applocker/applocker-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met AppLocker bepaal je welke uitvoerbare bestanden, scripts en installatiepakketten gebruikers op een Windows-systeem mogen starten. Voordat je een beleid via Active Directory uitrolt, test je de regels lokaal in `Audit only`-modus om te voorkomen dat legitieme bedrijfssoftware of Windows-onderdelen onbedoeld worden geblokkeerd.

> [!VERIFIEER] AppLocker via Groepsbeleid wordt officieel ondersteund op Windows 10/11 Enterprise en Education en op Windows Server. Op Windows Pro-edities is toepassing via CSP/MDM (zoals Intune) in recente builds mogelijk, maar lokaal beleid via `secpol.msc` kan daar per Windows-versie afwijken.

## Regelverzamelingen en handhavingsmodi

AppLocker werkt met vijf regelverzamelingen en twee modi per verzameling.

| Regelverzameling | Wat wordt gecontroleerd | Aanbevolen eerste stap |
| :--- | :--- | :--- |
| Executable Rules | `.exe` en `.com` programma's | Standaardregels + `Audit only` |
| Windows Installer Rules | `.msi`, `.msp` en `.mst` pakketten | Standaardregels + `Audit only` |
| Script Rules | `.ps1`, `.bat`, `.cmd`, `.vbs`, `.js` | Standaardregels + `Audit only` |
| Packaged app Rules | Microsoft Store- en Appx-apps | Alle gesigneerde pakket-apps toestaan |
| DLL Rules | `.dll` en `.ocx` bibliotheken | Alleen inschakelen na grondige prestatietest |

Kies per verzameling eerst **Audit only** (blokkeringen worden alleen gelogd in Event Viewer) en schakel pas over op **Enforce rules** nadat de logboeken schoon zijn.

## Stappenplan voor lokaal testen

1. Zet de service **Application Identity** (`AppIDSvc`) op automatisch starten en start de service.
2. Open `secpol.msc` als administrator en ga naar **Application Control Policies > AppLocker**.
3. Klik met rechts op **Executable Rules** en kies **Create Default Rules** (zodat `Windows`, `Program Files` en `BUILTIN\Administrators` toegang behouden).
4. Configureer via **Configure Rule Enforcement** de modus **Audit only** voor de gewenste regelverzamelingen.
5. Exporteer het lokale beleid naar XML en test specifieke bestanden met `Test-AppLockerPolicy`.

```powershell change admin
# 1. Application Identity-service inschakelen en starten
sc.exe config AppIDSvc start= auto
Start-Service -Name AppIDSvc

# 2. Lokaal actief AppLocker-beleid exporteren naar XML
Get-AppLockerPolicy -Effective -Xml | Out-File -FilePath C:\Temp\applocker-test.xml -Encoding utf8

# 3. Simuleren of een standaardgebruiker een bestand mag uitvoeren
Test-AppLockerPolicy -XmlPolicy C:\Temp\applocker-test.xml -Path C:\Users\Public\tool.exe -User "CONTOSO\j.devries"
```

Wil je lokaal een opgeslagen XML-beleid direct inladen om te testen, gebruik dan `Set-AppLockerPolicy`:

```powershell change admin
# Testbeleid lokaal toepassen (overschrijft bestaande lokale AppLocker-regels)
Set-AppLockerPolicy -XmlPolicy C:\Temp\applocker-test.xml
```

## Voorbeeld

Op werkstation `CL-01` (`contoso.local`) test een beheerder of standaardgebruiker `j.devries` een losse tool uit `C:\Temp` mag starten en of het standaard Windows-programma `notepad.exe` toegestaan blijft.

```powershell safe
Test-AppLockerPolicy -XmlPolicy C:\Temp\applocker-test.xml `
  -Path C:\Temp\scanner.exe, C:\Windows\System32\notepad.exe `
  -User "CONTOSO\j.devries" | Format-Table -AutoSize
```

```text output
FilePath                         PolicyDecision MatchingRule
--------                         -------------- ------------
C:\Temp\scanner.exe              DeniedByDefault
C:\Windows\System32\notepad.exe  Allowed         (Default Rule) All files located in the Windows folder
```

## Veelvoorkomende fouten

- **Service `AppIDSvc` staat nog op Handmatig of Gestopt**: zonder draaiende Application Identity-service worden AppLocker-regels nooit geëvalueerd of afgedwongen.
- **Geen standaardregels aangemaakt**: wanneer je direct een eigen regel toevoegt zonder **Create Default Rules**, worden alle overige programma's (ook in `C:\Windows`) door impliciete blokkering geweigerd.
- **Testen met een beheeraccount**: de standaardregel geeft `BUILTIN\Administrators` altijd toegang tot alle bestanden, waardoor je met een admin-account geen blokkering ziet.
- **Te vroeg op Enforce rules zetten**: schakel eerst minimaal enkele dagen `Audit only` in en controleer het logboek op legitieme software in gebruikersprofielen (`%LOCALAPPDATA%`).

## Controle achteraf

Controleer of de service actief is en bekijk de recente audit- of blokkeringsmeldingen (Event ID `8003` is audit-waarschuwing, `8004` is geblokkeerd).

```powershell safe
Get-Service -Name AppIDSvc
Get-WinEvent -LogName "Microsoft-Windows-AppLocker/EXE and DLL" -MaxEvents 10 |
  Select-Object TimeCreated, Id, Message
```
---
id: windows-lokaal-groepsbeleid-gpedit-secpol
title: Lokaal groepsbeleid beheren met gpedit.msc en secpol.msc
category: windows
subcategory: Beveiliging en toegang
description: Lokale systeem- en beveiligingsinstellingen beheren, exporteren en controleren op Windows-clients met gpedit.msc en secpol.msc.
kind: reference
platform: Windows 10/11 Pro/Enterprise, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Local Group Policy, gpedit.msc, secpol.msc, secedit]
tags: [gpedit, secpol, lokaal-groepsbeleid, local-security-policy, wachtwoordbeleid, auditbeleid, gebruikersrechten, lsdou, hardening, gpupdate, windows-beheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [gpupdate-gpresult, windows-applocker-beleid-lokaal-testen, windows-efs-bestandsencryptie-vs-bitlocker, services-processen-beheren]
status: general
errorcodes: []
source: Microsoft Learn Local Group Policy | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/secedit | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op losstaande Windows-werkstations of tijdens het testen van instellingen op een client gebruik je `gpedit.msc` (Local Group Policy Editor) en `secpol.msc` (Local Security Policy) om beveiligings- en configuratiebeleid lokaal vast te leggen. `secpol.msc` is in feite een directe snelkoppeling naar het beveiligingsonderdeel binnen `gpedit.msc`.

> [!VERIFIEER] Windows 10/11 Home bevat standaard geen `gpedit.msc` en geen `secpol.msc`. Deze consoles zijn beschikbaar op Windows Pro, Enterprise, Education en Windows Server. Op domeinleden overschrijven Active Directory-GPO's lokale instellingen volgens de LSDOU-volgorde (Local, Site, Domain, OU).

## Overzicht van consoles en belangrijke onderdelen

| Tool / pad | Focusgebied | Veelgebruikte instellingen |
| :--- | :--- | :--- |
| `gpedit.msc` | Volledig lokaal groepsbeleid (Computer + User) | Administrative Templates, scripts bij opstarten/aanmelden, Windows Update |
| `secpol.msc` | Alleen lokaal beveiligingsbeleid (Computer) | Account Policies, Local Policies, AppLocker, Software Restriction |
| **Account Policies** (in `secpol.msc`) | Wachtwoord- en vergrendelingsbeleid | Minimale wachtwoordlengte, complexiteit, account lockout threshold |
| **Local Policies > User Rights Assignment** | Systeemrechten per groep of account | Lokaal aanmelden, aanmelden via RDP, systeemtijd wijzigen |
| **Local Policies > Security Options** | Hardening van Windows-gedrag | Gastaccount uitschakelen, UAC-gedrag, NTLM/SMB-ondertekening |
| `secedit.exe` | CLI-beheer van beveiligingssjablonen | Exporteren, vergelijken en importeren van beveiligingsconfiguratie |

## Praktische commando's voor beheer en back-up

Maak altijd eerst een export van het huidige lokale beveiligingsbeleid voordat je instellingen wijzigt, zodat je later kunt terugrollen of configuraties kunt vergelijken.

```cmd change admin
:: Consoles starten vanuit een verhoogde opdrachtprompt
gpedit.msc
secpol.msc

:: Huidig lokaal beveiligingsbeleid exporteren naar een .inf-bestand
secedit /export /cfg C:\Temp\secpol-backup.inf

:: Lokale en domein-GPO's direct opnieuw verwerken
gpupdate /force
```

Om een geëxporteerd beveiligingsprofiel op een testwerkstation terug te zetten gebruik je `secedit /configure`:

```cmd change admin
:: Opgeslagen beveiligingsbeleid opnieuw toepassen via een tijdelijke database
secedit /configure /db C:\Temp\secpol.sdb /cfg C:\Temp\secpol-backup.inf /areas SECURITYPOLICY
```

## Voorbeeld

Een beheerder exporteert op werkstation `CL-02` (`10.20.10.25`) eerst het lokale beveiligingsbeleid en controleert daarna met `net accounts` of het aangescherpte wachtwoordbeleid actief is.

```cmd safe
secedit /export /cfg C:\Temp\secpol-cl02.inf
net accounts
```

```text output
The task has completed successfully.
See %windir%\security\logs\scesrv.log for detail info.

Force user logoff how long after time expires?:       Never
Minimum password age (days):                          1
Maximum password age (days):                          90
Minimum password length:                              12
Length of password history maintained:                5
Lockout threshold:                                    5
Lockout duration (minutes):                           15
Lockout observation window (minutes):                 15
Computer role:                                        WORKSTATION
The command completed successfully.
```

## Veelvoorkomende fouten

- **Domeinbeleid overschrijft lokale aanpassingen**: op een pc die lid is van `contoso.local` wint een domein-GPO van `gpedit.msc` en `secpol.msc` bij de volgende verversing (standaard elke 90 minuten).
- **Verwarring tussen `Not Configured` en `Disabled`**: `Not Configured` laat de standaardwaarde of het bovenliggende beleid ongemoeid, terwijl `Disabled` de functie expliciet uitschakelt.
- **Gebruikersbeleid direct verwachten zonder heraanmelding**: wijzigingen onder **User Configuration** worden vaak pas actief nadat de gebruiker uit- en opnieuw inlogt.
- **Geen back-up maken voor hardening**: een te strenge regel bij **User Rights Assignment** (zoals lokaal aanmelden weigeren) kan jezelf buitensluiten van het systeem.

## Controle achteraf

Genereer een overzichtelijk HTML-rapport van het toegepaste beleid en controleer of het lokale beleid of een domein-GPO de winnende instelling levert.

```cmd safe
gpresult /h C:\Temp\gpresult-rapport.html /f
gpresult /r
```
---
id: windows-takeown-eigendom-bestanden-overnemen
title: Eigendom van bestanden en mappen overnemen met takeown
category: windows
subcategory: Bestandsrechten en toegang
description: NTFS-eigendom van afgeschermde bestanden en mappen overnemen via takeown en daarna toegangsrechten herstellen met icacls.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [takeown, icacls, NTFS, CMD]
tags: [takeown, eigendom, ownership, ntfs, icacls, access-denied, toegang-geweigerd, mappen, bestanden, beheerder, windows-cmd]
wp: [B1-K2-W2, B1-K3-W1]
related: [ntfs-rechten-icacls, cmd-basiscommandos-naslag, windows-runas-uitvoeren-als-ander-account, wsrv-troubleshoot-sfc-dism-component-store]
status: general
errorcodes: []
source: Microsoft Learn takeown | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/takeown | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een map of bestand na een migratie, het verwijderen van een gebruikersaccount of een verkeerde NTFS-instelling de melding `Access is denied` geeft, kun je met `takeown` als administrator het NTFS-eigendom overnemen. Zodra de groep `Administrators` of jouw beheeraccount eigenaar is, kun je met `icacls` de toegangsrechten weer juist instellen.

> [!VERIFIEER] De optie `/d` bij recursief gebruik is taalafhankelijk in Windows: gebruik `/d y` op Engelstalige Windows-installaties en `/d j` op Nederlandstalige Windows-installaties. Controleer de exacte letter via `takeown /?`.

## Belangrijkste parameters van takeown

| Parameter | Betekenis | Gebruik |
| :--- | :--- | :--- |
| `/f <pad>` | Doelbestand of doelmap | Verplicht; gebruik aanhalingstekens bij spaties |
| `/a` | Wijs eigendom toe aan `Administrators` | Aanbevolen in plaats van een persoonlijk account |
| `/r` | Recursief toepassen op alle submappen en bestanden | Voor complete mappenstructuren |
| `/d y` (of `/d j`) | Bevestig automatisch wanneer leesrechten op een map ontbreken | Voorkomt handmatige prompts bij `/r` |
| `/s <host>` | Uitvoeren op een externe computer | Optioneel in combinatie met `/u` en `/p` |

## Praktische commando's met takeown en icacls

Eigendom overnemen geeft nog **geen** lees- of schrijfrechten; het geeft de eigenaar alleen het recht om de machtigingen (ACL) aan te passen. Combineer `takeown` daarom vrijwel altijd met `icacls`.

```cmd change admin
:: 1. Eigendom van één bestand overdragen aan de groep Administrators
takeown /f "D:\Data\rapport.xlsx" /a

:: 2. Eigendom van een volledige map en alle submappen overnemen (EN-Windows)
takeown /f "D:\Data\OudProfiel" /a /r /d y

:: 3. Daarna Administrators volledige toegang geven zodat de inhoud leesbaar is
icacls "D:\Data\OudProfiel" /grant Administrators:F /t /c
```

Wil je de oorspronkelijke overerving vanuit de bovenliggende map herstellen nadat je het eigendom hebt overgenomen, gebruik dan `/reset`:

```cmd change admin
:: NTFS-rechten terugzetten naar overgenomen rechten van de bovenliggende map
icacls "D:\Data\OudProfiel" /reset /t /c
```

## Voorbeeld

Op bestandsserver `SRV-01` (`contoso.local`) kan een beheerder de oude thuismap `D:\Data\OudProfiel` van een vertrokken medewerker niet archiveren door ontbrekende rechten. De beheerder neemt het eigendom over en herstelt de rechten.

```cmd change admin
takeown /f "D:\Data\OudProfiel" /a /r /d y
icacls "D:\Data\OudProfiel" /grant Administrators:F /t /c
```

```text output
SUCCESS: The file (or folder): "D:\Data\OudProfiel" now owned by the administrators group.
SUCCESS: The file (or folder): "D:\Data\OudProfiel\Documenten" now owned by the administrators group.
SUCCESS: The file (or folder): "D:\Data\OudProfiel\Documenten\overdracht.docx" now owned by the administrators group.
INFO: 3 files or folders were processed successfully.

processed file: D:\Data\OudProfiel
processed file: D:\Data\OudProfiel\Documenten
processed file: D:\Data\OudProfiel\Documenten\overdracht.docx
Successfully processed 3 files; Failed processing 0 files
```

## Veelvoorkomende fouten

- **Alleen `takeown` uitvoeren en vergeten rechten toe te kennen**: na `takeown` blijft `Access is denied` verschijnen tot je met `icacls` expliciet lees- of volledige rechten toekent.
- **Opdrachtprompt niet verhoogd gestart**: zonder administratorrechten (UAC-elevatie) mislukt `/a` en kun je het eigendom van andermans bestanden niet overnemen.
- **Verkeerde taalletter bij `/d`**: op een Nederlandstalige Windows geeft `/d y` een syntaxisfout; gebruik daar `/d j` (of controleer met `takeown /?`).
- **Eigendom van systeemmappen overnemen**: neem nooit zomaar het eigendom over van `C:\Windows` of bestanden van `NT SERVICE\TrustedInstaller`, omdat Windows Update en systeembescherming daardoor beschadigd raken.

## Controle achteraf

Controleer wie nu als eigenaar geregistreerd staat en welke NTFS-rechten op de map van kracht zijn.

```cmd safe
dir /q "D:\Data"
icacls "D:\Data\OudProfiel"
```
---
id: windows-runas-uitvoeren-als-ander-account
title: Programma's uitvoeren als ander account met runas
category: windows
subcategory: Beveiliging en toegang
description: Beheerconsoles en commando's starten onder een gescheiden beheeraccount met runas zonder uit te loggen.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: beginner
tech: [runas, Secondary Logon, CMD, Active Directory]
tags: [runas, ander-account, least-privilege, beheeraccount, netonly, seclogon, uac, mmc, rsat, cmd, toegang]
wp: [B1-K2-W1, B1-K3-W1]
related: [windows-takeown-eigendom-bestanden-overnemen, windows-lokaal-groepsbeleid-gpedit-secpol, cmd-basiscommandos-naslag, services-processen-beheren]
status: general
errorcodes: []
source: Microsoft Learn runas | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/runas | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Volgens het principe van *least privilege* werk je dagelijks met een standaard gebruikersaccount en gebruik je een apart beheeraccount alleen voor beheertaken. Met `runas` start je vanuit jouw huidige sessie een opdrachtprompt, PowerShell of MMC-console (zoals Active Directory Users and Computers) onder een ander account zonder af te melden.

> [!VERIFIEER] De optie `/savecred` slaat inloggegevens op in Windows Credential Manager, waardoor het account later zonder wachtwoordprompt kan worden gestart. In beveiligde bedrijfsnetwerken wordt `/savecred` daarom afgeraden of via beleid geblokkeerd; bovendien is `/savecred` niet te combineren met `/netonly`.

## Belangrijkste parameters van runas

| Parameter | Betekenis | Typische toepassing |
| :--- | :--- | :--- |
| `/user:<account>` | Accountnaam (`DOMEIN\gebruiker` of `gebruiker@domein.local`) | Altijd vereist om het doelaccount aan te geven |
| `/netonly` | Gebruik inloggegevens alleen voor externe netwerktoegang | Beheer van domeinservers vanaf niet-domeinlid of via VPN |
| `/noprofile` | Laadt geen lokaal gebruikersprofiel | Start sneller en voorkomt vervuiling met profielmappen |
| `/profile` | Laadt het volledige gebruikersprofiel (standaard) | Nodig als een tool eigen profielinstellingen vereist |
| `/env` | Gebruik de huidige omgevingsvariabelen | Handig bij bestaande paden en variabelen in scripts |
| `/savecred` | Slaat inloggegevens op voor hergebruik | Vermijd voor beheeraccounts op gedeelde systemen |

## Veelgebruikte commando's

Gebruik dubbele aanhalingstekens om het volledige doelcommando zodra er spaties of argumenten in voorkomen.

```cmd safe
:: PowerShell starten onder een domeinbeheeraccount zonder profiel te laden
runas /noprofile /user:CONTOSO\adm-jdevries "powershell.exe"

:: Active Directory Users and Computers starten via UPN-notatie
runas /user:adm-jdevries@contoso.local "mmc dsa.msc"

:: Opdrachtprompt starten voor extern serverbeheer vanaf een werkstation buiten het domein
runas /netonly /user:CONTOSO\adm-jdevries "cmd.exe"
```

Let op: `runas` wisselt van gebruikersidentiteit, maar schakelt UAC niet automatisch uit. Als het programma ook lokale administrator-elevatie vereist, open je eerst een verhoogde sessie of start je vanuit PowerShell met `Start-Process -Verb RunAs`.

## Voorbeeld

Vanaf beheerwerkstation `CL-05` (`10.20.10.50`, niet gekoppeld aan het domein) opent een beheerder een sessie met `/netonly` om een share op bestandsserver `SRV-01` (`contoso.local`) te controleren.

```cmd safe
runas /netonly /user:CONTOSO\adm-jdevries "cmd.exe"
```

```text output
Enter the password for CONTOSO\adm-jdevries:
Attempting to start cmd.exe as user "CONTOSO\adm-jdevries" ...
```

In het geopende venster toont `whoami` bij `/netonly` nog het lokale account, terwijl netwerkverbindingen met `SRV-01` op naam van `CONTOSO\adm-jdevries` worden geauthenticeerd:

```cmd safe
net use \\SRV-01.contoso.local\Beheer
```

```text output
The command completed successfully.
```

## Veelvoorkomende fouten

- **Secondary Logon-service staat uit**: `runas` is afhankelijk van de Windows-service `seclogon`. Als deze op `Disabled` staat, mislukt elk `runas`-commando met foutcode `1058`.
- **Verwachten dat `runas` direct verhoogde rechten (UAC) geeft**: een proces gestart met `runas` draait onder een standaard-token van het beheeraccount zolang UAC actief is, niet automatisch als *Elevated Administrator*.
- **Verkeerde aanhalingstekens bij argumenten**: zonder aanhalingstekens rond `"mmc dsa.msc"` interpreteert `runas` losse argumenten verkeerd en start het programma niet.
- **Verwarring bij `whoami` tijdens `/netonly`**: `whoami` toont bij `/netonly` bewust het lokale account, omdat de opgegeven domeincredentials pas bij uitgaande netwerkverzoeken worden gebruikt.

## Controle achteraf

Controleer in het nieuwe venster onder welke identiteit de sessie draait en verifieer op de host dat de `seclogon`-service beschikbaar is.

```powershell safe
whoami /user
Get-Service -Name seclogon
```
---
id: windows-efs-bestandsencryptie-vs-bitlocker
title: EFS-bestandsencryptie versus BitLocker-schijfversleuteling
category: windows
subcategory: Versleuteling en gegevensbescherming
description: Vergelijking tussen Encrypting File System (EFS) en BitLocker voor gegevensbeveiliging, inclusief beheercommando's en valkuilen.
kind: concept
platform: Windows 10/11 Pro/Enterprise, Windows Server 2022/2025
difficulty: gemiddeld
tech: [EFS, BitLocker, NTFS, cipher]
tags: [efs, bitlocker, encryptie, versleuteling, cipher, manage-bde, ntfs, tpm, certificaat, recovery-agent, gegevensbescherming]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-bitlocker-schijfversleuteling, windows-lokaal-groepsbeleid-gpedit-secpol, ntfs-rechten-icacls, windows-diskpart-schijfbeheer]
status: general
errorcodes: []
source: Microsoft Learn Encrypting File System | https://learn.microsoft.com/en-us/windows/win32/fileio/file-encryption | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Binnen Windows bestaan twee ingebouwde versleutelingstechnieken met een verschillend beschermingsdoel: **BitLocker** beschermt complete schijfvolumes tegen fysieke diefstal en offline uitlezen, terwijl **EFS (Encrypting File System)** individuele bestanden en mappen op NTFS versleutelt per gebruikersaccount. In een beveiligingsontwerp kies je de juiste techniek of combineer je beide.

> [!VERIFIEER] Volledige BitLocker en EFS vereisen Windows 10/11 Pro, Enterprise of Education (of Windows Server). Windows Home biedt geen EFS en ondersteunt alleen vereenvoudigde Apparaatversleuteling op geschikte hardware.

## Vergelijking tussen EFS en BitLocker

| Kenmerk | EFS (Encrypting File System) | BitLocker Drive Encryption |
| :--- | :--- | :--- |
| Versleutelingsniveau | Bestands- en mapniveau | Volledig volume / schijfpartitie |
| Belangrijkste dreiging | Andere gebruikers of beheerders op hetzelfde systeem | Diefstal van laptop/schijf en offline toegang |
| Bestandssysteem | Uitsluitend NTFS | NTFS, FAT32 en exFAT (op verwisselbare media) |
| Sleutelopslag | Gebruikerscertificaat (privésleutel in gebruikersprofiel) | TPM-chip, opstart-PIN, wachtwoord of USB-sleutel |
| Bescherming tijdens draaiend OS | Ja, bestanden blijven onleesbaar voor andere accounts | Nee, volume is ontgrendeld zodra Windows is opgestart |
| Herstelmechanisme | Data Recovery Agent (DRA) of geëxporteerd `.pfx`-certificaat | 48-cijferige BitLocker-herstelsleutel (AD / Entra ID) |
| Beheertool (CLI) | `cipher.exe` | `manage-bde.exe` en BitLocker PowerShell-cmdlets |

## Praktisch beheer met cipher en manage-bde

EFS beheer je via de map-eigenschappen (**Geavanceerd > Inhoud versleutelen**) of vanaf de opdrachtregel met `cipher`. Maak bij EFS altijd direct een back-up van het persoonlijke certificaat.

```cmd change
:: EFS-versleuteling inschakelen op een map en alle bestanden erin
cipher /e /s:"D:\Vertrouwelijk"

:: Persoonlijk EFS-certificaat en privésleutel exporteren als back-up
cipher /x C:\Temp\efs-backup-jdevries
```

```cmd safe
:: Controleren wie toegang heeft tot een met EFS versleuteld bestand
cipher /c "D:\Vertrouwelijk\begroting.xlsx"
```

```cmd safe admin
:: BitLocker-versleutelingsstatus van station C opvragen
manage-bde -status C:
```

## Voorbeeld

Op laptop `CL-01` (`contoso.local`, `10.20.10.15`) controleert een beheerder of de map `D:\Vertrouwelijk` met EFS is beveiligd en of het systeemvolume `C:` via BitLocker is versleuteld.

```cmd safe admin
cipher /c "D:\Vertrouwelijk\begroting.xlsx"
manage-bde -status C:
```

```text output
 Listing D:\Vertrouwelijk\
 New files added to this directory will be encrypted.

E begroting.xlsx
  Compatibility Level:
    Windows XP/Server 2003

  Users who can decrypt:
    CONTOSO\j.devries [j.devries@contoso.local]
    Certificate thumbprint: 4A19 88BC 31F0 9D2E 7710 55A4 0C22 19EB 8A41 F302

Volume C: [Windows]
[OS Volume]
    Size:                 237.85 GB
    BitLocker Version:    2.0
    Conversion Status:    Used Space Only Encrypted
    Percentage Encrypted: 100.0%
    Encryption Method:    XTS-AES 128
    Protection Status:    Protection On
    Lock Status:          Unlocked
```

## Veelvoorkomende fouten

- **Geen back-up van het EFS-certificaat of ontbrekende DRA**: raakt het gebruikersprofiel beschadigd of wordt de pc opnieuw geïnstalleerd zonder `.pfx`-back-up of domein-DRA, dan zijn EFS-bestanden blijvend onleesbaar.
- **Kopiëren van EFS-bestanden naar FAT32 of exFAT**: een USB-stick met FAT32 ondersteunt geen EFS; bij het kopiëren worden de bestanden stilzwijgend onversleuteld opgeslagen.
- **Wachtwoord van een lokaal account geforceerd resetten**: door een harde wachtwoordreset kan Windows de DPAPI-sleutel voor het lokale EFS-certificaat niet meer ontsleutelen.
- **Denken dat BitLocker gebruikers van elkaar scheidt**: zodra Windows is opgestart, is het BitLocker-volume ontgrendeld; toegangsscheiding tussen gebruikers regel je met NTFS-rechten en eventueel EFS.

## Controle achteraf

Verifieer zowel de EFS-versleuteling inclusief beschikbaar certificaat als de actieve BitLocker-bescherming.

```powershell safe
cipher /c "D:\Vertrouwelijk"
Get-ChildItem Cert:\CurrentUser\My | Where-Object { $_.EnhancedKeyUsageList.FriendlyName -contains "Encrypting File System" }
```
