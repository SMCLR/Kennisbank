---
id: servicedesk-vpn-split-tunnel-thuisprinter-diagnosepad
title: Thuisprinter onbereikbaar bij VPN-verbinding (split-tunneling)
category: servicedesk
subcategory: Thuiswerken en VPN
description: Stapsgewijs diagnosepad wanneer een lokale netwerkprinter thuis niet meer werkt zodra de zakelijke VPN actief is.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows VPN, Split-tunneling, TCP/IP, Print Spooler]
tags: [vpn, split-tunnel, full-tunnel, thuisprinter, thuiswerken, routetabel, printen, lokaal netwerk, default gateway, netwerkprinter, diagnosepad, servicedesk]
wp: [B1-K2-W2, B1-K1-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, servicedesk-citrix-rdp-sessie-bevroren-afmelden, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - VPN routing and split tunneling | https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/vpn/vpn-routing | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een thuiswerker meldt dat de eigen netwerkprinter prima werkt zonder VPN, maar direct op offline springt of niet afdrukt zodra de zakelijke VPN-verbinding wordt opgebouwd.

## Oorzaken en aanpak

Bij een zakelijke VPN bepaalt het routeringsbeleid welk verkeer door de tunnel gaat en welk verkeer op het lokale thuisnetwerk mag blijven.

| Symptoom | Waarschijnlijke oorzaak | Eerste controle of actie |
| --- | --- | --- |
| Printer niet te pingen met VPN aan | Full-tunnel stuurt al het verkeer via de VPN-gateway | Controleer default route en VPN-profiel (`SplitTunneling`) |
| Printer reageert op IP, maar niet op naam | WSD of mDNS-discovery wordt geblokkeerd door VPN-firewall | Voeg printer toe op vast TCP/IP-adres (poort 9100 of IPP) |
| Zelfde subnet thuis als op kantoor | IP-conflict tussen thuisrouter (`192.168.1.0/24`) en bedrijfsnetwerk | Vergelijk `Get-NetIPAddress` met VPN-routes |
| Lokaal printen bewust geblokkeerd | Beveiligingsbeleid verbiedt lokale LAN-toegang tijdens VPN | Controleer beleid; verbreek VPN tijdelijk of escaleer |

> [!VERIFIEER] Of lokaal LAN-verkeer (split-tunneling of *Allow Local LAN Access*) is toegestaan verschilt per organisatie en VPN-client (Windows Always On VPN, Cisco Secure Client, FortiClient of GlobalProtect). Pas nooit zelf bedrijfsbeleid aan zonder akkoord van beveiliging of de tweede lijn.

### Stap 1: VPN-profiel, IP-adressen en routetabel controleren

Laat de gebruiker eerst testen of het probleem echt alleen optreedt met actieve VPN. Controleer daarna met PowerShell welke routes actief zijn en of de printer op IP-niveau bereikbaar is.

```powershell safe
# Controleer actieve Windows VPN-verbindingen en split-tunneling
Get-VpnConnection | Select-Object Name, ConnectionStatus, SplitTunneling

# Bekijk lokale IPv4-adressen en default routes (0.0.0.0/0)
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike "Loopback*" } |
    Select-Object InterfaceAlias, IPAddress, PrefixLength

Get-NetRoute -DestinationPrefix "0.0.0.0/0" |
    Select-Object InterfaceAlias, NextHop, RouteMetric
```

### Stap 2: Printerpoort en bereikbaarheid testen

Controleer of de printer via een WSD-poort of via een vast IP-adres is geïnstalleerd en test poort `9100` (RAW) of `631` (IPP).

```powershell safe
# Overzicht van geïnstalleerde printers en poortnamen
Get-Printer | Select-Object Name, PortName, PrinterStatus

# Test bereikbaarheid van de thuisprinter op poort 9100
Test-NetConnection -ComputerName 192.168.178.42 -Port 9100
```

Als `Test-NetConnection` alleen faalt wanneer de VPN aan staat, ligt de oorzaak in de VPN-routering of de VPN-firewall. Werkt `Test-NetConnection` wel, maar staat de printer op een WSD-poort, voeg de printer dan toe als standaard TCP/IP-poort met het lokale IP-adres van de printer (idealiter met een DHCP-reservering op de thuisrouter).

### Stap 3: Werkbare oplossing of escalatie

- **Beleid staat split-tunneling toe (Windows VPN):** controleer of het juiste profiel actief is of laat de tweede lijn `Set-VpnConnection -Name "<Profielnaam>" -SplitTunneling $true` uitrollen via Intune/GPO.
- **Full-tunnel verplicht door securitybeleid:** leg de gebruiker uit dat lokaal netwerkverkeer tijdens een actieve VPN bewust wordt geblokkeerd. Workaround is lokaal opgeslagen niet-vertrouwelijke documenten afdrukken met VPN verbroken, of via USB-kabel printen als het beleid USB-printers toestaat.

## Voorbeeld

Hieronder zie je een typische uitvoer bij een gebruiker met actieve full-tunnel VPN naar `SRV-VPN01.contoso.local` (`10.20.10.5`), waarbij verkeer naar de thuisprinter (`192.168.178.42`) wordt geblokkeerd.

```text output
PS C:\Users\m.bakker> Get-VpnConnection | Select-Object Name, ConnectionStatus, SplitTunneling

Name                 ConnectionStatus SplitTunneling
----                 ---------------- --------------
Contoso-CorporateVPN Connected                 False

PS C:\Users\m.bakker> Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object InterfaceAlias, NextHop, RouteMetric

InterfaceAlias       NextHop      RouteMetric
--------------       -------      -----------
Contoso-CorporateVPN 10.20.10.5             1
Wi-Fi                192.168.178.1         35

PS C:\Users\m.bakker> Test-NetConnection -ComputerName 192.168.178.42 -Port 9100
WARNING: TCP connect to (192.168.178.42 : 9100) failed

ComputerName     : 192.168.178.42
RemoteAddress    : 192.168.178.42
RemotePort       : 9100
InterfaceAlias   : Contoso-CorporateVPN
SourceAddress    : 10.20.10.48
TcpTestSucceeded : False
```

In de uitvoer zie je direct dat `SplitTunneling` op `False` staat en dat `Test-NetConnection` probeert te verbinden via `Contoso-CorporateVPN` (`10.20.10.48`) in plaats van via `Wi-Fi`.

## Veelvoorkomende fouten

- **Printerdrivers opnieuw installeren voordat VPN is getest:** dit kost veel tijd en lost een routeringsprobleem niet op.
- **WSD-poort laten staan bij werkende split-tunnel:** multicast-discovery werkt vaak slecht met VPN-filters; een vast IP-adres is stabieler.
- **Eigenhandig een persistente statische route aanmaken zonder beleidscheck:** dit kan beveiligingsbeleid (zoals geen lokale netwerktoegang) omzeilen.
- **Vergeten te controleren op subnet-overlap:** wanneer thuis en kantoor beide `192.168.1.0/24` gebruiken, kiest Windows vaak de VPN-interface.

## Controle achteraf

Verifieer na de aanpassing of escalatie dat een testpagina wordt afgedrukt terwijl de zakelijke VPN actief is en dat bedrijfsbronnen bereikbaar blijven:

```powershell safe
Test-NetConnection -ComputerName 192.168.178.42 -Port 9100 | Select-Object InterfaceAlias, TcpTestSucceeded
Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445 | Select-Object InterfaceAlias, TcpTestSucceeded
```
---
id: servicedesk-citrix-rdp-sessie-bevroren-afmelden
title: Bevroren Citrix- of RDP-sessie veilig afmelden en herstellen
category: servicedesk
subcategory: Remote Desktop en VDI
description: Stappenplan om een vastgelopen of zwart-scherm Citrix- of Remote Desktop-sessie gecontroleerd af te melden zonder dataverlies te verergeren.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Citrix Workspace, Remote Desktop, RDS, PowerShell]
tags: [citrix, rdp, remote desktop, sessie bevroren, vastgelopen sessie, ghost session, logoff, quser, rwinsta, vdi, terminal server, servicedesk]
wp: [B1-K2-W2, B1-K3-W1]
related: [aanmelden-domeinverbinding-diagnosepad, servicedesk-vpn-split-tunnel-thuisprinter-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - reset session (rwinsta) | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/reset-session | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een gebruiker vastloopt in een Citrix- of RDP-omgeving (bevroren bureaublad, zwart scherm of terugkerende kapotte sessie na opnieuw inloggen) en normaal afsluiten via het Startmenu niet meer werkt.

## Verschil tussen loskoppelen en afmelden

Een gebruiker die alleen op het kruisje van het RDP- of Citrix-venster klikt, **verbreekt** de verbinding (*Disconnect*). Alle programma's en de fouttoestand blijven op de server draaien. Bij opnieuw verbinden landt de gebruiker weer in precies dezelfde bevroren sessie. Alleen een volledige **afmelding** (*Logoff*) beëindigt de sessie echt.

| Situatie | Actie door gebruiker | Actie door servicedesk |
| --- | --- | --- |
| Eén applicatie reageert niet in de sessie | `Ctrl + Alt + End` (RDP) of Citrix Connection Center openen en Taakbeheer starten | Eerst enkel de vastgelopen app sluiten om dataverlies te beperken |
| Volledig bureaublad bevroren of zwart scherm | Sessie sluiten en melden met tijdstip en laatste handeling | Sessie-ID opzoeken met `quser` en afmelden met `logoff` of Citrix Director |
| Citrix Workspace-venster op laptop hangt lokaal | Citrix Workspace opnieuw opstarten via systeemvak | Lokale clientprocessen stoppen (`wfica32.exe`, `SelfService.exe`) |
| Sessie blijft op *Disconnected* hangen (ghost session) | Wachten op bevestiging van servicedesk | Geforceerd resetten (`rwinsta`) en profiel-lock (FSLogix/UPM) controleren |

> [!VERIFIEER] In omgevingen met Citrix DaaS/CVAD en FSLogix Profile Containers hebben eerstelijnsmedewerkers vaak alleen rechten in **Citrix Director** (via een helpdesk-rol) en geen rechtstreekse RDP-beheerrechten op de sessiehosts. Controleer altijd welke beheerconsole voor jouw omgeving is voorgeschreven.

### Stap 1: Eerst controleren op onopgeslagen werk

Vraag de gebruiker altijd of er nog onopgeslagen documenten openstaan. Probeer eerst binnen de sessie Taakbeheer te openen (`Ctrl + Alt + End` bij RDP, of via Citrix Toolbar: `Ctrl+Alt+Del`). Als Taakbeheer nog reageert, sluit dan alleen de vastgelopen applicatie in plaats van de hele sessie.

### Stap 2: Sessie opzoeken en afmelden op de RDS-server

Wanneer de hele sessie hangt, zoek je als beheerder het sessie-ID op de betrokken RDS-server of Session Host en meld je die sessie gecontroleerd af.

```cmd safe
:: Alle actieve en losgekoppelde sessies op RDS-server SRV-01 tonen
quser /server:SRV-01.contoso.local
```

```cmd change admin
:: Sessie met ID 14 netjes afmelden op SRV-01
logoff 14 /server:SRV-01.contoso.local

:: Alleen gebruiken als logoff blijft hangen (harde reset van sessie 14)
rwinsta 14 /server:SRV-01.contoso.local
```

### Stap 3: Lokale Citrix-client opschonen bij client-freeze

Als op de server geen vastgelopen sessie te zien is maar het Citrix-venster op de lokale pc blijft hangen, sluit dan de lokale Citrix Workspace-processen af en start de client opnieuw.

```powershell change
# Controleer en stop vastgelopen lokale Citrix Workspace-processen
Get-Process -Name wfica32, SelfService, Concentr -ErrorAction SilentlyContinue |
    Stop-Process -Force
```

## Voorbeeld

Een gebruiker (`j.devries`) meldt een zwart scherm op `SRV-01.contoso.local` (`10.20.10.5`). De servicedesk controleert de sessies en meldt sessie `14` af.

```text output
C:\Windows\System32> quser /server:SRV-01.contoso.local
 USERNAME              SESSIONNAME        ID  STATE   IDLE TIME  LOGON TIME
 a.smit                rdp-tcp#8          11  Active          .  2-12-2026 08:14
 j.devries             rdp-tcp#12         14  Disc         0:18  2-12-2026 08:30
 p.janssen             rdp-tcp#15         19  Active          2  2-12-2026 08:45

C:\Windows\System32> logoff 14 /server:SRV-01.contoso.local

C:\Windows\System32> quser /server:SRV-01.contoso.local
 USERNAME              SESSIONNAME        ID  STATE   IDLE TIME  LOGON TIME
 a.smit                rdp-tcp#8          11  Active          .  2-12-2026 08:14
 p.janssen             rdp-tcp#15         19  Active          2  2-12-2026 08:45
```

Sessie `14` verdwijnt uit het overzicht; de gebruiker kan nu schoon opnieuw aanmelden.

## Veelvoorkomende fouten

- **De verkeerde sessie-ID afmelden:** controleer altijd twee keer zowel gebruikersnaam als sessie-ID voordat je `logoff` of `rwinsta` uitvoert.
- **Direct de hele server herstarten:** hiermee gooi je alle andere gebruikers op de Session Host eruit.
- **Alleen op *Disconnect* klikken in Citrix Director:** de sessie blijft dan bestaan en de gebruiker komt bij het opnieuw inloggen weer in dezelfde bevroren sessie terecht.
- **Te snel opnieuw laten inloggen na een harde reset:** wacht 30 tot 60 seconden zodat het gebruikersprofiel (bijv. FSLogix VHDX) netjes kan ontkoppelen; anders ontstaat een tijdelijk profiel.

## Controle achteraf

Controleer met `quser /server:SRV-01.contoso.local` (of in Citrix Director) dat de oude sessie volledig weg is, laat de gebruiker opnieuw aanmelden en bevestig dat het bureaublad en de werkbalken weer normaal laden zonder tijdelijk profiel.
---
id: servicedesk-excel-traag-grote-bestanden-formules-diagnose
title: Traag Excel-bestand met grote tabellen en formules diagnosticeren
category: servicedesk
subcategory: Microsoft 365 en Office
description: Praktisch stappenplan om trage Excel-werkmappen met veel rijen, zware formules of invoegtoepassingen gericht te analyseren en te versnellen.
kind: troubleshooting
platform: Microsoft 365 / Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Excel, Microsoft 365, PowerShell, COM Add-ins]
tags: [excel, traag, performance, grote bestanden, formules, berekening, volatile functions, invoegtoepassingen, safe mode, geheugen, xlsb, servicedesk]
wp: [B1-K2-W2, B1-K1-W2]
related: [servicedesk-word-sjabloon-normal-dotm-herstellen, servicedesk-outlook-ost-bestand-corrupt-opnieuw-opbouwen, kennisartikel-schrijven-kb, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - Excel tips for optimizing performance obstructions | https://learn.microsoft.com/en-us/office/vba/excel/concepts/excel-performance/excel-tips-for-optimizing-performance-obstructions | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker klaagt dat Excel extreem traag opent, blijft hangen op *Berekenen (4 threads)* of vastloopt bij het filteren en opslaan van grote werkmappen.

## Oorzaken scheiden: applicatie versus bestand

Bepaal altijd eerst of **alle** Excel-bestanden traag zijn (probleem op de werkplek of met invoegtoepassingen) of slechts **één specifiek bestand** (opbouw van de werkmap of netwerklocatie).

| Oorzaakcategorie | Herkenning | Gerichte controle of maatregel |
| --- | --- | --- |
| Invoegtoepassingen (COM Add-ins) | Ook lege of kleine bestanden zijn traag | Start `excel /safe` en schakel add-ins een voor een uit |
| 32-bit geheugenlimiet | Melding *Onvoldoende geheugen* bij grote datasets | Controleer Office-architectuur; upgrade naar 64-bit indien ondersteund |
| Volatiele formules en hele kolommen | Elke klik triggert herberekening | Beperk `INDIRECT`, `OFFSET`, `VANDAAG` en verwijzingen als `A:A` |
| Opgeblazen werkblad (*used range*) | Bestandsgrootte is enorm voor weinig data | Druk `Ctrl + End`; verwijder ongebruikte rijen/kolommen met opmaak |
| Netwerk- of SharePoint-vertraging | Lokaal op `C:\` werkt het bestand wel snel | Test kopie lokaal; controleer externe koppelingen naar `\\SRV-01` |

> [!VERIFIEER] Overstappen van 32-bit naar 64-bit Microsoft 365 lost geheugengrenzen bij grote Excel-bestanden op, maar oudere bedrijfsspecifieke COM-invoegtoepassingen of VBA-macro's met 32-bit API-aanroepen werken mogelijk niet onder 64-bit. Stem een architectuurwijziging eerst af met applicatiebeheer.

### Stap 1: Veilige modus, Office-architectuur en bestandsgrootte meten

Test eerst of het probleem verdwijnt in de Veilige modus (zonder invoegtoepassingen) en verzamel objectieve gegevens over het bestand en de Excel-installatie.

```cmd safe
:: Excel starten in Veilige modus zonder invoegtoepassingen
excel /safe
```

```powershell safe
# Bestandsgrootte en opslaglocatie van het probleem-bestand controleren
Get-Item "C:\Temp\Jaaroverzicht_2026.xlsx" |
    Select-Object Name, @{Name="GrootteMB";Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime

# Controleren of Excel als 32-bit of 64-bit draait en geheugengebruik bekijken
Get-Process -Name EXCEL -ErrorAction SilentlyContinue |
    Select-Object Id, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}}, Path
```

Staat in `Path` de map `Program Files (x86)`, dan draait Excel in **32-bit** (maximaal ca. 2 tot 4 GB virtueel geheugen). Staat er `Program Files\Microsoft Office`, dan is het **64-bit**.

### Stap 2: Werkmap optimaliseren (op een kopie!)

Maak altijd eerst een kopie van het bestand voordat je aanpassingen test:

1. **Berekening tijdelijk op Handmatig zetten:** ga naar *Formules* -> *Berekeningsopties* -> *Handmatig* (`F9` voor herberekenen).
2. **Externe koppelingen controleren:** open *Gegevens* -> *Werkmapkoppelingen* en verbreek of herstel onbereikbare paden.
3. **Opgeblazen bereik opschonen:** druk per tabblad op `Ctrl + End`. Springt de cursor naar rij `1048576` terwijl data op rij `5000` stopt, verwijder dan de lege rijen eronder en sla opnieuw op.
4. **Opslaan als binair formaat (`.xlsb`):** bij bestanden boven 30 MB met veel data halveert `.xlsb` vaak de bestandsgrootte en opentijd.

## Voorbeeld

Een financieel medewerker meldt dat `Jaaroverzicht_2026.xlsx` vanaf `\\SRV-01.contoso.local\Finance` (`10.20.10.5`) 90 seconden nodig heeft om te openen en regelmatig crasht.

```text output
PS C:\Users\s.mulder> Get-Item "C:\Temp\Jaaroverzicht_2026.xlsx" | Select-Object Name, @{Name="GrootteMB";Expression={[math]::Round($_.Length / 1MB, 2)}}

Name                   GrootteMB
----                   ---------
Jaaroverzicht_2026.xlsx     84,62

PS C:\Users\s.mulder> Get-Process -Name EXCEL | Select-Object Id, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}}, Path

  Id RAM_MB Path
  -- ------ ----
7412 1842,5 C:\Program Files (x86)\Microsoft Office\root\Office16\EXCEL.EXE
```

De meting toont twee knelpunten tegelijk: Excel draait nog in 32-bit (`Program Files (x86)`) tegen zijn geheugenplafond (`1842,5 MB`), en de werkmap is opgeblazen tot `84,62 MB` door opmaak tot onderaan het werkblad.

## Veelvoorkomende fouten

- **Aanpassingen testen op het originele bestand op de gedeelde schijf:** werk altijd op een lokale kopie om dataverlies te voorkomen.
- **Berekening op *Handmatig* laten staan zonder de gebruiker te waarschuwen:** de gebruiker kan dan per ongeluk verouderde totalen aflezen of opsturen.
- **Alleen *Inhoud wissen* (`Delete`) gebruiken op overtollige rijen:** opmaak blijft dan achter; je moet de rijen echt verwijderen en het bestand opnieuw opslaan.
- **Vergeten naar COM-invoegtoepassingen te kijken:** een kapotte PDF- of ERP-invoegtoepassing vertraagt elke berekening.

## Controle achteraf

Open het opgeschoonde bestand (normale modus, niet `/safe`), druk op `Ctrl + Alt + F9` om alle formules volledig te herberekenen en controleer dat de uitkomsten identiek zijn aan de originele kopie terwijl de opentijd en het RAM-gebruik merkbaar lager liggen.
---
id: servicedesk-word-sjabloon-normal-dotm-herstellen
title: Microsoft Word herstellen door sjabloon Normal.dotm te vernieuwen
category: servicedesk
subcategory: Microsoft 365 en Office
description: Stapsgewijze handleiding om opstartfouten, afwijkende standaardopmaak en crashes in Word op te lossen door Normal.dotm veilig te hernoemen.
kind: procedure
platform: Microsoft 365 / Windows 10/11
difficulty: beginner
tech: [Microsoft Word, Microsoft 365, Windows Verkenner, PowerShell]
tags: [word, normal.dotm, sjabloon, template, opmaakfout, crasht, opstarten, macro, appdata, office herstellen, servicedesk, werkplek]
wp: [B1-K2-W2, B1-K1-W2]
related: [servicedesk-excel-traag-grote-bestanden-formules-diagnose, servicedesk-outlook-ost-bestand-corrupt-opnieuw-opbouwen, kennisartikel-schrijven-kb, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Support - Change the Normal template (Normal.dotm) | https://support.microsoft.com/en-us/office/change-the-normal-template-normal-dotm-06de294b-d216-47f6-ab77-ccb5166f98ea | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer Microsoft Word vreemde standaardopmaak toont in elk nieuw document, foutmeldingen geeft bij het opslaan van sjablonen of direct crasht na het opstarten. Het algemene basissjabloon `Normal.dotm` is dan vaak beschadigd.

## Wanneer is Normal.dotm de oorzaak?

Test eerst kort met de Veilige modus van Word (`winword /safe`) om te bepalen of het probleem in `Normal.dotm` of in een invoegtoepassing zit.

| Testresultaat | Betekenis | Vervolgstap |
| --- | --- | --- |
| Probleem weg in `winword /safe` | Oorzaak ligt in `Normal.dotm`, opstartmap of invoegtoepassing | Hernoem `Normal.dotm` eerst; werkt dat niet, test COM add-ins |
| Elk nieuw leeg document bevat al tekst of vreemde marges | Gebruiker heeft per ongeluk wijzigingen opgeslagen in `Normal.dotm` | Hernoem `Normal.dotm` zodat Word een schone versie aanmaakt |
| Melding dat `Normal.dotm` is vergrendeld door een andere gebruiker | Achtergrondproces van Word of Outlook houdt het bestand open | Sluit Word én Outlook volledig af voordat je hernoemt |
| Probleem blijft ook in Veilige modus bestaan | Waarschijnlijk beschadigde Office-installatie of printerdriver | Voer Office Online Repair uit of test standaardprinter |

> [!VERIFIEER] In beheerde bedrijfsomgevingen kan via Group Policy of Intune een afwijkende sjabloonmap (*UserTemplates* of *WorkgroupTemplates* op een netwerkshare of OneDrive) zijn ingesteld. Controleer in Word onder *Bestand* -> *Opties* -> *Geavanceerd* -> *Bestandslocaties* waar `Gebruikerssjablonen` echt staat.

### Stap 1: Word en Outlook volledig sluiten

Sluit Word én Outlook af (Outlook gebruikt onderdelen van de Word-editor) en controleer of er geen achtergrondproces `WINWORD` meer actief is.

```powershell safe
# Controleren of Word nog op de achtergrond draait
Get-Process -Name WINWORD, OUTLOOK -ErrorAction SilentlyContinue |
    Select-Object Name, Id
```

### Stap 2: Normal.dotm veilig hernoemen (nooit direct verwijderen)

Hernoem het bestaande sjabloon in plaats van het direct te verwijderen. Zo blijven eventuele persoonlijke macro's, AutoTekst-fragmenten of sneltoetsen bewaard als de gebruiker die later wil terugzetten.

```powershell safe
# Huidige bestanden in de standaard sjablonenmap bekijken
$templateDir = Join-Path $env:APPDATA "Microsoft\Templates"
Get-ChildItem -Path $templateDir -Filter "Normal*" -Force |
    Select-Object Name, Length, LastWriteTime
```

```powershell change
# Bestaande Normal.dotm hernoemen naar een back-up met datumstempel
$templateDir = Join-Path $env:APPDATA "Microsoft\Templates"
$normalFile = Join-Path $templateDir "Normal.dotm"
$backupName = "Normal.dotm.bak_$(Get-Date -Format 'yyyyMMdd')"

if (Test-Path $normalFile) {
    Rename-Item -Path $normalFile -NewName $backupName
}
```

### Stap 3: Word opnieuw starten en schone Normal.dotm laten aanmaken

Start Microsoft Word normaal op, maak een nieuw leeg document, typ een testwoord en sluit Word weer af. Pas bij het afsluiten of bij een standaardwijziging schrijft Word automatisch een nieuwe, schone `Normal.dotm` weg naar `%APPDATA%\Microsoft\Templates`.

## Voorbeeld

Op werkstation `WS-04.contoso.local` (met netwerkshare op `SRV-01`, `10.20.10.5`) opent elk nieuw Word-document met rode tekst in 24pt. Na hernoemen wordt een schone `Normal.dotm` aangemaakt.

```text output
PS C:\Users\l.visser> Get-Process -Name WINWORD, OUTLOOK -ErrorAction SilentlyContinue

PS C:\Users\l.visser> $templateDir = Join-Path $env:APPDATA "Microsoft\Templates"
PS C:\Users\l.visser> Get-ChildItem -Path $templateDir -Filter "Normal*" -Force | Select-Object Name, Length, LastWriteTime

Name         Length LastWriteTime
----         ------ -------------
Normal.dotm   48120 2-12-2026 09:12:04

PS C:\Users\l.visser> Rename-Item -Path "$templateDir\Normal.dotm" -NewName "Normal.dotm.bak_20261202"
PS C:\Users\l.visser> Get-ChildItem -Path $templateDir -Filter "Normal*" -Force | Select-Object Name, Length

Name                     Length
----                     ------
Normal.dotm               20480
Normal.dotm.bak_20261202  48120
```

Na het opnieuw openen en sluiten van Word staat er een nieuwe `Normal.dotm` van `20480` bytes naast de back-up.

## Veelvoorkomende fouten

- **`Normal.dotm` verwijderen zonder back-up:** zelfgemaakte bouwstenen, macro's en aangepaste stijlen van de gebruiker zijn dan direct verloren.
- **Vergeten dat `WINWORD.EXE` nog op de achtergrond draait:** hernoemen faalt dan met een vergrendelingsfout of Word overschrijft het bestand weer.
- **Verborgen bestanden niet weergeven in Verkenner:** `AppData` is standaard verborgen; gebruik `%APPDATA%\Microsoft\Templates` in de adresbalk of PowerShell.
- **Alleen naar `Normal.dotm` kijken terwijl een sjabloon in `STARTUP` de crash veroorzaakt:** controleer bij aanhoudende problemen ook `%APPDATA%\Microsoft\Word\STARTUP`.

## Controle achteraf

Open Word op de normale manier, maak een nieuw leeg document en controleer of lettertype, marges en opmaak weer standaard zijn en of opslaan zonder foutmelding werkt. Verifieer daarna met PowerShell dat een nieuwe `Normal.dotm` aanwezig is:

```powershell safe
Get-Item (Join-Path $env:APPDATA "Microsoft\Templates\Normal.dotm") |
    Select-Object Name, Length, LastWriteTime
```
---
id: servicedesk-outlook-ost-bestand-corrupt-opnieuw-opbouwen
title: Corrupt Outlook OST-bestand veilig hernoemen en opnieuw opbouwen
category: servicedesk
subcategory: E-mail en Microsoft 365
description: Veilige werkwijze om een beschadigd klassiek Outlook OST-cachebestand te hernoemen en opnieuw te synchroniseren met Exchange of Microsoft 365.
kind: procedure
platform: Microsoft 365 / Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, OST-bestand, PowerShell]
tags: [outlook, ost, corrupt, e-mail, synchronisatie, cached exchange mode, profiel, mailprofiel, exchange, microsoft 365, servicedesk, werkplek]
wp: [B1-K2-W2, B1-K2-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-word-sjabloon-normal-dotm-herstellen, servicedesk-excel-traag-grote-bestanden-formules-diagnose, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Support - Repair Outlook Data Files (.pst and .ost) | https://support.microsoft.com/en-us/office/repair-outlook-data-files-pst-and-ost-25663bc3-11ec-4412-86c4-60458afc5253 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer **Klassieke Outlook** voor Windows fouten meldt in het gegevensbestand, vastloopt op het laadscherm, geen nieuwe e-mails meer synchroniseert of corrupte zoekresultaten toont terwijl de webmail (OWA) wel normaal werkt.

## OST versus PST en risicocontrole vooraf

Een `.ost`-bestand (*Offline Outlook Data File*) is een lokale kopie (cache) van de Exchange- of Microsoft 365-postbus. Omdat de server de bron is, kun je een corrupt `.ost`-bestand veilig opnieuw opbouwen, **mits** er geen lokale mappen of onverzonden items in staan.

| Bestandstype of situatie | Staat data op de server? | Veilige aanpak |
| --- | --- | --- |
| Exchange / Microsoft 365 (`.ost`) | Ja, volledig op de server | Eerst controleren in OWA; daarna `.ost` hernoemen naar `.ost.bak` |
| IMAP-account met mappen *(Alleen deze computer)* | Nee, agenda/contacten staan alleen lokaal | **Niet** zomaar hernoemen; eerst exporteren naar `.pst` |
| Archiefbestand (`.pst`) | Nee, staat alleen lokaal of op opslag | Nooit weggooien; repareer een kopie met `SCANPST.EXE` |
| `.ost` tegen de 50 GB limiet aan | Ja, maar lokale cache is vol | Gedeelde postbussen uit cache halen of synchronisatieschuif terugzetten (bijv. 1 jaar) |

> [!VERIFIEER] Deze procedure geldt voor **Klassieke Outlook voor Windows**. De **Nieuwe Outlook voor Windows** (*New Outlook*) werkt webgebaseerd en gebruikt geen klassieke `.ost`-bestanden in `%LOCALAPPDATA%\Microsoft\Outlook`. Controleer eerst welke Outlook-versie de gebruiker draait.

### Stap 1: Serverstatus controleren in webmail (OWA)

Laat de gebruiker eerst inloggen op de webmail (bijvoorbeeld Exchange Online via de browser) en controleer:

1. Zijn alle recente e-mails, agenda-afspraken en contactpersonen zichtbaar in de webmail?
2. Staan er nog berichten in **Postvak UIT** (*Outbox*) van de lokale Outlook? Sla concepten zo nodig eerst op.

### Stap 2: Outlook volledig afsluiten en OST-bestanden bekijken

Sluit Outlook af en controleer of het proces echt gestopt is. Bekijk daarna de grootte en locatie van de `.ost`-bestanden.

```powershell safe
# Controleren of Outlook nog actief is
Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue | Select-Object Name, Id

# Alle OST-bestanden en hun grootte in GB tonen
$ostDir = Join-Path $env:LOCALAPPDATA "Microsoft\Outlook"
Get-ChildItem -Path $ostDir -Filter "*.ost" |
    Select-Object Name, @{Name="GrootteGB";Expression={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime
```

### Stap 3: Corrupte OST hernoemen en opnieuw laten aanmaken

Hernoem het betreffende `.ost`-bestand naar `.ost.bak` (verwijder het pas nadat alles weer volledig gesynchroniseerd is en de gebruiker akkoord geeft).

```powershell change
# OST-bestand veilig hernoemen zodat Outlook een nieuw bestand opbouwt
$ostPath = Join-Path $env:LOCALAPPDATA "Microsoft\Outlook\j.jansen@contoso.local.ost"
Rename-Item -Path $ostPath -NewName "j.jansen@contoso.local.ost.bak"
```

Start Outlook daarna opnieuw op. Outlook meldt kort *Voorbereiden voor eerste gebruik* of begint direct onderin de statusbalk met *Deze map bijwerken* tot er **Alle mappen zijn bijgewerkt** staat.

## Voorbeeld

Gebruiker `j.jansen@contoso.local` (verbonden met Exchange-omgeving via `SRV-01.contoso.local`, `10.20.10.5`) krijgt bij het openen van Outlook de melding dat er fouten zijn gedetecteerd in het `.ost`-bestand.

```text output
PS C:\Users\j.jansen> Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue

PS C:\Users\j.jansen> $ostDir = Join-Path $env:LOCALAPPDATA "Microsoft\Outlook"
PS C:\Users\j.jansen> Get-ChildItem -Path $ostDir -Filter "*.ost" | Select-Object Name, @{Name="GrootteGB";Expression={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime

Name                       GrootteGB LastWriteTime
----                       --------- -------------
j.jansen@contoso.local.ost     48,91 2-12-2026 09:41:12

PS C:\Users\j.jansen> Rename-Item -Path "$ostDir\j.jansen@contoso.local.ost" -NewName "j.jansen@contoso.local.ost.bak"
PS C:\Users\j.jansen> Get-ChildItem -Path $ostDir -Filter "j.jansen*" | Select-Object Name, @{Name="GrootteGB";Expression={[math]::Round($_.Length / 1GB, 2)}}

Name                           GrootteGB
----                           ---------
j.jansen@contoso.local.ost          0,42
j.jansen@contoso.local.ost.bak     48,91
```

Het oude `.ost`-bestand zat bijna tegen de standaardlimiet van `50 GB` (`48,91 GB`). Na het hernoemen bouwt Outlook een schoon bestand op; daarnaast is de synchronisatieperiode ingesteld op 1 jaar om herhaling te voorkomen.

## Veelvoorkomende fouten

- **Het `.ost`-bestand hernoemen bij een IMAP-account zonder export:** lokale mappen met *(Alleen deze computer)* voor agenda en contactpersonen gaan dan verloren.
- **De back-up (`.ost.bak`) vergeten op te ruimen na succesvolle controle:** een oud bestand van 30 tot 50 GB blijft anders onnodig schijfruimte innemen.
- **Outlook herstarten op een trage mobiele hotspot tijdens het opnieuw opbouwen:** het opnieuw downloaden van een grote postbus kost gigabytes aan data en uren tijd.
- **Alleen het `.ost`-bestand vervangen terwijl het hele Outlook-profiel corrupt is:** als het probleem na heropbouw terugkomt, maak dan via *Configuratiescherm* -> *Mail (Microsoft Outlook)* een nieuw mailprofiel aan.

## Controle achteraf

Controleer rechtsonder in Outlook of de status **Verbonden met: Microsoft Exchange** en **Alle mappen zijn bijgewerkt** verschijnt, test het verzenden/ontvangen van een testmail en verwijder na bevestiging van de gebruiker het `.ost.bak`-bestand om schijfruimte vrij te maken:

```powershell safe
Get-ChildItem -Path (Join-Path $env:LOCALAPPDATA "Microsoft\Outlook") -Filter "*.ost*" |
    Select-Object Name, @{Name="GrootteGB";Expression={[math]::Round($_.Length / 1GB, 2)}}, LastWriteTime
```
