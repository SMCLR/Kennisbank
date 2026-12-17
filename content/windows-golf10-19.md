---
id: win-ps-get-eventlog-vs-get-winevent-migratie
title: Van Get-EventLog naar Get-WinEvent migreren in PowerShell
category: windows
subcategory: PowerShell op de client
description: Begrijp waarom Get-EventLog verouderd is en hoe je bestaande logboekqueries op Windows-clients vertaalt naar het snellere en completere Get-WinEvent.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Viewer]
tags: [get-eventlog, get-winevent, filterhashtable, logboeken, migratie, eventlog, powershell, troubleshooting, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-winevent-filterhashtable-client, win-ps-compress-archive-logs-verzamelen, win-ps-get-mpthreatdetection-defender-logs]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel oudere beheerscripts gebruiken nog `Get-EventLog` om fouten uit de Windows-logboeken te halen. Dat cmdlet leunt op de verouderde Win32 Event Log API, leest uitsluitend klassieke logboeken (`Application`, `System`, `Security`) en ontbreekt volledig in PowerShell 7. Daarnaast haalt `Get-EventLog` vaak eerst alle gebeurtenissen op voordat `Where-Object` filtert, wat traag is op clients met grote logboeken. Met `Get-WinEvent` lees je zowel klassieke als moderne `Applications and Services Logs` (zoals Defender, Intune/MDM en PrintService) en filter je direct aan de bron via `-FilterHashtable`.

## Belangrijkste onderdelen en parameters

Onderstaande vergelijking laat zien hoe bekende parameters van `Get-EventLog` direct vertalen naar sleutels binnen `-FilterHashtable` van `Get-WinEvent`.

| Oud (`Get-EventLog`) | Nieuw (`Get-WinEvent -FilterHashtable`) | Toelichting |
| --- | --- | --- |
| `-LogName System` | `LogName = 'System'` | Werkt ook voor moderne paden zoals `Microsoft-Windows-WindowsUpdateClient/Operational` |
| `-EntryType Error` | `Level = 2` | Niveaus: `1` = Critical, `2` = Error, `3` = Warning, `4` = Information |
| `-InstanceId 41` | `ID = 41` | Filtert direct op Event ID; ondersteunt ook een array zoals `@(41, 6008)` |
| `-Source 'Disk'` | `ProviderName = 'Disk'` | Matcht op de exacte providernaam uit de gebeurtenisdetails |
| `-After (Get-Date).AddDays(-1)` | `StartTime = (Get-Date).AddDays(-1)` | Filtert op begintijd direct in de Windows Event Log-engine |
| `-Newest 20` | `-MaxEvents 20` (aparte parameter) | Beperkt het aantal opgehaalde gebeurtenissen en stopt direct na 20 treffers |

## Stappenplan en commando's

Inventariseer eerst welke moderne logboeken op een werkstation aanwezig zijn en gebeurtenissen bevatten. Met `Get-EventLog` zijn deze logboeken volledig onzichtbaar.

```powershell safe
# Alle gevulde moderne logboeken gerelateerd aan updates of beleid opvragen
Get-WinEvent -ListLog '*Update*', '*DeviceManagement*' -ErrorAction SilentlyContinue |
    Where-Object { $_.RecordCount -gt 0 } |
    Select-Object LogName, RecordCount, LastWriteTime
```

Vertaal daarna een klassieke query. Waar een oud script `Get-EventLog -LogName System -EntryType Error -After (Get-Date).AddDays(-2) -Newest 15` gebruikte, schrijf je de snelle `Get-WinEvent`-variant met een hashtabel.

```powershell safe
# Kritieke fouten en foutmeldingen van de laatste 48 uur uit het System-logboek
$filter = @{
    LogName   = 'System'
    Level     = @(1, 2)
    StartTime = (Get-Date).AddDays(-2)
}

Get-WinEvent -FilterHashtable $filter -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, ProviderName,
        @{Name = 'Bericht'; Expression = { ($_.Message -split "`r?`n")[0] }}
```

Wil je ook op tekst in het bericht filteren, combineer dan altijd eerst een strakke `-FilterHashtable` (tijd, logboek, ID) en pas pas daarna `Where-Object` toe op het kleine overgebleven resultaat.

```powershell safe
# Specifieke Event ID's uit een modern Defender-logboek opvragen
$defenderFilter = @{
    LogName   = 'Microsoft-Windows-Windows Defender/Operational'
    ID        = @(1116, 1117, 5001)
    StartTime = (Get-Date).AddDays(-7)
}

Get-WinEvent -FilterHashtable $defenderFilter -ErrorAction SilentlyContinue |
    Format-Table TimeCreated, Id, LevelDisplayName, ProviderName -AutoSize
```

## Voorbeeld

Uitvoer van de gemigreerde `System`-query op een Windows 11-werkstation met een onverwachte herstart en een netwerkdriverfout:

```text output
TimeCreated         Id LevelDisplayName ProviderName                     Bericht
-----------         -- ---------------- ------------                     -------
15-12-2026 08:42:11 41 Critical         Microsoft-Windows-Kernel-Power   The system has rebooted without cleanly shutting down first.
15-12-2026 08:42:18 6008 Error          EventLog                         The previous system shutdown at 08:40:02 on 15-12-2026 was unexpected.
15-12-2026 08:42:35 7000 Error          Service Control Manager          The Print Spooler service failed to start due to the following error:
```

## Veelvoorkomende fouten

- **Foutmelding "No events were found that match the specified selection criteria"**: in tegenstelling tot `Get-EventLog` gooit `Get-WinEvent` een niet-terminerende fout als er nul resultaten zijn. Voeg `-ErrorAction SilentlyContinue` toe of vang het netjes af in een `try/catch`-blok.
- **Verkeerde eigenschapsnamen overnemen uit oude scripts**: `Get-EventLog` gebruikte `TimeGenerated`, `EventID`, `EntryType` en `Source`. `Get-WinEvent` gebruikt `TimeCreated`, `Id`, `LevelDisplayName` en `ProviderName`.
- **Filteren na de pijplijn in plaats van in `-FilterHashtable`**: `Get-WinEvent -LogName Security | Where-Object Id -eq 4625` laadt tienduizenden events in het geheugen. Verplaats `Id` en `StartTime` altijd naar `-FilterHashtable`.
- **Onvoldoende rechten voor het Security-logboek**: ook met `Get-WinEvent` vereist het lezen van het `Security`-logboek een PowerShell-sessie met administratorrechten.

## Controle achteraf

Meet het snelheidsverschil op het werkstation en controleer of je script zowel in Windows PowerShell 5.1 als in PowerShell 7 foutloos werkt.

```powershell safe
# Uitvoertijd en beschikbaarheid van Get-WinEvent controleren
$PSVersionTable.PSVersion
(Measure-Command {
    Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 2; StartTime = (Get-Date).AddDays(-1) } -MaxEvents 20 -ErrorAction SilentlyContinue
}).TotalMilliseconds
```

Zodra de query binnen enkele honderden milliseconden resultaten retourneert zonder afhankelijkheid van `Get-EventLog`, is de migratie geslaagd.

---
id: win-ps-get-hotfix-windows-update-com
title: Openstaande Windows Updates opvragen via Microsoft.Update.Session
category: windows
subcategory: PowerShell op de client
description: Vraag openstaande, nog niet geinstalleerde Windows Updates op een werkstation op via het ingebouwde Microsoft.Update.Session COM-object zonder externe modules.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Update]
tags: [windows-update, com-object, microsoft-update-session, get-hotfix, patching, updates, powershell, clientbeheer, kwetsbaarheden]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-hotfix-updatehistorie-client, win-ps-wmi-battery-laptop-inventaris, win-ps-compress-archive-logs-verzamelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`Get-HotFix` toont alleen updates die al op het werkstation zijn geinstalleerd (en bovendien voornamelijk CBS/OS-hotfixes, niet alle Defender- of driverupdates). Wanneer je wilt controleren welke Windows Updates nog *openstaan* op een client — zonder eerst externe modules zoals `PSWindowsUpdate` te installeren — kun je direct de Windows Update Agent API aanspreken via het COM-object `Microsoft.Update.Session`. Dit werkt standaard op elke Windows 10- en Windows 11-client.

## Belangrijkste onderdelen en parameters

Het COM-object `Microsoft.Update.Session` biedt via `CreateUpdateSearcher()` een zoekinterface naar de lokale update-agent (WSUS, Windows Update of Windows Update for Business).

| Onderdeel / Eigenschap | Type | Functie |
| --- | --- | --- |
| `CreateUpdateSearcher()` | Methode | Maakt een zoekobject aan voor de Windows Update Agent |
| `Online = $false` | Eigenschap | Zoekt alleen in de lokale updatecache (snel, geen netwerkverkeer) |
| `Search("IsInstalled=0 and Type='Software' and IsHidden=0")` | Methode | Haalt alle zichtbare, nog niet geinstalleerde software-updates op |
| `Title` | Update-eigenschap | Volledige naam van de update, inclusief maand en KB-aanduiding |
| `KBArticleIDs` | Update-eigenschap | Lijst met bijbehorende KB-nummers (zonder voorvoegsel `KB`) |
| `MsrcSeverity` | Update-eigenschap | Ernstclassificatie van Microsoft (`Critical`, `Important`, `Moderate`) |
| `IsDownloaded` | Update-eigenschap | Geeft aan of de update al lokaal klaarstaat voor installatie |
| `RebootRequired` | Update-eigenschap | Geeft aan of een herstart nodig is na installatie |

## Stappenplan en commando's

Start een PowerShell-sessie (voor een online scan tegen Windows Update/WSUS bij voorkeur zonder proxy-blokkades) en voer een zoekopdracht uit naar openstaande software-updates.

```powershell safe
# Openstaande software-updates opvragen via de Windows Update Agent API
$session  = New-Object -ComObject Microsoft.Update.Session
$searcher = $session.CreateUpdateSearcher()
$result   = $searcher.Search("IsInstalled=0 and Type='Software' and IsHidden=0")

$result.Updates | ForEach-Object {
    [PSCustomObject]@{
        KB           = ($_.KBArticleIDs | ForEach-Object { "KB$_" }) -join ', '
        Titel        = $_.Title
        Ernst        = $_.MsrcSeverity
        Gedownload   = $_.IsDownloaded
        GrootteMB    = [math]::Round($_.MaxDownloadSize / 1MB, 1)
    }
} | Format-Table -AutoSize
```

Wil je snel controleren wat de client tijdens de laatste reguliere scan al heeft gevonden, zonder een nieuwe online scan te starten? Zet dan `$searcher.Online = $false`.

```powershell safe
# Alleen de lokale Windows Update-cache raadplegen (offline modus)
$session  = New-Object -ComObject Microsoft.Update.Session
$searcher = $session.CreateUpdateSearcher()
$searcher.Online = $false
$result   = $searcher.Search("IsInstalled=0 and IsHidden=0")

Write-Output "Aantal openstaande updates in cache: $($result.Updates.Count)"
$result.Updates | Select-Object Title, IsDownloaded, MsrcSeverity
```

Daarnaast kun je via hetzelfde COM-object controleren of er al een herstart in behandeling is voor eerder geinstalleerde updates.

```powershell safe
# Controleren of Windows Update een herstart vereist
$sysInfo = New-Object -ComObject Microsoft.Update.SystemInfo
[PSCustomObject]@{
    HerstartVereist = $sysInfo.RebootRequired
    Computer        = $env:COMPUTERNAME
}
```

## Voorbeeld

Voorbeelduitvoer van een Windows 11-werkstation waarop de cumulatieve maandupdate en een Defender-definitie-update nog openstaan:

```text output
KB        Titel                                                                  Ernst     Gedownload GrootteMB
--        -----                                                                  -----     ---------- ---------
KB5048667 2026-12 Cumulative Update for Windows 11 Version 24H2 for x64-based... Important       True     684.2
KB2267602 Security Intelligence Update for Microsoft Defender Antivirus          Critical       False      14.8
KB5048162 2026-12 Cumulative Update Preview for .NET Framework 3.5 and 4.8.1     Moderate        True      68.4
```

## Veelvoorkomende fouten

- **Foutcode `0x8024402C` of `0x80072EE7` bij `Search()`**: de client kan de Windows Update-servers of interne WSUS-server niet bereiken door DNS-, proxy- of firewallproblemen. Test eerst met `$searcher.Online = $false` en controleer daarna de netwerkverbinding.
- **Uitvoeren via WinRM / PowerShell Remoting geeft "Access is denied" (`0x80070005`)**: Microsoft blokkeert bepaalde Windows Update Agent COM-aanroepen over een externe WinRM-sessie vanwege beveiligingsrestricties. Voer het script lokaal uit of via een geplande taak/Intune-remediation onder `SYSTEM`.
- **Vergeten om `Type='Software'` te combineren met drivers**: als je ook openstaande stuurprogramma-updates wilt zien, laat `and Type='Software'` weg of gebruik `Type='Driver'`.
- **Trage reactietijd tijdens een online scan**: een online `Search()` kan 30 tot 90 seconden duren terwijl de Windows Update-service (`wuauserv`) catalogi synchroniseert.

## Controle achteraf

Vergelijk de openstaande updates met de laatst geinstalleerde updates en controleer of de Windows Update-service actief is.

```powershell safe
# Status van de Windows Update-service en laatste 5 geinstalleerde hotfixes tonen
Get-Service -Name wuauserv | Select-Object Name, Status, StartType
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
```

Als `wuauserv` draait en `$result.Updates.Count` na het bijwerken en herstarten terugloopt naar `0`, is de client weer volledig up-to-date.

---
id: win-ps-get-netfirewallprofile-beveiliging
title: Windows Firewall-profielen en logging auditen met Get-NetFirewallProfile
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer en audit de status, standaardacties (Allow/Block) en logpaden van alle Windows Defender Firewall-profielen op een client met PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Windows Firewall]
tags: [get-netfirewallprofile, firewall, beveiliging, audit, logging, defaultinboundaction, powershell, endpoint, netwerkbeveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-powershell-get-netfirewallrule-client-inspectie, win-ps-get-mpthreatdetection-defender-logs, win-ps-compress-archive-logs-verzamelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitgeschakeld firewallprofiel of een te ruime standaardactie (`Allow` op inkomend verkeer) vormt een direct veiligheidsrisico op een werkstation, vooral op openbare netwerken. Daarnaast staat firewall-logging standaard vaak uit, waardoor je bij incidentonderzoek geen geblokkeerde verbindingen kunt terugvinden. Met `Get-NetFirewallProfile` audit je in enkele seconden de effectieve instellingen van de profielen `Domain`, `Private` en `Public`, inclusief beleidsinstellingen vanuit Group Policy of Intune.

## Belangrijkste onderdelen en parameters

Elke Windows-client kent drie firewallprofielen. Onderstaande eigenschappen van `Get-NetFirewallProfile` zijn cruciaal tijdens een beveiligingsaudit.

| Eigenschap / Parameter | Verwachte veilige waarde | Betekenis |
| --- | --- | --- |
| `Name` | `Domain`, `Private`, `Public` | Het firewallprofiel waarop de instelling van toepassing is |
| `Enabled` | `True` | Geeft aan of de Windows Defender Firewall actief is voor dit profiel |
| `DefaultInboundAction` | `Block` (of `NotConfigured` = Block) | Standaardactie voor inkomend verkeer zonder expliciete regel |
| `DefaultOutboundAction` | `Allow` (of `Block` bij strict beleid) | Standaardactie voor uitgaand verkeer |
| `LogBlocked` | `True` (bij audit/troubleshooting) | Legt geweigerde pakketten vast in `pfirewall.log` |
| `LogAllowed` | `False` (tenzij forensisch nodig) | Legt toegestane pakketten vast (kan snel veel schijfruimte vullen) |
| `LogFileName` | `%systemroot%\system32\LogFiles\Firewall\pfirewall.log` | Pad waar het tekstlogbestand wordt weggeschreven |
| `-PolicyStore ActiveStore` | Parameter | Toont de werkelijk actieve instelling na samenvoeging van GPO/MDM en lokaal |

## Stappenplan en commando's

Vraag eerst de huidige effectieve configuratie van alle drie de profielen op via `-PolicyStore ActiveStore`, zodat ook beleidsinstellingen uit Active Directory of Intune zichtbaar zijn.

```powershell safe
# Alle firewallprofielen auditen inclusief standaardacties en logpaden
Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction,
        LogBlocked, LogAllowed, LogMaxSizeKilobytes, LogFileName |
    Format-List
```

Controleer ook welk netwerkprofiel momenteel actief is op de netwerkadapters van de client, zodat je weet welk firewallprofiel op dit moment geldt.

```powershell safe
# Actieve netwerkverbindingen en hun toegewezen netwerkcategorie tonen
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory, IPv4Connectivity
```

Als bij een incident of beveiligingsaudit blijkt dat het loggen van geblokkeerde pakketten uitstaat, schakel je dit gericht in via `Set-NetFirewallProfile` met administratorrechten.

```powershell change admin
# Logging van geblokkeerde pakketten inschakelen en maximale loggrootte vergroten naar 16 MB
Set-NetFirewallProfile -Profile Domain,Private,Public `
    -LogBlocked True `
    -LogAllowed False `
    -LogMaxSizeKilobytes 16384
```

## Voorbeeld

Uitvoer van de beveiligingsaudit op een beheerde Windows 11-laptop waarbij alle drie de profielen actief zijn en geblokkeerde pakketten worden gelogd:

```text output
Name                  : Domain
Enabled               : True
DefaultInboundAction  : Block
DefaultOutboundAction : Allow
LogBlocked            : True
LogAllowed            : False
LogMaxSizeKilobytes   : 16384
LogFileName           : %systemroot%\system32\LogFiles\Firewall\pfirewall.log

Name                  : Private
Enabled               : True
DefaultInboundAction  : Block
DefaultOutboundAction : Allow
LogBlocked            : True
LogAllowed            : False
LogMaxSizeKilobytes   : 16384
LogFileName           : %systemroot%\system32\LogFiles\Firewall\pfirewall.log

Name                  : Public
Enabled               : True
DefaultInboundAction  : Block
DefaultOutboundAction : Allow
LogBlocked            : True
LogAllowed            : False
LogMaxSizeKilobytes   : 16384
LogFileName           : %systemroot%\system32\LogFiles\Firewall\pfirewall.log
```

## Veelvoorkomende fouten

- **Lokale store controleren in plaats van `ActiveStore`**: zonder `-PolicyStore ActiveStore` toont `Get-NetFirewallProfile` soms `NotConfigured` terwijl een Group Policy of Intune-profiel de firewall wel degelijk afdwingt (of uitschakelt).
- **Firewall-service (`mpssvc`) is gestopt**: als de Windows Defender Firewall-service niet draait, faalt het wijzigen van profielen en werken firewallregels niet.
- **Lokale wijzigingen worden overschreven door beleid**: als `Set-NetFirewallProfile` wordt geblokkeerd of na een herstart terugspringt, beheert een GPO of Intune Endpoint Security-beleid deze instelling. Pas de instelling dan centraal aan.
- **Map voor logbestand heeft geen schrijfrechten**: als je een aangepast pad instelt via `-LogFileName`, moet het account `NT SERVICE\mpssvc` schrijfrechten hebben op die map, anders blijft het logbestand leeg.

## Controle achteraf

Controleer of de firewall-service draait en lees de laatste regels van `pfirewall.log` uit om te bevestigen dat geblokkeerd verkeer wordt geregistreerd.

```powershell safe
# Firewall-service controleren en laatste 15 regels van het firewall-logboek lezen
Get-Service -Name mpssvc | Select-Object Name, Status, StartType
$logPad = "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log"
if (Test-Path $logPad) {
    Get-Content -Path $logPad -Tail 15
} else {
    Write-Output "Logbestand nog niet aangemaakt op $logPad"
}
```

Wanneer alle profielen op `Enabled : True` en `DefaultInboundAction : Block` staan en `pfirewall.log` nieuwe `DROP`-regels bevat, voldoet de client aan de auditvereisten.

---
id: win-ps-get-mpthreatdetection-defender-logs
title: Defender-bedreigingen en quarantaine uitlezen met Get-MpThreatDetection
category: windows
subcategory: Beveiliging en Endpoint
description: Vraag gedetecteerde malware, ondernomen acties en quarantaine-items van Microsoft Defender Antivirus op via Get-MpThreatDetection en Get-MpThreat.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Microsoft Defender]
tags: [get-mpthreatdetection, get-mpthreat, microsoft-defender, quarantaine, malware, incident-response, powershell, endpoint-beveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, win-ps-get-eventlog-vs-get-winevent-migratie, win-ps-get-netfirewallprofile-beveiliging]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker meldt dat Microsoft Defender een melding heeft getoond of een bestand is verdwenen, wil je als beheerder snel achterhalen welke bedreiging is gedetecteerd, welk proces of bestand daarbij betrokken was en of de herstelactie (zoals quarantaine of verwijdering) is geslaagd. Via de grafische Windows-beveiligingsapp kost dit klikwerk en zie je niet altijd alle technische paden. Met `Get-MpThreatDetection` en `Get-MpThreat` lees je deze detectiegeschiedenis direct en scriptbaar uit via PowerShell.

## Belangrijkste onderdelen en parameters

De Defender-module bevat drie aanvullende cmdlets die samen het volledige beeld geven van een detectie op de client.

| Cmdlet | Functie | Belangrijkste eigenschappen |
| --- | --- | --- |
| `Get-MpThreatDetection` | Toont individuele detectiegebeurtenissen op het apparaat | `ThreatID`, `InitialDetectionTime`, `ActionSuccess`, `DomainUser`, `ProcessName`, `Resources` |
| `Get-MpThreat` | Toont samenvatting per unieke bedreiging en status | `ThreatID`, `ThreatName`, `SeverityID`, `IsActive`, `DidThreatExecute`, `Resources` |
| `Get-MpThreatCatalog` | Vertaalt een `ThreatID` naar de officiële naam en ernst | `ThreatID`, `ThreatName`, `SeverityID`, `CategoryID` |
| `Get-MpComputerStatus` | Controleert of Real-Time Protection en definities actueel zijn | `RealTimeProtectionEnabled`, `AntivirusSignatureLastUpdated`, `AMServiceEnabled` |

## Stappenplan en commando's

Start PowerShell (bij voorkeur als administrator voor volledige details) en combineer `Get-MpThreatDetection` met `Get-MpThreatCatalog` zodat je naast de `ThreatID` direct de leesbare bedreigingsnaam ziet.

```powershell safe
# Alle geregistreerde Defender-detecties met naam, gebruiker, proces en bestandspad opvragen
Get-MpThreatDetection | Sort-Object InitialDetectionTime -Descending | ForEach-Object {
    $catalog = Get-MpThreatCatalog -ThreatID $_.ThreatID -ErrorAction SilentlyContinue
    [PSCustomObject]@{
        Tijdstip       = $_.InitialDetectionTime
        Bedreiging     = if ($catalog) { $catalog.ThreatName } else { $_.ThreatID }
        Gebruiker      = $_.DomainUser
        Proces         = $_.ProcessName
        ActieGeslaagd  = $_.ActionSuccess
        Bestanden      = ($_.Resources -join '; ')
    }
} | Format-Table -AutoSize
```

Controleer vervolgens met `Get-MpThreat` of er nog actieve (niet opgeloste) bedreigingen op het werkstation aanwezig zijn.

```powershell safe
# Controleren op actieve bedreigingen of uitgevoerde malware
Get-MpThreat | Select-Object ThreatID, ThreatName, SeverityID, IsActive, DidThreatExecute,
    @{Name = 'Pad'; Expression = { $_.Resources -join '; ' }} |
    Format-List
```

Voor extra context over de exacte quarantaine-actie (zoals Event ID `1116` voor detectie en `1117` voor actie) lees je het operationele Defender-logboek uit.

```powershell safe
# Defender-detectie- en actie-events van de afgelopen 14 dagen opvragen
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-Windows Defender/Operational'
    ID        = @(1116, 1117, 1118)
    StartTime = (Get-Date).AddDays(-14)
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, @{Name = 'Samenvatting'; Expression = { ($_.Message -split "`r?`n")[0] }}
```

## Voorbeeld

Voorbeelduitvoer na een test met het EICAR-testbestand en een geblokkeerd script uit de map `Downloads`:

```text output
Tijdstip            Bedreiging                      Gebruiker          Proces               ActieGeslaagd Bestanden
--------            ----------                      ---------          ------               ------------- ---------
15-12-2026 09:12:04 Virus:DOS/EICAR_Test_File       CONTOSO\m.devries  C:\Windows\explorer…          True file:_C:\Users\m.devries\Downloads\eicar.com
12-12-2026 14:38:51 TrojanDownloader:PowerShell/Gen CONTOSO\m.devries  C:\Program Files\Ed…          True file:_C:\Users\m.devries\Downloads\factuur.ps1
```

## Veelvoorkomende fouten

- **Lege uitvoer bij `Get-MpThreatDetection` zonder foutmelding**: dit is normaal wanneer er geen detecties in de lokale geschiedenis staan (of wanneer Defender in passieve modus draait naast een derde-partij antivirus). Controleer altijd `AMRunningMode` via `Get-MpComputerStatus`.
- **Verwarring over `ThreatID` zonder naam**: `Get-MpThreatDetection` toont alleen het numerieke `ThreatID`. Koppel altijd aan `Get-MpThreatCatalog -ThreatID` of `Get-MpThreat` om de leesbare `ThreatName` te zien.
- **`ActionSuccess` staat op `False`**: het bestand was mogelijk vergrendeld of de malware draaide al. Start in dat geval een offline scan via `Start-MpWDOScan` of isoleer het werkstation.
- **Ontbrekende toegangsrechten op `WinDefend`**: zonder beheerrechten kunnen bepaalde details of actie-opdrachten beperkt zijn; gebruik bij incidentonderzoek een verhoogde PowerShell-sessie.

## Controle achteraf

Verifieer dat Microsoft Defender actief beschermt, dat de definities recent zijn bijgewerkt en dat `IsActive` voor alle bedreigingen op `False` staat.

```powershell safe
# Gezondheidsstatus van Microsoft Defender Antivirus controleren
Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled,
    AntivirusSignatureVersion, AntivirusSignatureLastUpdated, QuickScanEndTime
```

Als `RealTimeProtectionEnabled` op `True` staat, geen enkele bedreiging `IsActive : True` meldt en de definities minder dan 24 uur oud zijn, is de client weer veilig inzetbaar.

---
id: win-ps-scheduled-task-client-onderhoud
title: Onderhoudstaak op een client registreren met Register-ScheduledTask
category: windows
subcategory: PowerShell op de client
description: Registreer een geautomatiseerde wekelijkse onderhouds- en opschoontaak op een Windows-werkstation met Register-ScheduledTask onder het SYSTEM-account.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Task Scheduler]
tags: [register-scheduledtask, scheduled-task, taakplanner, onderhoud, opschonen, automatisering, powershell, clientbeheer, system-account]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-scheduledtask-beheer-client, win-ps-compress-archive-logs-verzamelen, win-ps-winget-json-export-installatie]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Terugkerend clientonderhoud — zoals het opschonen van verouderde tijdelijke bestanden in `C:\Windows\Temp` of het roteren van lokale beheerlogs — wil je niet handmatig per werkstation uitvoeren. Met de PowerShell-module `ScheduledTasks` bouw en registreer je een reproduceerbare, geplande taak die volledig op de achtergrond draait, ook als er niemand is aangemeld en zelfs wanneer een laptop op de accu werkt.

## Belangrijkste onderdelen en parameters

Een geplande taak in PowerShell bestaat uit vier losse bouwstenen die je samenvoegt met `Register-ScheduledTask`.

| Cmdlet | Rol in de taak | Belangrijke parameters |
| --- | --- | --- |
| `New-ScheduledTaskAction` | Bepaalt welk programma of script start | `-Execute 'powershell.exe'`, `-Argument '-NoProfile -ExecutionPolicy Bypass -File ...'` |
| `New-ScheduledTaskTrigger` | Bepaalt wanneer de taak start | `-Weekly`, `-DaysOfWeek Sunday`, `-At 03:00` (of `-AtStartup`) |
| `New-ScheduledTaskPrincipal` | Bepaalt onder welk account en rechten de taak draait | `-UserId 'SYSTEM'`, `-LogonType ServiceAccount`, `-RunLevel Highest` |
| `New-ScheduledTaskSettingsSet` | Bepaalt randvoorwaarden voor uitvoering | `-AllowStartIfOnBatteries`, `-DontStopIfGoingOnBatteries`, `-StartWhenAvailable`, `-ExecutionTimeLimit` |
| `Register-ScheduledTask` | Slaat de taak op in Windows Taakplanner | `-TaskName`, `-TaskPath '\Beheer\'`, `-Force` |

## Stappenplan en commando's

Maak eerst het onderhoudsscript aan op een vaste beheerlocatie met beperkte schrijfrechten (alleen Administrators en SYSTEM mogen dit script wijzigen).

```powershell change admin
# Beheermap aanmaken en eenvoudig opschoonscript voor bestanden ouder dan 14 dagen wegschrijven
$scriptMap = 'C:\Beheer\Scripts'
New-Item -Path $scriptMap -ItemType Directory -Force | Out-Null

$scriptInhoud = @'
$grens = (Get-Date).AddDays(-14)
Get-ChildItem -Path 'C:\Windows\Temp' -File -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -lt $grens } |
    Remove-Item -Force -ErrorAction SilentlyContinue
'@

Set-Content -Path "$scriptMap\Clean-ClientTemp.ps1" -Value $scriptInhoud -Encoding UTF8
```

Registreer vervolgens de geplande taak onder een eigen map `\Beheer\` in Taakplanner, zodat eigen beheertaken netjes gescheiden blijven van standaard Windows-taken.

```powershell change admin
# Bouwstenen definiëren en de wekelijkse onderhoudstaak registreren
$action = New-ScheduledTaskAction `
    -Execute 'powershell.exe' `
    -Argument '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "C:\Beheer\Scripts\Clean-ClientTemp.ps1"'

$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At '03:00'

$principal = New-ScheduledTaskPrincipal `
    -UserId 'SYSTEM' `
    -LogonType ServiceAccount `
    -RunLevel Highest

$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

Register-ScheduledTask `
    -TaskName 'Client-TempOpschoning' `
    -TaskPath '\Beheer\' `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description 'Schoont wekelijks bestanden ouder dan 14 dagen op in C:\Windows\Temp.' `
    -Force
```

## Voorbeeld

Uitvoer direct na het registreren van de taak in PowerShell:

```text output
TaskPath                                       TaskName                          State
--------                                       --------                          -----
\Beheer\                                       Client-TempOpschoning             Ready
```

## Veelvoorkomende fouten

- **Script staat in een map waar gewone gebruikers kunnen schrijven**: een taak die onder `SYSTEM` draait mag nooit een script uitvoeren uit `C:\Temp` of een gebruikersprofiel, omdat een gebruiker het script anders kan aanpassen voor privilege escalation. Beveilig `C:\Beheer\Scripts` met NTFS-rechten voor alleen `SYSTEM` en `Administrators`.
- **Taak draait niet op laptops**: standaard staat `DisallowStartIfOnBatteries` ingeschakeld. Zonder `-AllowStartIfOnBatteries` en `-StartWhenAvailable` slaat een laptop de nachtelijke onderhoudstaak over.
- **Taak blijft hangen op `Running` of geeft exitcode `0x1`**: vaak veroorzaakt door spaties in het scriptpad zonder aanhalingstekens rond `-File "..."` of een interactieve prompt in het script. Gebruik altijd `-NonInteractive` en `-NoProfile`.
- **Vergeten om `-TaskPath` af te sluiten met een backslash**: `Register-ScheduledTask` vereist een leidende én afsluitende backslash bij een submap, dus `\Beheer\` in plaats van `\Beheer`.

## Controle achteraf

Start de taak eenmalig handmatig en controleer daarna met `Get-ScheduledTaskInfo` of `LastTaskResult` gelijk is aan `0` (geslaagd).

```powershell change admin
# Taak handmatig testen en resultaat controleren
Start-ScheduledTask -TaskPath '\Beheer\' -TaskName 'Client-TempOpschoning'
Start-Sleep -Seconds 5
Get-ScheduledTaskInfo -TaskPath '\Beheer\' -TaskName 'Client-TempOpschoning' |
    Select-Object TaskName, LastRunTime, LastTaskResult, NextRunTime
```

Wanneer `LastTaskResult` de waarde `0` toont en `NextRunTime` correct is ingepland, functioneert de onderhoudstaak betrouwbaar.

---
id: win-ps-get-pnpdevice-probleemcodes-client
title: Hardware-foutcodes uitlezen met Get-PnpDeviceProperty
category: windows
subcategory: Diagnostiek en Herstel
description: Spoor defecte apparaten op en lees Windows Apparaatbeheer-foutcodes zoals Code 10, Code 28 en Code 43 direct uit met Get-PnpDevice en Get-PnpDeviceProperty.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Plug and Play]
tags: [get-pnpdevice, get-pnpdeviceproperty, apparaatbeheer, foutcodes, code-10, code-28, code-43, drivers, hardware, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [apparaatbeheer-get-pnpdevice-driver-rollback, win-ps-wmi-battery-laptop-inventaris, win-ps-compress-archive-logs-verzamelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een USB-dockingstation, netwerkkaart, webcam of grafische adapter op een Windows-werkstation niet werkt, toont Apparaatbeheer een geel uitroepteken met een specifieke probleemcode. Met alleen `Get-PnpDevice` zie je wel dat `Status` op `Error` staat, maar niet *welke* foutcode Windows meldt. Door `Get-PnpDevice` te koppelen aan `Get-PnpDeviceProperty` en de eigenschap `DEVPKEY_Device_ProblemCode` lees je razendsnel de exacte foutcode en driverstatus uit, ook op afstand of in diagnostische scripts.

## Belangrijkste onderdelen en parameters

Onderstaande tabel koppelt de meest voorkomende numerieke waarden van `DEVPKEY_Device_ProblemCode` aan hun oorzaak en eerste herstelrichting.

| Probleemcode | Betekenis in Apparaatbeheer | Meest voorkomende oorzaak en aanpak |
| --- | --- | --- |
| `10` | Apparaat kan niet starten (`CM_PROB_FAILED_START`) | Corrupte of incompatibele driver, of firmwareprobleem; driver herinstalleren of bijwerken |
| `22` | Apparaat is uitgeschakeld (`CM_PROB_DISABLED`) | Handmatig of via beleid uitgeschakeld; inschakelen met `Enable-PnpDevice` |
| `28` | Stuurprogramma's niet geinstalleerd (`CM_PROB_FAILED_INSTALL`) | Ontbrekende driver na herinstallatie; zoek op Hardware ID en installeer fabrikantdriver |
| `31` | Apparaat werkt niet correct (`CM_PROB_FAILED_ADD`) | Windows kan vereiste drivers niet laden; controleer afhankelijkheden en Windows Update |
| `43` | Apparaat is gestopt wegens gemelde problemen (`CM_PROB_FAILED_POST_START`) | Hardwaredefect, stroomtekort op USB-poort/dock of foutieve GPU/USB-driver |
| `45` | Apparaat is momenteel niet aangesloten (`CM_PROB_PHANTOM`) | Spookapparaat (`Present = $false`); alleen zichtbaar als verborgen apparaten worden opgevraagd |

## Stappenplan en commando's

Filter eerst op fysiek aanwezige apparaten (`Present -eq $true`) waarvan de status niet `OK` is, en haal per apparaat de probleemcode, het probleemstatusnummer en de eerste Hardware ID op.

```powershell safe
# Alle aanwezige apparaten met een foutstatus en hun exacte probleemcode tonen
Get-PnpDevice | Where-Object { $_.Present -eq $true -and $_.Status -ne 'OK' } | ForEach-Object {
    $code = (Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName 'DEVPKEY_Device_ProblemCode' -ErrorAction SilentlyContinue).Data
    $hwId = (Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName 'DEVPKEY_Device_HardwareIds' -ErrorAction SilentlyContinue).Data | Select-Object -First 1
    [PSCustomObject]@{
        Apparaat    = $_.FriendlyName
        Klasse      = $_.Class
        Status      = $_.Status
        Code        = $code
        HardwareID  = $hwId
        InstanceId  = $_.InstanceId
    }
} | Format-Table Apparaat, Klasse, Status, Code, HardwareID -AutoSize
```

Zodra je het `InstanceId` van een problematisch apparaat hebt gevonden, kun je de huidige stuurprogrammaversie en -datum opvragen om te bepalen of een driverupdate of rollback nodig is.

```powershell safe
# Driverdetails van een specifiek apparaat opvragen (vervang InstanceId door het gevonden ID)
$id = 'USB\VID_0BDA&PID_8153\001000001'
Get-PnpDeviceProperty -InstanceId $id -KeyName `
    'DEVPKEY_Device_DriverVersion', 'DEVPKEY_Device_DriverDate', 'DEVPKEY_Device_DriverProvider', 'DEVPKEY_Device_ProblemCode' |
    Select-Object KeyName, Data
```

Bij een apparaat met Code 22 (uitgeschakeld) of een vastgelopen USB-apparaat kun je met administratorrechten het apparaat opnieuw inschakelen of herstarten via `Disable-PnpDevice` en `Enable-PnpDevice`.

```powershell change admin
# Een apparaat netjes uitschakelen en weer inschakelen om de driver te herinitialiseren
$id = 'USB\VID_0BDA&PID_8153\001000001'
Disable-PnpDevice -InstanceId $id -Confirm:$false
Start-Sleep -Seconds 3
Enable-PnpDevice -InstanceId $id -Confirm:$false
```

## Voorbeeld

Uitvoer op een laptop met een niet-herkende USB-C-dock netwerkadapter (Code 28) en een gestopte externe USB-hub (Code 43):

```text output
Apparaat                     Klasse  Status Code HardwareID
--------                     ------  ------ ---- ----------
Realtek USB GbE Family Ctrl  Net     Error    28 USB\VID_0BDA&PID_8153&REV_3100
Unknown USB Device (Port...) USB     Error    43 USB\DEVICE_DESCRIPTOR_FAILURE
```

## Veelvoorkomende fouten

- **Geen filter op `$_.Present -eq $true`**: zonder dit filter toont `Get-PnpDevice` ook tientallen niet-aangesloten (spook)apparaten met status `Unknown` en Code `45`, wat de diagnose vertroebelt.
- **Verkeerde `KeyName` typen**: eigenschapsnamen zoals `DEVPKEY_Device_ProblemCode` moeten exact kloppen. Gebruik `Get-PnpDeviceProperty -InstanceId <id>` zonder `-KeyName` om alle beschikbare sleutels van een apparaat te ontdekken.
- **Code 43 alleen softwarematig proberen op te lossen**: bij Code 43 op een USB-C-dockingstation is vaak een volledige stroomreset van de dock (voeding 30 seconden loskoppelen) of een andere kabel nodig.
- **Onvoldoende rechten bij `Disable-PnpDevice` / `Enable-PnpDevice`**: het uitlezen met `Get-PnpDeviceProperty` werkt als gewone gebruiker, maar het herstarten of inschakelen van apparaten vereist een verhoogde PowerShell-sessie.

## Controle achteraf

Controleer na het installeren van de juiste driver of het herstarten van het apparaat of de foutstatus verdwenen is.

```powershell safe
# Verifiëren dat er geen aanwezige apparaten met foutstatus meer over zijn
$fouten = Get-PnpDevice | Where-Object { $_.Present -eq $true -and $_.Status -ne 'OK' }
if ($fouten) {
    $fouten | Select-Object FriendlyName, Class, Status, InstanceId
} else {
    Write-Output "Alle aanwezige hardware-apparaten melden status OK."
}
```

Wanneer het commando bevestigt dat alle aanwezige apparaten op `OK` staan, is het hardware- of driverprobleem verholpen.

---
id: win-ps-test-path-acl-bestandsrechten-audit
title: NTFS-machtigingen en overerving auditen met Test-Path en Get-Acl
category: windows
subcategory: Opslag en Bestanden
description: Controleer NTFS-rechten op gebruikers- en beheermappen met Test-Path en Get-Acl en spoor mappen met verbroken overerving of afwijkende machtigingen op.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, NTFS]
tags: [get-acl, test-path, ntfs, machtigingen, overerving, bestandsrechten, audit, beveiliging, powershell, clientbeheer]
wp: [B1-K1-W3, P2-K2-W1]
related: [ntfs-rechten-icacls, win-ps-scheduled-task-client-onderhoud, win-ps-get-netfirewallprofile-beveiliging]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verkeerde NTFS-rechten op lokale mappen — bijvoorbeeld een gebruikersprofiel dat leesbaar is voor `Users` of een beheermap zoals `C:\Beheer\Scripts` waar gewone gebruikers schrijfrechten hebben — leiden tot datalekken of privilege escalation. Ook verbroken overerving (`AreAccessRulesProtected = True`) zorgt vaak voor onverklaarbare "Toegang geweigerd"-meldingen bij gebruikers of backup-agents. Met `Test-Path` en `Get-Acl` controleer je snel en zonder iets te wijzigen de eigenaar, overervingsstatus en expliciete machtigingen van mappen.

## Belangrijkste onderdelen en parameters

`Get-Acl` retourneert een `DirectorySecurity`- of `FileSecurity`-object met overzichtelijke eigenschappen voor een rechtenaudit.

| Eigenschap / Cmdlet | Type | Betekenis |
| --- | --- | --- |
| `Test-Path -PathType Container` | Cmdlet | Controleert vooraf of het pad bestaat en daadwerkelijk een map is |
| `$acl.Owner` | String | Eigenaar van de map (bijv. `BUILTIN\Administrators` of `NT AUTHORITY\SYSTEM`) |
| `$acl.AreAccessRulesProtected` | Boolean | `True` betekent dat overerving vanaf de bovenliggende map is uitgeschakeld |
| `$acl.Access` | Collectie | Lijst van alle toegangsregels (ACE's) op het object |
| `IdentityReference` | ACE-eigenschap | Gebruiker of groep waaraan het recht is toegekend |
| `FileSystemRights` | ACE-eigenschap | Toegekende rechten, zoals `FullControl`, `Modify` of `ReadAndExecute` |
| `IsInherited` | ACE-eigenschap | `False` geeft aan dat deze regel handmatig (expliciet) op deze map is gezet |

## Stappenplan en commando's

Controleer eerst een specifieke map veilig met `Test-Path` en toon daarna de eigenaar, de overervingsstatus en alle toegangsregels.

```powershell safe
# Bestaan van de map controleren en volledige NTFS-rechten overzichtelijk tonen
$pad = 'C:\Beheer\Scripts'

if (Test-Path -Path $pad -PathType Container) {
    $acl = Get-Acl -Path $pad
    Write-Output "Map: $pad | Eigenaar: $($acl.Owner) | Overerving geblokkeerd: $($acl.AreAccessRulesProtected)"
    $acl.Access | Select-Object IdentityReference, AccessControlType, FileSystemRights, IsInherited |
        Format-Table -AutoSize
} else {
    Write-Warning "Map bestaat niet: $pad"
}
```

Om binnen een hoofddirectory (zoals `C:\Beheer` of `C:\Data`) alle submappen op te sporen waar overerving is verbroken of waar `Users`/`Everyone` wijzigingsrechten heeft, scan je de mappenstructuur met `Get-ChildItem -Directory`.

```powershell safe
# Submappen opsporen met verbroken overerving of te ruime rechten voor gewone gebruikers
$hoofdmap = 'C:\Beheer'

Get-ChildItem -Path $hoofdmap -Directory -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
    $acl = Get-Acl -Path $_.FullName -ErrorAction SilentlyContinue
    if (-not $acl) { return }

    $ruimeRechten = $acl.Access | Where-Object {
        $_.IdentityReference -match 'Everyone|BUILTIN\\Users|Authenticated Users' -and
        $_.FileSystemRights -match 'Write|Modify|FullControl' -and
        $_.AccessControlType -eq 'Allow'
    }

    if ($acl.AreAccessRulesProtected -or $ruimeRechten) {
        [PSCustomObject]@{
            Map                  = $_.FullName
            Eigenaar             = $acl.Owner
            OverervingGeblokkeerd = $acl.AreAccessRulesProtected
            RiskanteGroepen      = ($ruimeRechten.IdentityReference -join ', ')
        }
    }
} | Format-Table -AutoSize
```

## Voorbeeld

Voorbeelduitvoer van de rechtenaudit op `C:\Beheer`, waarbij twee afwijkende submappen direct naar voren komen:

```text output
Map                       Eigenaar               OverervingGeblokkeerd RiskanteGroepen
---                       --------               --------------------- ---------------
C:\Beheer\Logs            BUILTIN\Administrators                 False BUILTIN\Users
C:\Beheer\Scripts         NT AUTHORITY\SYSTEM                     True
```

In dit voorbeeld is verbroken overerving op `C:\Beheer\Scripts` bewust gewenst (zodat gewone gebruikers er niet kunnen schrijven), terwijl schrijfrechten voor `BUILTIN\Users` op `C:\Beheer\Logs` een ongewenst risico kunnen zijn.

## Veelvoorkomende fouten

- **Geen administratorrechten tijdens het scannen van `C:\Users`**: als gewone gebruiker geeft `Get-Acl` op profielen van andere gebruikers `UnauthorizedAccessException`. Voer systeemwijde audits altijd uit als administrator.
- **Paden met vierkante haken (`[` of `]`)**: `Test-Path -Path` en `Get-Acl -Path` zien haken als wildcards. Gebruik `-LiteralPath` wanneer mapnamen speciale tekens bevatten.
- **Vergeten dat `Deny`-regels voorrang hebben op `Allow`-regels**: controleer altijd de kolom `AccessControlType`, want een expliciete `Deny` blokkeert toegang zelfs als dezelfde gebruiker via een andere groep `FullControl` heeft.
- **Rechten aanpassen met `Set-Acl` zonder backup**: een fout in `Set-Acl` kan de volledige ACL overschrijven. Maak vooraf altijd een backup met `icacls C:\Beheer /save C:\Temp\acl-backup.txt /t`.

## Controle achteraf

Controleer na het aanscherpen van rechten (bijvoorbeeld met `icacls`) opnieuw of `AreAccessRulesProtected` en de lijst met toegangsregels precies overeenkomen met het gewenste beleid.

```powershell safe
# Alleen expliciete (niet-overgenomen) rechten op een map verifiëren
(Get-Acl -LiteralPath 'C:\Beheer\Scripts').Access |
    Where-Object { -not $_.IsInherited } |
    Select-Object IdentityReference, AccessControlType, FileSystemRights
```

Zodra er geen ongewenste schrijfrechten voor `Users`, `Everyone` of `Authenticated Users` meer zichtbaar zijn, is de map veilig geconfigureerd.

---
id: win-ps-wmi-battery-laptop-inventaris
title: Laptop-inventaris en batterijconditie verzamelen met Get-CimInstance
category: windows
subcategory: Windows 11 Beheer
description: Verzamel laptopmodel, BIOS-serienummer, OS-build en batterijgezondheid in één overzichtelijk PowerShell-rapport via CIM/WMI-klassen.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, CIM/WMI]
tags: [get-ciminstance, wmi, batterij, laptop, serienummer, inventaris, hardware, powershell, clientbeheer, assetmanagement]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-computerinfo-systeemanalyse, win-ps-get-pnpdevice-probleemcodes-client, win-ps-compress-archive-logs-verzamelen]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij werkplekvervanging, garantieclaims of klachten over een snel leeglopende accu heb je in één oogopslag de kerngegevens van een laptop nodig: fabrikant, model, BIOS-serienummer, Windows-versie, geheugen en de resterende batterijgezondheid (verhouding tussen maximale laadcapaciteit en oorspronkelijke ontwerpcapaciteit). In plaats van vier losse vensters te openen, verzamel je deze informatie in één PowerShell-object via `Get-CimInstance`.

## Belangrijkste onderdelen en parameters

Onderstaande CIM-klassen leveren elk een specifiek onderdeel van het werkplekoverzicht.

| CIM-klasse | Namespace | Opgevraagde gegevens |
| --- | --- | --- |
| `Win32_ComputerSystem` | `root\cimv2` | Fabrikant (`Manufacturer`), model (`Model`), totaal RAM (`TotalPhysicalMemory`) |
| `Win32_BIOS` | `root\cimv2` | Serienummer (`SerialNumber`), BIOS-versie (`SMBIOSBIOSVersion`) |
| `Win32_OperatingSystem` | `root\cimv2` | OS-naam (`Caption`), buildnummer (`BuildNumber`), laatste opstarttijd (`LastBootUpTime`) |
| `Win32_Battery` | `root\cimv2` | Huidig laadpercentage (`EstimatedChargeRemaining`), status (`BatteryStatus`) |
| `BatteryStaticData` | `root\wmi` | Oorspronkelijke ontwerpcapaciteit in mWh (`DesignedCapacity`) |
| `BatteryFullChargedCapacity` | `root\wmi` | Huidige maximale laadcapaciteit in mWh (`FullChargedCapacity`) |

## Stappenplan en commando's

Voer onderstaand script uit in een verhoogde PowerShell-sessie (administratorrechten zijn vereist om de `root\wmi`-batterijklassen uit te lezen). Het script handelt desktops zonder accu netjes af zonder foutmeldingen.

```powershell safe
# Compleet laptop- en batterijoverzicht samenstellen via Get-CimInstance
$cs   = Get-CimInstance -ClassName Win32_ComputerSystem
$bios = Get-CimInstance -ClassName Win32_BIOS
$os   = Get-CimInstance -ClassName Win32_OperatingSystem
$bat  = Get-CimInstance -ClassName Win32_Battery -ErrorAction SilentlyContinue

$design = (Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue |
    Measure-Object -Property DesignedCapacity -Sum).Sum
$full   = (Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue |
    Measure-Object -Property FullChargedCapacity -Sum).Sum

$conditie = if ($design -gt 0 -and $full -gt 0) {
    "$([math]::Round(($full / $design) * 100, 1))%"
} else {
    'N.v.t. (geen accu of geen adminrechten)'
}

[PSCustomObject]@{
    Computernaam     = $env:COMPUTERNAME
    Fabrikant        = $cs.Manufacturer
    Model            = $cs.Model
    Serienummer      = $bios.SerialNumber
    BIOSVersie       = $bios.SMBIOSBIOSVersion
    RAM_GB           = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
    OS               = $os.Caption
    OSBuild          = $os.BuildNumber
    LaatsteHerstart  = $os.LastBootUpTime
    AccuLadingPct    = if ($bat) { "$($bat.EstimatedChargeRemaining)%" } else { 'N.v.t.' }
    AccuConditie     = $conditie
} | Format-List
```

Wil je het resultaat direct opslaan voor een asset-inventarisatie of ticket, vervang dan `Format-List` door `Export-Csv -Path "C:\Temp\inventaris-$env:COMPUTERNAME.csv" -NoTypeInformation -Encoding UTF8`.

## Voorbeeld

Uitvoer op een twee jaar oude zakelijke laptop met een lichte accuslijtage van 15%:

```text output
Computernaam    : LT-FIN-042
Fabrikant       : LENOVO
Model           : 21HD002NMH
Serienummer     : PF4A9X12
BIOSVersie      : N3QET48W (1.48 )
RAM_GB          : 16
OS              : Microsoft Windows 11 Enterprise
OSBuild         : 26100
LaatsteHerstart : 14-12-2026 08:15:22
AccuLadingPct   : 82%
AccuConditie    : 85.4%
```

## Veelvoorkomende fouten

- **Geen administratorrechten voor `root\wmi`**: zonder verhoogde rechten geeft `Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData` een toegangsweigering (`Access denied`). Start PowerShell als administrator voor de batterijconditie.
- **`Get-WmiObject` gebruiken in plaats van `Get-CimInstance`**: `Get-WmiObject` is verouderd en werkt niet in PowerShell 7. Gebruik altijd `Get-CimInstance`.
- **Laptops met twee accu's verkeerd berekenen**: oudere zakelijke laptops hebben soms een interne en externe accu. Door `Measure-Object -Sum` te gebruiken op zowel `DesignedCapacity` als `FullChargedCapacity` voorkom je deelfouten of dubbele uitvoer.
- **BIOS-serienummer toont "To be filled by O.E.M."**: bij zelfgebouwde desktops of bepaalde VM's is het SMBIOS-serienummer niet ingevuld; controleer dan of het om een virtuele machine gaat via `$cs.Model`.

## Controle achteraf

Bij een batterijconditie onder de 70% kun je ter verificatie een officieel Windows-batterijrapport genereren dat ook de laadcycli en capaciteitshistorie over tijd toont.

```cmd admin
powercfg /batteryreport /output "C:\Temp\battery-report.html"
```

Open `C:\Temp\battery-report.html` en vergelijk `DESIGN CAPACITY` en `FULL CHARGE CAPACITY` met de berekende `AccuConditie` uit PowerShell voordat je een accu-vervanging aanvraagt.

---
id: win-ps-compress-archive-logs-verzamelen
title: Diagnostische bundel verzamelen en zippen met Compress-Archive
category: windows
subcategory: Diagnostiek en Herstel
description: Verzamel automatisch systeeminfo, netwerkconfiguratie, Entra ID-status en eventlogs op een Windows-client en verpak alles in één ZIP-bestand met Compress-Archive.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Diagnostiek]
tags: [compress-archive, zip, diagnostiek, logverzameling, dsregcmd, ipconfig, systeminfo, wevtutil, powershell, servicedesk]
wp: [B1-K1-W3, B1-K2-W2]
related: [win-ps-get-eventlog-vs-get-winevent-migratie, win-ps-wmi-battery-laptop-inventaris, win-ps-get-pnpdevice-probleemcodes-client]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij escalatie van een werkplekincident naar tweede- of derdelijnsbeheer gaat veel tijd verloren aan losse screenshots en ontbrekende logbestanden. Met een kort PowerShell-script verzamel je in één keer alle standaard diagnostische bronnen — zoals `ipconfig /all`, `dsregcmd /status`, `systeminfo` en recente foutmeldingen uit de Windows-logboeken — in een tijdelijke map en verpak je deze automatisch tot één tijdgestempeld ZIP-archief met `Compress-Archive`.

## Belangrijkste onderdelen en parameters

Onderstaande opdrachten vormen samen een complete eerstelijns diagnostische bundel.

| Commando / Onderdeel | Geëxporteerd bestand | Doel binnen de diagnose |
| --- | --- | --- |
| `ipconfig /all` | `ipconfig.txt` | IP-adres, DNS-servers, DHCP-lease en MAC-adressen |
| `dsregcmd /status` | `dsregcmd.txt` | Entra ID-koppeling, Hybrid Join-status en PRT-geldigheid |
| `systeminfo` | `systeminfo.txt` | OS-versie, opstarttijd, BIOS, geheugen en geinstalleerde hotfixes |
| `Get-WinEvent` | `system-errors.csv` | Recente fouten en waarschuwingen uit het `System`- en `Application`-logboek |
| `wevtutil epl` | `System.evtx` (optioneel) | Exporteert een volledig `.evtx`-logboek voor analyse in Event Viewer |
| `Compress-Archive` | `Diag-<PC>-<datum>.zip` | Comprimeert de volledige bundel tot één deelbaar archief |

## Stappenplan en commando's

Voer onderstaand script uit op het werkstation (bij voorkeur als administrator als je ook `.evtx`-bestanden of volledige systeemdetails wilt meenemen). Het script maakt een werkmap aan, verzamelt de bestanden, zipt ze en ruimt de losse werkmap weer op.

```powershell safe
# Tijdelijke verzamelmap en doelpad voor het ZIP-archief aanmaken
$tijdstempel = Get-Date -Format 'yyyyMMdd-HHmm'
$werkmap     = Join-Path -Path $env:TEMP -ChildPath "Diag-$env:COMPUTERNAME-$tijdstempel"
$zipPad      = "C:\Temp\Diag-$env:COMPUTERNAME-$tijdstempel.zip"

New-Item -Path $werkmap -ItemType Directory -Force | Out-Null
New-Item -Path (Split-Path $zipPad) -ItemType Directory -Force | Out-Null

# Standaard CLI-diagnostiek wegschrijven naar tekstbestanden
ipconfig /all    | Out-File -FilePath "$werkmap\ipconfig.txt"   -Encoding UTF8
dsregcmd /status | Out-File -FilePath "$werkmap\dsregcmd.txt"   -Encoding UTF8
systeminfo       | Out-File -FilePath "$werkmap\systeminfo.txt" -Encoding UTF8

# Recente fouten uit System en Application (laatste 72 uur) exporteren naar CSV
Get-WinEvent -FilterHashtable @{
    LogName   = @('System', 'Application')
    Level     = @(1, 2, 3)
    StartTime = (Get-Date).AddDays(-3)
} -MaxEvents 200 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, LogName, Id, LevelDisplayName, ProviderName, Message |
    Export-Csv -Path "$werkmap\eventlogs-72u.csv" -NoTypeInformation -Encoding UTF8

# Alles verpakken in één ZIP-bestand en tijdelijke werkmap opruimen
Compress-Archive -Path "$werkmap\*" -DestinationPath $zipPad -CompressionLevel Optimal -Force
Remove-Item -Path $werkmap -Recurse -Force

Write-Output "Diagnostische bundel opgeslagen op: $zipPad"
```

Wil je ook een volledig `.evtx`-bestand meesturen zodat de tweedelijnsbeheerder dit direct in Logboeken kan openen, voeg dan vóór `Compress-Archive` deze regel toe in een administrator-sessie:

```cmd admin
wevtutil epl System "%TEMP%\System.evtx" /ow:true
```

## Voorbeeld

Uitvoer na het verzamelen en controleren van de inhoud van het aangemaakte ZIP-archief:

```text output
Diagnostische bundel opgeslagen op: C:\Temp\Diag-LT-FIN-042-20261215-0935.zip

Name              Length
----              ------
dsregcmd.txt        4128
eventlogs-72u.csv  48912
ipconfig.txt        3290
systeminfo.txt      5644
```

## Veelvoorkomende fouten

- **Vergrendelde bestanden tijdens `Compress-Archive`**: als een programma nog een logbestand open heeft staan (bijvoorbeeld een actief applicatielog), faalt `Compress-Archive` met een I/O-fout. Kopieer actieve logs eerst naar `$werkmap` of gebruik `wevtutil epl` voor eventlogs.
- **Bestandsgroottelimiet van 2 GB bij `Compress-Archive`**: de ingebouwde .NET-implementatie van `Compress-Archive` in Windows PowerShell 5.1 ondersteunt geen bestanden groter dan 2 GB. Exporteer daarom alleen recente events (bijvoorbeeld 72 uur) in plaats van complete memory dumps.
- **Lege `eventlogs-72u.csv` door foutmelding zonder `-ErrorAction SilentlyContinue`**: als er geen fouten zijn in de laatste 72 uur, stopt het script anders met een rode foutmelding.
- **Gevoelige gegevens in bundels onbeveiligd delen**: `dsregcmd /status` en eventlogs bevatten tenant-ID's, gebruikersnamen en interne hostnames. Deel het ZIP-bestand alleen via het interne ticketsysteem en verwijder het lokaal na overdracht.

## Controle achteraf

Controleer de grootte en inhoud van het aangemaakte ZIP-bestand zonder het eerst uit te pakken.

```powershell safe
# Bestandsgrootte en lijst met bestanden in het ZIP-archief controleren
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPad)
$zip.Entries | Select-Object FullName, Length
$zip.Dispose()
```

Zodra alle verwachte bestanden met een grootte groter dan `0` bytes in het archief aanwezig zijn, is de diagnostische bundel klaar voor overdracht.

---
id: win-ps-winget-json-export-installatie
title: Werkpleksoftware uitrollen en bijwerken met PowerShell en winget
category: windows
subcategory: Apparaatbeheer en Intune
description: Automatiseer het installeren en bijwerken van standaard clientsoftware op nieuwe Windows-werkstations met winget JSON-exports en een PowerShell-script.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, winget]
tags: [winget, json, export, import, software-installatie, werkplekinrichting, automatisering, powershell, clientbeheer, upgrades]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-winget-export-import-werkplek-inrichten, win-ps-scheduled-task-client-onderhoud, win-ps-wmi-battery-laptop-inventaris]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig downloaden en aanklikken van standaardapplicaties (zoals 7-Zip, Notepad++, Adobe Reader of Visual Studio Code) op nieuwe Windows 10/11-werkstations is tijdrovend en foutgevoelig. Met `winget` (Windows Package Manager) exporteer je een referentielijst van goedgekeurde applicaties naar een JSON-bestand en rol je diezelfde pakketten met één PowerShell-script stil en reproduceerbaar uit op nieuwe clients. Ook het periodiek bijwerken van geïnstalleerde pakketten laat zich zo direct automatiseren.

## Belangrijkste onderdelen en parameters

Onderstaande `winget`-commando's en vlaggen zorgen ervoor dat een script zonder gebruikersinteractie kan draaien.

| Commando / Vlag | Functie | Belangrijk aandachtspunt |
| --- | --- | --- |
| `winget export -o <pad>` | Exporteert geïnstalleerde pakketten naar een JSON-bestand | Filter de JSON achteraf zodat alleen gewenste standaardapps overblijven |
| `winget import -i <pad>` | Installeert alle pakketten uit een JSON-bestand | Combineer altijd met `--accept-package-agreements` en `--accept-source-agreements` |
| `--exact` (`-e`) | Dwingt een exacte match op `PackageIdentifier` af | Voorkomt dat per ongeluk een verkeerd pakket met vergelijkbare naam wordt geïnstalleerd |
| `--silent` (`-h`) | Voert het installatieprogramma stil uit zonder wizard | Werkt voor de meeste MSI- en moderne EXE-installers |
| `--scope machine` | Installeert voor alle gebruikers op het werkstation | Vereist administratorrechten; niet elk pakket ondersteunt `machine`-scope |
| `winget upgrade --all` | Werkt alle ondersteunde pakketten bij naar de nieuwste versie | Gebruik `--include-unknown` alleen bewust, omdat dit onbekende versies forceert |

## Stappenplan en commando's

Maak op een referentiewerkstation eerst een JSON-export of stel zelf een schone pakketlijst op. Verwijder uit een export altijd overbodige of apparaatspecifieke pakketten voordat je het bestand breed inzet.

```powershell safe
# Huidige door winget herkende pakketten exporteren naar een JSON-bestand
winget export -o 'C:\Beheer\standaard-apps.json' --accept-source-agreements
```

Rol de pakketten vervolgens op een nieuw werkstation uit via `winget import`, of gebruik een gecontroleerde PowerShell-lus die per pakket logt en de exitcode controleert.

```powershell change admin
# Standaard softwarepakketten stil installeren vanuit een vaste lijst met logging
$pakketten = @(
    '7zip.7zip',
    'Notepad++.Notepad++',
    'Mozilla.Firefox',
    'Microsoft.VisualStudioCode'
)

$resultaten = foreach ($id in $pakketten) {
    Write-Output "Installeren/controleren van $id..."
    winget install --id $id --exact --silent `
        --accept-package-agreements --accept-source-agreements | Out-Null

    $status = switch ($LASTEXITCODE) {
        0           { 'Geinstalleerd' }
        -1978335189 { 'Al up-to-date' }
        default     { "Fout (exitcode $LASTEXITCODE)" }
    }

    [PSCustomObject]@{
        PakketID = $id
        Status   = $status
    }
}

$resultaten | Format-Table -AutoSize
```

Gebruik je een bestaand JSON-bestand (vanuit `winget export`), dan volstaat het importcommando. Voor periodiek onderhoud werk je alle pakketten in één keer bij met `winget upgrade`.

```powershell change admin
# Pakketten importeren uit JSON en daarna alle ondersteunde apps bijwerken
winget import -i 'C:\Beheer\standaard-apps.json' `
    --accept-package-agreements --accept-source-agreements --silent

winget upgrade --all --silent `
    --accept-package-agreements --accept-source-agreements
```

## Voorbeeld

Uitvoer van het PowerShell-installatiescript op een nieuw ingerichte Windows 11-werkplek:

```text output
Installeren/controleren van 7zip.7zip...
Installeren/controleren van Notepad++.Notepad++...
Installeren/controleren van Mozilla.Firefox...
Installeren/controleren van Microsoft.VisualStudioCode...

PakketID                     Status
--------                     ------
7zip.7zip                    Geinstalleerd
Notepad++.Notepad++          Geinstalleerd
Mozilla.Firefox              Al up-to-date
Microsoft.VisualStudioCode   Geinstalleerd
```

## Veelvoorkomende fouten

- **`winget` wordt niet herkend onder het `SYSTEM`-account**: `winget.exe` is een App Execution Alias die per gebruiker in `WindowsApps` hangt. Onder `SYSTEM` (bijvoorbeeld vanuit Intune) moet je het volledige pad naar `winget.exe` in `C:\Program Files\WindowsApps\Microsoft.DesktopAppInstaller_*` opzoeken.
- **Script blijft hangen op licentievoorwaarden**: zonder `--accept-source-agreements` en `--accept-package-agreements` wacht `winget` interactief op invoer (`Y/N`), waardoor geautomatiseerde uitrol vastloopt.
- **Exitcode `-1978335189` (`0x8A15002B`) ten onrechte als fout zien**: deze code betekent `APPINSTALLER_CLI_ERROR_UPDATE_NOT_APPLICABLE` — de app is al aanwezig in de nieuwste versie en hoeft niet opnieuw te worden geïnstalleerd.
- **Verouderde Microsoft Store / App Installer op een verse image**: op nieuwe Windows-installaties kan de `winget`-bron nog niet zijn bijgewerkt. Voer eerst `winget source update` uit als pakketten niet worden gevonden.

## Controle achteraf

Controleer met `winget list` of alle vereiste pakketten zijn geïnstalleerd en of er nog openstaande upgrades overblijven.

```powershell safe
# Geinstalleerde standaardpakketten en openstaande updates controleren
winget list --id 7zip.7zip --exact
winget upgrade --accept-source-agreements
```

Als alle pakketten uit de standaardlijst aanwezig zijn en `winget upgrade` geen kritieke updates meer meldt, is de werkplek gereed voor uitlevering.
