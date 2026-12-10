---
id: windows-printer-tcpip-poort-wds-vs-standaardpoort
title: Printerpoort instellen WSD-poort versus Standaard TCP/IP-poort
category: windows
subcategory: Afdrukbeheer
description: Vergelijk WSD-printerpoorten met standaard TCP/IP-poorten en zet een onstabiele netwerkprinter over op een vast IP-adres in Windows.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, TCP/IP, WSD, PowerShell, Print Management]
tags: [printer, tcp-ip, wsd, printerpoort, poort 9100, raw, lpr, netwerkprinter, offline, printbeheer, spooler, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-printspooler-cache-handmatig-legen-procedure, ipconfig-ip-configuratie, services-processen-beheren, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn - PrintManagement PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/printmanagement/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een netwerkprinter in Windows regelmatig op **Offline** springt, traag reageert of via een automatische WSD-poort is toegevoegd. In bedrijfsnetwerken biedt een **Standaard TCP/IP-poort** met een vast IP-adres (of DHCP-reservering) een veel betrouwbaardere verbinding dan **WSD (Web Services for Devices)**.

## WSD-poort versus Standaard TCP/IP-poort

Windows kiest bij automatische netwerkdetectie vaak standaard voor WSD. Dat werkt thuis prima, maar zorgt op kantoornetwerken met VLAN's, firewalls of meerdere subnetten regelmatig voor verbroken verbindingen.

| Kenmerk | WSD-poort | Standaard TCP/IP-poort |
| --- | --- | --- |
| Adressering | Dynamische apparaat-GUID via multicast-detectie | Vast IP-adres of DNS-hostnaam |
| Standaardprotocol | HTTP/SOAP (WSD-Print) | RAW (TCP-poort `9100`) of LPR (TCP-poort `515`) |
| Werking over VLAN's | Beperkt door multicast-grenzen | Volledig routeerbaar over subnetten |
| Stabiliteit bij IP-wissel | Probeert zelf bij te werken, maar raakt vaak corrupt | Stabiel zolang een vast IP of DHCP-reservering geldt |
| Beheer op printserver | Afgeraden in enterprise-omgevingen | Standaard aanbevolen voor printservers en clients |

> [!VERIFIEER] Op moderne Windows 11- en Windows Server-versies ondersteunen veel printers ook IPP/Mopria naast RAW `9100`. Controleer in de webinterface van de printer of RAW-poort `9100` en eventueel SNMP-status (community `public`) zijn ingeschakeld.

## Overzetten van WSD naar Standaard TCP/IP via PowerShell

Controleer eerst welke printers en poorten aanwezig zijn op de client of printserver.

```powershell safe
Get-Printer | Select-Object Name, PortName, DriverName, PrinterStatus
Get-PrinterPort | Select-Object Name, PrinterHostAddress, PortMonitor, PortNumber
```

Maak daarna een nieuwe standaard TCP/IP-poort aan (bij voorkeur met een vast IP-adres of FQDN) en koppel de bestaande printerwachtrij aan die poort.

```powershell change admin
# 1. Maak een Standaard TCP/IP-poort aan op RAW-poort 9100
Add-PrinterPort -Name "IP_10.20.10.50" -PrinterHostAddress "10.20.10.50" -PortNumber 9100

# 2. Koppel de printer aan de nieuwe TCP/IP-poort
Set-Printer -Name "PRT-BALIE-01" -PortName "IP_10.20.10.50"

# 3. Verwijder optioneel de oude WSD-poort zodra geen printer deze meer gebruikt
Remove-PrinterPort -Name "WSD-8a14c2e1-4b9f-4e11-9c2a-77a9f1023b44"
```

Wil je de wijziging via de grafische interface uitvoeren, open dan `printmanagement.msc` of **Apparaten en printers**, ga naar **Printereigenschappen** -> tabblad **Poorten** -> **Poort toevoegen** -> **Standard TCP/IP Port** en vink daarna de nieuwe poort aan. Schakel op het tabblad **Poorten** eventueel **SNMP-status ingeschakeld** uit als de printer onterecht als offline wordt gemeld terwijl pingen wel werkt.

## Voorbeeld

Op printserver `SRV-01.contoso.local` staat de afdelingsprinter `PRT-BALIE-01` ingesteld op een WSD-poort en valt elke ochtend uit. De beheerder zet de printer over naar het gereserveerde IP-adres `10.20.10.50`.

```text output
PS C:\Windows\system32> Get-Printer -Name "PRT-BALIE-01" | Select-Object Name, PortName, PrinterStatus

Name         PortName                                 PrinterStatus
----         --------                                 -------------
PRT-BALIE-01 WSD-8a14c2e1-4b9f-4e11-9c2a-77a9f1023b44 Offline

PS C:\Windows\system32> Add-PrinterPort -Name "IP_10.20.10.50" -PrinterHostAddress "10.20.10.50" -PortNumber 9100
PS C:\Windows\system32> Set-Printer -Name "PRT-BALIE-01" -PortName "IP_10.20.10.50"
PS C:\Windows\system32> Get-Printer -Name "PRT-BALIE-01" | Select-Object Name, PortName, PrinterStatus

Name         PortName      PrinterStatus
----         --------      -------------
PRT-BALIE-01 IP_10.20.10.50 Normal
```

## Veelvoorkomende fouten

- **Geen DHCP-reservering of vast IP ingesteld**: Als de printer na een herstart een nieuw DHCP-adres krijgt, verwijst de TCP/IP-poort naar een verkeerd apparaat en mislukken alle afdruktaken.
- **SNMP-status veroorzaakt onterechte offline-melding**: Wanneer SNMP op de printer of firewall geblokkeerd is, markeert Windows de TCP/IP-poort soms als `Offline` terwijl TCP-poort `9100` wel bereikbaar is.
- **Verkeerde driver bij herinstallatie**: Sommige WSD-installaties laden de generieke Microsoft IPP Class Driver; controleer bij ontbrekende opties (zoals dubbelzijdig of nieten) of de fabrikantdriver (PCL6/PS) is geselecteerd.
- **Oude WSD-poort verwijderen terwijl deze nog gekoppeld is**: Windows weigert `Remove-PrinterPort` zolang nog een tweede wachtrij of faxfunctie aan dezelfde WSD-poort hangt.

## Controle achteraf

Test de netwerkverbinding naar poort `9100`, controleer de gekoppelde poortnaam en druk een testpagina af.

```powershell safe
Test-NetConnection -ComputerName "10.20.10.50" -Port 9100
Get-Printer -Name "PRT-BALIE-01" | Format-List Name, PortName, DriverName, PrinterStatus
```

Als `TcpTestSucceeded` de waarde `True` geeft en `PrinterStatus` op `Normal` staat, is de migratie naar de standaard TCP/IP-poort geslaagd.
---
id: windows-printspooler-cache-handmatig-legen-procedure
title: Print Spooler-cache handmatig legen bij vastgelopen afdruktaken
category: windows
subcategory: Afdrukbeheer
description: Stop de Windows Print Spooler-service veilig, verwijder corrupte spoolbestanden uit de PRINTERS-map en herstart de afdrukwachtrij.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: beginner
tech: [Windows, Print Spooler, PowerShell, CMD]
tags: [print spooler, afdrukwachtrij, spooler cache, shd, spl, printer vastgelopen, spoolsv, printjob verwijderen, troubleshooting, windows]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [windows-printer-tcpip-poort-wds-vs-standaardpoort, services-processen-beheren, event-viewer-get-winevent-wevtutil, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn - Fix printer connection and printing problems in Windows | https://support.microsoft.com/en-us/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een afdruktaak blijft hangen op **Wordt verwijderd**, **Afdrukken** of **Fout**, en normaal annuleren via de wachtrij niet meer werkt. Door de service `Spooler` te stoppen en de bestanden in de spoolmap handmatig te verwijderen, maak je de wachtrij schoon zonder de pc of server te herstarten.

## Opbouw van de Print Spooler-cache

De Windows Print Spooler (`spoolsv.exe`) slaat elke wachtende afdruktaak tijdelijk op als twee bestanden in `C:\Windows\System32\spool\PRINTERS`.

| Onderdeel | Pad of naam | Functie |
| --- | --- | --- |
| Windows-service | `Spooler` (`Print Spooler`) | Beheert alle lokale en gedeelde afdrukwachtrijen |
| Proces | `spoolsv.exe` | Verwerkt spoolbestanden en stuurt data naar printerpoorten |
| Spoolmap | `C:\Windows\System32\spool\PRINTERS` | Tijdelijke opslag van actieve afdruktaken |
| `.SPL`-bestand | Bijv. `00014.SPL` | Bevat de daadwerkelijke afdrukdata (RAW of EMF) |
| `.SHD`-bestand | Bijv. `00014.SHD` | Shadow-bestand met metadata (gebruiker, printer, instellingen) |

> [!VERIFIEER] Op een printserver kan de spoolmap door de beheerder verplaatst zijn naar een andere schijf (bijv. `D:\Spool`). Controleer altijd eerst het registerpad `HKLM\SYSTEM\CurrentControlSet\Control\Print\Printers` (waarde `DefaultSpoolDirectory`) voordat je bestanden verwijdert.

## Spooler-cache legen met PowerShell

Voer onderstaande stappen uit in een **PowerShell-sessie als Administrator**. Op een gedeelde printserver annuleer je hiermee alle lopende opdrachten voor alle wachtrijen; kondig dit kort aan als er gebruikers actief zijn.

```powershell safe
# Controleer eerst het ingestelde spoolpad en de huidige afdruktaken
(Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Print\Printers").DefaultSpoolDirectory
Get-Printer | ForEach-Object { Get-PrintJob -PrinterName $_.Name -ErrorAction SilentlyContinue }
```

Stop vervolgens de `Spooler`-service, verwijder alleen de inhoud van de `PRINTERS`-map (niet de map zelf) en start de service opnieuw.

```powershell change admin
# 1. Stop de Print Spooler-service
Stop-Service -Name Spooler -Force

# 2. Verwijder alle tijdelijke spoolbestanden (.SPL en .SHD)
$spoolPath = "C:\Windows\System32\spool\PRINTERS"
Get-ChildItem -Path $spoolPath -Force | Remove-Item -Force

# 3. Start de Print Spooler-service opnieuw
Start-Service -Name Spooler
```

Gebruik je liever de opdrachtprompt (`cmd.exe` als Administrator), dan werken deze drie regels op dezelfde manier:

```cmd change admin
net stop spooler
del /Q /F /S "%systemroot%\System32\spool\PRINTERS\*.*"
net start spooler
```

## Voorbeeld

Op werkplek `PC-FIN-03.contoso.local` blijft een grote PDF-factuur hangen op de gedeelde printer `PRT-BALIE-01` en blokkeert alle volgende afdrukken.

```text output
PS C:\Windows\system32> Stop-Service -Name Spooler -Force
PS C:\Windows\system32> Get-ChildItem "C:\Windows\System32\spool\PRINTERS" | Select-Object Name, Length

Name      Length
----      ------
00027.SHD   2048
00027.SPL 8492104

PS C:\Windows\system32> Get-ChildItem "C:\Windows\System32\spool\PRINTERS" -Force | Remove-Item -Force
PS C:\Windows\system32> Start-Service -Name Spooler
PS C:\Windows\system32> Get-Service -Name Spooler

Status   Name               DisplayName
------   ----               -----------
Running  Spooler            Print Spooler
```

## Veelvoorkomende fouten

- **Bestanden proberen te verwijderen terwijl `Spooler` nog draait**: `spoolsv.exe` houdt een vergrendeling op de `.SPL`- en `.SHD`-bestanden, waardoor Windows een toegangsfout geeft.
- **De map `PRINTERS` zelf verwijderen in plaats van de inhoud**: Als de map ontbreekt of verkeerde NTFS-rechten krijgt, kunnen nieuwe afdruktaken niet meer worden aangemaakt.
- **Alleen op de client legen terwijl de printserver vastzit**: Bij een gedeelde netwerkprinter vanaf `SRV-01` moet de cache op de printserver worden geleegd als de fout daar in de wachtrij hangt.
- **Terugkerende crashes negeren**: Als de spooler direct weer vastloopt bij hetzelfde document, wijst dat vaak op een verouderde of corrupte printerdriver in plaats van een eenmalige fout.

## Controle achteraf

Controleer of de `Spooler`-service draait, of de `PRINTERS`-map leeg is en of er geen recente fouten meer verschijnen in het PrintService-logboek.

```powershell safe
Get-Service -Name Spooler
Get-ChildItem -Path "C:\Windows\System32\spool\PRINTERS" -Force
Get-WinEvent -LogName "Microsoft-Windows-PrintService/Admin" -MaxEvents 5 -ErrorAction SilentlyContinue | Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

Stuur daarna een eenvoudige testafdruk (bijvoorbeeld vanuit Kladblok) om te bevestigen dat de wachtrij weer direct verwerkt wordt.
---
id: windows-usb-energiebeheer-selectieve-onderbreking
title: USB-energiebeheer en selectieve onderbreking uitschakelen
category: windows
subcategory: Energiebeheer
description: Los wegvallende USB-apparaten en dockingstations op door USB selectieve onderbreking en USB-hub energiebesparing gericht uit te schakelen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, USB, PowerCfg, PowerShell, Apparaatbeheer]
tags: [usb, energiebeheer, selectieve onderbreking, selective suspend, powercfg, usb hub, dockingstation, muis valt uit, slaapstand, windows]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-bluetooth-stuurprogramma-herinstalleren-client, windows-laptop-batterij-kalibratie-slijtage-beoordelen, event-viewer-get-winevent-wevtutil, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn - Powercfg command-line options | https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/powercfg-command-line-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer USB-muizen, toetsenborden, barcode-scanners, headsets of USB-C-dockingstations na korte inactiviteit tijdelijk wegvallen of pas na opnieuw inpluggen weer werken. Windows schakelt via **USB selectieve onderbreking** en **USB Root Hub-energiebeheer** ongebruikte poorten uit om stroom te besparen, wat niet alle randapparatuur netjes ondersteunt.

## Instellingslagen voor USB-energiebeheer

USB-stroombesparing wordt op twee plaatsen in Windows aangestuurd. Voor een blijvende oplossing controleer je beide lagen.

| Laag | Locatie in Windows | Effect |
| --- | --- | --- |
| Energiebeheerschema | Configuratiescherm -> Energiebeheer -> Geavanceerd -> USB-instellingen | Schakelt **USB selectieve onderbreking** in of uit op accu (`DC`) en netstroom (`AC`) |
| USB-hubs en controllers | Apparaatbeheer -> Universal Serial Bus-controllers -> Energiebeheer | Bepaalt of Windows een specifieke USB Root Hub of Generic USB Hub mag uitschakelen |
| Groepsbeleid (GPO) | Computerconfiguratie -> Beheersjablonen -> Systeem -> Energiebeheer | Kan lokale energie-instellingen in een domein overschrijven |

> [!VERIFIEER] Op laptops met **Modern Standby (S0 Low Power Idle)** zijn sommige geavanceerde USB-opties verborgen in de grafische Energiebeheer-interface. Via `powercfg` kun je de huidige waarden en ondersteunde slaapstanden altijd betrouwbaar uitlezen.

## Selectieve onderbreking uitlezen en uitschakelen via PowerCfg

Controleer eerst het actieve energiebeheerschema en de huidige instelling voor USB selectieve onderbreking (`2a737441-1930-4402-8d77-b2bebba308a3` -> `48e6b7a6-50f5-4782-a5d4-53bb8f07e226`).

```cmd safe
powercfg /getactivescheme
powercfg /query SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226
```

Zet de waarde naar `0` (Uitgeschakeld) voor zowel netstroom (`/setacvalueindex`) als accu (`/setdcvalueindex`) en activeer de wijziging direct.

```cmd change admin
powercfg /setacvalueindex SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
powercfg /setdcvalueindex SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
powercfg /setactive SCHEME_CURRENT
```

Controleer daarnaast via PowerShell welke USB-hubs en controllers aanwezig zijn, zodat je in Apparaatbeheer (`devmgmt.msc`) bij de betreffende **USB Root Hub (USB 3.0)** het vinkje **De computer mag dit apparaat uitschakelen om energie te besparen** kunt uitzetten.

```powershell safe
Get-PnpDevice -Class USB | Select-Object Status, FriendlyName, InstanceId | Format-Table -AutoSize
```

## Voorbeeld

Op een baliewerkplek (`PC-BALIE-02.contoso.local`) valt een USB-barcodescanner elke tien minuten weg. De beheerder leest de USB-energieoptie uit en schakelt selectieve onderbreking op netstroom en accu uit.

```text output
C:\Windows\system32> powercfg /query SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226
Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced)
  Subgroup GUID: 2a737441-1930-4402-8d77-b2bebba308a3  (USB settings)
    Power Setting GUID: 48e6b7a6-50f5-4782-a5d4-53bb8f07e226  (USB selective suspend setting)
      Possible Setting Index: 000
      Possible Setting Friendly Name: Disabled
      Possible Setting Index: 001
      Possible Setting Friendly Name: Enabled
    Current AC Power Setting Index: 0x00000001
    Current DC Power Setting Index: 0x00000001

C:\Windows\system32> powercfg /setacvalueindex SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
C:\Windows\system32> powercfg /setactive SCHEME_CURRENT
```

## Veelvoorkomende fouten

- **Vergeten `/setactive SCHEME_CURRENT` uit te voeren**: Zonder deze stap wordt de aangepaste indexwaarde pas na een herstart of schemawissel actief.
- **Alleen netstroom (`AC`) aanpassen op een laptop**: Zodra de gebruiker de oplader loskoppelt, geldt de `DC`-instelling en valt het USB-apparaat alsnog weg.
- **Verkeerde hub aangepast bij een dockingstation**: Externe docks hebben vaak een eigen **Generic SuperSpeed USB Hub**; pas naast de interne Root Hub ook de hub van het dock aan.
- **GPO overschrijft lokale instellingen**: In een Active Directory-omgeving (`contoso.local`) kan een energie-GPO na `gpupdate` het schema terugzetten; controleer dit met `gpresult /r`.

## Controle achteraf

Vraag de USB-instelling opnieuw op met `powercfg /query` en controleer dat zowel `Current AC Power Setting Index` als `Current DC Power Setting Index` op `0x00000000` staat.

```cmd safe
powercfg /query SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226
```

Laat de werkplek vervolgens 15 minuten ongebruikt staan en test of het aangesloten USB-apparaat direct reageert zonder opnieuw in te pluggen.
---
id: windows-bluetooth-stuurprogramma-herinstalleren-client
title: Bluetooth-stuurprogramma schoon herinstalleren op een Windows-client
category: windows
subcategory: Hardware en randapparatuur
description: Verwijder defecte Bluetooth-drivers volledig via PnPUtil en PowerShell en installeer het juiste stuurprogramma opnieuw op Windows-werkplekken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Bluetooth, PnPUtil, PowerShell, Apparaatbeheer]
tags: [bluetooth, driver, stuurprogramma, pnputil, apparaatbeheer, code 43, audio, headset, muis, herinstalleren, windows client]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-usb-energiebeheer-selectieve-onderbreking, services-processen-beheren, event-viewer-get-winevent-wevtutil, wsrv-troubleshoot-sfc-dism-component-store]
status: practice
errorcodes: []
source: Microsoft Learn - PnPUtil command syntax | https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer de Bluetooth-schakelaar in Windows verdwenen is, een Bluetooth-adapter foutcode `43` of `10` toont in Apparaatbeheer, of audio- en invoerapparaten niet meer willen koppelen na een Windows-update. Een schone herinstallatie verwijdert het corrupte driverpakket uit de Driver Store voordat het nieuwe stuurprogramma wordt geladen.

## Diagnose-overzicht voor Bluetooth-storingen

Controleer voordat je herinstalleert of de oorzaak bij de service, het stuurprogramma of de fysieke adapter ligt.

| Controlepunt | Wat je ziet bij een storing | Gerichte actie |
| --- | --- | --- |
| Bluetooth-service (`bthserv`) | Status staat op `Stopped` of starttype op `Disabled` | Starttype op `Manual` zetten en service starten |
| Apparaatstatus (`Get-PnpDevice`) | Status `Error` of `Unknown`, vaak foutcode `43` | Driver verwijderen uit Driver Store en herinstalleren |
| Adapter ontbreekt volledig | Geen Bluetooth-categorie zichtbaar, ook niet bij verborgen apparaten | BIOS/UEFI-instelling, vliegtuigstand of hardware-reset (voeding volledig los) controleren |
| Alleen een headset werkt niet | Adapter is `OK`, maar profiel (A2DP/HFP) blijft hangen | Koppeling verwijderen in Instellingen en opnieuw pairen |

> [!VERIFIEER] Download voor zakelijke laptops (zoals Dell, HP of Lenovo) bij voorkeur het officiële Bluetooth-driverpakket van de laptopfabrikant of chipsetleverancier (Intel/Realtek/Qualcomm) voordat je de huidige driver verwijdert, zeker als de laptop geen bekabelde netwerkverbinding heeft.

## Bluetooth-driver inventariseren en schoon herinstalleren

Bekijk eerst de huidige Bluetooth-apparaten, hun `InstanceId` en de gekoppelde driverpakketten (`oemXX.inf`).

```powershell safe
# 1. Controleer de Bluetooth Support Service
Get-Service -Name bthserv | Select-Object Name, Status, StartType

# 2. Toon alle Bluetooth-apparaten inclusief foutstatus
Get-PnpDevice -Class Bluetooth | Select-Object Status, FriendlyName, InstanceId | Format-Table -AutoSize

# 3. Zoek de geinstalleerde Bluetooth-driverpakketten in de Driver Store
pnputil /enum-drivers /class Bluetooth
```

Verwijder het defecte apparaat en het bijbehorende `oemXX.inf`-pakket via `pnputil`, scan opnieuw op hardware of installeer direct het gedownloade `.inf`-pakket. Vervang `oem42.inf` en het pad door jouw gevonden waarden.

```cmd change admin
:: 1. Verwijder het defecte Bluetooth-driverpakket en ontkoppel het apparaat
pnputil /delete-driver oem42.inf /uninstall /force

:: 2. Optie A: Installeer een vooraf gedownloade fabrikantdriver
pnputil /add-driver "C:\Drivers\IntelBT\ibtusb.inf" /install

:: 3. Optie B: Laat Windows opnieuw scannen en de standaarddriver laden
pnputil /scan-devices
```

Herstart de laptop daarna volledig (kies **Opnieuw opstarten**, niet alleen **Afsluiten** met Snel opstarten) zodat de USB-Bluetooth-module opnieuw wordt geinitialiseerd.

## Voorbeeld

Op laptop `LT-BEHEER-04.contoso.local` meldt de gebruiker dat Bluetooth verdwenen is uit de snelle instellingen. De beheerder ziet foutstatus `Error` op de Intel Wireless Bluetooth-adapter en herinstalleert het driverpakket.

```text output
PS C:\Windows\system32> Get-PnpDevice -Class Bluetooth | Select-Object Status, FriendlyName

Status  FriendlyName
------  ------------
Error   Intel(R) Wireless Bluetooth(R)
Unknown Bluetooth Device (RFCOMM Protocol TDI)

PS C:\Windows\system32> pnputil /delete-driver oem42.inf /uninstall /force
Microsoft PnP Utility

Device uninstalled:       USB\VID_8087&PID_0033\5&1c4b2a9&0&10
Driver package deleted:   oem42.inf

PS C:\Windows\system32> pnputil /add-driver "C:\Drivers\IntelBT\ibtusb.inf" /install
Published Name:           oem45.inf
Driver package added successfully.
Device updated:           USB\VID_8087&PID_0033\5&1c4b2a9&0&10
```

## Veelvoorkomende fouten

- **Alleen apparaat verwijderen zonder het driverpakket te wissen**: Windows installeert na herstart direct hetzelfde corrupte `oemXX.inf`-bestand terug uit de Driver Store.
- **Snel opstarten gebruiken in plaats van een volledige herstart**: Bij een normale afsluiting blijft de kernelstatus opgeslagen, waardoor een vastgelopen USB-Bluetooth-controller niet echt wordt gereset.
- **Verkeerde driverarchitectuur of verkeerde chipset kiezen**: Een Intel-driver installeren op een Realtek-module doet niets; controleer altijd de Hardware-ID (`VID` en `PID`) in Apparaatbeheer.
- **Windows Update blokkeert niet tijdens testen**: Als een recente Windows Update de storing veroorzaakte, kan Windows de defecte versie opnieuw aanbieden tenzij je een nieuwere fabrikantdriver gebruikt.

## Controle achteraf

Controleer na het herstarten of de adapter op `OK` staat, de Bluetooth-service actief is en het juiste versienummer is geladen.

```powershell safe
Get-PnpDevice -Class Bluetooth | Select-Object Status, FriendlyName
Get-CimInstance Win32_PnPSignedDriver | Where-Object { $_.DeviceClass -eq "BLUETOOTH" } | Select-Object DeviceName, DriverVersion, DriverDate
```

Test tot slot het koppelen van een Bluetooth-muis of headset via **Instellingen** -> **Bluetooth en apparaten**.
---
id: windows-laptop-batterij-kalibratie-slijtage-beoordelen
title: Laptopbatterij beoordelen op slijtage en veilig kalibreren
category: windows
subcategory: Energiebeheer
description: Meet de batterijgezondheid van zakelijke laptops met PowerCfg, bereken het slijtagepercentage en voer een gecontroleerde kalibratie uit.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerCfg, Accu-onderhoud, PowerShell, Hardwarebeheer]
tags: [batterij, accu, laptop, batteryreport, powercfg, slijtage, wear level, kalibratie, design capacity, full charge capacity, werkplekbeheer]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [windows-usb-energiebeheer-selectieve-onderbreking, windows-bluetooth-stuurprogramma-herinstalleren-client, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil]
status: general
errorcodes: []
source: Microsoft Learn - Powercfg command-line options | https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/powercfg-command-line-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij klachten over een snel leeglopende laptopaccu, onverwacht uitvallen bij bijvoorbeeld 25% lading of bij het beoordelen van laptops voor vervanging binnen werkplekbeheer. Met het ingebouwde Windows-batterijrapport onderscheid je echte fysieke accuslijtage van een onnauwkeurige batterijmeter die gekalibreerd moet worden.

## Slijtage beoordelen op basis van capaciteit

De gezondheid van een lithium-ionaccu beoordeel je door de **Full Charge Capacity** (huidige maximale lading) te vergelijken met de **Design Capacity** (oorspronkelijke fabriekscapaciteit). De formule voor de resterende gezondheid is `Full Charge Capacity / Design Capacity * 100%`.

| Resterende capaciteit | Slijtagepercentage | Beoordeling en advies |
| --- | --- | --- |
| 80% tot 100% | 0% tot 20% | Goede conditie; normaal gebruik en laadlimiet (bijv. 80%) aanhouden |
| 60% tot 79% | 21% tot 40% | Merkbare slijtage; monitor klachten, plan vervanging bij mobiele gebruikers |
| Lager dan 60% | Meer dan 40% | Versleten accu; vervang batterij of claim garantie als dit binnen de garantietermijn valt |
| Plotselinge sprong omlaag | Onbetrouwbare meting | Voer eenmalig een kalibratiecyclus uit en meet daarna opnieuw |

> [!VERIFIEER] Controleer altijd of een zakelijke laptop een ingebouwde laadlimiet heeft via BIOS/UEFI of fabrikantsoftware (zoals Dell Power Manager, HP Battery Health Manager of Lenovo Vantage). Een geactiveerde laadlimiet van 80% kan er onterecht uitzien als slijtage als je alleen naar het laadpercentage kijkt.

## Batterijrapport genereren en direct uitlezen

Maak met `powercfg` een volledig HTML-rapport aan en lees de belangrijkste waarden ook direct uit via PowerShell.

```cmd safe
powercfg /batteryreport /output "C:\Temp\battery-report.html"
```

Wil je de capaciteit en het slijtagepercentage snel op de command-line berekenen (handig voor tickets of inventarisatie), gebruik dan onderstaande PowerShell-opdrachten.

```powershell safe
$static = Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData
$full   = Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity
$cycles = Get-CimInstance -Namespace root\wmi -ClassName BatteryCycleCount -ErrorAction SilentlyContinue

$design = $static.DesignedCapacity
$current = $full.FullChargedCapacity
$healthPct = [math]::Round(($current / $design) * 100, 1)
$wearPct = [math]::Round(100 - $healthPct, 1)

[PSCustomObject]@{
    DesignCapacity_mWh     = $design
    FullChargeCapacity_mWh = $current
    HealthPercent          = $healthPct
    WearPercent            = $wearPct
    CycleCount             = $cycles.CycleCount
}
```

## Veilig kalibreren in 4 stappen

Voer kalibratie alleen uit wanneer het percentage onlogisch verspringt (niet als periodiek onderhoud, want diep ontladen versnelt slijtage):

1. Schakel eventuele laadlimieten in BIOS of fabrikantsoftware tijdelijk uit en laad de laptop aaneengesloten op tot **100%** (laat de lader daarna nog 1 uur aangesloten).
2. Zet tijdelijk de slaapstand op accu uit en koppel de oplader los.
3. Gebruik de laptop normaal totdat Windows zelf netjes in sluimerstand gaat of uitschakelt bij het kritieke accuniveau (rond 5%).
4. Sluit de originele oplader aan en laad de accu zonder onderbreking opnieuw op tot **100%**. Genereer daarna een nieuw batterijrapport.

## Voorbeeld

Op laptop `LT-DOCENT-12.contoso.local` meldt een gebruiker dat de accu nog maar anderhalf uur meegaat. De servicedeskmedewerker controleert de waarden via PowerShell.

```text output
PS C:\Users\beheer> $static = Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData
PS C:\Users\beheer> $full = Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity
PS C:\Users\beheer> [PSCustomObject]@{
>>     DesignCapacity_mWh     = $static.DesignedCapacity
>>     FullChargeCapacity_mWh = $full.FullChargedCapacity
>>     HealthPercent          = [math]::Round(($full.FullChargedCapacity / $static.DesignedCapacity) * 100, 1)
>>     WearPercent            = [math]::Round(100 - (($full.FullChargedCapacity / $static.DesignedCapacity) * 100), 1)
>> }

DesignCapacity_mWh FullChargeCapacity_mWh HealthPercent WearPercent
------------------ ---------------------- ------------- -----------
             54000                  29160          54.0        46.0
```

Met `46.0%` slijtage (`54.0%` resterende capaciteit) is kalibratie niet genoeg; de accu moet worden vervangen.

## Veelvoorkomende fouten

- **Accu volledig leegtrekken met een fysiek opgezwollen batterij**: Een bolstaande behuizing of omhoog komend touchpad is een veiligheidsrisico; stop direct met gebruiken en laden en vervang de accu veilig.
- **Kalibreren met een te zwakke USB-C-lader**: Een lader met te laag wattage veroorzaakt trage of onderbroken laadcycli, waardoor de brandstofmeter van de accu alsnog fout kalibreert.
- **Elke maand kalibreren als onderhoud**: Moderne lithium-ionaccu's hebben geen geheugeneffect; herhaald ontladen tot 0% verkort juist de levensduur.
- **BIOS-laadlimiet vergeten terug te zetten**: Als de laptop meestal op een dockingstation staat, voorkomt een laadlimiet van 80% snelle degradatie na de meting.

## Controle achteraf

Genereer na de kalibratie of accuwissel opnieuw een batterijrapport en controleer onder **Battery capacity history** of `Full Charge Capacity` stabiel blijft en het percentage gelijkmatig afloopt.

```cmd safe
powercfg /batteryreport /output "C:\Temp\battery-report-na-controle.html"
```

Open het rapport in de browser, noteer `Design Capacity`, `Full Charge Capacity` en `Cycle Count` in het servicedeskticket en herstel de normale energie-instellingen.