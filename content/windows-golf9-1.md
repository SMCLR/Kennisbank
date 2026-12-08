---
id: windows-powershell-measure-object-schijfruimte-mappen
title: Schijfruimte en mapgroottes meten met Measure-Object
category: windows
subcategory: PowerShell op de client
description: Gebruik Get-ChildItem en Measure-Object in PowerShell om snel de totale grootte, het aantal bestanden en grote mappen op een Windows-client te analyseren.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [measure-object, get-childitem, schijfruimte, mapgrootte, disk space, folder size, powershell, opslag, clientbeheer, length]
wp: [B1-K1-W3, P2-K1-W2]
related: [powershell-basis, windows-powershell-select-string-logbestanden-filteren, windows-powershell-start-transcript-client-diagnoselog]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation een melding geeft over te weinig vrije schijfruimte, moet je snel kunnen vaststellen welke mappen of gebruikersprofielen de meeste opslag verbruiken. Windows Verkenner toont geen directe mapgroottes in de lijstweergave. Met `Get-ChildItem` gecombineerd met `Measure-Object` bereken je rechtstreeks vanuit PowerShell het aantal bestanden en de totale grootte in MB of GB, zonder extra tools te installeren.

## Belangrijkste parameters en eigenschappen

`Measure-Object` verwerkt objecten uit de pijplijn en berekent statistieken over een opgegeven eigenschap, zoals `Length` bij bestanden.

| Onderdeel | Cmdlet | Functie |
| --- | --- | --- |
| `-File` | `Get-ChildItem` | Selecteert alleen bestanden en slaat mapobjecten over |
| `-Recurse` | `Get-ChildItem` | Neemt alle onderliggende submappen mee in de meting |
| `-Force` | `Get-ChildItem` | Toont ook verborgen bestanden en systeembestanden |
| `-ErrorAction SilentlyContinue` | `Get-ChildItem` | Voorkomt rode foutmeldingen bij mappen zonder leesrechten |
| `-Property Length` | `Measure-Object` | Gebruikt de bestandsgrootte in bytes als meetwaarde |
| `-Sum` | `Measure-Object` | Telt alle groottes bij elkaar op tot een totaal |
| `-Maximum` / `-Average` | `Measure-Object` | Toont het grootste bestand of de gemiddelde grootte |

## Schijfruimte meten op de client

Begin met een snelle meting van een specifieke gebruikersmap, zoals `Downloads` of `AppData`, om direct het aantal bestanden en de omvang in MB te zien.

```powershell safe
# Totale grootte van een map in MB berekenen
$meting = Get-ChildItem -Path "C:\Users\j.bakker\Downloads" -File -Recurse -Force -ErrorAction SilentlyContinue |
    Measure-Object -Property Length -Sum

[PSCustomObject]@{
    Map       = "C:\Users\j.bakker\Downloads"
    Bestanden = $meting.Count
    GrootteMB = [math]::Round($meting.Sum / 1MB, 2)
}
```

Om te ontdekken welke submappen binnen een profiel of hoofddirectory de meeste ruimte innemen, loop je per submap en sorteer je aflopend op grootte.

```powershell safe
# Top 10 grootste submappen binnen het huidige gebruikersprofiel
Get-ChildItem -Path $env:USERPROFILE -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
    $som = (Get-ChildItem -Path $_.FullName -File -Recurse -Force -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum).Sum
    [PSCustomObject]@{
        Map       = $_.Name
        GrootteGB = [math]::Round(($som / 1GB), 2)
    }
} | Sort-Object -Property GrootteGB -Descending | Select-Object -First 10
```

## Voorbeeld

Hieronder zie je de uitvoer bij het inventariseren van de grootste mappen in een gebruikersprofiel op een Windows 11-werkstation.

```text output
Map         GrootteGB
---         ---------
Downloads       18.42
AppData         12.87
OneDrive         6.15
Documents        2.04
Desktop          0.89
Pictures         0.41
Videos           0.12
Contacts         0.00
Favorites        0.00
Links            0.00
```

In dit voorbeeld verbruiken `Downloads` en `AppData` samen meer dan 31 GB. Je kunt daarna gericht in `Downloads` zoeken naar oude ISO-bestanden of installatiepakketten.

## Veelvoorkomende fouten

- **Geen `-File` gebruiken**: zonder `-File` neemt `Get-ChildItem` ook mappen mee, die geen `Length`-eigenschap hebben en het bestandsaantal (`Count`) vervuilen.
- **Verborgen mappen missen**: zonder `-Force` wordt bijvoorbeeld `AppData` overgeslagen, terwijl daar vaak grote caches van Teams, Outlook of browsers staan.
- **Toegang geweigerd op systeemmappen**: scannen vanaf `C:\` levert zonder beheerrechten en zonder `-ErrorAction SilentlyContinue` veel foutmeldingen op en mist mappen zoals `C:\Windows\Temp` of andere gebruikersprofielen.
- **Bytes verkeerd interpreteren**: `Measure-Object` levert bytes op. Deel door `1MB` of `1GB` in PowerShell (binaire eenheden van 1024) en rond af met `[math]::Round()`.
- **Hele C-schijf onnodig lang scannen**: een recursieve meting op `C:\` kan minuten duren; begin altijd met verdachte mappen zoals `C:\Users`, `C:\Temp` en `C:\Windows\SoftwareDistribution`.

## Controle achteraf

Vergelijk je bevindingen met het totale vrije schijfvolume en controleer na eventuele opschoonacties of de beschikbare ruimte daadwerkelijk is toegenomen.

```powershell safe
# Beschikbare schijfruimte op station C controleren
Get-Volume -DriveLetter C | Select-Object DriveLetter, FileSystemLabel,
    @{Name="GrootteGB"; Expression={[math]::Round($_.Size / 1GB, 2)}},
    @{Name="VrijGB"; Expression={[math]::Round($_.SizeRemaining / 1GB, 2)}}
```

Leg het resultaat vast in het incidentticket voordat je bestanden in overleg met de gebruiker archiveert of verwijdert.

---
id: windows-powershell-select-string-logbestanden-filteren
title: Logbestanden en tekst doorzoeken met Select-String
category: windows
subcategory: PowerShell op de client
description: Doorzoek Windows-logbestanden en configuratieteksten met Select-String om foutmeldingen, patronen en contextregels gericht te vinden.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [select-string, sls, logbestanden, filteren, regex, troubleshooting, grep, powershell, clientdiagnose, tekstzoeken]
wp: [B1-K1-W3, P2-K1-W2]
related: [powershell-basis, event-viewer-get-winevent-wevtutil, windows-powershell-start-transcript-client-diagnoselog, windows-powershell-measure-object-schijfruimte-mappen]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel Windows-onderdelen, installatieprogramma's en bedrijfsapplicaties schrijven diagnoseregels weg naar platte tekst- of `.log`-bestanden, zoals `DISM.log`, `CBS.log`, Intune-logs of installatielogs in `%TEMP%`. Deze bestanden bevatten vaak tienduizenden regels. Met `Select-String` (alias `sls`) zoek je razendsnel naar foutcodes, sleutelwoorden of patronen en toon je direct de omliggende contextregels.

## Belangrijkste parameters

`Select-String` gebruikt standaard reguliere expressies (regex) en is niet hoofdlettergevoelig. Met onderstaande parameters stuur je de zoekopdracht nauwkeurig aan.

| Parameter | Doel | Praktisch gebruik |
| --- | --- | --- |
| `-Path` | Bestand of jokertekenpad om te doorzoeken | `C:\Windows\Logs\DISM\dism.log` of `*.log` |
| `-Pattern` | Zoekterm of reguliere expressie (meerdere mogelijk) | `"Error","Failed","0x800"` |
| `-SimpleMatch` | Zoekt exact letterlijk zonder regex-interpretatie | Handig bij punten, haakjes of paden zoals `C:\Temp` |
| `-Context` | Toont regels voor en na elke treffer | `-Context 2,3` toont 2 regels ervoor en 3 erna |
| `-CaseSensitive` | Maakt de zoekopdracht hoofdlettergevoelig | Onderscheid maken tussen `ERROR` en `error` |
| `-NotMatch` | Toont alleen regels die het patroon niet bevatten | Ruis zoals `INFO` of `Heartbeat` wegfilteren |
| `-List` | Stopt na de eerste treffer per bestand | Snel bepalen welke logbestanden een fout bevatten |

## Logbestanden filteren in de praktijk

Je kunt een enkel logbestand doorzoeken op meerdere fouttermen tegelijk en het resultaat overzichtelijk weergeven met regelnummer.

```powershell safe
# Foutmeldingen met 2 regels context zoeken in DISM.log
Select-String -Path "C:\Windows\Logs\DISM\dism.log" -Pattern "Error","Failed" -Context 2,2 |
    Select-Object -Last 10
```

Wanneer een map tientallen logbestanden bevat, combineer je `Get-ChildItem` met `Select-String` en selecteer je de relevante eigenschappen voor je analyse.

```powershell safe
# Alle .log-bestanden in een diagnosemap doorzoeken op een foutcode
Get-ChildItem -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs" -Filter "*.log" |
    Select-String -Pattern "0x80070005" -SimpleMatch |
    Select-Object Filename, LineNumber, Line
```

## Voorbeeld

Hieronder zie je een voorbeeld van de uitvoer wanneer je een installatielog doorzoekt op `Error` met 1 regel context voor en na de melding.

```text output
  C:\Temp\app-install.log:142:2026-12-06 09:14:02 INFO  Starten van MSI-installatie voor OfficeAddin
> C:\Temp\app-install.log:143:2026-12-06 09:14:05 ERROR Installatie mislukt met foutcode 1603 (Fatal error)
  C:\Temp\app-install.log:144:2026-12-06 09:14:05 INFO  Rollback gestart voor component CorePlugin
```

Het pijltje `>` markeert de exacte regel die overeenkomt met het zoekpatroon, inclusief bestandsnaam en regelnummer (`143`).

## Veelvoorkomende fouten

- **Speciale tekens vergeten bij regex**: tekens zoals `.`, `\`, `[` of `(` hebben een speciale betekenis in reguliere expressies. Gebruik `-SimpleMatch` wanneer je zoekt op een bestandspad, IP-adres of tekst met haakjes.
- **Binaire `.evtx`-bestanden doorzoeken**: `Select-String` werkt op platte tekstbestanden. Voor Windows Event Logs (`.evtx`) gebruik je `Get-WinEvent`.
- **Vergrendelde logbestanden**: sommige actieve services houden een logbestand exclusief open, waardoor een leesfout ontstaat. Kopieer het bestand eerst naar een tijdelijke map of gebruik `-ErrorAction SilentlyContinue`.
- **Te brede zoekterm gebruiken**: zoeken op alleen `"fail"` in een groot logbestand levert soms duizenden regels op. Beperk de uitvoer met `Select-Object -Last 20` of filter op een datumstempel.
- **Verkeerde tekencodering**: oudere Windows-logs kunnen in UTF-16 (`Unicode`) zijn opgeslagen. Als een bekende tekst niet wordt gevonden, geef dan expliciet `-Encoding Unicode` op.

## Controle achteraf

Controleer hoeveel treffers je zoekopdracht heeft opgeleverd en of de tijdstempels van de gevonden foutregels overeenkomen met het moment waarop de gebruiker het probleem meldde.

```powershell safe
# Aantal foutmeldingen per bestand tellen in een logmap
Get-ChildItem -Path "C:\Temp" -Filter "*.log" |
    Select-String -Pattern "ERROR" -SimpleMatch |
    Group-Object Filename |
    Select-Object Name, Count
```

Bewaar de gevonden regelnummers en foutcodes in je storingsregistratie zodat een collega het probleem direct kan reproduceren of verder onderzoeken.

---
id: windows-powershell-get-netfirewallrule-client-inspectie
title: Windows Defender Firewall inspecteren met Get-NetFirewallRule
category: windows
subcategory: PowerShell op de client
description: Inspecteer actieve firewallprofielen, inkomende en uitgaande regels, poorten en gekoppelde applicaties op een Windows-client met Get-NetFirewallRule.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [get-netfirewallrule, firewall, windows defender firewall, netsecurity, poortfilter, clientbeveiliging, netwerkdiagnose, powershell, get-netfirewallprofile, get-netfirewallportfilter]
wp: [B1-K1-W1, B1-K1-W3, P2-K1-W2]
related: [windows-firewall-regels, powershell-basis, windows-powershell-select-string-logbestanden-filteren, windows-powershell-start-transcript-client-diagnoselog]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een netwerkapplicatie, externe beheersessie of bestandsdeling op een Windows 10/11-client wordt geblokkeerd, moet je snel kunnen controleren of de Windows Defender Firewall het verkeer tegenhoudt. Via PowerShell-cmdlets uit de module `NetSecurity` inspecteer je zonder wijzigingen aan te brengen welke profielen actief zijn, welke regels aanstaan en aan welke poorten of programma's die regels gekoppeld zijn.

## Kerncommando's en filters

Windows splitst firewallinformatie op in de basisregel (`Get-NetFirewallRule`) en gekoppelde filterobjecten voor poorten, applicaties en IP-adressen.

| Cmdlet | Functie | Belangrijke eigenschappen |
| --- | --- | --- |
| `Get-NetFirewallProfile` | Toont de status van Domain, Private en Public | `Name`, `Enabled`, `DefaultInboundAction`, `DefaultOutboundAction` |
| `Get-NetFirewallRule` | Haalt firewallregels op | `DisplayName`, `Direction`, `Action`, `Enabled`, `Profile` |
| `Get-NetFirewallPortFilter` | Toont protocollen en lokale of externe poorten | `Protocol`, `LocalPort`, `RemotePort` |
| `Get-NetFirewallApplicationFilter` | Toont het gekoppelde uitvoerbare bestand | `Program`, `Package` |
| `Get-NetFirewallAddressFilter` | Toont toegestane of geblokkeerde IP-bereiken | `LocalAddress`, `RemoteAddress` |

## Firewallstatus en regels inspecteren

Controleer eerst welke netwerkcategorie actief is en hoe de drie firewallprofielen zijn ingesteld.

```powershell safe
# Actieve netwerkverbinding en firewallprofielen controleren
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction
```

Inspecteer vervolgens ingeschakelde inkomende regels voor een specifieke poort (bijvoorbeeld TCP-poort 3389 voor RDP) of voor een applicatie. Omdat poorten in een apart filterobject staan, koppel je `Get-NetFirewallPortFilter` via de pijplijn aan `Get-NetFirewallRule`.

```powershell safe
# Alle ingeschakelde firewallregels voor lokale poort 3389 opvragen
Get-NetFirewallPortFilter | Where-Object { $_.LocalPort -eq "3389" } |
    Get-NetFirewallRule |
    Where-Object { $_.Enabled -eq "True" } |
    Select-Object DisplayName, Direction, Action, Profile, Enabled
```

Wil je alle actieve regels voor een specifieke regelgroep of applicatie bekijken, filter dan op `DisplayGroup` of `Program`.

```powershell safe
# Regels voor Bestands- en printerdeling en gekoppelde programma's controleren
Get-NetFirewallRule -DisplayGroup "File and Printer Sharing" -ErrorAction SilentlyContinue |
    Where-Object { $_.Enabled -eq "True" } |
    Select-Object DisplayName, Direction, Action, Profile
```

## Voorbeeld

Onderstaande uitvoer toont eerst de profielinstellingen en daarna een gerichte inspectie op actieve regels voor poort 3389.

```text output
Name    Enabled DefaultInboundAction DefaultOutboundAction
----    ------- -------------------- ---------------------
Domain     True                Block                 Allow
Private    True                Block                 Allow
Public     True                Block                 Allow

DisplayName                         Direction Action Profile Enabled
-----------                         --------- ------ ------- -------
Remote Desktop - User Mode (TCP-In)   Inbound  Allow  Domain    True
Remote Desktop - User Mode (UDP-In)   Inbound  Allow  Domain    True
```

Hieruit blijkt direct dat RDP alleen is toegestaan op het `Domain`-profiel. Als de laptop op `Public` staat, wordt inkomend RDP-verkeer standaard geblokkeerd.

## Veelvoorkomende fouten

- **Zoeken naar `LocalPort` op `Get-NetFirewallRule`**: een basisregelobject bevat geen poortnummer. Gebruik altijd `Get-NetFirewallPortFilter` en stuur het resultaat door naar `Get-NetFirewallRule`.
- **Verkeerde profielnaam over het hoofd zien**: een regel die op `Private` staat, werkt niet wanneer de netwerkadapter op `Public` staat. Controleer daarom altijd `Get-NetConnectionProfile`.
- **Groepsbeleid (GPO) niet meenemen**: lokale regels alleen geven niet het volledige beeld op een domein-client. Voeg `-PolicyStore ActiveStore` toe om het daadwerkelijk toegepaste beleid inclusief GPO's te zien.
- **Taalafhankelijke `DisplayGroup`-namen**: op een Nederlandstalige Windows-installatie heten sommige weergavenamen anders dan op Engelstalige systemen. Gebruik zo nodig wildcards zoals `-DisplayName "*Remote Desktop*"` of inspecteer de interne `Name`.

## Controle achteraf

Verifieer bij domeinbeheerde clients altijd de effectieve regels via `ActiveStore`, zodat je zeker weet dat een centrale groepsbeleidsregel een lokale instelling niet overschrijft.

```powershell safe
# Effectieve ingeschakelde blokkeerregels uit de ActiveStore bekijken
Get-NetFirewallRule -PolicyStore ActiveStore |
    Where-Object { $_.Enabled -eq "True" -and $_.Action -eq "Block" } |
    Select-Object DisplayName, Direction, Profile |
    Select-Object -First 15
```

Noteer het actieve netwerkprofiel en de exacte regelnaam voordat je een wijzigingsverzoek indient of een firewallregel aanpast.

---
id: windows-powershell-get-printer-printjob-beheren
title: Printers en printwachtrijen beheren met Get-Printer en Get-PrintJob
category: windows
subcategory: PowerShell op de client
description: Controleer geïnstalleerde printers, spoor vastgelopen afdruktaken op met Get-PrintJob en hervat of verwijder taken veilig via PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [get-printer, get-printjob, remove-printjob, printwachtrij, printerbeheer, print spooler, afdruktaak, troubleshooting, powershell, clientbeheer]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-printerbeheer-powershell, powershell-basis, windows-powershell-start-transcript-client-diagnoselog, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vastgelopen afdruktaak kan de volledige printwachtrij op een Windows-werkstation blokkeren, waardoor nieuwe documenten blijven hangen. Via de PowerShell-module `PrintManagement` controleer je snel de printerstatus, het gebruikte poortadres en alle openstaande printtaken. Daarna kun je gericht een enkele geblokkeerde taak hervatten of verwijderen zonder andere gebruikers onnodig te hinderen.

## Overzicht van PrintManagement-commando's

Onderstaande cmdlets vormen de basis voor diagnose en herstel van lokale en gekoppelde netwerkprinters op Windows 10/11.

| Cmdlet | Type actie | Beschrijving |
| --- | --- | --- |
| `Get-Printer` | Alleen-lezen | Toont geïnstalleerde printers, stuurprogramma, poort en status |
| `Get-PrinterPort` | Alleen-lezen | Toont poortnamen en IP-adressen van TCP/IP-printers |
| `Get-PrintJob` | Alleen-lezen | Lijst alle wachtende, gepauzeerde of foutieve afdruktaken op |
| `Suspend-PrintJob` | Wijziging | Pauzeert een specifieke afdruktaak tijdelijk |
| `Resume-PrintJob` | Wijziging | Hervat een gepauzeerde of in fout geraakte taak |
| `Remove-PrintJob` | Wijziging | Verwijdert een specifieke vastgelopen taak uit de wachtrij |

## Stappenplan: wachtrij inspecteren en opschonen

Begin altijd met een alleen-lezen controle van de Print Spooler-service, de beschikbare printers en de actieve printtaken.

```powershell safe
# 1. Print Spooler-service en printerstatus controleren
Get-Service -Name Spooler | Select-Object Name, Status, StartType
Get-Printer | Select-Object Name, PrinterStatus, PortName, DriverName

# 2. Afdruktaken op een specifieke printer opvragen
Get-PrintJob -PrinterName "HP-LaserJet-Kantoor" |
    Select-Object ID, DocumentName, UserName, JobStatus, SubmittedTime
```

Wanneer een specifieke taak (bijvoorbeeld `ID 14`) de status `Error` of `Paused` heeft, probeer je deze eerst te hervatten of verwijder je gericht alleen die taak. Start hiervoor PowerShell als administrator als het een taak van een andere gebruiker betreft of als de Spooler herstart moet worden.

```powershell change
# Optie A: een gepauzeerde taak hervatten
Resume-PrintJob -PrinterName "HP-LaserJet-Kantoor" -ID 14

# Optie B: eerst simuleren en daarna een vastgelopen taak verwijderen
Remove-PrintJob -PrinterName "HP-LaserJet-Kantoor" -ID 14 -WhatIf
Remove-PrintJob -PrinterName "HP-LaserJet-Kantoor" -ID 14

# Optie C: alleen als de wachtrij vast blijft zitten op spoolerniveau
Restart-Service -Name Spooler
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-Printer` en `Get-PrintJob` bij een printer waarvan de wachtrij wordt geblokkeerd door een defecte PDF-taak.

```text output
Name                PrinterStatus PortName        DriverName
----                ------------- --------        ----------
HP-LaserJet-Kantoor Error         192.168.10.45   HP Universal Printing PCL 6
Microsoft Print to PDF Normal     PORTPROMPT:     Microsoft Print To PDF

ID DocumentName          UserName  JobStatus      SubmittedTime
-- ------------          --------  ---------      -------------
14 Factuur_2026_12.pdf   j.bakker  Error, Printing 06-12-2026 10:12:19
15 Pakbon_4491.docx      j.bakker  Normal          06-12-2026 10:14:03
```

Door alleen taak `14` te verwijderen, kan taak `15` direct daarna normaal worden afgedrukt.

## Veelvoorkomende fouten

- **Alle taken blind verwijderen**: `Get-PrintJob -PrinterName "..." | Remove-PrintJob` wist de volledige wachtrij. Filter altijd op `-ID` of controleer eerst met `-WhatIf` zodat je geen geldige documenten verwijdert.
- **Onvoldoende rechten**: een standaardgebruiker mag alleen eigen afdruktaken verwijderen. Voor taken van anderen of `Restart-Service Spooler` is een verhoogde PowerShell-sessie nodig.
- **Netwerkprinter onbereikbaar**: als de printer zelf uit staat of een ander IP-adres heeft gekregen, blijven nieuwe taken falen. Controleer het adres uit `PortName` met `Test-NetConnection -Port 9100`.
- **Verkeerde printernaam opgeven**: gebruik de exacte waarde uit de kolom `Name` van `Get-Printer`, tussen aanhalingstekens bij spaties of speciale tekens.

## Controle achteraf

Verifieer na het opschonen dat de foutieve taak weg is, de Print Spooler actief draait en de printerstatus weer op `Normal` staat.

```powershell safe
# Controleren of de wachtrij schoon is en de printer klaarstaat
Get-Service -Name Spooler | Select-Object Name, Status
Get-Printer -Name "HP-LaserJet-Kantoor" | Select-Object Name, PrinterStatus, JobCount
Get-PrintJob -PrinterName "HP-LaserJet-Kantoor"
```

Laat de gebruiker een korte testpagina afdrukken om te bevestigen dat de printer weer betrouwbaar werkt.

---
id: windows-powershell-start-transcript-client-diagnoselog
title: Clientdiagnose vastleggen met Start-Transcript en Stop-Transcript
category: windows
subcategory: PowerShell op de client
description: Leg alle uitgevoerde PowerShell-commando's en uitvoer tijdens clientonderzoek automatisch vast in een logbestand met Start-Transcript.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [start-transcript, stop-transcript, logging, diagnoselog, audittrail, documentatie, powershell, troubleshooting, ticketbeheer, transcript]
wp: [B1-K1-W3, P2-K1-W2]
related: [powershell-logging-transcript-functies, powershell-basis, windows-powershell-select-string-logbestanden-filteren, windows-powershell-get-netfirewallrule-client-inspectie]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het oplossen van een complexe storing op een Windows-werkstation voer je vaak tientallen controle- en herstelcommando's uit. Als je achteraf een incidentrapport moet opstellen of een ticket overdraagt aan tweedelijns beheer, is een volledig overzicht onmisbaar. Met `Start-Transcript` en `Stop-Transcript` neemt PowerShell automatisch alle getypte commando's, foutmeldingen en schermuitvoer inclusief tijdstempels op in een tekstbestand.

## Belangrijkste parameters van Start-Transcript

Door de juiste parameters mee te geven voorkom je dat eerdere logs worden overschreven en zorg je voor duidelijke tijdstempels per commando.

| Parameter | Functie | Aanbevolen gebruik |
| --- | --- | --- |
| `-Path` | Stelt exact het pad en de bestandsnaam in | `C:\Temp\Logs\INC-1042.txt` |
| `-OutputDirectory` | Kiest een map en genereert automatisch een unieke naam | Handig als je zelf geen bestandsnaam wilt bedenken |
| `-IncludeInvocationHeader` | Zet voor elk uitgevoerd commando een tijdstempel | Ideaal om acties te koppelen aan Event Viewer-tijden |
| `-NoClobber` | Voorkomt dat een bestaand logbestand wordt overschreven | Beschermt eerder bewijsmateriaal tegen dataverlies |
| `-Append` | Voegt nieuwe uitvoer toe aan een bestaand transcript | Handig bij een vervolgonderzoek op hetzelfde ticket |
| `-UseMinimalHeader` | Schrijft alleen de starttijd in plaats van systeemgegevens | Gebruik wanneer compacte uitvoer gewenst is |

## Diagnosesessie starten, uitvoeren en afsluiten

Maak eerst een overzichtelijke logmap aan en start het transcript met een datumstempel en ticketnummer in de bestandsnaam. Voer daarna je diagnosecommando's uit en sluit de opname netjes af met `Stop-Transcript`.

```powershell change
# 1. Logmap aanmaken en transcript starten
$logMap = "C:\Temp\DiagnoseLogs"
New-Item -Path $logMap -ItemType Directory -Force | Out-Null
$logBestand = Join-Path $logMap ("INC-2026-1042_" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".txt")

Start-Transcript -Path $logBestand -IncludeInvocationHeader -NoClobber

# 2. Voorbeeld van diagnosecommando's tijdens de sessie
Get-ComputerInfo | Select-Object CsName, OsName, OsVersion
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, DNSServer

# 3. Transcript netjes afsluiten
Stop-Transcript
```

Na het stoppen kun je het gegenereerde tekstbestand direct controleren vanuit PowerShell voordat je het toevoegt aan het ticketsysteem.

```powershell safe
# Inhoud en omvang van het opgeslagen diagnoselog bekijken
Get-Item -Path $logBestand | Select-Object FullName, Length, LastWriteTime
Get-Content -Path $logBestand -TotalCount 25
```

## Voorbeeld

Hieronder zie je hoe een opgenomen transcript eruitziet, inclusief de automatische koptekst met gebruikersnaam, computernaam en tijdstempels.

```text output
**********************
Windows PowerShell transcript start
Start time: 20261206110514
Username: CORP\beheerder
Machine: WKS-FIN-04 (Microsoft Windows NT 10.0.22631.0)
Host Application: C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
**********************
Transcript started, output file is C:\Temp\DiagnoseLogs\INC-2026-1042_20261206_110514.txt
**********************
Command start time: 20261206110520
**********************
PS C:\> Get-Service -Name Spooler

Status   Name               DisplayName
------   ----               -----------
Running  Spooler            Print Spooler

**********************
Windows PowerShell transcript end
End time: 20261206110602
**********************
```

## Veelvoorkomende fouten

- **Vergeten `Stop-Transcript` uit te voeren**: het bestand blijft dan geopend totdat het PowerShell-venster sluit, waardoor de eindtijd ontbreekt en andere programma's het bestand soms niet kunnen lezen.
- **Gevoelige gegevens per ongeluk meeloggen**: wachtwoorden, API-sleutels of tokens die in platte tekst op het scherm komen, belanden rechtstreeks in het transcript. Gebruik altijd `Read-Host -AsSecureString` en controleer het bestand voordat je het deelt.
- **Bestaand bestand overschrijven**: zonder `-NoClobber` of een unieke datumstempel overschrijft `Start-Transcript -Path` stilzwijgend een eerder diagnoselog.
- **Uitvoer van externe consoletools missen**: sommige oudere `.exe`-programma's schrijven buiten de standaard PowerShell-stream om. Vang die uitvoer zo nodig expliciet op met `2>&1 | Out-Default`.

## Controle achteraf

Controleer of het logbestand zowel de start- als eindmarkering bevat, voldoende groot is en geen vertrouwelijke inloggegevens bevat.

```powershell safe
# Controleren of het transcript volledig is afgesloten
Select-String -Path $logBestand -Pattern "Windows PowerShell transcript (start|end)"
```

Verplaats of upload het gecontroleerde diagnoselog naar het ticketsysteem en ruim tijdelijke logbestanden uit `C:\Temp\DiagnoseLogs` op volgens het bewaarbeleid van de organisatie.
