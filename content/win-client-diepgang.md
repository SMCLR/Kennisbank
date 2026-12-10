---
id: pnputil-drivers-beheren-windows
title: Drivers beheren met pnputil
category: windows
subcategory: Apparaten en drivers
description: Driverpakketten in de Windows driver store opsommen, toevoegen en verwijderen met pnputil, inclusief controle en terugvalroute.
kind: command
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, pnputil, CMD, PowerShell]
tags: [pnputil, driver store, driverstore, inf, driver installeren, driver verwijderen, oem inf, driver package, stuurprogramma, add-driver, delete-driver, enum-drivers, enum-devices]
wp: [B1-K1-W1, B1-K2-W2]
related: [systeeminformatie-drivers, apparaatbeheer-get-pnpdevice-driver-rollback, wsrv-troubleshoot-sfc-dism-component-store]
rights: Admin nodig voor toevoegen en verwijderen; opsommen kan zonder verhoging
status: unverified
errorcodes: [oemNN.inf]
source: Microsoft Learn - Windows-opdrachtregelreferentie (pnputil) | https://learn.microsoft.com/windows-server/administration/windows-commands/pnputil | unverified | niet live gecontroleerd
---
## Doel

`pnputil` beheert driverpakketten in de driver store van Windows. Een pakket komt daar als `oemNN.inf` te staan (de gepubliceerde naam). Je gebruikt het om te zien welke drivers aanwezig zijn, een driver vooraf te stagen of een foute driver op te ruimen.

## Wanneer gebruik je dit?

- Een driver moet zonder installatieprogramma (INF-bestand) op meerdere clients worden gezet.
- Een defecte of oude driver blijft terugkomen en moet uit de driver store.
- Je wilt weten welke versie van een driver Windows nu beschikbaar heeft.

> [!VERIFIEER] Dit artikel is niet live gecontroleerd tegen de documentatie. Test de syntaxis eerst op een testsysteem of virtuele machine.

## Commando's

Alle driverpakketten in de store tonen (alleen lezen):

```cmd safe
pnputil /enum-drivers
```

Alleen aangesloten apparaten tonen (alleen lezen):

```cmd safe
pnputil /enum-devices /connected
```

Een driver toevoegen aan de store en direct installeren op passende apparaten:

```cmd change admin
pnputil /add-driver C:\Drivers\Printer\printer.inf /install
```

Een driverpakket verwijderen uit de store en van apparaten loskoppelen:

```cmd danger admin
pnputil /delete-driver oem12.inf /uninstall
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `/enum-drivers` | Toont gepubliceerde naam, originele naam, provider, klasse, versie en ondertekenaar |
| `/enum-devices` | Toont apparaten; met `/connected` alleen aangesloten apparaten |
| `/add-driver <inf>` | Zet het pakket in de driver store |
| `/install` | Installeert het pakket ook op passende apparaten |
| `/delete-driver <oemNN.inf>` | Verwijdert het pakket uit de store |
| `/uninstall` | Haalt het pakket van apparaten die het gebruiken |
| `/force` | Forceert verwijderen terwijl een apparaat de driver gebruikt; vermijd dit |

## Voorbeeld

De printerdriver `printer.inf` van de fabrikant moet op een pc staan. Eerst toevoegen, daarna de gepubliceerde naam opzoeken.

```cmd change admin
pnputil /add-driver C:\Drivers\Printer\printer.inf /install
pnputil /enum-drivers
```

## Verwachte uitvoer

Voorbeeldregels (opmaak en taal kunnen per versie verschillen):

```text output
Published Name:     oem12.inf
Original Name:      printer.inf
Provider Name:      Contoso Printers
Class Name:         Printers
Driver Version:     03/15/2025 10.2.1.0
Signer Name:        Microsoft Windows Hardware Compatibility Publisher
```

## Veelvoorkomende fouten

- **Pakket niet gevonden bij verwijderen.** Je gebruikte de originele naam in plaats van de gepubliceerde naam `oemNN.inf`. Zoek die eerst met `/enum-drivers`.
- **Driver wordt gebruikt door een apparaat.** Koppel eerst het apparaat los of gebruik `/uninstall`. `/force` kan een apparaat zonder werkende driver achterlaten.
- **Toevoegen mislukt door ondertekening.** Het INF-bestand heeft geen geldige handtekening; gebruik een door de fabrikant ondertekende driver.
- **Toegang geweigerd.** Start de prompt als administrator.

## Controle achteraf

```cmd safe
pnputil /enum-drivers
```

Controleer dat de gepubliceerde naam wel (na toevoegen) of niet meer (na verwijderen) voorkomt, en dat het apparaat in Apparaatbeheer zonder gele driehoek staat.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder nooit een driverpakket van opslag, netwerk of beeldscherm zonder te weten welk apparaat het gebruikt. Zonder driver start Windows mogelijk niet of verliest het netwerk. Noteer de uitvoer van `/enum-drivers` vooraf.

---
id: apparaatbeheer-get-pnpdevice-driver-rollback
title: Apparaatbeheer, Get-PnpDevice en driver-rollback
category: windows
subcategory: Apparaten en drivers
description: Apparaten met een probleemcode opsporen met Get-PnpDevice en CIM, en een driver terugzetten via Apparaatbeheer.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Apparaatbeheer]
tags: [apparaatbeheer, device manager, devmgmt.msc, get-pnpdevice, code 10, code 28, code 43, gele driehoek, driver rollback, vorige driver, stuurprogramma terugzetten, disable-pnpdevice, ConfigManagerErrorCode]
wp: [B1-K1-W1, B1-K2-W2]
related: [pnputil-drivers-beheren-windows, systeeminformatie-drivers, bluetooth-usb-monitor-diagnosepad]
rights: Lezen kan zonder verhoging; apparaten in- of uitschakelen vraagt admin
status: unverified
errorcodes: [Code 10, Code 22, Code 28, Code 43]
source: Microsoft Learn - PnpDevice-module | https://learn.microsoft.com/powershell/module/pnpdevice/ | unverified | niet live gecontroleerd
---
## Doel

Een apparaat dat niet werkt toont in Apparaatbeheer een foutcode. Met PowerShell vind je alle apparaten met een probleem in een keer, en met **Driver terugdraaien** zet je een recent vervangen driver terug.

## Wanneer gebruik je dit?

- Na een driverupdate werkt een apparaat (wifi, geluid, scherm) niet meer.
- Een USB-apparaat of printer wordt niet herkend.
- Je wilt snel alle apparaten met een foutstatus op een client zien.

> [!VERIFIEER] Niet live gecontroleerd tegen de documentatie. Test op een testsysteem.

## Commando's

Apparaten opsommen die aanwezig zijn maar niet de status OK hebben:

```powershell safe
Get-PnpDevice -PresentOnly | Where-Object Status -ne 'OK' | Select-Object Status, Class, FriendlyName, InstanceId
```

Foutcodes per apparaat via CIM:

```powershell safe
Get-CimInstance Win32_PnPEntity | Where-Object ConfigManagerErrorCode -ne 0 | Select-Object Name, ConfigManagerErrorCode, DeviceID
```

Een apparaat uit- en weer inschakelen (herstart vaak een vastgelopen apparaat):

```powershell change admin
Disable-PnpDevice -InstanceId 'USB\VID_0000&PID_0000\0000' -Confirm:$false
Enable-PnpDevice -InstanceId 'USB\VID_0000&PID_0000\0000' -Confirm:$false
```

Apparaatbeheer openen:

```cmd safe
devmgmt.msc
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-PresentOnly` | Alleen apparaten die nu aanwezig zijn |
| `-InstanceId` | Unieke ID van het apparaat (uit Get-PnpDevice) |
| `ConfigManagerErrorCode` | 0 betekent geen probleem |

Veelvoorkomende codes:

| Code | Betekenis |
| --- | --- |
| 10 | Apparaat kan niet starten |
| 22 | Apparaat is uitgeschakeld |
| 28 | Er zijn geen drivers geinstalleerd |
| 43 | Windows stopte het apparaat omdat het problemen meldde |

## Voorbeeld

Na een driverupdate valt het geluid weg. Zoek het apparaat, draai de driver terug en controleer.

1. Voer de eerste opdracht uit; noteer `FriendlyName` van het apparaat met een foutstatus.
2. Open `devmgmt.msc`, dubbelklik het apparaat, tab **Stuurprogramma**, knop **Vorig stuurprogramma**.
3. Kies een reden en bevestig; start zo nodig opnieuw op.

## Verwachte uitvoer

```text output
Status Class FriendlyName                InstanceId
------ ----- ------------                ----------
Error  Media Realtek High Definition Audio HDAUDIO\FUNC_01&VEN_10EC...
```

## Veelvoorkomende fouten

- **Vorig stuurprogramma is grijs.** Er is geen oude versie bewaard; installeer de driver van de fabrikant met `pnputil` of via Windows Update.
- **Code 28.** Er is geen driver; installeer er een.
- **Code 43 bij USB.** Probeer een andere poort, haal het apparaat los en schakel het uit en in.
- **Disable-PnpDevice meldt toegang geweigerd.** Start PowerShell als administrator.

## Controle achteraf

Voer de eerste opdracht opnieuw uit: het apparaat verschijnt niet meer in de lijst en werkt in de praktijk (geluid, wifi, scherm).

## Waarschuwingen

> [!LET OP] Schakel nooit het apparaat uit waarmee je extern verbonden bent (netwerkadapter bij een remote sessie). Je sluit jezelf buiten.

---
id: certutil-hash-encode-certificaten-client
title: certutil gebruiken voor hashes, encoderen en certificaten
category: windows
subcategory: Certificaten en beveiliging
description: Met certutil een bestandshash berekenen, bestanden Base64-coderen en certificaten bekijken op een Windows-client.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, certutil, CMD]
tags: [certutil, hash, sha256, hashfile, base64, encode, decode, certificaat, certificate store, cer, crt, checksum, bestandsintegriteit, Get-FileHash]
wp: [B1-K1-W1, B1-K3-W2]
related: [windows-certificaatwinkel-gebruiker-controleren, tls-certificaten-openssl, certificaat-ssl-fouten-diagnosepad]
rights: Geen verhoging nodig voor gebruikersopslag; machineopslag wijzigen vraagt admin
status: unverified
errorcodes: [0x80070002]
source: Microsoft Learn - certutil | https://learn.microsoft.com/windows-server/administration/windows-commands/certutil | unverified | niet live gecontroleerd
---
## Doel

`certutil` is een ingebouwd hulpmiddel voor certificaten. Op een client gebruik je het vooral om de hash van een gedownload bestand te controleren, bestanden naar Base64 om te zetten en certificaten te inspecteren.

## Wanneer gebruik je dit?

- Je moet controleren of een download overeenkomt met de checksum van de leverancier.
- Een certificaat moet worden gelezen (onderwerp, vervaldatum) zonder extra software.
- Je moet een binair `.cer`-bestand naar tekst (PEM-achtig) omzetten of terug.

> [!VERIFIEER] Niet live gecontroleerd tegen de documentatie. Test de syntaxis eerst.

## Commando's

Hash van een bestand berekenen:

```cmd safe
certutil -hashfile C:\Temp\setup.exe SHA256
```

PowerShell-alternatief voor dezelfde controle:

```powershell safe
Get-FileHash -Path C:\Temp\setup.exe -Algorithm SHA256
```

Een certificaatbestand uitlezen:

```cmd safe
certutil -dump C:\Temp\server.cer
```

Certificaten in de persoonlijke gebruikersopslag tonen:

```cmd safe
certutil -user -store My
```

Een bestand naar Base64 coderen en terug (maakt een nieuw bestand aan):

```cmd change
certutil -encode C:\Temp\in.bin C:\Temp\out.txt
certutil -decode C:\Temp\out.txt C:\Temp\terug.bin
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-hashfile <bestand> <algoritme>` | Hash berekenen (bijvoorbeeld SHA256) |
| `-dump <bestand>` | Inhoud van een certificaat of ander bestand tonen |
| `-store <naam>` | Certificaatopslag tonen (`My`, `Root`, `CA`) |
| `-user` | Gebruikersopslag in plaats van computeropslag |
| `-encode` / `-decode` | Base64 coderen of decoderen |

## Voorbeeld

De leverancier publiceert voor `setup.exe` de SHA256-hash. Bereken de hash en vergelijk beide waarden letter voor letter.

## Verwachte uitvoer

```text output
SHA256 hash of C:\Temp\setup.exe:
3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b
CertUtil: -hashfile command completed successfully.
```

## Veelvoorkomende fouten

- **`-hashfile command FAILED: 0x80070002`.** Het bestand bestaat niet op dat pad; controleer de spelling.
- **Hash komt niet overeen.** De download is beschadigd of aangepast; download opnieuw van de officiele bron en gebruik het niet.
- **Leeg resultaat bij `-store`.** Je kijkt in de verkeerde opslag; probeer met of zonder `-user`.

## Controle achteraf

Vergelijk de hash met de bron, en voer na `-decode` een hash uit op het teruggezette bestand om te zien dat het identiek is aan het origineel.

## Waarschuwingen

> [!WAARSCHUWING] `certutil` kan ook bestanden downloaden (`-urlcache`). Dat wordt door aanvallers misbruikt en vaak door beveiligingssoftware gemeld; gebruik het daarvoor niet.

---
id: windows-optional-features-in-uitschakelen
title: Windows Optional Features in- en uitschakelen
category: windows
subcategory: Onderdelen en functies
description: Optionele Windows-onderdelen zoals Telnet-client of Hyper-V bekijken, inschakelen en uitschakelen met PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, DISM]
tags: [optional features, windows-onderdelen, windows features, Enable-WindowsOptionalFeature, Disable-WindowsOptionalFeature, Get-WindowsOptionalFeature, telnet client, hyper-v, virtual machine platform, optionalfeatures.exe, dism feature]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-wsl2-basis, windows-sandbox-veilig-testen, windows-capabilities-rsat-installeren]
rights: Admin nodig voor in- en uitschakelen
status: unverified
errorcodes: [0x800f080c]
source: Microsoft Learn - DISM-module | https://learn.microsoft.com/powershell/module/dism/ | unverified | niet live gecontroleerd
---
## Doel

Windows bevat onderdelen die standaard uit staan (Telnet-client, Hyper-V, Windows Sandbox). Met `*-WindowsOptionalFeature` zet je ze aan of uit, ook in een script.

## Wanneer gebruik je dit?

- Je hebt een tijdelijk hulpmiddel nodig, zoals de Telnet-client om een poort te testen.
- Voorbereiding voor WSL 2, Hyper-V of Windows Sandbox.
- Je wilt controleren welke onderdelen op clients aan staan.

> [!VERIFIEER] Niet live gecontroleerd tegen de documentatie. Test op een testsysteem.

## Commando's

Ingeschakelde onderdelen tonen:

```powershell safe admin
Get-WindowsOptionalFeature -Online | Where-Object State -eq 'Enabled' | Select-Object FeatureName, State
```

Een onderdeel inschakelen, zonder direct te herstarten:

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName TelnetClient -NoRestart
```

Een onderdeel uitschakelen:

```powershell change admin
Disable-WindowsOptionalFeature -Online -FeatureName TelnetClient -NoRestart
```

Het grafische scherm openen:

```cmd safe
optionalfeatures.exe
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Online` | Werkt op het draaiende systeem |
| `-FeatureName` | Interne naam van het onderdeel (uit Get-WindowsOptionalFeature) |
| `-NoRestart` | Onderdrukt de herstartvraag; herstart later zelf |
| `-All` | Schakelt ook vereiste onderdelen in |

## Voorbeeld

Een beheerder wil `Test-NetConnection` aanvullen met een Telnet-client op een testpc.

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName TelnetClient -NoRestart
```

## Verwachte uitvoer

```text output
Path          :
Online        : True
RestartNeeded : False
```

## Veelvoorkomende fouten

- **0x800f080c, feature name unknown.** De naam klopt niet; zoek de exacte `FeatureName` met `Get-WindowsOptionalFeature -Online`.
- **Herstart nodig.** `RestartNeeded : True`; plan een herstart voordat het onderdeel werkt.
- **Bron niet gevonden.** Het onderdeel moet worden gedownload; controleer internet of de updatebron.

## Controle achteraf

```powershell safe admin
Get-WindowsOptionalFeature -Online -FeatureName TelnetClient
```

`State` is `Enabled` (of `Disabled` na uitschakelen).

## Waarschuwingen

> [!LET OP] Schakel geen onderdelen uit waarvan je de functie niet kent. Op beheerde clients kan beleid onderdelen weer aanzetten; overleg met de beheerder van het beleid.

---
id: windows-capabilities-rsat-installeren
title: RSAT en Windows-mogelijkheden installeren met Add-WindowsCapability
category: windows
subcategory: Onderdelen en functies
description: Features on Demand zoals de RSAT-hulpprogramma's en OpenSSH-client op Windows 10/11 installeren met PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, RSAT]
tags: [rsat, remote server administration tools, Add-WindowsCapability, Get-WindowsCapability, features on demand, fod, openssh client, active directory tools, Rsat.ActiveDirectory, 0x800f0954]
wp: [B1-K1-W1, B1-K2-W1]
related: [windows-optional-features-in-uitschakelen, ad-gebruikers-groepen-powershell, gpo-beheer-powershell]
rights: Admin nodig; internet of een bereikbare Features on Demand-bron
status: unverified
errorcodes: [0x800f0954]
source: Microsoft Learn - Add-WindowsCapability | https://learn.microsoft.com/powershell/module/dism/add-windowscapability | unverified | niet live gecontroleerd
---
## Doel

Op Windows 10 (vanaf 1809) en Windows 11 staan RSAT-hulpmiddelen en enkele andere extra's als Features on Demand. Je installeert ze met `Add-WindowsCapability`, zodat je AD-, DNS- en GPO-consoles op een beheerwerkplek hebt.

## Wanneer gebruik je dit?

- Je hebt de AD-module of Groepsbeleidsbeheer nodig op een clientpc.
- Je wilt de OpenSSH-client toevoegen.
- Je wilt controleren welke extra onderdelen al aanwezig zijn.

> [!VERIFIEER] Niet live gecontroleerd tegen de documentatie. Test op een testsysteem.

## Commando's

RSAT-onderdelen en status tonen:

```powershell safe admin
Get-WindowsCapability -Online -Name 'Rsat*' | Select-Object Name, State
```

Een onderdeel installeren (gebruik de exacte naam uit de lijst):

```powershell change admin
Add-WindowsCapability -Online -Name 'Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0'
```

Een onderdeel verwijderen:

```powershell change admin
Remove-WindowsCapability -Online -Name 'Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0'
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Online` | Werkt op het draaiende systeem |
| `-Name` | Volledige naam van de capability, inclusief `~~~~` en versie |
| `State` | `Installed` of `NotPresent` |

## Voorbeeld

Een beheerder wil `Get-ADUser` gebruiken vanaf een Windows 11-pc. Installeer de AD-tools en controleer de module.

```powershell change admin
Add-WindowsCapability -Online -Name 'Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0'
Get-Module -ListAvailable ActiveDirectory
```

## Verwachte uitvoer

```text output
Path          :
Online        : True
RestartNeeded : False
```

## Veelvoorkomende fouten

- **0x800f0954.** Het onderdeel kan niet van Windows Update worden gehaald, vaak omdat WSUS of beleid dat blokkeert. Laat de beheerder het beleid voor optionele onderdelen toestaan of een bron opgeven.
- **Naam niet gevonden.** Kopieer de naam uit `Get-WindowsCapability`; de achtervoegsels zijn precies vereist.
- **Installatie hangt.** Controleer internetverbinding en de Windows Update-service.

## Controle achteraf

```powershell safe admin
Get-WindowsCapability -Online -Name 'Rsat.ActiveDirectory*' | Select-Object Name, State
```

`State` is `Installed`, en de module is beschikbaar.

## Waarschuwingen

> [!INFO] Op Windows Server gebruik je `Install-WindowsFeature` (zie het artikel over serverrollen); deze procedure is voor clients.

---
id: folder-redirection-gpo-concept
title: Folder Redirection via groepsbeleid (concept en inrichting)
category: windows
subcategory: Profielen en gebruikersdata
description: Uitleg van Folder Redirection voor Documenten en Bureaublad via GPO, met het controleren van effect en veelvoorkomende fouten.
kind: concept
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [Windows, GPO, SMB]
tags: [folder redirection, mapomleiding, documenten omleiden, bureaublad omleiden, gpo, roaming, fileserver, home directory, gebruikersdata, profiel klein houden, redirected folders]
wp: [B1-K1-W3, B1-K2-W1]
related: [gebruikersprofiel-corrupt-tijdelijk-profiel, gpupdate-gpresult, fileserver-agdlp-smbshare, onedrive-known-folder-move-concept]
rights: Beleidsbeheer in het domein; op de client geen verhoging
status: unverified
source: Microsoft Learn - Folder Redirection | https://learn.microsoft.com/windows-server/storage/folder-redirection/folder-redirection-rup-overview | unverified | niet live gecontroleerd
---
## Doel

Met Folder Redirection verwijst een map in het gebruikersprofiel (Documenten, Bureaublad, Downloads) naar een share op een server. Het profiel blijft klein en de gebruiker ziet dezelfde bestanden op elke pc.

## Wanneer gebruik je dit?

- Gebruikers wisselen van pc en willen hun Documenten overal zien.
- Profielgrootte veroorzaakt trage aanmelding.
- Bestanden moeten centraal worden geback-upt.

> [!VERIFIEER] Niet live gecontroleerd. Controleer exacte machtigingen en instellingen in de Microsoft-documentatie voordat je dit uitrolt.

## Procedure

1. Maak op de fileserver een share voor de omgeleide mappen en zet NTFS-rechten volgens de Microsoft-richtlijn voor Folder Redirection (gebruikers moeten hun eigen submap kunnen aanmaken).
2. Open Groepsbeleidsbeheer en maak een GPO op de OU met gebruikers.
3. Ga naar **Gebruikersconfiguratie > Beleid > Windows-instellingen > Mapomleiding**.
4. Rechtsklik op **Documenten**, kies **Eigenschappen**, stel de instelling in op **Basis** en het doel op **Maak een map voor elke gebruiker onder het hoofdpad**.
5. Vul het hoofdpad in, bijvoorbeeld `\\fs01\Redirect$`.
6. Test met een testgebruiker en pas pas daarna breed toe.

## Controle op de client

```cmd safe
gpresult /r /scope user
```

```powershell safe
(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders').Personal
```

Het pad moet naar de share verwijzen.

## Voorbeeld

GPO `FR-Documenten` met hoofdpad `\\fs01\Redirect$` levert voor gebruiker `jdoe` het pad `\\fs01\Redirect$\jdoe\Documents`.

## Veelvoorkomende fouten

- **Map blijft lokaal.** GPO is niet toegepast: controleer OU-koppeling, security filtering en `gpresult`.
- **Toegang geweigerd bij aanmelden.** Share- of NTFS-rechten ontbreken voor de gebruiker.
- **Trage aanmelding.** Veel data wordt gesynchroniseerd (offline bestanden) of de server is traag bereikbaar.
- **Conflict met OneDrive.** Combineer niet met OneDrive Known Folder Move voor dezelfde map.

## Waarschuwingen

> [!WAARSCHUWING] Zet bij het uitrollen **geen** data kwijt: kies bewust of bestaande inhoud wordt verplaatst, en maak eerst een back-up. Een foute omleiding kan gebruikers tijdelijk zonder bestanden laten.

---
id: onedrive-known-folder-move-concept
title: OneDrive Known Folder Move voor Documenten, Bureaublad en Afbeeldingen
category: windows
subcategory: Profielen en gebruikersdata
description: Uitleg van OneDrive Known Folder Move, hoe je het via beleid inschakelt en wat je controleert bij problemen.
kind: concept
platform: Windows 10/11, Microsoft 365
difficulty: gemiddeld
tech: [Windows, OneDrive, Intune, GPO]
tags: [onedrive, known folder move, kfm, documenten, bureaublad, afbeeldingen, silently move, back-up mappen, onedrive beleid, tenant id, folder redirection]
wp: [B1-K1-W3, B1-K2-W1]
related: [folder-redirection-gpo-concept, onedrive-sync-servicedesk, gpupdate-gpresult]
rights: Beheerder voor beleid; gebruiker voor de wizard
status: unverified
source: Microsoft Learn - OneDrive Known Folder Move | https://learn.microsoft.com/sharepoint/redirect-known-folders | unverified | niet live gecontroleerd
---
## Doel

Known Folder Move (KFM) verplaatst Documenten, Bureaublad en Afbeeldingen van een gebruiker naar OneDrive, zodat ze in de cloud staan en bij een nieuwe pc terugkomen.

## Wanneer gebruik je dit?

- Je wilt gebruikersbestanden beschermd hebben zonder fileserver.
- Je migreert gebruikers naar een nieuwe pc.
- Je vervangt Folder Redirection door cloudopslag.

> [!VERIFIEER] Niet live gecontroleerd. De namen van beleidsinstellingen en eisen kunnen wijzigen; controleer de actuele documentatie.

## Procedure

1. Controleer dat de gebruiker is aangemeld in OneDrive met een werk- of schoolaccount.
2. Stel beleid in via Intune of groepsbeleid met de OneDrive-sjablonen. Er zijn instellingen om mappen stil te verplaatsen en om gebruikers te vragen mappen te verplaatsen; beide vragen om je tenant-ID.
3. Laat de beleidstoepassing doorlopen (`gpupdate /force` of een Intune-synchronisatie).
4. De gebruiker ziet **Documenten**, **Bureaublad** en **Afbeeldingen** onder de OneDrive-map.

```cmd safe
gpresult /r /scope user
```

## Voorbeeld

Een organisatie zet de stille verplaatsing aan voor alle gebruikers en meldt een melding wanneer de verplaatsing klaar is. Bestanden staan na synchronisatie ook op `office.com`.

## Veelvoorkomende fouten

- **Verplaatsing start niet.** Gebruiker is niet aangemeld, beleid is niet toegepast of tenant-ID klopt niet.
- **Map blijft lokaal.** Er is een bestaande omleiding (Folder Redirection) naar een share; verwijder die eerst.
- **Bestanden met verboden tekens.** Die worden niet gesynchroniseerd; hernoem ze.
- **Opslagquotum vol.** OneDrive van de gebruiker is te klein.

## Controle achteraf

Open Verkenner: het pad van Documenten verwijst naar de OneDrive-map en het OneDrive-pictogram toont een groen vinkje.

## Waarschuwingen

> [!WAARSCHUWING] Zet een back-up klaar voor je KFM breed inschakelt, en controleer vooraf grote of speciale mappen. Een verplaatsing van zeer veel data kan het netwerk belasten.

---
id: offline-files-csc-sync-center-concept
title: Offline Files (CSC) en Sync Center op een Windows-client
category: windows
subcategory: Profielen en gebruikersdata
description: Uitleg van Offline Files, het controleren van synchronisatie en het resetten van een beschadigde cache.
kind: concept
platform: Windows 10/11 (Pro/Enterprise)
difficulty: gevorderd
tech: [Windows, SMB, Offline Files]
tags: [offline files, offline bestanden, csc, client side caching, sync center, synchronisatiecentrum, formatdatabase, sync conflict, laptop, fileserver, folder redirection]
wp: [B1-K1-W3, B1-K2-W2]
related: [folder-redirection-gpo-concept, netwerkshares-net-use-smbshare, gebruikersprofiel-corrupt-tijdelijk-profiel]
rights: Gebruiker voor synchroniseren; admin voor cacheherstel
status: unverified
source: Microsoft Learn - Offline Files | https://learn.microsoft.com/windows-server/storage/folder-redirection/folder-redirection-rup-overview | unverified | niet live gecontroleerd
---
## Doel

Offline Files houdt een lokale kopie (cache) van netwerkbestanden bij, zodat een laptop ook zonder verbinding met de fileserver werkt. Het **Synchronisatiecentrum** synchroniseert de wijzigingen terug.

## Wanneer gebruik je dit?

- Gebruikers werken onderweg met bestanden van de share.
- Bij Folder Redirection moeten mappen offline beschikbaar zijn.
- De cache is beschadigd en toont verkeerde of oude bestanden.

> [!VERIFIEER] Niet live gecontroleerd. De registerwaarde voor het resetten van de cache is geen gedocumenteerd standaardpad; controleer die bron voor gebruik.

## Procedure

1. Open het **Synchronisatiecentrum** via het Configuratiescherm.
2. Kies **Offline bestanden beheren** om de status te zien en te synchroniseren.
3. Los **synchronisatieconflicten** op door te kiezen welke versie je bewaart (of beide).

Beleid controleren op de client:

```cmd safe
gpresult /r /scope computer
```

Cache resetten bij een beschadigde cache (alleen als laatste redmiddel):

```cmd danger admin
reg add "HKLM\SYSTEM\CurrentControlSet\Services\CSC\Parameters" /v FormatDatabase /t REG_DWORD /d 1 /f
```

Herstart daarna de pc. De lokale cache wordt opnieuw opgebouwd.

## Voorbeeld

Een verkoper werkt in de trein aan `\\fs01\Verkoop\offerte.docx`. Na aankomst synchroniseert hij; bij een conflict kiest hij de nieuwste versie en bewaart ook de oude onder een andere naam.

## Veelvoorkomende fouten

- **Wijzigingen niet gesynchroniseerd.** Er is een conflict of de share is niet bereikbaar; open het Synchronisatiecentrum.
- **Oude bestanden zichtbaar.** Cache is verouderd; synchroniseer of reset de cache.
- **Offline Files is niet beschikbaar.** De feature ontbreekt of staat uit in beleid, of het is een Home-editie.

## Waarschuwingen

> [!GEVAAR] Het resetten van de cache verwijdert **niet-gesynchroniseerde wijzigingen** definitief. Synchroniseer eerst en kopieer belangrijke bestanden naar een andere locatie.

---
id: taakbeheer-gebruiken-prestaties-diagnose
title: Taakbeheer gebruiken voor prestatiediagnose
category: windows
subcategory: Prestaties en gebruik
description: Taakbeheer op de juiste manier lezen om CPU-, geheugen-, schijf- en opstartproblemen op een Windows-client te herkennen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Taakbeheer, PowerShell]
tags: [taakbeheer, task manager, ctrl shift esc, taskmgr, cpu, geheugen, schijf, opstart-apps, startup apps, processen, details tab, trage pc, hoge cpu]
wp: [B1-K1-W1, B1-K2-W2]
related: [trage-pc-diagnosepad, services-processen-beheren, windows-resource-monitor-resmon-gebruik, trage-opstart-windows-diagnose]
rights: Geen verhoging voor lezen; admin voor processen van andere gebruikers
status: unverified
source: Microsoft Support - Taakbeheer | https://support.microsoft.com/windows | unverified | niet live gecontroleerd
---
## Doel

Taakbeheer toont in een oogopslag welk proces CPU, geheugen, schijf of netwerk gebruikt. Zo bepaal je of een klacht over een trage pc door een programma, een service of de hardware komt.

## Wanneer gebruik je dit?

- De pc is traag of de ventilator draait hard.
- Een programma reageert niet meer.
- Je wilt opstartprogramma's beperken.

> [!VERIFIEER] Niet live gecontroleerd. Tabnamen verschillen per Windows-versie en taal.

## Procedure

1. Open Taakbeheer met `Ctrl+Shift+Esc`.
2. Tab **Processen**: sorteer op CPU, Geheugen of Schijf door op de kolomkop te klikken.
3. Tab **Prestaties**: bekijk het totaal van CPU, geheugen, schijf en netwerk, met de verhouding gebruikt/beschikbaar.
4. Tab **Opstart-apps** (Win 11) of **Opstarten** (Win 10): zie de **Opstartimpact** en schakel onnodige items uit.
5. Tab **Details**: bekijk proces-ID's en gebruiker.
6. Rechtsklik op een proces voor **Taak beëindigen** of **Bestandslocatie openen**.

## Commando's

Top 10 CPU-gebruikers via PowerShell:

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU, WorkingSet
```

Een proces beëindigen als het niet reageert:

```powershell change
Stop-Process -Id 4321
```

## Voorbeeld

Een pc is traag. In **Processen** staat een browser op 3 GB geheugen en de schijf op 100 procent. Sluit het zware tabblad, bekijk daarna of de schijf blijft hangen op 100 procent; dat wijst op een trage of defecte schijf.

## Veelvoorkomende fouten

- **Schijf op 100 procent bij idle.** Kan een traag HDD, Windows Update of indexering zijn; zie het diagnosepad.
- **Proces niet te beëindigen.** Het is een beschermd systeemproces of een service; gebruik `services.msc`.
- **Taak beëindigen op een verkeerd proces.** Niet opgeslagen werk gaat verloren.

## Controle achteraf

Taakbeheer toont dat het gebruik normaal is en de klacht verdwenen is. Noteer wat de oorzaak was voor de volgende melding.

## Waarschuwingen

> [!LET OP] Beëindig geen processen die je niet kent (bijvoorbeeld `csrss.exe`, `wininit.exe`); Windows kan daardoor stoppen. Zoek eerst de naam op.

---
id: windows-resource-monitor-resmon-gebruik
title: Resource Monitor (resmon) gebruiken
category: windows
subcategory: Prestaties en gebruik
description: Met Resource Monitor zien welk proces schijf, netwerk of geheugen belast en welk proces een bestand vasthoudt.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, resmon, PowerShell]
tags: [resource monitor, resmon, resmon.exe, bestand vergrendeld, locked file, handles, wait chain, schijfactiviteit, netwerkactiviteit, hard faults, geheugen, vastgelopen programma]
wp: [B1-K1-W1, B1-K2-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, trage-pc-diagnosepad, server-prestaties-get-counter-perfmon]
rights: Admin nodig voor processen van andere gebruikers
status: unverified
source: Microsoft Learn - Resource Monitor | https://learn.microsoft.com/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd
---
## Doel

Resource Monitor laat meer detail zien dan Taakbeheer: per proces schijfbestanden, netwerkverbindingen, geheugenstatus en welk proces een bestand vasthoudt.

## Wanneer gebruik je dit?

- Een bestand kan niet worden verwijderd omdat het in gebruik is.
- Je wilt weten welk proces veel schijf- of netwerkverkeer veroorzaakt.
- Een programma reageert niet en je wilt de oorzaak zien.

> [!VERIFIEER] Niet live gecontroleerd. De interface kan per Windows-versie licht verschillen.

## Procedure

```cmd safe
resmon.exe
```

1. Tab **CPU**: bekijk de processen en gebruik **Wachtketen analyseren** (rechtsklik op een niet-reagerend proces).
2. Tab **Geheugen**: bekijk **Harde fouten/sec** en het gebruik (Vastgelegd, In gebruik, Stand-by).
3. Tab **Schijf**: sorteer op **Totaal (B/sec)** om te zien welk bestand of proces schijfverkeer veroorzaakt.
4. Tab **Netwerk**: zie per proces de verbindingen en de luisterende poorten.
5. Een bestand vergrendeld? Open **CPU > Gekoppelde ingangen**, typ een deel van de bestandsnaam in het zoekvak en lees welk proces het gebruikt.

Dezelfde meting op de opdrachtregel:

```powershell safe
Get-Counter '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 2 -MaxSamples 3
```

## Voorbeeld

Een gebruiker kan `rapport.xlsx` niet verwijderen. Zoek `rapport` bij **Gekoppelde ingangen**; het proces `EXCEL.EXE` houdt het vast. Sluit Excel en verwijder het bestand.

## Veelvoorkomende fouten

- **Geen resultaat bij zoeken.** Zoek met een deel van de bestandsnaam en start resmon als administrator.
- **Het proces opnieuw opstarten helpt niet.** Een andere gebruiker of service houdt het bestand vast; kijk op de tab **Details** in Taakbeheer.
- **Hoge harde fouten.** Weinig geheugen; sluit programma's of voeg RAM toe.

## Controle achteraf

Na het sluiten van het proces is het bestand vrij en verdwijnt het uit **Gekoppelde ingangen**.

## Waarschuwingen

> [!LET OP] Beëindig een proces dat een bestand vasthoudt alleen als je zeker weet dat er geen niet opgeslagen werk is.
