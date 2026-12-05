---
id: servicedesk-dockingstation-opladen-verbinding-diagnosepad
title: Dockingstation laadt niet op of verliest verbinding
category: servicedesk
subcategory: Werkplekhardware
description: Gestructureerd diagnosepad voor USB-C en Thunderbolt-dockingstations die niet opladen, wegvallen of randapparatuur niet herkennen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [USB-C, Thunderbolt, Power Delivery, Windows 11, DisplayLink]
tags: [dockingstation, usb-c, thunderbolt, opladen, power-delivery, randapparatuur, netwerk-valt-weg, usb-hub, driver, firmware, werkplek, servicedesk]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad, geen-internet-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn USB-C Troubleshooting | https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker meldt dat een laptop via een USB-C of Thunderbolt-dockingstation niet oplaadt, willekeurig het netwerk verliest of aangesloten beeldschermen en randapparatuur niet herkent.

## Diagnosepad van fysiek naar software

Werk altijd van laag 1 (stroom en kabels) naar boven (drivers en firmware) om onnodige herinstallaties te voorkomen.

| Symptoom | Waarschijnlijke oorzaak | Eerste controle | Oplossing |
| --- | --- | --- | --- |
| Laptop laadt niet of langzaam op | Te zwakke adapter of kabel zonder Power Delivery | Controleer wattage op voedingsblok (minimaal 90W-130W) | Gebruik originele dock-voeding en gecertificeerde USB-C PD-kabel |
| Alleen opladen, geen beeld of USB | Verkeerde USB-C poort op laptop (alleen data, geen Alt Mode) | Controleer poortsymbool (bliksem of DisplayPort-logo) | Sluit dock aan op Thunderbolt of DisplayPort Alt Mode-poort |
| Netwerk en USB vallen telkens weg | USB-selectieve onderbreking of verouderde dock-firmware | Controleer Apparaatbeheer en energiebeheer | Schakel USB-energiebesparing uit en update dock-firmware |
| Dock werkt na slaapstand niet meer | Vastgelopen USB-controller of restspanning in dock | Test met directe herstart en zonder dock | Voer power drain uit (30 seconden stroomloos) op dock en laptop |

Controleer eerst met PowerShell de accu-status, netwerkadapter en USB-apparaten met een foutmelding.

```powershell safe
Get-CimInstance Win32_Battery | Select-Object Name, BatteryStatus, EstimatedChargeRemaining
Get-PnpDevice | Where-Object { $_.Status -ne 'OK' -and $_.Class -in 'USB','Net','Display' } | Select-Object Class, Status, FriendlyName
Get-NetAdapter | Where-Object { $_.InterfaceDescription -match 'USB|Realtek|DisplayLink' } | Select-Object Name, Status, LinkSpeed
```

Wanneer een USB-netwerkadapter of dock-controller vastzit zonder fysiek defect, herstart je het apparaat vanuit PowerShell met beheerrechten en schakel je selectieve USB-onderbreking uit op netstroom.

```powershell change admin
$dev = Get-PnpDevice -FriendlyName "*Realtek USB GbE*" | Select-Object -First 1
if ($dev) { Disable-PnpDevice -InstanceId $dev.InstanceId -Confirm:$false; Start-Sleep -Seconds 3; Enable-PnpDevice -InstanceId $dev.InstanceId -Confirm:$false }
powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
powercfg /SETACTIVE SCHEME_CURRENT
```

> [!VERIFIEER] De exacte naam van de netwerkadapter, BIOS-opties voor Thunderbolt Security Level en de vereiste firmwaretool verschillen per fabrikant (zoals Dell Command Update, Lenovo Vantage of HP Image Assistant). Controleer altijd het exacte dock-model voordat je firmware flasht.

## Voorbeeld

Op werkstation `WKS-LAP-014` binnen `contoso.local` meldt een gebruiker dat de laptop leegloopt op het dock en dat de bekabelde verbinding wegvalt.

```text output
PS C:\> Get-CimInstance Win32_Battery | Select-Object Name, BatteryStatus, EstimatedChargeRemaining

Name        BatteryStatus EstimatedChargeRemaining
----        ------------- ------------------------
DELL 7FMXV              1                       34

PS C:\> Get-PnpDevice | Where-Object { $_.Status -ne 'OK' -and $_.Class -in 'USB','Net' } | Select-Object Class, Status, FriendlyName

Class Status FriendlyName
----- ------ ------------
Net   Error  Realtek USB GbE Family Controller

PS C:\> Get-NetAdapter | Where-Object { $_.InterfaceDescription -match 'Realtek' } | Select-Object Name, Status, LinkSpeed

Name       Status       LinkSpeed
----       ------       ---------
Ethernet 3 Disconnected 0 bps
```

`BatteryStatus : 1` betekent dat de accu ontlaadt ondanks de dock-aansluiting. Na controle blijkt een losse 45W-telefoonlader op het 130W-dock aangesloten te zijn. Na terugplaatsen van de originele 130W-adapter en een power drain van het dock komt `Ethernet 3` direct terug op `1 Gbps`.

## Veelvoorkomende fouten

- Een gewone USB-C oplaadkabel van een smartphone gebruiken; deze ondersteunt vaak alleen USB 2.0-data en geen video of hoog vermogen.
- Het dock aansluiten op een tweede USB-C poort aan de laptop die geen Thunderbolt of DisplayPort Alt Mode biedt.
- De dock-voeding omwisselen met een standaard 65W-laptopadapter, waardoor het dock zelf stroom tekortkomt voor schermen en netwerk.
- Alleen Windows herstarten zonder het dock 30 seconden volledig van netstroom en laptop los te koppelen.

## Controle achteraf

Verifieer dat de accu actief oplaadt (`BatteryStatus` is `2` of `6`), de bekabelde dock-NIC op volledige snelheid draait en er geen fouten meer in Apparaatbeheer staan.

```powershell safe
Get-CimInstance Win32_Battery | Select-Object BatteryStatus, EstimatedChargeRemaining
Get-NetAdapter | Where-Object Status -eq 'Up' | Select-Object Name, InterfaceDescription, LinkSpeed
Test-NetConnection -ComputerName dc01.contoso.local -Port 53 | Select-Object ComputerName, TcpTestSucceeded
```
---
id: servicedesk-dubbele-monitor-resolutie-volgorde-diagnosepad
title: Dubbele monitor verkeerde resolutie of schermvolgorde oplossen
category: servicedesk
subcategory: Werkplekhardware
description: Stapsgewijze probleemoplossing wanneer een tweede beeldscherm niet wordt herkend, onscherp blijft of verkeerd gepositioneerd staat.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, DisplayPort, HDMI, GPU-driver, Multi-monitor]
tags: [dubbele-monitor, tweede-scherm, resolutie, schermvolgorde, uitbreiden, dupliceren, displayport, hdmi, schaling, dpi, beeldscherm, multi-monitor]
wp: [B1-K1-W2, B1-K2-W2]
related: [servicedesk-dockingstation-opladen-verbinding-diagnosepad, servicedesk-webcam-zwart-beeld-vergadering-diagnosepad, kennisartikel-schrijven-kb, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Support External Monitor Troubleshooting | https://support.microsoft.com/en-us/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker met twee of meer beeldschermen meldt dat het tweede scherm zwart blijft, een te lage of onscherpe resolutie toont, of dat de muis aan de verkeerde kant naar het andere scherm beweegt.

## Diagnosepad en oorzaken

Controleer eerst fysieke ingang en projectiemodus voordat je drivers aanpast.

| Probleem | Waarschijnlijke oorzaak | Controle | Actie |
| --- | --- | --- | --- |
| Tweede scherm blijft zwart | Verkeerde inputbron op monitor of projectiemodus staat op Alleen pc-scherm | Druk op monitor-OSD voor bronkeuze en test `Win + P` | Zet monitor op juiste DP/HDMI-ingang en kies Uitbreiden |
| Muis gaat aan verkeerde kant over | Virtuele schermvolgorde wijkt af van fysieke opstelling | Open Beeldscherminstellingen en klik op Identificeren | Sleep scherm 1 en 2 naar de fysieke positie en klik op Toepassen |
| Lage resolutie (bijv. 1024x768) | Basis-beeldschermdriver of defecte/passieve verloopkabel | Controleer videokaartnaam in Apparaatbeheer of PowerShell | Installeer GPU-driver opnieuw of vervang HDMI-naar-DP adapter |
| Tekst op een scherm is wazig | Afwijkende DPI-schaling tussen laptopscherm en externe monitor | Vergelijk schaalpercentage (100%, 125%, 150%) per scherm | Stel aanbevolen resolutie en passende schaling per scherm in en meld opnieuw aan |

Lees met PowerShell de actieve videocontroller, huidige resolutie en gedetecteerde monitoren uit.

```powershell safe
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate, Status
Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID | ForEach-Object {
    [PSCustomObject]@{
        Manufacturer = ([System.Text.Encoding]::ASCII.GetString($_.ManufacturerName) -replace '\0','')
        Model        = ([System.Text.Encoding]::ASCII.GetString($_.UserFriendlyName) -replace '\0','')
        Active       = $_.Active
    }
}
```

Schakel snel naar uitgebreid bureaublad via `DisplaySwitch.exe` of herstart de grafische driver zonder de sessie af te sluiten met de sneltoets `Win + Ctrl + Shift + B`.

```cmd change
DisplaySwitch.exe /extend
```

> [!VERIFIEER] Bij daisy-chaining via DisplayPort MST (Multi-Stream Transport) moet MST op de eerste monitor in het OSD-menu zijn ingeschakeld. De maximaal haalbare resolutie en verversingssnelheid hangen af van de DisplayPort-versie van zowel laptop, dock als kabel.

## Voorbeeld

Op werkstation `WKS-DEV-021` op `contoso.local` wordt een 27-inch QHD-monitor via een oude VGA-adapter slechts op `1024 x 768` weergegeven en staat de externe monitor links terwijl hij rechts op het bureau staat.

```text output
PS C:\> Get-CimInstance Win32_VideoController | Select-Object Name, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate

Name                        CurrentHorizontalResolution CurrentVerticalResolution CurrentRefreshRate
----                        --------------------------- ------------------------- ------------------
Intel(R) Iris(R) Xe Graphics                        1024                       768                 60

PS C:\> # Na vervangen van de adapter door een directe DisplayPort 1.4-kabel en herpositionering:
PS C:\> Get-CimInstance Win32_VideoController | Select-Object Name, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate

Name                        CurrentHorizontalResolution CurrentVerticalResolution CurrentRefreshRate
----                        --------------------------- ------------------------- ------------------
Intel(R) Iris(R) Xe Graphics                        2560                      1440                 60
```

Na het vervangen van de adapter door een directe DisplayPort-kabel en het verslepen van scherm `2` naar de rechterkant in Beeldscherminstellingen is de native resolutie direct beschikbaar.

## Veelvoorkomende fouten

- Een passieve HDMI-naar-DisplayPort kabel in de verkeerde signaalrichting gebruiken (de meeste goedkope kabels werken alleen van DisplayPort-bron naar HDMI-monitor).
- Schermen op Dupliceren laten staan, waardoor beide schermen worden begrensd op de laagste gezamenlijke resolutie.
- Vergeten op Toepassen te klikken na het verslepen van de schermnummers in Windows Beeldscherminstellingen.
- De gebruiker niet laten uitloggen en opnieuw inloggen na het wijzigen van de DPI-schaling, waardoor oudere applicaties onscherp blijven.

## Controle achteraf

Laat de gebruiker de muis vloeiend tussen beide schermen bewegen, open een browser en een Office-venster op elk scherm en verifieer de native resolutie en verversingssnelheid.

```powershell safe
Get-CimInstance Win32_VideoController | Select-Object Name, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate, Status
```
---
id: servicedesk-webcam-zwart-beeld-vergadering-diagnosepad
title: Webcam geeft zwart beeld tijdens online vergadering
category: servicedesk
subcategory: Randapparatuur en vergaderen
description: Diagnosepad voor een webcam die zwart beeld toont of niet beschikbaar is in Microsoft Teams, Zoom of een browser.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Microsoft Teams, UVC-camera, Privacy-instellingen, Apparaatbeheer]
tags: [webcam, camera, zwart-beeld, teams, zoom, privacy, privacyschuifje, vergadering, video, apparaatbeheer, frameserver, servicedesk]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-bluetooth-headset-handsfree-geluidskwaliteit, servicedesk-dockingstation-opladen-verbinding-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Support Camera Troubleshooting | https://support.microsoft.com/en-us/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer de interne of externe webcam tijdens een vergadering in Microsoft Teams, Zoom of een browser een zwart vak toont, een melding geeft dat de camera in gebruik is, of helemaal niet in de lijst verschijnt.

## Diagnosepad van fysiek naar software

Test de camera altijd eerst in de ingebouwde Windows Camera-app om te bepalen of het probleem in de hardware/Windows zit of specifiek in de vergaderapplicatie.

| Laag | Symptoom | Controle | Oplossing |
| --- | --- | --- | --- |
| Fysiek | Volledig zwart beeld, led brandt wel | Controleer privacyschuifje op lens of camera-sneltoets (bijv. `Fn + F8`) | Schuif lenskapje open of schakel camera-functietoets in |
| Windows-privacy | Camera werkt nergens, geen led | Controleer Privacy en beveiliging, Camera in Windows-instellingen | Sta cameratoegang toe voor apparaat en bureaublad-apps |
| Exclusieve lock | Camera werkt in een app niet, melding bezet | Controleer of browser-tab, Zoom of Teams-web nog openstaat | Sluit concurrerende video-apps volledig via Taakbeheer |
| Service of driver | Zwart beeld in Windows Camera-app en Teams | Controleer Apparaatbeheer en `FrameServer`-service | Herstart `FrameServer`, schakel camera uit/in of update driver |

Controleer met PowerShell de status van de camera in Apparaatbeheer, de Windows Camera Frame Server-service en de privacy-instelling in het register.

```powershell safe
Get-PnpDevice -Class Camera,Image | Select-Object Class, Status, FriendlyName
Get-Service -Name FrameServer | Select-Object Name, Status, StartType
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\webcam" -Name Value -ErrorAction SilentlyContinue | Select-Object Value
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\webcam" -Name Value -ErrorAction SilentlyContinue | Select-Object Value
```

Als de camera-service is vastgelopen of het USB-camera-apparaat niet meer reageert, herstart je de `FrameServer`-service en reset je het camera-apparaat met beheerrechten.

```powershell change admin
Restart-Service -Name FrameServer -Force
$cam = Get-PnpDevice -Class Camera | Where-Object Status -ne 'Unknown' | Select-Object -First 1
if ($cam) { Disable-PnpDevice -InstanceId $cam.InstanceId -Confirm:$false; Start-Sleep -Seconds 2; Enable-PnpDevice -InstanceId $cam.InstanceId -Confirm:$false }
```

> [!VERIFIEER] In beheerde bedrijfsomgevingen kan cameratoegang centraal zijn geblokkeerd via Groepsbeleid (GPO) of Microsoft Intune. Controleer bij `HKLM` waarde `Deny` altijd eerst het geldende beleid voordat je registerwaarden lokaal aanpast.

## Voorbeeld

Op laptop `WKS-HR-008` in domein `contoso.local` meldt een medewerker zwart beeld in Teams vlak voor een sollicitatiegesprek.

```text output
PS C:\> Get-PnpDevice -Class Camera | Select-Object Status, FriendlyName

Status FriendlyName
------ ------------
OK     Integrated Webcam

PS C:\> Get-Service -Name FrameServer | Select-Object Name, Status, StartType

Name        Status  StartType
----        ------  ---------
FrameServer Stopped Manual

PS C:\> Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\webcam" -Name Value | Select-Object Value

Value
-----
Deny
```

De hardware is `OK`, maar de gebruiker had per ongeluk cameratoegang voor apps geweigerd onder `HKCU`. Na het opnieuw inschakelen van cameratoegang in Windows-instellingen en het kiezen van `Integrated Webcam` in Teams werkt het videobeeld direct.

## Veelvoorkomende fouten

- Het fysieke privacyschuifje boven de laptopcamera over het hoofd zien, terwijl het groene controlelampje wel brandt.
- Een vergeten browser-tabblad (zoals Teams Web of Google Meet) open laten staan dat de webcam exclusief bezet houdt.
- Een externe USB-webcam aansluiten via een onversterkte USB-hub op een monitor, waardoor de USB-bandbreedte tekortschiet.
- In Teams de verkeerde camera selecteren (bijvoorbeeld een virtuele camera van OBS of een ingebouwde camera met gesloten laptopklep).

## Controle achteraf

Start de ingebouwde Windows Camera-app voor een lokale live-preview en controleer daarna in Microsoft Teams onder Instellingen, Apparaten of de juiste camera scherp beeld toont.

```powershell safe
Get-PnpDevice -Class Camera | Select-Object Status, FriendlyName
Get-Service -Name FrameServer | Select-Object Name, Status
```
---
id: servicedesk-bluetooth-headset-handsfree-geluidskwaliteit
title: Bluetooth-headset klinkt blikkerig door Hands-Free profiel
category: servicedesk
subcategory: Randapparatuur en vergaderen
description: Oorzaak en oplossing voor slechte of wegvallende audiokwaliteit bij Bluetooth-headsets door omschakeling tussen A2DP en HFP.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Bluetooth, A2DP, HFP, Windows 11, Microsoft Teams]
tags: [bluetooth, headset, hands-free, hfp, a2dp, blikkerig-geluid, audio, microfoon, teams, geluidsinstellingen, koptelefoon, audio-profiel]
wp: [B1-K2-W2, B1-K1-W2]
related: [servicedesk-webcam-zwart-beeld-vergadering-diagnosepad, servicedesk-dockingstation-opladen-verbinding-diagnosepad, kennisartikel-schrijven-kb, oplossing-documenteren-escaleren]
status: general
errorcodes: []
source: Microsoft Learn Bluetooth Audio Profiles | https://learn.microsoft.com/en-us/windows-hardware/drivers/bluetooth/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een gebruiker meldt dat het geluid via een Bluetooth-headset plotseling dof, mono of blikkerig klinkt zodra Microsoft Teams, Zoom of een microfoon-app wordt geopend, of wanneer audio helemaal wegvalt.

## Waarom Bluetooth-audio blikkerig wordt

Klassieke Bluetooth kan niet tegelijk hoge stereokwaliteit en microfooninvoer over dezelfde verbinding versturen. Zodra een applicatie de microfoon van de headset aanspreekt, schakelt Windows automatisch over van het `A2DP`-profiel naar het `HFP`-profiel.

| Profiel of techniek | Geluidskwaliteit | Microfoon actief | Typisch gebruik en symptoom |
| --- | --- | --- | --- |
| A2DP (Stereo) | Hoog (stereo, 44.1-48 kHz) | Nee | Muziek en video; geluid valt weg als een app HFP activeert |
| HFP (Hands-Free AG Audio) | Laag (mono, 8-16 kHz spraak) | Ja | Spraakoproepen; klinkt blikkerig bij muziek of gedeelde video |
| Gecertificeerde USB-dongle (DECT of eigen RF) | Hoog (breedband spraak en audio) | Ja | Zakelijke vergaderingen zonder Bluetooth-profielwissel |

Controleer met PowerShell welke Bluetooth-eindpunten actief zijn en of de benodigde Bluetooth- en audioservices draaien.

```powershell safe
Get-PnpDevice -Class Bluetooth,AudioEndpoint | Where-Object { $_.FriendlyName -match 'Hands-Free|Stereo|Headset|Headphones|Jabra|Sony|Poly' } | Select-Object Class, Status, FriendlyName
Get-Service -Name Audiosrv, bthserv, BTAGService | Select-Object Name, Status, StartType
```

Open het klassieke geluidsvenster om het standaard communicatieapparaat en het standaard afspeelapparaat te scheiden, of herstart vastgelopen audio- en Bluetooth-services met beheerrechten.

```cmd safe
mmsys.cpl
```

```powershell change admin
Restart-Service -Name BTAGService, Audiosrv -Force
```

Volg daarna deze gerichte aanpak afhankelijk van het gebruik:
1. Voor luisteren zonder headset-microfoon: stel in Windows of Teams de laptopmicrofoon of USB-microfoon in als invoerapparaat en kies het `Stereo`-eindpunt als uitvoer.
2. Voor stabiele vergaderingen zonder wegvallende audio: kies in Microsoft Teams voor zowel luidspreker als microfoon consequent hetzelfde apparaat (of gebruik de meegeleverde USB-dongle van de headset).
3. Schakel in Apparaten en printers bij de eigenschappen van de headset alleen `Handsfree-telefonie` uit als de gebruiker de headset-microfoon nooit gebruikt.

> [!VERIFIEER] Windows 11 combineert Stereo en Hands-Free in de moderne instellingen vaak tot een enkel audio-apparaat en schakelt op de achtergrond om. Nieuwere laptops en headsets met Bluetooth LE Audio (LC3) hebben minder kwaliteitsverlies, mits zowel driver als firmware dit ondersteunen.

## Voorbeeld

Op werkstation `WKS-SLS-019` binnen `contoso.local` klinkt een presentatievideo tijdens een Teams-gesprek extreem dof zodra de gebruiker de microfoon activeert.

```text output
PS C:\> Get-PnpDevice -Class AudioEndpoint | Where-Object Status -eq 'OK' | Select-Object Status, FriendlyName

Status FriendlyName
------ ------------
OK     Headphones (WH-1000XM4 Stereo)
OK     Headset (WH-1000XM4 Hands-Free AG Audio)
OK     Microphone Array (Intel Smart Sound Technology)

PS C:\> Get-Service -Name Audiosrv, bthserv, BTAGService | Select-Object Name, Status

Name        Status
----        ------
Audiosrv    Running
bthserv     Running
BTAGService Running
```

Zodra de gebruiker in Teams de microfoon omzet naar `Microphone Array (Intel Smart Sound Technology)` en de uitvoer op `Headphones (WH-1000XM4 Stereo)` laat staan, blijft het geluid in volledige stereokwaliteit. Voor veelbellende medewerkers wordt een headset met eigen USB-dongle geadviseerd.

## Veelvoorkomende fouten

- Denken dat de headset defect is terwijl de overgang naar mono 16 kHz standaardgedrag van het Bluetooth HFP-profiel is.
- In Teams de luidspreker op `Stereo` laten staan terwijl de microfoon op `Hands-Free` staat, waardoor er helemaal geen geluid hoorbaar is tijdens een oproep.
- Een consumenten-Bluetooth-koptelefoon inzetten voor intensief zakelijk bellen zonder USB-dongle.
- De Bluetooth-headset gekoppeld houden aan zowel de smartphone als de laptop (multipoint), waardoor inkomende meldingen de audio op de laptop onderbreken.

## Controle achteraf

Voer een testoproep uit in Microsoft Teams, controleer of spraak helder doorkomt en verifieer in PowerShell dat alle services en het gekozen eindpunt status `OK` en `Running` tonen.

```powershell safe
Get-Service -Name Audiosrv, bthserv, BTAGService | Select-Object Name, Status
Get-PnpDevice -Class AudioEndpoint | Where-Object Status -eq 'OK' | Select-Object FriendlyName, Status
```
---
id: servicedesk-netwerkprinter-wachtrij-vastgelopen-oplossen
title: Vastgelopen wachtrij van een netwerkprinter oplossen
category: servicedesk
subcategory: Printbeheer
description: Stappenplan om een geblokkeerde printwachtrij en Print Spooler op een werkstation of printserver veilig te legen en te herstellen.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: beginner
tech: [Print Spooler, TCP/IP-poort, PowerShell, Windows Server, SMB-printing]
tags: [netwerkprinter, printwachtrij, spooler, vastgelopen, afdruktaak, printer-offline, printserver, tcp-ip, poort, spool, servicedesk, storing]
wp: [B1-K2-W1, B1-K2-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Print Spooler Troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-server/printing/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer afdruktaken blijven hangen op status `Bezig met afdrukken`, `Fout` of `Verwijderen`, of wanneer een netwerkprinter in Windows als `Offline` wordt weergegeven terwijl het apparaat fysiek bereikbaar is.

## Oorzaak bepalen voor je ingrijpt

Stel eerst vast of de gebruiker rechtstreeks via een lokale TCP/IP-poort print of via een gedeelde wachtrij op een centrale printserver zoals `SRV-PRINT-01`.

| Situatie | Waarschijnlijke oorzaak | Controle | Actie |
| --- | --- | --- | --- |
| Enkele gebruiker kan niet printen | Corrupte lokale taak of vastgelopen lokale Print Spooler | Controleer wachtrij en `Spooler`-service op het werkstation | Verwijder vastgelopen taak of leeg lokale spoolmap |
| Alle gebruikers kunnen niet op een printer printen | Printerstoring (papier/toner), netwerkstoring of vastgelopen wachtrij op printserver | Ping en test TCP-poort `9100` naar printer-IP | Los hardwaremelding op of verwijder geblokkeerde taak op printserver |
| Printer staat op Offline maar ping werkt | SNMP-statuscontrole faalt of WSD-poort verliest verbinding | Controleer poorttype via `Get-PrinterPort` | Schakel SNMP-status uit in poortconfiguratie of gebruik standaard TCP/IP-poort |
| Printer niet bereikbaar op oud IP | DHCP-lease verlopen zonder reservering | Vergelijk IP op printerdisplay met geconfigureerde poort | Configureer DHCP-reservering of vast IP en pas printerpoort aan |

Inspecteer eerst de printer, wachtrij, poortconfiguratie en netwerkbereikbaarheid zonder iets te wijzigen.

```powershell safe
Get-Printer | Select-Object Name, PrinterStatus, PortName, Shared
Get-PrintJob -PrinterName "PRN-FIN-02" | Select-Object ID, DocumentName, UserName, JobStatus, SubmittedTime
Get-PrinterPort | Where-Object Name -match '10\.|IP_|WSD' | Select-Object Name, PrinterHostAddress, PortNumber
Test-NetConnection -ComputerName 10.20.10.5 -Port 9100 | Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

Probeer eerst alleen de geblokkeerde taak te verwijderen met `Remove-PrintJob`. Als de taak blijft hangen op `Verwijderen`, stop je de `Spooler`-service, verwijder je de tijdelijke `.SPL`- en `.SHD`-bestanden en start je de service opnieuw.

```powershell change admin
Stop-Service -Name Spooler -Force
Remove-Item -Path "C:\Windows\System32\spool\PRINTERS\*" -Force -ErrorAction SilentlyContinue
Start-Service -Name Spooler
```

> [!VERIFIEER] Voer het volledig legen van `C:\Windows\System32\spool\PRINTERS\*` op een centrale printserver zoals `SRV-PRINT-01` alleen uit na overleg of buiten piekuren, omdat dit lopende afdruktaken van alle wachtrijen op die server wist. Gebruik op een printserver bij voorkeur eerst `Remove-PrintJob` op de specifieke wachtrij.

## Voorbeeld

Op werkstation `WKS-FIN-007` binnen `contoso.local` blijft een grote PDF hangen op netwerkprinter `PRN-FIN-02` (`10.20.10.5`), waardoor nieuwe facturen niet meer uit de printer komen.

```text output
PS C:\> Get-PrintJob -PrinterName "PRN-FIN-02" | Select-Object ID, DocumentName, UserName, JobStatus

ID DocumentName         UserName      JobStatus
-- ------------         --------      ---------
14 Jaaroverzicht.pdf    contoso\jdek  Deleting, Error
15 Factuur_2026_091.pdf contoso\mvos  Spooling

PS C:\> Test-NetConnection -ComputerName 10.20.10.5 -Port 9100 | Select-Object ComputerName, RemotePort, TcpTestSucceeded

ComputerName RemotePort TcpTestSucceeded
------------ ---------- ----------------
10.20.10.5         9100             True
```

Omdat TCP-poort `9100` bereikbaar is en taak `14` blijft hangen op `Deleting, Error`, wordt de Print Spooler gestopt, de spoolmap geleegd en de service opnieuw gestart. Daarna drukt gebruiker `contoso\mvos` de factuur zonder problemen af.

## Veelvoorkomende fouten

- De Print Spooler op een gedeelde printserver direct herstarten voor een lokaal probleem op een enkel werkstation.
- Een netwerkprinter installeren op een automatische WSD-poort in plaats van een vaste TCP/IP-poort, waardoor de printer na herstart regelmatig op Offline springt.
- Vergeten om op de printer zelf te controleren of een open lade, papierstoring of lege toner de hele wachtrij blokkeert.
- Alleen op Annuleren klikken in de wachtrij-UI zonder de `Spooler`-service te herstarten wanneer een `.SPL`-bestand vergrendeld blijft.

## Controle achteraf

Controleer dat de `Spooler`-service actief is, dat er geen foutieve taken meer in de wachtrij staan en laat een testpagina afdrukken.

```powershell safe
Get-Service -Name Spooler | Select-Object Name, Status
Get-Printer -Name "PRN-FIN-02" | Select-Object Name, PrinterStatus, JobCount
Get-PrintJob -PrinterName "PRN-FIN-02"
```
