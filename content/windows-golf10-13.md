---
id: win-sec-defender-mpcmdrun-cli-scans
title: Microsoft Defender vanaf de opdrachtregel aansturen met MpCmdRun.exe
category: windows
subcategory: Beveiliging en Endpoint
description: Gebruik MpCmdRun.exe om Microsoft Defender Antivirus vanaf de opdrachtregel bij te werken, gerichte scans uit te voeren, quarantaine-items te herstellen en diagnostische logs te verzamelen.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Defender, CMD, PowerShell]
tags: [mpcmdrun, defender, cli, antivirus, scan, handtekeningen, quarantaine, herstel, mpsupportfiles, endpoint]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-defender-offline-scan, win-sec-defender-tamper-protection-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer de grafische interface van Windows-beveiliging niet opent, je werkt via een externe beheersessie (WinRM/SSH) of je een scan wilt opnemen in een herstelscript, biedt `MpCmdRun.exe` directe toegang tot Microsoft Defender Antivirus. Met dit ingebouwde CLI-hulpprogramma forceer je handtekeningupdates, start je snelle of aangepaste scans, herstel je onterecht in quarantaine geplaatste bestanden en verzamel je ondersteuningslogboeken.

## Belangrijkste onderdelen en parameters

`MpCmdRun.exe` staat standaard in `%ProgramFiles%\Windows Defender\MpCmdRun.exe` en verwijst automatisch door naar de actieve platformversie onder `C:\ProgramData\Microsoft\Windows Defender\Platform`.

| Parameter | Doel | Opmerking |
| --- | --- | --- |
| `-SignatureUpdate` | Haalt nieuwe antivirusdefinities op via geconfigureerde bronnen | Voeg `-MMPC` toe om direct bij Microsoft op te halen |
| `-Scan -ScanType 1` | Voert een snelle scan (Quick Scan) uit | Controleert veelgebruikte systeem- en opstartlocaties |
| `-Scan -ScanType 2` | Voert een volledige scan (Full Scan) uit | Scant alle lokale schijven; duurt aanzienlijk langer |
| `-Scan -ScanType 3 -File <pad>` | Voert een aangepaste scan uit op één bestand of map | Handig na een verdachte download of USB-koppeling |
| `-Restore -ListAll` | Toont alle bestanden in quarantaine | Geeft de exacte naam voor herstel terug |
| `-Restore -Name <naam>` | Herstelt een bestand uit quarantaine | Vereist administratorrechten en voorzichtigheid |
| `-ValidateMapsConnection` | Test de cloudverbinding met Microsoft MAPS | Verifieert of cloudbeveiliging bereikbaar is |
| `-GetFiles` | Verzamelt Defender-logboeken in `MpSupportFiles.cab` | Slaat het archief op in `ProgramData\Microsoft\Windows Defender\Support` |

## Stappenplan en commando's

Open een opdrachtprompt of PowerShell-sessie als administrator. Werk eerst de definities bij en controleer of de cloudverbinding werkt.

```cmd admin
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -SignatureUpdate -MMPC
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -ValidateMapsConnection
```

Start daarna een gerichte scan op een specifieke map, bijvoorbeeld de map `Downloads` van een gebruiker, of voer een snelle systeemscan uit.

```cmd admin
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -Scan -ScanType 3 -File "C:\Users\j.bakker\Downloads"
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -Scan -ScanType 1
```

Als een legitiem intern hulpmiddel onterecht in quarantaine staat, bekijk je eerst de lijst en herstel je alleen het geverifieerde item. Voor diepgaande foutanalyse genereer je het ondersteuningspakket.

```cmd admin
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -Restore -ListAll
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -GetFiles
```

## Voorbeeld

Hieronder zie je de uitvoer van een directe definitie-update gevolgd door een aangepaste mapscan zonder gevonden bedreigingen.

```text output
Signature update started . . .
Signature update finished.
ValidateMapsConnection successfully established a connection to MAPS
Scanning C:\Users\j.bakker\Downloads found no threats.
```

De melding `found no threats` bevestigt dat de gescande bestanden schoon zijn bevonden met de zojuist bijgewerkte definities.

## Veelvoorkomende fouten

- **Opdracht uitvoeren zonder verhoogde rechten**: acties zoals `-Restore` en `-GetFiles` mislukken met toegang geweigerd (`0x80070005`). Start de terminal altijd als administrator.
- **Verouderd pad onder `Platform` hardcoderen**: platformupdates veranderen het versienummer in `C:\ProgramData\Microsoft\Windows Defender\Platform\<versie>`. Gebruik daarom altijd `%ProgramFiles%\Windows Defender\MpCmdRun.exe`.
- **Proxy blokkeert `-SignatureUpdate -MMPC`**: in netwerken zonder directe internettoegang faalt `-MMPC` met fout `0x80072ee7` of `0x80072efd`. Gebruik dan `-SignatureUpdate` zonder `-MMPC` zodat WSUS of de interne definitie-share wordt gebruikt.
- **Bestand herstellen zonder uitsluiting of verificatie**: als een hersteld bestand opnieuw wordt geblokkeerd door realtime-beveiliging, controleer dan eerst de hash bij VirusTotal of het SOC voordat je een gerichte uitsluiting overweegt.

## Controle achteraf

Controleer via PowerShell of de definitieversie en het tijdstip van de laatste scan daadwerkelijk zijn bijgewerkt.

```powershell safe
Get-MpComputerStatus | Select-Object AntivirusSignatureVersion, AntivirusSignatureLastUpdated, QuickScanEndTime, RealTimeProtectionEnabled
```

---
id: win-sec-defender-tamper-protection-status
title: Defender Tamper Protection controleren en teruggedraaide wijzigingen verklaren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer de status van Microsoft Defender Tamper Protection en begrijp waarom lokale register-, GPO- of PowerShell-wijzigingen aan Defender automatisch worden geblokkeerd of teruggedraaid.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Defender, PowerShell, Intune]
tags: [tamper protection, defender, get-mpcomputerstatus, event 5013, beveiliging, intune, gpo, troubleshooting, realtime, endpoint]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-defender-uitsluitingen-beoordelen-risico-client, win-sec-defender-mpcmdrun-cli-scans]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op beheerde Windows 11-werkstations merk je soms dat commando's zoals `Set-MpPreference -DisableRealtimeMonitoring $true` of wijzigingen via Groepsbeleid (GPO) geen effect hebben of direct worden teruggedraaid. De oorzaak is vrijwel altijd **Tamper Protection** (Manipulatiebeveiliging). Deze functie beschermt kritieke Defender-instellingen tegen malware én tegen ongeautoriseerde lokale aanpassingen via register, PowerShell of GPO.

## Belangrijkste onderdelen en parameters

Met `Get-MpComputerStatus` en het Defender-gebeurtenislogboek stel je exact vast of Tamper Protection actief is en welke bron deze afdwingt.

| Eigenschap / Locatie | Waarde | Betekenis |
| --- | --- | --- |
| `IsTamperProtected` | `True` / `False` | Geeft aan of manipulatiebeveiliging actief is |
| `TamperProtectionSource` | `ATP` | Centraal afgedwongen via Intune / Defender for Endpoint |
| `TamperProtectionSource` | `UI` | Lokaal ingeschakeld via Windows-beveiliging |
| `TamperProtectionSource` | `Signatures` | Ingeschakeld via standaard Microsoft-beveiligingsbeleid |
| Register `HKLM\...\Windows Defender\Features\TamperProtection` | `5` (actief) / `4` of `0` (uit) | Alleen-lezen indicatie; handmatig wijzigen wordt geblokkeerd |
| Event ID `5013` | Defender Operational-log | Meldt dat Tamper Protection een wijziging heeft geblokkeerd |
| Event ID `5007` | Defender Operational-log | Registreert een geaccepteerde configuratiewijziging |

## Stappenplan en commando's

Controleer eerst de actuele status en bron van Tamper Protection via PowerShell.

```powershell safe
Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, IsTamperProtected, TamperProtectionSource
```

Controleer daarna het Defender-logboek op Event ID `5013` om te bevestigen dat een recente lokale wijziging of GPO-instelling actief is tegengehouden.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Windows Defender/Operational'
    Id      = 5013
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

Lees ter bevestiging de registerwaarde uit (wijzig deze niet handmatig, want dat faalt zolang Tamper Protection actief is).

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows Defender\Features" -Name TamperProtection -ErrorAction SilentlyContinue |
    Select-Object TamperProtection
```

Wanneer tijdelijke aanpassing echt noodzakelijk is voor foutopsporing op een Intune-beheerd apparaat, schakel je geen lokaal register om, maar start je vanuit de Microsoft Defender-portal **Troubleshooting Mode** (probleemoplossingsmodus) voor dat specifieke apparaat. Op niet-centraal beheerde systemen (`UI`) zet je de schakelaar tijdelijk uit via **Windows-beveiliging > Virus- en bedreigingsbeveiliging > Instellingen beheren > Manipulatiebeveiliging**.

## Voorbeeld

Onderstaande uitvoer toont een zakelijk werkstation waarop Intune/Defender for Endpoint Tamper Protection afdwingt en een lokale poging via PowerShell blokkeert.

```text output
AntivirusEnabled          : True
RealTimeProtectionEnabled : True
IsTamperProtected         : True
TamperProtectionSource    : ATP

TimeCreated : 15-12-2026 09:14:22
Id          : 5013
Message     : Microsoft Defender Antivirus Tamper Protection blocked a change to Microsoft Defender Antivirus.
```

Omdat `TamperProtectionSource` op `ATP` staat, negeert Windows lokale GPO- en PowerShell-pogingen om realtime-beveiliging of cloudbescherming uit te schakelen.

## Veelvoorkomende fouten

- **Verwachten dat `Set-MpPreference` een foutmelding geeft**: vaak keert het commando zonder rode foutmelding terug, terwijl de instelling op de achtergrond ongewijzigd blijft. Controleer de uitkomst altijd met `Get-MpPreference`.
- **Registerrechten proberen over te nemen op `Windows Defender`**: het forceren van eigendom op Defender-registersleutels werkt niet onder Tamper Protection en kan de clientbeveiliging beschadigen.
- **Vergeten Tamper Protection weer in te schakelen op standalone werkstations**: na lokaal testen moet Manipulatiebeveiliging direct weer aan staan.
- **Uitsluitingen lokaal proberen toe te voegen terwijl centraal beleid geldt**: wanneer `DisableLocalAdminMerge` actief is via Intune of GPO, worden lokale uitsluitingen genegeerd; beheer uitsluitingen altijd centraal.

## Controle achteraf

Verifieer na afronding van onderhoud of foutopsporing dat zowel realtime-beveiliging als Tamper Protection weer volledig actief zijn.

```powershell safe
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, IoavProtectionEnabled, IsTamperProtected, TamperProtectionSource
```

---
id: win-sec-defender-exploit-protection-xml
title: Exploit Protection (DEP, ASLR, CFG) op Windows 11 controleren en configureren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer systeem- en applicatiegerichte geheugenbeveiligingen zoals DEP, ASLR en CFG in Windows 11 met Get-ProcessMitigation en beheer uitzonderingen via XML-profielen.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Microsoft Defender, PowerShell, Exploit Protection]
tags: [exploit protection, dep, aslr, cfg, processmitigation, xml, geheugenbeveiliging, hardening, windows 11, endpoint]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, win-sec-defender-network-protection-pua, win-sec-lsa-credential-protection-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Exploit Protection in Windows 11 beschermt het besturingssysteem en individuele applicaties tegen geheugenaanvallen zoals buffer overflows en return-oriented programming (ROP). Functies als DEP, ASLR en Control Flow Guard (CFG) staan standaard op systeemniveau ingeschakeld, maar oudere zakelijke applicaties kunnen vastlopen door strenge mitigaties. Met de ingebouwde PowerShell-module `ProcessMitigation` inspecteer je de huidige instellingen, stel je gerichte uitzonderingen per `.exe` in en exporteer je een herbruikbaar XML-profiel voor uitrol naar andere clients.

## Belangrijkste onderdelen en parameters

De belangrijkste beveiligingsmechanismen en cmdlets binnen Exploit Protection staan hieronder samengevat.

| Onderdeel / Cmdlet | Beschrijving | Praktijktoepassing |
| --- | --- | --- |
| `DEP` (Data Execution Prevention) | Voorkomt code-uitvoering vanuit datageheugen | Systeembreed actief; alleen uitzonderen bij zeer oude 32-bits software |
| `ASLR` (ForceASLR / BottomUp / HighEntropy) | Randomiseert geheugenadressen bij laden | Bemoeilijkt voorspelbare exploits in geheugen |
| `CFG` (Control Flow Guard) | Controleert geldige doelen van indirecte functieaanroepen | Voorkomt kapen van programmalogica |
| `SEHOP` | Valideert de keten van Structured Exception Handlers | Beschermt 32-bits processen tegen SEH-overschrijving |
| `Get-ProcessMitigation -System` | Toont alle systeembrede mitigatie-instellingen | Eerste controle bij hardening-audit |
| `Get-ProcessMitigation -Name <exe>` | Toont specifieke instellingen voor één applicatie | Controleren van uitzonderingen of extra regels |
| `Set-ProcessMitigation -PolicyFilePath <xml>` | Importeert een compleet Exploit Protection XML-profiel | Consistente uitrol op meerdere werkstations |

## Stappenplan en commando's

Bekijk eerst de systeembrede Exploit Protection-instellingen op de client.

```powershell safe
Get-ProcessMitigation -System
```

Exporteer de huidige configuratie (inclusief eventuele applicatieregels) naar een XML-bestand als back-up of als uitgangspunt voor beheer.

```powershell change admin
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
Get-ProcessMitigation -RegistryConfigFilePath "C:\Temp\exploit-protection-backup.xml"
```

Wil je voor een specifieke applicatie extra beveiliging afdwingen (zoals CFG en StrictHandle) of juist één specifieke mitigatie uitzetten omdat een verouderde plug-in crasht, gebruik dan `Set-ProcessMitigation -Name`.

```powershell change admin
# Extra beveiliging inschakelen voor een specifieke applicatie
Set-ProcessMitigation -Name "legacyapp.exe" -Enable CFG, StrictHandle

# Alleen een eerder geëxporteerd en getest XML-profiel uitrollen
Set-ProcessMitigation -PolicyFilePath "C:\Temp\exploit-protection-backup.xml"
```

Controleer bij applicatiecrashes het speciale mitigatielogboek om te zien of Exploit Protection het proces heeft beëindigd.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-Security-Mitigations/UserMode" -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

## Voorbeeld

Hieronder zie je een fragment van de uitvoer van `Get-ProcessMitigation -System` op een standaard geharde Windows 11-client.

```text output
DEP:
    Enable                                : ON
    EmulateAtlThunks                      : NOTSET

ASLR:
    ForceRelocateImages                   : NOTSET
    RequireInfo                           : NOTSET
    BottomUp                              : ON
    HighEntropy                           : ON

CFG:
    Enable                                : ON
    SuppressExports                       : NOTSET
```

`ON` betekent dat de beveiliging actief is afgedwongen; `NOTSET` geeft aan dat Windows de standaardkeuze van de applicatie of het systeem volgt.

## Veelvoorkomende fouten

- **`ForceRelocateImages` (Mandatory ASLR) systeembreed aanzetten**: dit breekt veel oudere applicaties en stuurprogramma's die zonder `/DYNAMICBASE` zijn gecompileerd. Pas Mandatory ASLR alleen per applicatie toe en test eerst.
- **Volledig pad opgeven bij `-Name`**: `Set-ProcessMitigation -Name` verwacht doorgaans de bestandsnaam (zoals `app.exe`) en geen mapstructuur, tenzij je specifieke beleidspaden gebruikt.
- **Vergeten een XML-back-up te maken vóór import**: `Set-ProcessMitigation -PolicyFilePath` overschrijft bestaande applicatieregels die niet in het XML-bestand staan.
- **Herstart overslaan**: wijzigingen aan systeembrede mitigaties worden pas volledig actief na een herstart van Windows; wijzigingen per applicatie gelden zodra het proces opnieuw start.

## Controle achteraf

Verifieer de actieve regels voor de aangepaste applicatie en controleer of het XML-bestand geldig is aangemaakt.

```powershell safe
Get-ProcessMitigation -Name "legacyapp.exe"
Test-Path "C:\Temp\exploit-protection-backup.xml"
```

---
id: win-sec-defender-network-protection-pua
title: Network Protection en PUA-bescherming inschakelen op Windows 11-clients
category: windows
subcategory: Beveiliging en Endpoint
description: Schakel Microsoft Defender Network Protection en bescherming tegen potentieel ongewenste toepassingen (PUA) in via PowerShell en test de blokkering veilig.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Defender, PowerShell]
tags: [network protection, pua, smartscreen, defender, set-mppreference, phishing, malware, audit, blokkeren, endpoint]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-controlled-folder-access-blokkade, win-sec-defender-tamper-protection-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Defender SmartScreen beschermt standaard binnen Microsoft Edge, maar gebruikers gebruiken vaak ook andere browsers of starten hulpmiddelen die zelf netwerkverbindingen opzetten. **Network Protection** breidt deze bescherming uit naar het volledige besturingssysteem en blokkeert uitgaande verbindingen naar bekende phishing-, malware- en command-and-control-domeinen vanuit elke applicatie. **PUA-bescherming** (Potentially Unwanted Applications) houdt daarnaast adware, bundelinstallers en cryptominers tegen voordat ze worden uitgevoerd.

## Belangrijkste onderdelen en parameters

Beide functies beheer je met `Get-MpPreference` en `Set-MpPreference`. Voor een veilige uitrol ondersteunen beide zowel een audit- als een blokkeermodus.

| Instelling | Waarde | Gedrag |
| --- | --- | --- |
| `EnableNetworkProtection` | `0` (`Disabled`) | Uitgeschakeld |
| `EnableNetworkProtection` | `1` (`Enabled`) | Blokkeert kwaadaardige domeinen en IP-adressen (Event ID `1126`) |
| `EnableNetworkProtection` | `2` (`AuditMode`) | Logt verbindingen zonder te blokkeren (Event ID `1125`) |
| `PUAProtection` | `0` (`Disabled`) | Geen detectie van potentieel ongewenste apps |
| `PUAProtection` | `1` (`Enabled`) | Blokkeert en plaatst PUA-bestanden in quarantaine |
| `PUAProtection` | `2` (`AuditMode`) | Detecteert en logt PUA zonder het bestand te blokkeren |

## Stappenplan en commando's

Controleer eerst de huidige instellingen en verifieer dat realtime-beveiliging en cloudbeveiliging (`MAPSReporting`) actief zijn; zonder cloudbeveiliging werkt Network Protection niet.

```powershell safe
Get-MpPreference | Select-Object EnableNetworkProtection, PUAProtection, MAPSReporting, DisableRealtimeMonitoring
```

Wil je eerst risico's inventariseren op een werkstation, zet beide functies dan in `AuditMode`. Op productieclients na validatie schakel je ze in op `Enabled`.

```powershell change admin
# Veilig inschakelen in blokkeermodus
Set-MpPreference -EnableNetworkProtection Enabled
Set-MpPreference -PUAProtection Enabled
```

Controleer of Network Protection werkt door een verbindingstest uit te voeren naar het officiële Microsoft SmartScreen-testdomein (`smartscreentestratings2.net`). Dit domein bevat geen malware maar simuleert een kwaadaardige reputatie.

```powershell safe
try {
    Invoke-WebRequest -Uri "https://smartscreentestratings2.net" -UseBasicParsing -TimeoutSec 10
} catch {
    Write-Output "Verbinding geblokkeerd of mislukt: $($_.Exception.Message)"
}
```

Inspecteer vervolgens het Defender-logboek op Event ID `1126` (geblokkeerd) of `1125` (audit).

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Windows Defender/Operational'
    Id      = 1125, 1126
} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Hieronder zie je de uitvoer na het inschakelen van beide functies en het uitvoeren van de verbindingstest.

```text output
EnableNetworkProtection : 1
PUAProtection           : 1

TimeCreated : 15-12-2026 09:32:10
Id          : 1126
Message     : Microsoft Defender Exploit Guard has blocked an operation that is not allowed by your IT administrator.
              ID: E49A057E-9B4C-4696-9A39-31D0840232E3
              Detection time: 2026-12-15T08:32:10.412Z
              Path: https://smartscreentestratings2.net
```

De waarde `1` bevestigt blokkeermodus en Event ID `1126` toont aan dat de uitgaande verbinding vanuit PowerShell daadwerkelijk door Network Protection is tegengehouden.

## Veelvoorkomende fouten

- **Cloudbeveiliging (`MAPSReporting`) staat uit**: Network Protection gebruikt reputatiecontroles uit de Microsoft-cloud. Als `MAPSReporting` op `0` staat, worden domeinen niet geblokkeerd.
- **Testen met alleen Microsoft Edge**: Edge gebruikt zijn eigen SmartScreen-filter. Test Network Protection juist vanuit PowerShell (`Invoke-WebRequest`) of een andere browser om te bewijzen dat de OS-brede laag werkt.
- **Direct blokkeren zonder proefperiode bij legacy-tools**: sommige gratis systeemtools bevatten bundelinstallers die als PUA worden herkend. Gebruik bij twijfel eerst `AuditMode` (`2`) en beoordeel de logboeken.
- **Tamper Protection blokkeert lokale wijziging**: op Intune-beheerde laptops moet je Network Protection en PUA-bescherming via het Endpoint Security-beleid activeren in plaats van lokaal.

## Controle achteraf

Bevestig de actuele waarden van beide instellingen na configuratie.

```powershell safe
Get-MpPreference | Select-Object EnableNetworkProtection, PUAProtection
```

---
id: win-sec-bitlocker-manage-bde-protectors
title: BitLocker-protectors beheren, testen en opschonen met manage-bde
category: windows
subcategory: Beveiliging en Endpoint
description: Gebruik manage-bde om BitLocker-sleutelbeveiligers zoals TPM, Recovery Password en External Key te inspecteren, toe te voegen, te back-uppen naar AD en tijdelijk te onderbreken.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, BitLocker, CMD, Beveiliging]
tags: [bitlocker, manage-bde, protectors, tpm, recovery password, adbackup, bios update, versleuteling, schijfbeveiliging, client]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-powershell-get-bitlockervolume-beheer, win-sec-lsa-credential-protection-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

BitLocker beschermt de volledige systeempartitie tegen ongeautoriseerde toegang bij diefstal of verlies van een laptop. De toegang tot de versleutelingssleutel wordt geregeld via **protectors** (sleutelbeveiligers), zoals de TPM-chip, een 48-cijferig herstelwachtwoord of een externe USB-sleutel. Met het standaard Windows-commando `manage-bde` controleer je welke protectors actief zijn, voeg je een nieuw herstelwachtwoord toe, maak je een back-up naar Active Directory, verwijder je verouderde sleutels en schors je BitLocker veilig vóór een BIOS/UEFI-update.

## Belangrijkste onderdelen en parameters

Hieronder staan de meest gebruikte `manage-bde`-opdrachten voor dagelijks werkplekbeheer.

| Commando | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `manage-bde -status C:` | Toont versleutelingsstatus, percentage en beveiligingsstatus | Snelle controle of bescherming `On` of `Off` staat |
| `manage-bde -protectors -get C:` | Toont alle protectors met ID en herstelwachtwoord | Inventarisatie vóór onderhoud of sleutelrotatie |
| `manage-bde -protectors -add C: -RecoveryPassword` | Genereert een nieuw 48-cijferig herstelwachtwoord | Als er geen herstelsleutel aanwezig is of bij rotatie |
| `manage-bde -protectors -add C: -tpm` | Voegt de TPM-chip opnieuw toe als protector | Na het vervangen van een moederbord of TPM-reset |
| `manage-bde -protectors -adbackup C: -id "{GUID}"` | Slaat een specifiek herstelwachtwoord op in AD DS | Verifiëren dat de sleutel centraal geback-upt is |
| `manage-bde -protectors -delete C: -id "{GUID}"` | Verwijdert een specifieke protector op basis van GUID | Opschonen van dubbele of gecompromitteerde sleutels |
| `manage-bde -protectors -disable C: -RebootCount 1` | Schorst BitLocker voor 1 herstart | Veilig uitvoeren van BIOS/UEFI- of firmware-updates |

## Stappenplan en commando's

Open een verhoogde opdrachtprompt (`cmd` als administrator) en controleer eerst de actuele versleutelingsstatus en alle aanwezige protectors op `C:`.

```cmd admin
manage-bde -status C:
manage-bde -protectors -get C:
```

Ontbreekt een herstelwachtwoord of wil je een nieuwe genereren en direct opslaan in Active Directory (bij een domeingekoppelde client), voer dan de volgende opdrachten uit. Vervang `{GUID}` door het ID uit de uitvoer van `-add`.

```cmd admin
manage-bde -protectors -add C: -RecoveryPassword
manage-bde -protectors -adbackup C: -id "{1A2B3C4D-5E6F-7081-92A3-B4C5D6E7F809}"
```

Moet je een BIOS-update installeren zonder dat de gebruiker bij de volgende start een BitLocker-herstelscherm krijgt, schors de protectors dan voor exact één herstart. Wil je een oude dubbele herstelsleutel opruimen, verwijder deze dan op GUID.

```cmd admin
manage-bde -protectors -disable C: -RebootCount 1
manage-bde -protectors -delete C: -id "{OLD-GUID-HIER}"
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde BitLocker-configuratie op `C:` met een actieve TPM-protector en één numeriek herstelwachtwoord.

```text output
Volume C: [Windows]
[OS Volume]

    Key Protectors:

    TPM:
      ID: {9F2E4A10-3C7B-4D12-8A11-223344556677}
      PCR Validation Profile:
        7, 11

    Numerical Password:
      ID: {1A2B3C4D-5E6F-7081-92A3-B4C5D6E7F809}
      Password:
        111111-222222-333333-444444-555555-666666-777777-888888
```

De PCR-profielen `7` en `11` geven aan dat Secure Boot en BitLocker-toegangsbeheer actief worden gevalideerd via de TPM.

## Veelvoorkomende fouten

- **Laatste protector verwijderen**: als je zowel TPM als het enige herstelwachtwoord verwijdert, raakt de schijf onbeveiligd (`Protection Status: Protection Off`). Laat altijd minimaal TPM en één geback-upt herstelwachtwoord bestaan.
- **`-adbackup` uitvoeren op een Entra ID-only apparaat**: `-adbackup` werkt alleen met on-premises Active Directory. Voor Microsoft Entra ID gebruik je de PowerShell-cmdlet `BackupToAAD-BitLockerKeyProtector`.
- **Vergeten `-RebootCount` op te geven bij `-disable`**: zonder `-RebootCount` schorst `manage-bde` standaard voor 1 herstart op OS-volumes, maar expliciet `-RebootCount 1` voorkomt verwarring en garandeert dat bescherming automatisch hervat.
- **BIOS-update uitvoeren zonder schorsing**: een firmware-update wijzigt de TPM-PCR-metingen, waardoor Windows direct om de 48-cijferige herstelsleutel vraagt.

## Controle achteraf

Controleer na het onderhoud of de herstart dat `Protection Status` weer op `Protection On` staat en dat de gewenste protectors actief zijn.

```cmd admin
manage-bde -status C:
```

---
id: win-sec-firewall-wfp-diagnostiek-netsh
title: Windows Filtering Platform (WFP) en firewall-blokkades onderzoeken met netsh wfp
category: windows
subcategory: Netwerk op de client
description: Gebruik netsh wfp en Security-auditing op Windows 11 om exact te achterhalen welke Windows Filtering Platform-filter of firewallregel netwerkverkeer blokkeert.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Netwerk, Firewall, WFP, CMD, PowerShell]
tags: [wfp, netsh, firewall, packet drop, event 5152, event 5157, auditpol, filterrtid, netwerkdiagnostiek, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-netsh-advfirewall-basiscommando-client, windows-powershell-get-netfirewallrule-client-inspectie, win-sec-defender-network-protection-pua]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms wordt netwerkverkeer op een Windows 11-werkstation geblokkeerd terwijl de standaard Windows Defender Firewall-regels ogenschijnlijk goed staan. De oorzaak kan liggen bij een impliciete blokkeerregel, IPsec-beleid, Defender Network Protection of een firewall-driver van derden. Al deze componenten registreren filters in het **Windows Filtering Platform (WFP)**. Met `auditpol` en `netsh wfp` koppel je een geblokkeerd pakket (Event ID `5152` of `5157`) rechtstreeks aan de exacte WFP-filter die de blokkade veroorzaakt.

## Belangrijkste onderdelen en parameters

Onderstaande opdrachten en gebeurtenissen vormen de basis voor WFP-analyse op een client.

| Onderdeel | Doel | Opmerking |
| --- | --- | --- |
| `auditpol /set /subcategory:{0CCE9225-69AE-11D9-BED3-505054503030} /failure:enable` | Schakelt auditlogging voor WFP Packet Drop in | GUID werkt taalonafhankelijk (ook op Nederlandse Windows) |
| Event ID `5152` (Security-log) | Logt een geblokkeerd netwerkpakket | Bevat `Filter Run-Time ID` (`FilterRTID`), bron/doel-IP en poort |
| Event ID `5157` (Security-log) | Logt een geblokkeerde applicatieverbinding | Bevat ook het pad naar de blokkerende `.exe` |
| `netsh wfp show filters file=<xml>` | Exporteert alle actieve WFP-filters naar XML | Zoek hierin op `<filterId>` overeenkomend met `FilterRTID` |
| `netsh wfp show state file=<xml>` | Exporteert de volledige WFP-status inclusief providers en lagen | Handig voor diepere analyse van sublayers en gewichten |
| `netsh wfp capture start` / `stop` | Maakt een volledige WFP-diagnoseopname (`wfpdiag.cab`) | Alleen kort aanzetten tijdens reproductie van het probleem |

## Stappenplan en commando's

Schakel eerst foutauditing voor WFP Packet Drops in via een verhoogde opdrachtprompt of PowerShell-sessie. De GUID werkt zowel op Engelse als Nederlandse Windows-installaties.

```cmd admin
auditpol /set /subcategory:{0CCE9225-69AE-11D9-BED3-505054503030} /failure:enable
```

Reproduceer nu de netwerkfout op de client. Exporteer direct daarna de actieve WFP-filters naar een XML-bestand.

```cmd admin
mkdir C:\Temp 2>nul
netsh wfp show filters file=C:\Temp\wfp-filters.xml
```

Zoek in het Security-gebeurtenislogboek naar de meest recente Event ID `5152` of `5157` om het `FilterRTID` te achterhalen, en zoek dat ID op in `C:\Temp\wfp-filters.xml`.

```powershell safe
# Recente geblokkeerde pakketten/verbindingen bekijken
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 5152, 5157 } -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List

# FilterRTID opzoeken in de geëxporteerde XML (vervang 74128 door het gevonden ID)
[xml]$wfp = Get-Content "C:\Temp\wfp-filters.xml"
$wfp.wfpdiag.filters.item | Where-Object { $_.filterId -eq "74128" } |
    Select-Object filterId, @{N='Naam';E={$_.displayData.name}}, @{N='Beschrijving';E={$_.displayData.description}}
```

Zet na afloop van het onderzoek de packet-drop-auditing weer uit om te voorkomen dat het Security-logboek onnodig snel volloopt.

```cmd admin
auditpol /set /subcategory:{0CCE9225-69AE-11D9-BED3-505054503030} /failure:disable
```

## Voorbeeld

Hieronder zie je de koppeling tussen een gevonden `FilterRTID` uit Event ID `5152` en de bijbehorende regel in `wfp-filters.xml`.

```text output
filterId : 74128
Naam     : Block Outbound SMB 445 Corporate Policy
Beschrijving : Blokkeert uitgaand SMB-verkeer naar externe netwerken via GPO
```

Hiermee is direct bewezen dat niet de applicatie of router, maar een specifieke zakelijke firewall- of WFP-filter op de client poort 445 tegenhoudt.

## Veelvoorkomende fouten

- **Engelse subcategorienaam gebruiken op een Nederlandse Windows**: `auditpol /set /subcategory:"Filtering Platform Packet Drop"` mislukt met een fout op een Nederlandstalige Windows-installatie. Gebruik daarom de vaste GUID `{0CCE9225-69AE-11D9-BED3-505054503030}`.
- **Auditing vergeten uit te zetten**: bij druk netwerkverkeer genereert Event ID `5152` duizenden meldingen per minuut en overschrijft belangrijke beveiligingslogs.
- **FilterID opzoeken na een herstart**: `FilterRTID`-nummers worden bij elke herstart opnieuw toegewezen. Exporteer `wfp-filters.xml` altijd in dezelfde bootsessie als de gelogde gebeurtenis.
- **Vergeten `netsh wfp capture stop` uit te voeren**: als je een volledige opname start met `capture start`, blijft deze schijfruimte verbruiken tot je expliciet `stop` aanroept.

## Controle achteraf

Verifieer dat de auditinstelling weer op `No Auditing` (Geen controle) staat en ruim tijdelijke exportbestanden op.

```cmd admin
auditpol /get /subcategory:{0CCE9225-69AE-11D9-BED3-505054503030}
del /q C:\Temp\wfp-filters.xml
```

---
id: win-sec-windows-defender-application-guard
title: Browserisolatie en veilige uitvoering op Windows 11 (Sandbox vs Edge-beveiliging)
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp de overgang van Microsoft Defender Application Guard naar Microsoft Edge Enhanced Security Mode en Windows Sandbox voor het veilig openen van onbetrouwbare websites en bestanden.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Edge, Windows Sandbox, Beveiliging]
tags: [application guard, mdag, windows sandbox, edge, enhanced security mode, browserisolatie, hyper-v, smartscreen, hardening, windows 11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-sandbox-veilig-testen, win-sec-defender-network-protection-pua, win-sec-defender-exploit-protection-xml]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Jarenlang gebruikten organisaties **Microsoft Defender Application Guard (MDAG)** om onbetrouwbare websites in Edge en verdachte Office-documenten in een lichte Hyper-V-container te isoleren. Microsoft heeft MDAG voor Edge en Office echter uitgefaseerd ten gunste van snellere, direct ingebouwde beveiligingslagen. Als werkplekbeheerder moet je weten welke moderne alternatieven je vandaag op Windows 11 inzet voor browserbeveiliging enerzijds en het geïsoleerd testen van onbetrouwbare bestanden anderzijds.

## Belangrijkste onderdelen en keuzecriteria

Onderstaande tabel vergelijkt de uitgefaseerde aanpak met de actuele beveiligingsopties op Windows 11 Pro en Enterprise.

| Oplossing | Status op Windows 11 | Sterke punten | Beste gebruiksscenario |
| --- | --- | --- | --- |
| Microsoft Defender Application Guard (MDAG) | Uitgefaseerd (deprecated) | Hardwarematige containerisolatie | Alleen nog controleren om te verwijderen bij opschoning |
| Microsoft Edge Enhanced Security Mode | Actief aanbevolen | Schakelt JIT-compilatie uit, past CFG en ACG toe met minimale vertraging | Dagelijks veilig browsen op onbekende websites |
| Microsoft Defender SmartScreen + Network Protection | Actief aanbevolen | Blokkeert phishing, kwaadaardige downloads en domeinen OS-breed | Eerste verdedigingslinie voor alle gebruikers |
| Windows Sandbox | Actief aanbevolen (Pro/Enterprise) | Volledig wegwerpbaar Windows-bureaublad in Hyper-V | Handmatig openen of testen van verdachte `.exe`, `.msi` of scripts |

## Stappenplan en commando's

Controleer eerst op een Windows 11-werkstation of de verouderde MDAG-functie nog is ingeschakeld en of Windows Sandbox beschikbaar is.

```powershell safe
Get-WindowsOptionalFeature -Online -FeatureName Windows-Defender-ApplicationGuard, Containers-DisposableClientVM -ErrorAction SilentlyContinue |
    Select-Object FeatureName, State
```

Wil je Microsoft Edge op zakelijke clients centraal of lokaal extra beveiligen met **Enhanced Security Mode**, controleer dan het Edge-beleid in het register. Waarde `1` staat voor *Balanced* (aanbevolen voor dagelijks gebruik) en `2` voor *Strict* (maximale beveiliging).

```powershell change admin
$edgePolicy = "HKLM:\SOFTWARE\Policies\Microsoft\Edge"
if (-not (Test-Path $edgePolicy)) {
    New-Item -Path $edgePolicy -Force | Out-Null
}
# 1 = Balanced (aanbevolen), 2 = Strict
New-ItemProperty -Path $edgePolicy -Name "EnhanceSecurityMode" -Value 1 -PropertyType DWord -Force | Out-Null
```

Is het oude onderdeel `Windows-Defender-ApplicationGuard` nog actief op een gemigreerde laptop en wordt het niet meer gebruikt, schakel het dan gecontroleerd uit om geheugen en opstarttijd te besparen.

```powershell change admin
Disable-WindowsOptionalFeature -Online -FeatureName Windows-Defender-ApplicationGuard -NoRestart
```

## Voorbeeld

Hieronder zie je de gewenste status op een modern ingerichte Windows 11 Pro/Enterprise-werkplek met Windows Sandbox beschikbaar en Edge Enhanced Security Mode ingeschakeld.

```text output
FeatureName                       State
-----------                       -----
Windows-Defender-ApplicationGuard Disabled
Containers-DisposableClientVM     Enabled

EnhanceSecurityMode : 1
```

Met deze inrichting profiteren gebruikers automatisch van browserhardening zonder de trage opstarttijd van een aparte MDAG-container, terwijl beheerders Windows Sandbox kunnen starten voor losse verdachte bestanden.

## Veelvoorkomende fouten

- **Nieuwe projecten nog baseren op MDAG**: omdat Microsoft geen nieuwe investeringen meer doet in MDAG voor Edge/Office, leidt uitrol tot verouderd beheer. Kies voor Edge Enhanced Security Mode, Network Protection en Defender for Endpoint.
- **Windows Sandbox gebruiken op Windows 11 Home**: Windows Sandbox vereist Windows 11 Pro, Enterprise of Education en hardwarevirtualisatie ingeschakeld in BIOS/UEFI.
- **`EnhanceSecurityMode` direct op `2` (Strict) zetten zonder uitzonderingen**: zware webapplicaties met WebAssembly kunnen trager worden of functies missen. Gebruik `1` (Balanced) als standaard en voeg interne vertrouwde sites toe via beleid.
- **Bestanden in Windows Sandbox als permanent beschouwen**: zodra het Sandbox-venster sluit, wordt de volledige virtuele omgeving direct en definitief gewist.

## Controle achteraf

Controleer in PowerShell de registerinstelling voor Edge en open in Microsoft Edge de pagina `edge://policy` om te bevestigen dat `EnhanceSecurityMode` actief is geladen.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Edge" -Name "EnhanceSecurityMode" -ErrorAction SilentlyContinue |
    Select-Object EnhanceSecurityMode
```

---
id: win-sec-bluetooth-usb-autorun-hardening
title: AutoPlay/AutoRun uitschakelen en randapparatuur-risico's beperken op zakelijke laptops
category: windows
subcategory: Beveiliging en Endpoint
description: Schakel AutoPlay en AutoRun volledig uit via beleid en beperk risico's van USB-opslag en Bluetooth op zakelijke Windows 11-laptops met PowerShell en registerinstellingen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Register, Beveiliging]
tags: [autorun, autoplay, usb, usbstor, bluetooth, randapparatuur, hardening, removable media, policies, endpoint]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, win-sec-bitlocker-manage-bde-protectors, win-sec-windows-telemetry-diagnostic-data]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verwisselbare media (USB-sticks, SD-kaarten) en onbeheerde Bluetooth-koppelingen vormen een belangrijk aanvalsoppervlak op zakelijke laptops, onder meer voor malwareverspreiding en datalekken. Door **AutoPlay/AutoRun** systeembreed uit te schakelen voorkom je dat Windows automatisch acties uitvoert zodra een medium wordt aangesloten. Daarnaast kun je op streng beveiligde werkplekken USB-opslagapparaten blokkeren en ongebruikte Bluetooth-interfaces inventariseren of uitschakelen.

## Belangrijkste onderdelen en parameters

Onderstaande registersleutels en systeemonderdelen regelen de beveiliging van verwisselbare media en Bluetooth op Windows 10/11.

| Instelling / Pad | Waarde | Effect |
| --- | --- | --- |
| `HKLM\...\Policies\Explorer\NoDriveTypeAutoRun` | `255` (`0xFF`) | Schakelt AutoPlay uit voor alle stationstypen (USB, CD, netwerk, vast) |
| `HKLM\...\Policies\Explorer\NoAutorun` | `1` | Voorkomt automatische uitvoering van `autorun.inf` |
| `HKLM\...\Policies\Microsoft\Windows\DeviceInstall\Restrictions\DenyRemovableDevices` | `1` | Blokkeert installatie van nieuwe verwisselbare apparaten |
| `HKLM\SYSTEM\CurrentControlSet\Services\USBSTOR\Start` | `4` (Uit) / `3` (Handmatig) | Schakelt het USB-massaopslagstuurprogramma volledig uit |
| Service `bthserv` (Bluetooth Support Service) | `Disabled` / `Manual` | Regelt de basisservice voor Bluetooth-koppelingen |
| `Get-PnpDevice -Class Bluetooth` | Status `OK` / `Disabled` | Inventariseert actieve Bluetooth-adapters en gekoppelde apparaten |

## Stappenplan en commando's

Schakel eerst AutoPlay en AutoRun systeembreed uit via de standaard beleidssleutel in het register. Dit heeft geen negatieve invloed op normale muis-, toetsenbord- of docking-aansluitingen.

```powershell change admin
$explorerPolicy = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer"
if (-not (Test-Path $explorerPolicy)) {
    New-Item -Path $explorerPolicy -Force | Out-Null
}
New-ItemProperty -Path $explorerPolicy -Name "NoDriveTypeAutoRun" -Value 255 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $explorerPolicy -Name "NoAutorun" -Value 1 -PropertyType DWord -Force | Out-Null
```

Inventariseer daarna de huidige USB-opslagstatus en aanwezige Bluetooth-apparaten op de laptop.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start | Select-Object Start
Get-Service -Name bthserv | Select-Object Name, Status, StartType
Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Select-Object Status, FriendlyName, InstanceId
```

Alleen als het bedrijfsbeleid USB-sticks expliciet verbiedt (let op: dit blokkeert alle USB-massaopslag, niet USB-toetsenborden of -muizen), kun je `USBSTOR` uitschakelen.

```powershell change admin
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name "Start" -Value 4
```

## Voorbeeld

Onderstaande uitvoer toont een geharde laptop waarop AutoPlay/AutoRun voor alle schijftypen is uitgeschakeld en de Bluetooth-hardware is geïnventariseerd.

```text output
NoDriveTypeAutoRun : 255
NoAutorun          : 1
Start              : 3

Name    Status  StartType
----    ------  ---------
bthserv Running Manual

Status FriendlyName                InstanceId
------ ------------                ----------
OK     Intel(R) Wireless Bluetooth USB\VID_8087&PID_0033\5&1A2B3C4D&0&10
```

Met `NoDriveTypeAutoRun = 255` en `NoAutorun = 1` reageert Windows niet langer automatisch op aangesloten media, terwijl `USBSTOR` op `3` blijft staan zolang versleutelde zakelijke USB-sticks nog zijn toegestaan.

## Veelvoorkomende fouten

- **`USBSTOR` op `4` zetten wanneer BitLocker To Go of externe back-upschijven nodig zijn**: zodra `USBSTOR` uit staat, werkt geen enkele USB-stick of externe USB-schijf meer. Gebruik op Intune-beheerde werkstations bij voorkeur Defender Device Control voor fijnmazige uitzonderingen per hardware-ID.
- **Alleen `NoDriveTypeAutoRun` instellen onder `HKCU`**: gebruikersinstellingen gelden slechts voor één profiel en kunnen door de gebruiker worden overschreven. Stel het beleid altijd in onder `HKLM`.
- **Bluetooth-service uitschakelen terwijl gebruikers Bluetooth-headsets gebruiken**: controleer eerst bij de afdeling of draadloze headsets of muizen via Bluetooth werken voordat je `bthserv` blokkeert.
- **Vergeten dat reeds aangesloten USB-sticks pas na herstart of heraansluiten reageren op `USBSTOR = 4`**: test de blokkade altijd met een nieuwe aansluiting of na een herstart.

## Controle achteraf

Verifieer dat de beleidswaarden correct in het register staan.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" -Name NoDriveTypeAutoRun, NoAutorun |
    Select-Object NoDriveTypeAutoRun, NoAutorun
```

---
id: win-sec-windows-telemetry-diagnostic-data
title: Diagnostische gegevens en privacy-instellingen op Windows 11 zakelijk beheren
category: windows
subcategory: Register en Beleid
description: Beheer het niveau van diagnostische gegevens (Verplicht vs Optioneel), feedbackmeldingen en advertentie-ID op zakelijke Windows 11-werkstations zonder beheerfuncties te breken.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Register, Privacy]
tags: [telemetrie, diagnostische gegevens, allowtelemetry, privacy, diagtrack, gdpr, avg, windows 11, beleid, endpoint]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-sec-bluetooth-usb-autorun-hardening, win-sec-defender-network-protection-pua, win-sec-defender-tamper-protection-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zakelijke organisaties moeten voldoen aan privacyrichtlijnen zoals de AVG (GDPR) en willen voorkomen dat Windows 11 onnodige gebruiksgegevens of advertentieprofielen verzamelt. Tegelijkertijd zijn minimale diagnostische gegevens nodig voor Windows Update for Business, beveiligingsupdates en rapportages in Intune. Door de juiste beleidsniveaus in te stellen beperk je dataverzameling op een ondersteunde manier zonder essentiële systeemservices te ontregelen.

## Belangrijkste onderdelen en parameters

De kerninstelling voor diagnostische gegevens is `AllowTelemetry` onder `HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection`.

| Instelling | Waarde | Edities | Betekenis |
| --- | --- | --- | --- |
| `AllowTelemetry` | `0` (Security / Alleen beveiliging) | Alleen Enterprise, Education, Server | Minimaal beveiligingsniveau; op Windows 11 Pro valt `0` terug op `1` |
| `AllowTelemetry` | `1` (Required / Verplicht) | Pro, Enterprise, Education | Verstuurt alleen basisgegevens over apparaatgezondheid en updates (aanbevolen zakelijke standaard) |
| `AllowTelemetry` | `3` (Optional / Optioneel) | Alle edities | Verstuurt aanvullende gebruiks-, browser- en app-diagnosegegevens |
| `DoNotShowFeedbackNotifications` | `1` | Alle edities | Onderdrukt Windows-feedbackpop-ups voor eindgebruikers |
| `DisabledByGroupPolicy` (`AdvertisingInfo`) | `1` | Alle edities | Schakelt de Windows-advertentie-ID voor apps uit |
| Service `DiagTrack` | `Running` (Automatic) | Alle edities | Verwerkt diagnostiek; uitschakelen breekt Intune Endpoint Analytics en Update-rapportage |

## Stappenplan en commando's

Controleer eerst de huidige privacy- en telemetriebeleidswaarden en de status van de `DiagTrack`-service.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection" -ErrorAction SilentlyContinue |
    Select-Object AllowTelemetry, DoNotShowFeedbackNotifications

Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\AdvertisingInfo" -ErrorAction SilentlyContinue |
    Select-Object DisabledByGroupPolicy

Get-Service -Name DiagTrack | Select-Object Name, Status, StartType
```

Configureer vervolgens een evenwichtige zakelijke privacy-baseline: diagnostische gegevens op niveau `1` (Verplicht), feedbackmeldingen uit en advertentie-ID uitgeschakeld.

```powershell change admin
$dcPath = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection"
if (-not (Test-Path $dcPath)) { New-Item -Path $dcPath -Force | Out-Null }
New-ItemProperty -Path $dcPath -Name "AllowTelemetry" -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $dcPath -Name "DoNotShowFeedbackNotifications" -Value 1 -PropertyType DWord -Force | Out-Null

$adPath = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\AdvertisingInfo"
if (-not (Test-Path $adPath)) { New-Item -Path $adPath -Force | Out-Null }
New-ItemProperty -Path $adPath -Name "DisabledByGroupPolicy" -Value 1 -PropertyType DWord -Force | Out-Null
```

## Voorbeeld

Hieronder zie je de verwachte controle-uitvoer na het toepassen van het zakelijke privacybeleid op een Windows 11 Pro-werkstation.

```text output
AllowTelemetry                 : 1
DoNotShowFeedbackNotifications : 1

DisabledByGroupPolicy : 1

Name      Status  StartType
----      ------  ---------
DiagTrack Running Automatic
```

In **Instellingen > Privacy en beveiliging > Diagnostiek en feedback** verschijnt nu de melding dat sommige instellingen door de organisatie worden beheerd en blijft *Optionele diagnostische gegevens verzenden* uitgeschakeld.

## Veelvoorkomende fouten

- **`AllowTelemetry = 0` instellen op Windows 11 Pro**: Windows 11 Pro negeert niveau `0` en behandelt de client automatisch als niveau `1` (Verplicht). Controleer altijd welke Windows-editie je beheert.
- **De service `DiagTrack` rigoureus uitschakelen via derde-partij 'debloat'-scripts**: dit verstoort Windows Update for Business-rapportages, Intune Endpoint Analytics en soms Windows Insider/feature-updatebeheer. Beheer telemetrie altijd via het officiële beleid in plaats van services te slopen.
- **Lokale registerwijzigingen maken op een GPO/Intune-beheerde laptop**: bij de volgende beleidsverversing overschrijft GPO of Intune de handmatige waarde. Leg de instellingen daarom altijd centraal vast.
- **Verwachten dat `AllowTelemetry` ook Microsoft 365-apps regelt**: Office-telemetrie en Edge-diagnostiek hebben eigen beleidsinstellingen en vallen niet onder `DataCollection`.

## Controle achteraf

Controleer via PowerShell welke Windows-editie actief is en bevestig dat de beleidsregisterwaarden correct zijn opgeslagen.

```powershell safe
(Get-CimInstance Win32_OperatingSystem).Caption
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection" -Name AllowTelemetry, DoNotShowFeedbackNotifications |
    Select-Object AllowTelemetry, DoNotShowFeedbackNotifications
```

---
id: win-sec-lsa-credential-protection-client
title: LSASS-beveiliging (RunAsPPL) en Credential Guard op Windows 11 verifiëren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer of LSA Protection (RunAsPPL), Virtualization-Based Security (VBS) en Credential Guard actief zijn op Windows 11 Enterprise en Pro en spoor geblokkeerde DLL's op.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Beveiliging, VBS, Credential Guard]
tags: [lsass, runasppl, lsa protection, credential guard, vbs, hvci, deviceguard, event 12, beveiliging, windows 11]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-credential-guard-status, win-sec-defender-exploit-protection-xml, win-sec-bitlocker-manage-bde-protectors]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het proces `lsass.exe` (Local Security Authority Subsystem Service) beheert aanmeldingsgegevens en authenticatietokens in het geheugen en is daarom een primair doelwit voor credential-dumpingtools. **LSA Protection (`RunAsPPL`)** start `lsass.exe` als een beveiligd proces zodat ongesigneerde DLL's en geheugenlezers worden geblokkeerd. **Credential Guard** gaat een stap verder door NTLM-hashes en Kerberos-tickets in een geïsoleerde virtualisatiecontainer (VBS) onder te brengen. Als beheerder moet je nauwkeurig kunnen verifiëren welke van deze lagen daadwerkelijk actief zijn.

## Belangrijkste onderdelen en parameters

Let bij verificatie op het verschil tussen Windows 11 Pro en Enterprise en op de exacte statuscodes van `Win32_DeviceGuard`.

| Component / Eigenschap | Waarde | Betekenis |
| --- | --- | --- |
| `HKLM\...\Control\Lsa\RunAsPPL` | `1` | LSA Protection ingeschakeld met UEFI-vergrendeling |
| `HKLM\...\Control\Lsa\RunAsPPL` | `2` | LSA Protection ingeschakeld zonder UEFI-vergrendeling (Windows 11 22H2+) |
| Event ID `12` (`System`-log, bron `Wininit`) | `level: 4` | Bevestigt dat `lsass.exe` daadwerkelijk als Protected Process Light draait |
| `VirtualizationBasedSecurityStatus` | `2` | VBS draait actief (`0` = niet actief, `1` = ingeschakeld maar niet actief) |
| `SecurityServicesRunning` | Bevat `1` | Credential Guard is actief (vereist Windows 11 Enterprise/Education) |
| `SecurityServicesRunning` | Bevat `2` | HVCI / Geheugenintegriteit (Memory Integrity) is actief |
| Event ID `3065` / `3066` (`CodeIntegrity/Operational`) | Waarschuwing/Fout | Ongesigneerde DLL geblokkeerd bij poging om in `lsass.exe` te laden |

## Stappenplan en commando's

Controleer eerst de VBS- en Credential Guard-status via CIM en lees de `RunAsPPL`-registerwaarde uit.

```powershell safe
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus, SecurityServicesConfigured, SecurityServicesRunning

Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name RunAsPPL -ErrorAction SilentlyContinue |
    Select-Object RunAsPPL
```

De registerwaarde alleen is geen bewijs dat `lsass.exe` daadwerkelijk beschermd is gestart. Controleer daarom Event ID `12` van bron `Wininit` in het `System`-logboek.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-Wininit'
    Id           = 12
} -MaxEvents 3 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

Wil je LSA Protection op een Windows 11 Pro- of Enterprise-werkstation inschakelen zonder UEFI-vergrendeling (handig tijdens uitrol of testen), stel `RunAsPPL` dan in op `2` en herstart de computer.

```powershell change admin
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "RunAsPPL" -Value 2 -PropertyType DWord -Force | Out-Null
```

Controleer bij aanmeldings- of smartcardproblemen of een oude DLL is tegengehouden in het CodeIntegrity-logboek.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-CodeIntegrity/Operational'
    Id      = 3065, 3066
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Hieronder zie je de uitvoer op een volledig beveiligd Windows 11 Enterprise-werkstation met zowel VBS, Credential Guard (`1`), HVCI (`2`) als LSA Protection (`level: 4`) actief.

```text output
VirtualizationBasedSecurityStatus : 2
SecurityServicesConfigured        : {1, 2}
SecurityServicesRunning           : {1, 2}

RunAsPPL : 2

TimeCreated : 15-12-2026 08:45:11
Id          : 12
Message     : LSASS.exe was started as a protected process with level: 4
```

De melding `protected process with level: 4` bevestigt onomstotelijk dat LSA Protection actief is; `{1, 2}` bij `SecurityServicesRunning` bewijst dat zowel Credential Guard als Geheugenintegriteit draait.

## Veelvoorkomende fouten

- **Credential Guard verwachten op Windows 11 Pro**: Credential Guard is exclusief voor Windows 11 Enterprise en Education. Op Windows 11 Pro kun je wel VBS, HVCI en LSA Protection (`RunAsPPL`) gebruiken, maar `1` verschijnt niet in `SecurityServicesRunning`.
- **Vergeten te herstarten na het instellen van `RunAsPPL`**: `lsass.exe` kan alleen tijdens het opstarten van Windows als beveiligd proces worden geladen.
- **Verouderde wachtwoordfilters of VPN-plug-ins breken na inschakelen**: ongesigneerde DLL's die zich in `lsass.exe` injecteren worden geblokkeerd. Inspecteer altijd Event ID `3065`/`3066` in `CodeIntegrity/Operational` voordat je `RunAsPPL` breed uitrolt.
- **UEFI-vergrendeling (`RunAsPPL = 1`) niet kunnen uitschakelen via het register**: wanneer `RunAsPPL` met UEFI-lock is geactiveerd, volstaat het verwijderen van de registerwaarde niet; uitschakelen vereist het officiële Microsoft Device Guard / Credential Guard Hardware Readiness Tool of fysieke bevestiging bij boot.

## Controle achteraf

Herstart het werkstation na een wijziging en verifieer opnieuw zowel Event ID `12` als `Win32_DeviceGuard`.

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Wininit'; Id = 12 } -MaxEvents 1 |
    Select-Object TimeCreated, Message
```
