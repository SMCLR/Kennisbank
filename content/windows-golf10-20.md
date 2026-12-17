---
id: win-dep-windows-adk-winpe-usb-maken
title: Opstartbare Windows PE (WinPE) USB-stick maken met Windows ADK
category: windows
subcategory: Windows 11 Beheer
description: Bouw een opstartbare Windows PE USB-stick met de Windows ADK en de WinPE add-on voor offline herstel, schijfbeheer en DISM-imaging.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WinPE, Windows ADK, DISM]
tags: [winpe, windows-adk, usb-stick, copype, makewinpemedia, imaging, uefi, herstel, boot-wim, deployment]
wp: [B1-K1-W3, P2-K2-W1]
related: [dism-image-capture-apply-basis, windows-herstelstation-usb-maken, win-dep-dism-wim-esd-converteren-splitsen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation niet meer opstart of wanneer je een referentie-image wilt vastleggen of uitrollen met DISM, heb je een lichtgewicht pre-installatieomgeving nodig. Met Windows PE (WinPE) uit de Windows Assessment and Deployment Kit (ADK) maak je een opstartbare USB-stick die volledig in het werkgeheugen draait. Zo kun je schijven partitioneren, WIM-bestanden toepassen en netwerkshares benaderen zonder afhankelijk te zijn van het geïnstalleerde besturingssysteem.

## Belangrijkste onderdelen en parameters

Voor het bouwen van een WinPE-medium installeer je op een beheerwerkstation eerst zowel de **Windows ADK** (minimaal de functie *Deployment Tools*) als de bijbehorende **Windows PE add-on for the Windows ADK**. Alle onderstaande opdrachten voer je uit vanuit de *Deployment and Imaging Tools Environment* met administratorrechten.

| Tool of parameter | Functie | Toepassing |
| --- | --- | --- |
| `copype amd64 <map>` | Kopieert de WinPE-bestanden voor 64-bits systemen | Maakt de werkmap met `media` en `mount` aan |
| `MakeWinPEMedia /UFD` | Formatteert en maakt een opstartbare USB-stick | Schrijft de FAT32-partitie en WinPE-structuur weg |
| `MakeWinPEMedia /ISO` | Genereert een opstartbaar ISO-bestand | Handig voor virtuele machines of PXE-testen |
| `boot.wim` | Het eigenlijke WinPE-image in `media\sources\` | Kan offline worden aangepast met DISM |
| `WinPE-PowerShell` | Optioneel WinPE-pakket (`.cab`) | Voegt PowerShell-ondersteuning toe aan WinPE |
| `startnet.cmd` | Opstartscript in `Windows\System32\` van WinPE | Start standaard `wpeinit` voor netwerk en Plug & Play |

## Stappenplan en commando's

Open de **Deployment and Imaging Tools Environment** als administrator. Maak eerst een schone werkmap aan voor een 64-bits WinPE-omgeving en schrijf deze vervolgens naar de aangesloten USB-stick (in dit voorbeeld station `E:`).

```cmd admin
:: 1. WinPE-werkmap aanmaken voor 64-bits (UEFI en BIOS)
copype amd64 C:\WinPE_amd64

:: 2. Opstartbare USB-stick aanmaken (let op: station E: wordt volledig gewist)
MakeWinPEMedia /UFD C:\WinPE_amd64 E:
```

Wil je ook een ISO-bestand bewaren voor testen in Hyper-V of VMware, gebruik dan de `/ISO`-optie.

```cmd admin
:: Optioneel: opstartbare WinPE ISO aanmaken
MakeWinPEMedia /ISO C:\WinPE_amd64 C:\WinPE_amd64\WinPE_amd64.iso
```

Als je op nieuwere laptops netwerk- of opslagstuurprogramma's mist tijdens het opstarten in WinPE, kun je `boot.wim` vóór het schrijven naar USB eerst koppelen met DISM en stuurprogramma's integreren.

```cmd admin
:: Optioneel: boot.wim mounten, drivers toevoegen en opslaan
dism /Mount-Image /ImageFile:C:\WinPE_amd64\media\sources\boot.wim /Index:1 /MountDir:C:\WinPE_amd64\mount
dism /Add-Driver /Image:C:\WinPE_amd64\mount /Driver:C:\Drivers\WinPE_NIC /Recurse
dism /Unmount-Image /MountDir:C:\WinPE_amd64\mount /Commit
```

## Voorbeeld

Tijdens het uitvoeren van `copype` en `MakeWinPEMedia` toont de opdrachtprompt de voortgang van het formatteren en kopiëren.

```text output
===================================================
Creating Windows PE customization working directory

    C:\WinPE_amd64
===================================================

       1 file(s) copied.
       1 file(s) copied.
Success

WARNING, ALL DATA ON DISK DRIVE E: WILL BE LOST!
Proceed with Format [Y,N]? Y
Formatting E:...

Setting the boot code on E:...

Copying files to E:...

Success
```

Na de melding `Success` bevat de USB-stick een FAT32-partitie met de mappen `boot`, `EFI` en `sources\boot.wim`.

## Veelvoorkomende fouten

- **WinPE add-on niet geïnstalleerd**: vanaf Windows 10 versie 1809 is WinPE geen onderdeel meer van de standaard ADK-installer. Als `copype` meldt dat de bronbestanden ontbreken, installeer dan de losse Windows PE add-on met exact hetzelfde versienummer als de ADK.
- **Gewone opdrachtprompt gebruikt**: `copype` en `MakeWinPEMedia` staan niet in het standaard `PATH`. Start altijd de snelkoppeling *Deployment and Imaging Tools Environment* als administrator.
- **USB-stick groter dan 32 GB**: `MakeWinPEMedia /UFD` kan fouten geven bij het formatteren naar FAT32 op grote sticks. Maak in dat geval handmatig een primaire FAT32-partitie van maximaal 32 GB aan met `diskpart` of gebruik een kleinere USB-stick voor de opstartpartitie.
- **Geen netwerk of NVMe-schijf zichtbaar in WinPE**: moderne zakelijke laptops vereisen vaak specifieke Intel VMD/RST- of netwerkdrivers. Voeg deze `.inf`-bestanden vooraf toe aan `boot.wim` met `dism /Add-Driver`.

## Controle achteraf

Controleer op het beheerwerkstation met PowerShell of de USB-stick correct als FAT32 is geformatteerd en of `boot.wim` en de UEFI-bootloader aanwezig zijn.

```powershell safe
Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystem, SizeRemaining
Test-Path "E:\EFI\Boot\bootx64.efi"
Test-Path "E:\sources\boot.wim"
```

Start daarna een testwerkstation of virtuele machine op vanaf de USB-stick en controleer of de opdrachtprompt `X:\windows\system32>` verschijnt en `wpeinit` zonder fouten voltooit.

---
id: win-dep-dism-wim-esd-converteren-splitsen
title: Grote install.wim-bestanden splitsen naar SWM of converteren naar ESD
category: windows
subcategory: Opslag en Bestanden
description: Los de 4 GB-bestandsgroottelimiet van FAT32 op UEFI USB-sticks op door install.wim met DISM te splitsen naar .swm-bestanden of te comprimeren naar .esd.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, DISM, PowerShell]
tags: [dism, install-wim, install-esd, swm, fat32, uefi, split-image, export-image, usb-installatie, imaging]
wp: [B1-K1-W3, P2-K2-W1]
related: [dism-image-capture-apply-basis, win-dep-windows-adk-winpe-usb-maken, win-dep-autounattend-xml-schone-installatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows 11-installatiemedia bevatten regelmatig een `install.wim`-bestand dat groter is dan 4 GB, zeker zodra je cumulatieve updates of stuurprogramma's hebt geïntegreerd. Omdat UEFI-firmware op veel werkstations alleen opstart vanaf een **FAT32**-partitie en FAT32 geen bestanden groter dan 4 GB ondersteunt, mislukt het kopiëren van `install.wim` naar de USB-stick. Met DISM los je dit op twee ondersteunde manieren op: het bestand splitsen in `.swm`-delen of een specifieke editie sterk comprimeren naar `.esd`.

## Belangrijkste onderdelen en parameters

Beide methoden worden direct ondersteund door Windows Setup zonder dat je de opstartstructuur hoeft aan te passen. De keuze hangt af van snelheid en of je later nog wijzigingen in het image wilt aanbrengen.

| Methode | DISM-optie | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| Splitsen naar `.swm` | `/Split-Image` | Zeer snel, behoudt alle edities, geen zware CPU-belasting | `.swm`-bestanden zijn alleen-lezen en niet direct te mounten |
| Converteren naar `.esd` | `/Export-Image /Compress:recovery` | Kleinste bestandsgrootte (vaak 30% kleiner), één bestand | Kost veel CPU-tijd en geheugen; moet terug naar `.wim` voor bewerking |
| Edities inspecteren | `/Get-WimInfo` | Toont het exacte `Index`-nummer per Windows-editie | Altijd eerst uitvoeren voordat je één editie exporteert |
| PowerShell-cmdlets | `Split-WindowsImage` / `Export-WindowsImage` | Volledig scriptbaar binnen PowerShell | Vereist een PowerShell-sessie als administrator |

## Stappenplan en commando's

Controleer eerst de grootte van `install.wim` en bekijk welke Windows-edities en indexnummers in het bestand zitten.

```cmd admin
:: Beschikbare edities en indexnummers opvragen
dism /Get-WimInfo /WimFile:C:\ISO\sources\install.wim
```

**Optie 1: Splitsen naar `.swm`-bestanden (snelste methode voor FAT32)**
Kies een maximale bestandsgrootte van `3800` MB zodat elk deel ruim onder de 4 GB-grens blijft. Verwijder daarna het oorspronkelijke `install.wim` van de USB-stick als dat al aanwezig was.

```cmd admin
:: install.wim splitsen in delen van maximaal 3800 MB rechtstreeks naar USB (station E:)
dism /Split-Image /ImageFile:C:\ISO\sources\install.wim /SWMFile:E:\sources\install.swm /FileSize:3800
```

**Optie 2: Eén editie (bijv. Windows 11 Pro) exporteren naar `.esd`**
Als je alleen Windows 11 Pro of Enterprise uitrolt, bespaar je veel ruimte door alleen die index te exporteren met `/Compress:recovery`.

```cmd admin
:: Alleen Index 6 (bijvoorbeeld Windows 11 Pro) converteren naar install.esd
dism /Export-Image /SourceImageFile:C:\ISO\sources\install.wim /SourceIndex:6 /DestinationImageFile:C:\Temp\install.esd /Compress:recovery /CheckIntegrity
```

In PowerShell kun je dezelfde splitsing ook uitvoeren met de ingebouwde DISM-module.

```powershell change admin
# Splitsen via PowerShell-cmdlet
Split-WindowsImage -ImagePath "C:\ISO\sources\install.wim" `
    -SplitImagePath "E:\sources\install.swm" `
    -FileSize 3800
```

## Voorbeeld

Na het splitsen van een 5,4 GB groot `install.wim`-bestand maakt DISM automatisch `install.swm` en `install2.swm` aan.

```text output
Deployment Image Servicing and Management tool
Version: 10.0.26100.1

Splitting the image...
[==========================100.0%==========================]
The operation completed successfully.
```

In de map `E:\sources\` staan nu `install.swm` (circa 3,71 GB) en `install2.swm` (circa 1,69 GB). Windows Setup herkent deze reeks automatisch tijdens de installatie.

## Veelvoorkomende fouten

- **Zowel `install.wim` als `install.esd` of `install.swm` in `sources\` laten staan**: Windows Setup kiest standaard `install.wim` als dit aanwezig is. Zorg ervoor dat er maar één type installatiebestand in `E:\sources\` staat.
- **Verkeerde bestandsnaam voor vervolgdelen**: verander de namen van `install.swm`, `install2.swm`, enzovoort niet handmatig. Windows Setup verwacht exact dit naamgevingspatroon.
- **Te weinig RAM of CPU-capaciteit bij `/Compress:recovery`**: ESD-compressie gebruikt LZMS-algoritmen die enkele gigabytes RAM en 100% CPU kunnen benutten. Gebruik `/Split-Image` als je op een lichter systeem werkt of snel een USB-stick wilt maken.
- **Proberen een `.swm`-bestand direct te mounten**: `dism /Mount-Image` werkt niet op `.swm` of `.esd`. Bewaar altijd het originele `install.wim` op je beheerwerkstation of server voor toekomstige aanpassingen.

## Controle achteraf

Verifieer de aangemaakte bestanden en hun grootte in MB op de USB-stick zodat je zeker weet dat elk bestand onder de 4096 MB blijft.

```powershell safe
Get-ChildItem -Path "E:\sources\install.*" |
    Select-Object Name, @{Name="GrootteMB";Expression={[math]::Round($_.Length / 1MB, 2)}}
```

Controleer bij een geëxporteerd `.esd`-bestand ook met `dism /Get-WimInfo /WimFile:E:\sources\install.esd` of de verwachte Windows-editie leesbaar is.

---
id: win-dep-autounattend-xml-schone-installatie
title: Basisopzet van autounattend.xml voor een schone Windows 11-installatie
category: windows
subcategory: Windows 11 Beheer
description: Automatiseer taal, toetsenbordindeling, schijfindeling en OOBE-schermen tijdens een schone Windows 11-installatie met een autounattend.xml-bestand.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Windows ADK, WSIM, XML]
tags: [autounattend, unattend-xml, wsim, oobe, windows-setup, deployment, schone-installatie, automatisering, uefi]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-dep-windows-adk-winpe-usb-maken, win-dep-audit-mode-ctrl-shift-f3-image, win-dep-dism-wim-esd-converteren-splitsen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je meerdere Windows 11-werkplekken handmatig installeert vanaf USB zonder MDM of PXE-server, klik je steeds dezelfde schermen door voor taal, toetsenbordindeling, licentievoorwaarden en privacy-instellingen. Met een antwoordbestand (`autounattend.xml`) in de hoofdmap van de installatie-USB leest Windows Setup deze keuzes automatisch uit. Zo levert elke installatie een identieke, reproduceerbare basisconfiguratie op zonder menselijke tikfouten.

## Belangrijkste onderdelen en parameters

Een `autounattend.xml` is opgebouwd uit configuratiefasen (*configuration passes*). Windows Setup verwerkt deze fasen in een vaste volgorde tijdens de installatie. Voor het bouwen en valideren gebruik je bij voorkeur **Windows System Image Manager (WSIM)** uit de Windows ADK.

| Configuratiefase | Moment van uitvoering | Typische instellingen |
| --- | --- | --- |
| `windowsPE` | Tijdens het opstarten vanaf de installatie-USB | Taal van Setup, toetsenbord (`nl-NL` / `en-US`), schijfpartitionering, editiekeuze |
| `offlineServicing` | Direct nadat het image op schijf staat | Toevoegen van updates of taalpakketten aan het offline image |
| `specialize` | Bij de eerste start vanaf de interne schijf | Computernaam, tijdzone (`W. Europe Standard Time`), netwerklocatie |
| `oobeSystem` | Tijdens de Out-of-Box Experience | EULA accepteren, privacyschermen overslaan, lokaal beheeraccount of Autopilot starten |

## Stappenplan en commando's

Hieronder staat een compacte, praktijkgerichte basisopzet voor een Nederlandse/Engelse Windows 11-installatie op een UEFI-systeem. Deze configuratie stelt de Setup-taal in op Engels (met Nederlands/VS-internationaal toetsenbord), accepteert de licentievoorwaarden, stelt de Nederlandse tijdzone in en slaat standaard OOBE-vragen over, terwijl schijfindeling handmatig zichtbaar blijft om per ongeluk wissen van de verkeerde schijf te voorkomen.

Sla onderstaande inhoud op als `autounattend.xml` (UTF-8 zonder BOM) in de hoofdmap van je opstartbare Windows 11 USB-stick (`E:\autounattend.xml`).

```text
<?xml version="1.0" encoding="utf-8"?>
<unattend xmlns="urn:schemas-microsoft-com:unattend">
  <settings pass="windowsPE">
    <component name="Microsoft-Windows-International-Core-WinPE" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS" xmlns:wcm="http://schemas.microsoft.com/WMIConfig/2002/State">
      <SetupUILanguage>
        <UILanguage>en-US</UILanguage>
      </SetupUILanguage>
      <InputLocale>0409:00020409</InputLocale>
      <SystemLocale>nl-NL</SystemLocale>
      <UILanguage>en-US</UILanguage>
      <UserLocale>nl-NL</UserLocale>
    </component>
    <component name="Microsoft-Windows-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS" xmlns:wcm="http://schemas.microsoft.com/WMIConfig/2002/State">
      <UserData>
        <AcceptEula>true</AcceptEula>
      </UserData>
    </component>
  </settings>
  <settings pass="specialize">
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS" xmlns:wcm="http://schemas.microsoft.com/WMIConfig/2002/State">
      <TimeZone>W. Europe Standard Time</TimeZone>
      <ComputerName>*</ComputerName>
    </component>
  </settings>
  <settings pass="oobeSystem">
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS" xmlns:wcm="http://schemas.microsoft.com/WMIConfig/2002/State">
      <OOBE>
        <HideEULAPage>true</HideEULAPage>
        <HideWirelessSetupInOOBE>false</HideWirelessSetupInOOBE>
        <ProtectYourPC>3</ProtectYourPC>
      </OOBE>
    </component>
  </settings>
</unattend>
```

Controleer vóór het kopiëren naar USB of de XML syntactisch geldig is met PowerShell.

```powershell safe
# XML-syntaxis valideren voordat je het bestand op USB plaatst
[xml]$xml = Get-Content -Path "C:\Temp\autounattend.xml" -Raw
$xml.unattend.settings.pass
```

## Voorbeeld

Wanneer de XML-syntaxis geldig is, toont PowerShell de geconfigureerde fasen zonder foutmelding.

```text output
windowsPE
specialize
oobeSystem
```

Tijdens het opstarten vanaf de USB-stick slaat Windows Setup direct de taalkeuze en licentievoorwaarden over en springt meteen naar de schijfselectie.

## Veelvoorkomende fouten

- **Foutmelding "Windows could not parse or process the unattend answer file"**: dit wijst meestal op een ongeldige waarde in een XML-tag, een verouderde instelling of een verkeerde `processorArchitecture` (`amd64` vs `arm64`). Valideer het bestand altijd tegen de catalogus (`.clg`) van jouw Windows 11-image in WSIM.
- **Bestand opgeslagen als `autounattend.xml.txt`**: controleer in Verkenner of bestandsnaamextensies zichtbaar zijn. Windows Setup herkent alleen exact `autounattend.xml` in de hoofdmap van de USB-stick.
- **Wachtwoorden in leesbare tekst laten staan**: als je een lokaal beheeraccount aanmaakt in `oobeSystem`, gebruik dan geen hergebruikt wachtwoord en verwijder na installatie de kopie in `C:\Windows\Panther\unattend.xml` (of gebruik LAPS na oplevering).
- **Onbedoeld wissen van schijven bij `DiskConfiguration`**: voeg automatische schijfpartitionering pas toe nadat je het bestand uitvoerig in een virtuele machine hebt getest, omdat `<WillWipeDisk>true</WillWipeDisk>` direct schijf 0 wist zonder bevestiging.

## Controle achteraf

Na de installatie controleer je op het opgeleverde systeem of de tijdzone, toetsenbordindeling en logbestanden van Windows Setup correct zijn verwerkt.

```powershell safe
Get-TimeZone | Select-Object Id, DisplayName
Get-WinUserLanguageList | Select-Object LanguageTag, InputMethodTips
Test-Path "C:\Windows\Panther\UnattendGC\setupact.log"
```

---
id: win-dep-audit-mode-ctrl-shift-f3-image
title: Windows Audit Mode (Ctrl+Shift+F3) gebruiken voor een referentie-image
category: windows
subcategory: Windows 11 Beheer
description: Start een nieuw geïnstalleerde Windows-client op in Audit Mode om applicaties, updates en basisinstellingen voor te bereiden vóór Sysprep.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Audit Mode, Sysprep]
tags: [audit-mode, ctrl-shift-f3, referentie-image, golden-image, sysprep, oobe, deployment, imaging, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [sysprep-generaliseren-windows, win-dep-sysprep-generalize-fouten-setuperr, dism-image-capture-apply-basis]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een standaard referentie-image (*golden image*) bouwt voor meerdere werkplekken, wil je geen gebruikersprofiel aanmaken tijdens de Out-of-Box Experience (OOBE). Een aangemaakt eindgebruikersprofiel laat restanten achter in het register en in `C:\Users` en kan later problemen geven bij Sysprep. Met **Audit Mode** (`Ctrl+Shift+F3`) sla je OOBE tijdelijk over en logt Windows automatisch in als de ingebouwde `Administrator`, zodat je het systeem schoon kunt inrichten en direct daarna kunt generaliseren.

## Belangrijkste onderdelen en parameters

Audit Mode is ontworpen voor OEM's en systeembeheerders die software of stuurprogramma's vooraf willen installeren op een schoon Windows-systeem (bij voorkeur in een virtuele machine zodat je snapshots kunt maken).

| Onderdeel | Status in Audit Mode | Best practice |
| --- | --- | --- |
| Inlogaccount | Ingebouwde `Administrator` (tijdelijk actief) | Wordt automatisch weer uitgeschakeld na Sysprep `/oobe` |
| Sysprep-venster | Start bij elke herstart automatisch op | Klik op **Cancel** tijdens het inrichten; pas uitvoeren als je klaar bent |
| Registerstatus `ImageState` | `IMAGE_STATE_SPECIALIZE_RESEAL_TO_AUDIT` | Bevestigt dat het systeem echt in Audit Mode draait |
| Domein- of Entra-koppeling | Niet uitvoeren in Audit Mode | Koppel pas na uitrol via Autopilot, Intune of unattend |
| VM-snapshot | Vóór Sysprep aanmaken | Zo kun je bij een Sysprep-fout direct terugkeren zonder opnieuw te beginnen |

## Stappenplan en commando's

1. Installeer Windows 11 schoon in een virtuele machine tot het eerste OOBE-scherm (de regio- of landkeuze) verschijnt.
2. Druk op **`Ctrl + Shift + F3`** zonder de wizard verder te doorlopen. Het systeem herstart automatisch en opent het bureaublad als `Administrator` met het venster *System Preparation Tool*.
3. Klik in het Sysprep-venster op **Cancel** om het tijdelijk te sluiten.
4. Installeer je standaard Win32-applicaties (bij voorkeur machine-wide installers zoals MSI), voer Windows Updates uit en pas eventuele standaardinstellingen aan.

Controleer tijdens het inrichten in PowerShell of het systeem daadwerkelijk in Audit Mode staat en of er geen onbedoelde gebruikersprofielen of Microsoft Store-updates voor één gebruiker zijn binnengekomen.

```powershell safe
# Huidige imagestatus in het register controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Setup\State" |
    Select-Object ImageState

# Controleren welke lokale gebruikersprofielen aanwezig zijn
Get-ChildItem -Path "C:\Users" -Directory | Select-Object Name, LastWriteTime
```

Maak nu een snapshot van je virtuele machine. Voer daarna Sysprep uit om het referentie-image te generaliseren en het systeem direct af te sluiten, zodat je de schijf vanuit WinPE kunt vastleggen met DISM.

```cmd admin
:: Image generaliseren, terugzetten naar OOBE en systeem afsluiten voor capture
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown
```

## Voorbeeld

De controle van de registerwaarde in Audit Mode geeft de volgende uitvoer.

```text output
ImageState
----------
IMAGE_STATE_SPECIALIZE_RESEAL_TO_AUDIT

Name          LastWriteTime
----          -------------
Administrator 15-12-2026 09:45:12
Public        15-12-2026 09:10:04
```

Alleen `Administrator` en `Public` zijn aanwezig, wat bevestigt dat het image vrij is van overbodige gebruikersprofielen.

## Veelvoorkomende fouten

- **Microsoft Store-apps laten updaten in Audit Mode**: als de VM internettoegang heeft, kan de Microsoft Store automatisch apps bijwerken voor het `Administrator`-profiel, waardoor Sysprep later vastloopt. Schakel internet tijdens het bouwen uit of schakel Store auto-updates uit via beleid.
- **Per ongeluk op OK klikken met Reboot in plaats van Shutdown**: als het systeem na `sysprep /generalize /oobe` opnieuw opstart op de interne schijf, begint direct de specialize-fase en moet je opnieuw generaliseren. Kies altijd `/shutdown` als je direct daarna vanuit WinPE wilt capturen.
- **Antivirus- of endpoint-agents installeren vóór Sysprep**: agents zoals Defender for Endpoint, Intune Management Extension of RMM-tools genereren unieke apparaat-ID's. Installeer deze altijd ná de uitrol en nooit in het referentie-image.
- **Vergeten om een VM-snapshot te maken**: als Sysprep mislukt of als je een maand later updates wilt toevoegen, bespaart een snapshot vóór Sysprep uren herinstallatiewerk.

## Controle achteraf

Na het afsluiten start je de virtuele machine op in WinPE (via ISO of USB) om het gegeneraliseerde image vast te leggen naar een `.wim`-bestand, of je test het image door één keer normaal door te starten en te controleren of OOBE schoon opstart zonder het `Administrator`-account zichtbaar op het aanmeldscherm.

---
id: win-dep-sysprep-generalize-fouten-setuperr
title: Vastgelopen Sysprep opsporen en oplossen via setuperr.log
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer setuperr.log wanneer Sysprep /generalize mislukt door Appx-pakketten, BitLocker of activatielimieten en herstel het systeem veilig.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Sysprep, PowerShell]
tags: [sysprep, setuperr-log, appx, generalize, troubleshooting, imaging, bitlocker, panther, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [sysprep-generaliseren-windows, win-dep-audit-mode-ctrl-shift-f3-image, dism-image-capture-apply-basis]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest frustrerende meldingen bij werkplekuitrol is *"A fatal error occurred while trying to sysprep the machine"*. De pop-up vertelt niet wat er misging, maar Sysprep schrijft de exacte oorzaak altijd weg in `C:\Windows\System32\Sysprep\Panther\setuperr.log`. In dit artikel lees je hoe je die fout direct uitleest en de drie meest voorkomende blokkades — per-user Appx-pakketten, BitLocker en de rearm/upgrade-status — oplost.

## Belangrijkste onderdelen en parameters

Elke foutmelding in `setuperr.log` wijst naar een specifieke Sysprep-provider. Met onderstaande tabel herken je direct de oorzaak.

| Logmelding of symptoom | Oorzaak | Oplossingsrichting |
| --- | --- | --- |
| `Package <naam> was installed for a user, but not provisioned for all users` | Microsoft Store heeft een Appx-app bijgewerkt voor één gebruiker | Verwijder het betreffende Appx-pakket en het provisioned pakket met PowerShell |
| `Sysprep_Generalize_Validate_BitLocker` | BitLocker of Device Encryption is actief op `C:` | Schakel BitLocker uit en wacht tot ontsleuteling 100% voltooid is |
| `Sysprep_Clean_Validate_Opk` / `Upgrade` | Windows is geüpgraded vanuit een eerdere versie | Sysprep wordt niet ondersteund op een geüpgradede installatie; bouw vanaf schone media |
| `SLReArmWindows` / rearm-limiet | Activatiestatus of herhaald generaliseren op hetzelfde image | Controleer `slmgr /dlv` en werk bij voorkeur vanuit een schone VM-snapshot |

## Stappenplan en commando's

Lees eerst de laatste foutregels uit `setuperr.log` in PowerShell.

```powershell safe
# Laatste 30 regels van setuperr.log tonen
Get-Content -Path "C:\Windows\System32\Sysprep\Panther\setuperr.log" -Tail 30
```

Als de fout een specifiek Appx-pakket noemt (bijvoorbeeld een bijgewerkte Store-app zoals `Microsoft.OneDriveSync` of een taalpakket), verwijder dat pakket dan zowel voor alle gebruikers als uit de provisioned-lijst.

```powershell change admin
# Vervang de zoekterm door de pakketnaam uit setuperr.log
$pakketNaam = "*Microsoft.BingNews*"

Get-AppxPackage -AllUsers -Name $pakketNaam | Remove-AppxPackage -AllUsers
Get-AppxProvisionedPackage -Online |
    Where-Object DisplayName -like $pakketNaam |
    Remove-AppxProvisionedPackage -Online
```

Controleer daarnaast of BitLocker of Device Encryption actief is op de systeemschijf en schakel dit indien nodig uit voordat je Sysprep opnieuw start.

```cmd admin
:: BitLocker-status controleren op C:
manage-bde -status C:

:: Indien versleuteld: ontsleutelen starten
manage-bde -off C:
```

Controleer tot slot de licentie- en rearm-status van het image.

```cmd safe
:: Resterende Windows-rearms controleren
cscript //nologo C:\Windows\System32\slmgr.vbs /dlv
```

## Voorbeeld

Hieronder zie je een klassieke foutmelding in `setuperr.log` veroorzaakt door een Appx-pakket dat tijdens Audit Mode automatisch via internet werd bijgewerkt.

```text output
2026-12-15 10:12:41, Error      SYSPRP Package Microsoft.WidgetsPlatformRuntime_1.6.1.0_x64__8wekyb3d8bbwe was installed for a user, but not provisioned for all users. This package will not function properly in the sysprep image.
2026-12-15 10:12:41, Error      SYSPRP Failed to remove apps for the current user: 0x80073cf2.
2026-12-15 10:12:41, Error      SYSPRP Exit code of RemoveAllApps thread was 0x3cf2.
2026-12-15 10:12:41, Error      SYSPRP ActionPlatform::LaunchModule: Failure occurred while executing 'SysprepGeneralizeValidate' from C:\Windows\System32\AppxSysprep.dll; dwret = 0x3cf2
```

In dit voorbeeld verwijder je `Microsoft.WidgetsPlatformRuntime` met `Remove-AppxPackage -AllUsers` en start je Sysprep opnieuw.

## Veelvoorkomende fouten

- **Alleen `Remove-AppxPackage` zonder `-AllUsers` uitvoeren**: als het pakket nog onder een ander profiel op het systeem staat, blijft `AppxSysprep.dll` dezelfde fout geven. Gebruik altijd `-AllUsers`.
- **Vergeten dat `setuperr.log` per run wordt aangevuld**: kijk altijd naar de tijdstempel onderaan het bestand zodat je geen oude, al opgeloste fout uit een eerdere poging onderzoekt.
- **Registerwaarde `GeneralizationState` handmatig forceren**: het blind aanpassen van `HKLM\SYSTEM\Setup\Status\SysprepStatus` om een mislukte Sysprep te omzeilen leidt tot instabiele images met dubbele SID's of kapotte Store-apps. Herstel liever naar de schone VM-snapshot.
- **Sysprep uitvoeren na een in-place feature upgrade**: Microsoft ondersteunt Sysprep niet na een Windows-upgrade. Gebruik altijd een schone Windows 11-ISO als basis voor een referentie-image.

## Controle achteraf

Start Sysprep opnieuw en controleer daarna of het proces zonder fouten afsluit. Als je test met `/quit` of na herstart wilt verifiëren, bekijk dan de laatste regels van `setupact.log`.

```powershell safe
# Controleren of de laatste Sysprep-actie succesvol is afgerond
Select-String -Path "C:\Windows\System32\Sysprep\Panther\setupact.log" -Pattern "SysprepSession::Execute:.*succeeded|Error" |
    Select-Object -Last 10
```

---
id: win-dep-windows-11-upgrade-assistant-setup-switches
title: Stille Windows 11-upgrade uitvoeren met setup.exe en logs analyseren
category: windows
subcategory: Windows 11 Beheer
description: Voer een geautomatiseerde in-place upgrade naar Windows 11 uit via setup.exe-switches en spoor blokkerende compatibiliteitsfouten op in Panther-logs.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows 11, PowerShell]
tags: [windows-11-upgrade, setup-exe, in-place-upgrade, quiet, compatdata, panther-logs, exitcodes, deployment]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-11-geschiktheid-checken, win-dep-drivers-exporteren-export-windowsdriver, win-dep-dism-wim-esd-converteren-splitsen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een in-place upgrade van Windows 10 naar Windows 11 (of naar een nieuwere Windows 11-versie zoals 24H2) wil je op beheerde werkplekken voorkomen dat eindgebruikers zelf klikken door installatiewizards of onverwacht worden herstart tijdens werktijd. Door `setup.exe` vanaf de gekoppelde Windows 11-ISO te starten met command-line switches voer je de voorbereiding stil uit op de achtergrond en bepaal je zelf het herstartmoment. Als de upgrade niet slaagt, leveren de compatibiliteitslogs direct de exacte blokkade op.

## Belangrijkste onderdelen en parameters

Onderstaande switches van `setup.exe` zijn het meest relevant voor beheerde en stille upgrades op clients.

| Switch | Functie | Praktijkgebruik |
| --- | --- | --- |
| `/auto upgrade` | Voert een in-place upgrade uit met behoud van apps en bestanden | Standaardkeuze voor Windows 10 naar Windows 11 |
| `/quiet` | Onderdrukt alle gebruikersinterface en pop-ups | Verplicht voor uitrol op de achtergrond |
| `/noreboot` | Voorkomt automatische herstart na de voorbereidingsfase | Gebruiker of beheerder herstart op een geschikt moment |
| `/eula accept` | Accepteert automatisch de Windows-licentievoorwaarden | Voorkomt stilvallen op het licentiescherm |
| `/DynamicUpdate disable` | Slaat het downloaden van extra updates tijdens Setup over | Versnelt de upgrade in omgevingen met trage verbinding of proxy |
| `/Compat IgnoreWarning` | Negeert niet-blokkerende waarschuwingen | Handig bij waarschuwingen die geen harde blokkade vormen |
| `/CopyLogs <pad>` | Kopieert bij een fout alle logbestanden naar een vaste map | Vereenvoudigt centrale foutanalyse |

## Stappenplan en commando's

Koppel de Windows 11-ISO (bijvoorbeeld op station `D:`) en start de stille upgrade vanuit een verhoogde opdrachtprompt of via een beheerscript.

```cmd admin
:: Stille in-place upgrade starten zonder directe herstart
D:\setup.exe /auto upgrade /quiet /noreboot /eula accept /DynamicUpdate disable /Compat IgnoreWarning /CopyLogs C:\Temp\Win11UpgradeLogs
```

Wil je eerst alleen een compatibiliteitscontrole uitvoeren zonder daadwerkelijk te upgraden (ideaal als vooronderzoek in een pilotgroep), gebruik dan `/Compat ScanOnly`.

```cmd admin
:: Alleen compatibiliteitsscan uitvoeren zonder wijzigingen aan het OS
D:\setup.exe /auto upgrade /quiet /Compat ScanOnly /DynamicUpdate disable /CopyLogs C:\Temp\Win11ScanLogs
```

Na een mislukte scan of upgrade lees je de XML-compatibiliteitsrapporten en de laatste foutregels uit met PowerShell.

```powershell safe
# Blokkerende compatibiliteitsmeldingen zoeken in CompatData XML-bestanden
$panther = "C:\`$WINDOWS.~BT\Sources\Panther"
Get-ChildItem -Path $panther -Filter "CompatData_*.xml" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1 | ForEach-Object {
        Select-String -Path $_.FullName -Pattern 'BlockMigration="True"|HardwareItem|Program Name'
    }

# Laatste foutregels uit setuperr.log tonen
Get-Content -Path "$panther\setuperr.log" -Tail 20 -ErrorAction SilentlyContinue
```

## Voorbeeld

Een compatibiliteitsscan met `/Compat ScanOnly` geeft een exitcode terug. Bij een geslaagde scan zonder blokkades is de exitcode `0xC1900210` (decimaal `-1047526896`). Bij een blokkerende applicatie zie je in het XML-bestand een duidelijke melding.

```text output
CompatData_2026_12_15_10_32_18.xml:42:<Program Name="VirtualBox 6.1" Id="0000..." ...>
CompatData_2026_12_15_10_32_18.xml:43:  <CompatibilityInfo BlockingType="Hard" Message="Uninstall this app now because it isn't compatible with Windows 11."/>
```

Door de betreffende applicatie te verwijderen of bij te werken verdwijnt de harde blokkade.

## Veelvoorkomende fouten

- **Exitcode `0xC1900208` (incompatibele applicatie)**: een geïnstalleerde app of verouderde beveiligingsagent blokkeert de upgrade. Controleer altijd het nieuwste `CompatData_*.xml`-bestand.
- **Exitcode `0xC1900101` (driverfout tijdens herstart)**: het systeem rolt automatisch terug naar de vorige Windows-versie door een defecte opslag-, netwerk- of videodriver. Werk BIOS/UEFI en chipsetdrivers eerst bij en controleer `setupact.log` rond de rollback.
- **Onvoldoende vrije schijfruimte (`0xC190020E`)**: Windows 11-upgrade vereist doorgaans minimaal 20 tot 25 GB vrije ruimte op `C:`. Ruim eerst tijdelijke bestanden en oude gebruikersprofielen op.
- **Vergeten dat `/noreboot` alsnog een herstart vereist**: zolang het werkstation niet opnieuw opstart, blijft de upgrade in afwachting. Informeer de gebruiker of plan een herstart buiten werktijd.

## Controle achteraf

Controleer na de herstart de nieuwe Windows-versie, het buildnummer en of de upgrade schoon is geregistreerd.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" |
    Select-Object ProductName, DisplayVersion, CurrentBuild, UBR
```

---
id: win-dep-drivers-exporteren-export-windowsdriver
title: Stuurprogramma's exporteren met Export-WindowsDriver voor herinstallatie
category: windows
subcategory: PowerShell op de client
description: Exporteer alle geïnstalleerde stuurprogramma's van derden vanaf een werkend Windows-model met Export-WindowsDriver voor snelle herinstallatie of imaging.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, DISM, PnPUtil]
tags: [export-windowsdriver, drivers, stuurprogramma, pnputil, dism, herinstallatie, backup, werkplekuitrol, inf]
wp: [B1-K1-W3, P2-K2-W1]
related: [pnputil-drivers-beheren-windows, windows-dism-offline-image-drivers-toevoegen, win-dep-windows-adk-winpe-usb-maken]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een specifiek laptop- of werkstationmodel opnieuw installeert met een schone Windows 11-ISO, wil je zeker weten dat netwerkkaarten, Wi-Fi, chipset, touchpad en audio direct werken. In plaats van alle fabrikantpakketten handmatig van internet te downloaden, kun je vanaf één goed werkend referentietoestel alle stuurprogramma's van derden exporteren naar een map of USB-stick. Met `Export-WindowsDriver` bewaar je binnen enkele minuten een complete, modelgebonden driverset.

## Belangrijkste onderdelen en parameters

`Export-WindowsDriver` maakt deel uit van de standaard ingebouwde DISM PowerShell-module en exporteert uitsluitend stuurprogramma's van derden (*OEM/third-party drivers*), niet de standaard ingebouwde Microsoft-drivers.

| Commando of parameter | Functie | Toepassing |
| --- | --- | --- |
| `Export-WindowsDriver -Online` | Exporteert drivers van het huidige draaiende systeem | Snelste manier op een werkende referentielaptop |
| `-Destination <map>` | Doelmap voor de geëxporteerde driver-mappen | Gebruik een mapnaam met model en Windows-versie |
| `-Path <mountmap>` | Exporteert drivers uit een gekoppeld offline WIM-image | Handig bij analyse of migratie van een bestaand image |
| `pnputil /add-driver *.inf /subdirs /install` | Installeert alle geëxporteerde drivers na herinstallatie | Direct uitvoerbaar op de nieuw geïnstalleerde client |
| `dism /online /export-driver` | CMD-equivalent van `Export-WindowsDriver` | Zelfde resultaat zonder PowerShell |

## Stappenplan en commando's

Maak op het werkende referentiesysteem eerst een herkenbare doelmap aan op basis van het computermodel en exporteer alle stuurprogramma's van derden.

```powershell change admin
# Doelmap aanmaken met modelnaam en alle third-party drivers exporteren
$model = (Get-CimInstance -ClassName Win32_ComputerSystem).Model -replace '[\\/:*?"<>|]', '_'
$doelMap = "C:\DriversBackup\$model"
New-Item -Path $doelMap -ItemType Directory -Force | Out-Null

Export-WindowsDriver -Online -Destination $doelMap |
    Select-Object Driver, OriginalFileName, ProviderName, ClassName, Version |
    Export-Csv -Path "$doelMap\driver-overzicht.csv" -NoTypeInformation
```

Wil je hetzelfde resultaat via de opdrachtprompt bereiken, gebruik dan DISM.

```cmd admin
:: Alternatief via DISM in een verhoogde opdrachtprompt
mkdir C:\DriversBackup\Latitude5440
dism /online /export-driver /destination:C:\DriversBackup\Latitude5440
```

Na een schone herinstallatie kopieer je de map terug naar het werkstation (of vanaf USB) en installeer je alle stuurprogramma's in één keer met `pnputil`.

```cmd admin
:: Alle geëxporteerde stuurprogramma's op het opnieuw geïnstalleerde systeem installeren
pnputil /add-driver "E:\DriversBackup\Latitude5440\*.inf" /subdirs /install
```

## Voorbeeld

Tijdens het exporteren toont PowerShell per stuurprogramma de gepubliceerde naam, leverancier, apparaatklasse en versie.

```text output
Driver  OriginalFileName                                      ProviderName       ClassName Version
------  ----------------                                      ------------       --------- -------
oem5.inf C:\WINDOWS\System32\DriverStore\...\netwtw6e.inf     Intel              Net       23.40.0.4
oem8.inf C:\WINDOWS\System32\DriverStore\...\iaStorVD.inf     Intel Corporation  SCSIAdapter 19.5.7.1058
oem12.inf C:\WINDOWS\System32\DriverStore\...\iigd_dch.inf    Intel Corporation  Display   31.0.101.5186
oem19.inf C:\WINDOWS\System32\DriverStore\...\rtkvhd64.inf    Realtek            MEDIA     6.0.9618.1
```

In `C:\DriversBackup\` wordt voor elk stuurprogramma een eigen submap met het `.inf`-, `.sys`- en `.cat`-bestand aangemaakt.

## Veelvoorkomende fouten

- **Geen administratorrechten gebruiken**: `Export-WindowsDriver` vereist altijd een verhoogde PowerShell-sessie (*Run as Administrator*), anders krijg je fout `740` (elevation required).
- **Verwachten dat hulpprogramma's (zoals Intel Graphics Command Center) meekomen**: `Export-WindowsDriver` exporteert alleen de stuurprogramma's uit de Driver Store, geen losse gebruikersapplicaties of configuratiesoftware.
- **Oude of kapotte drivers meenemen**: exporteer altijd vanaf een gezond, bijgewerkt systeem. Als de bronmachine oude printerdrivers of verouderde VPN-drivers bevat, worden die ook geëxporteerd. Verwijder overbodige mappen vóór hergebruik.
- **Doelmap niet op extern medium zetten vóór herinstallatie**: als je de backup in `C:\DriversBackup` laat staan en daarna de schijf formatteert, ben je de drivers kwijt. Kopieer de map altijd naar een USB-stick of netwerkshare.

## Controle achteraf

Controleer het aantal geëxporteerde `.inf`-bestanden in de doelmap en verifieer na het terugzetten op de nieuwe installatie of er nog onbekende apparaten in Apparaatbeheer staan.

```powershell safe
# Aantal geëxporteerde driver-pakketten tellen
(Get-ChildItem -Path "C:\DriversBackup" -Filter "*.inf" -Recurse).Count

# Na herinstallatie: controleren op apparaten met foutstatus
Get-PnpDevice | Where-Object { $_.Status -ne "OK" } | Select-Object Status, Class, FriendlyName
```

---
id: win-dep-autopilot-pre-provisioning-whiteglove
title: Windows Autopilot Pre-provisioning (White Glove) voorbereiden en overdragen
category: windows
subcategory: Apparaatbeheer en Intune
description: Bereid nieuwe Windows 11-werkplekken vooraf voor met Autopilot Pre-provisioning (5x Windows-toets) zodat eindgebruikers direct kunnen inloggen en werken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Autopilot, Microsoft Intune, Entra ID]
tags: [autopilot, pre-provisioning, white-glove, intune, oobe, reseal, tpm, esp, werkplekuitrol]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-werkplek-schoon-opleveren-autopilot-reset-client, win-dep-intune-remoting-help-quick-assist, win-dep-windows-365-cloud-pc-clientbeheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij standaard User-Driven Windows Autopilot moet de eindgebruiker wachten tot alle grote applicaties (zoals Microsoft 365 Apps), beveiligingsbeleid en certificaten zijn gedownload en geïnstalleerd. Met **Windows Autopilot Pre-provisioning** (voorheen *White Glove*) voert de IT-afdeling of leverancier de tijdrovende apparaatfase alvast uit op het kantoornetwerk. Na het afsluiten met **Reseal** ontvangt de medewerker een volledig voorbereide laptop en doorloopt alleen nog de korte gebruikersfase.

## Belangrijkste onderdelen en parameters

Pre-provisioning stelt strengere hardware- en netwerkeisen dan standaard Autopilot omdat de authenticatie tijdens de voorbereiding plaatsvindt op basis van TPM-hardwareattestation.

| Vereiste of fase | Technische voorwaarde | Doel |
| --- | --- | --- |
| TPM 2.0 met attestation | Fysieke TPM 2.0 (geen virtuele TPM zonder ondersteunde attestation) | Verifieert de apparaatidentiteit zonder gebruikerslogin |
| Netwerkverbinding | Bekabeld Ethernet tijdens voorbereiding | Voorkomt Wi-Fi-selectie en biedt maximale downloadsnelheid |
| Autopilot-profiel in Intune | *Allow pre-provisioned deployment* op **Yes** | Schakelt de pre-provisioning-optie in OOBE vrij |
| Startcombinatie in OOBE | **5x snel op de Windows-toets** drukken | Opent het verborgen Autopilot-keuzemenu vóór gebruikerslogin |
| Device ESP & Reseal | Installeert apparaatbeleid en machine-wide apps | Sluit na groen scherm veilig af voor overdracht aan eindgebruiker |

## Stappenplan en commando's

1. Sluit de nieuwe of geresette Windows 11-laptop aan op bekabeld Ethernet en start op tot het eerste OOBE-scherm (land/regio).
2. Druk **5 keer snel achter elkaar op de Windows-toets**.
3. Kies in het keuzescherm voor **Windows Autopilot provisioning** en klik op **Continue**.
4. Controleer of de juiste organisatie, het Autopilot-profiel en eventueel de toegewezen gebruiker worden getoond, en klik op **Provision**.
5. Wacht tot de apparaatvoorbereiding (Device Setup) voltooid is en het **groene scherm** verschijnt.
6. Klik op **Reseal** om het apparaat direct uit te schakelen. Start het toestel niet zelf opnieuw op; draag het zo over aan de eindgebruiker.

Als de voorbereiding vastloopt op een rood scherm, open je in OOBE met **`Shift + F10`** een opdrachtprompt om TPM-attestation en Intune-diagnostiek direct uit te lezen.

```powershell safe
# TPM-status en gereedheid voor attestation controleren
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated

# Uitgebreide TPM- en Autopilot-diagnostiek exporteren naar een CAB-bestand
MdmDiagnosticsTool.exe -area "Autopilot;TPM" -cab C:\Temp\AutopilotPreProv.cab
```

Je kunt ook de tijdssynchronisatie controleren, omdat een afwijkende BIOS-klok TPM-attestation direct laat mislukken.

```cmd admin
:: Systeemtijd synchroniseren bij attestation-fouten (bijv. 0x800705b4)
w32tm /resync /force
```

## Voorbeeld

Wanneer de TPM-controle in orde is en de tijd klopt, geeft `Get-Tpm` de volgende status terug.

```text output
TpmPresent TpmReady TpmEnabled TpmActivated
---------- -------- ---------- ------------
      True     True       True         True
```

Na het klikken op **Provision** doorloopt Windows de Device ESP en eindigt met een groen bevestigingsscherm met de totale duur en de knop **Reseal**.

## Veelvoorkomende fouten

- **Rood scherm met foutcode `0x800705b4` (timeout op TPM attestation)**: de hardware-TPM kan geen certificaat ophalen bij de fabrikant of de systeemtijd staat verkeerd. Controleer of uitgaand HTTPS-verkeer naar de TPM-endpoints van de fabrikant (Intel/AMD/Qualcomm) is toegestaan en voer een firmware-update uit.
- **Wi-Fi gebruiken in plaats van Ethernet**: op het OOBE-scherm is er bij Pre-provisioning nog geen Wi-Fi-profiel actief. Gebruik tijdens de IT-voorbereiding altijd een bekabelde netwerkverbinding.
- **Gebruikersgebonden apps verplichten in de Device ESP**: alleen apps die in **System/Device context** aan het apparaat (of apparaatgroep) zijn toegewezen worden tijdens Pre-provisioning geïnstalleerd. User-context apps wachten tot de eindgebruiker inlogt.
- **Apparaat na Reseal toch weer aanzetten op kantoor**: na Reseal verwacht het toestel de daadwerkelijke eindgebruiker. Laat het toestel uitgeschakeld tot de overdracht.

## Controle achteraf

Controleer na overdracht en aanmelding door de eindgebruiker in Microsoft Intune (*Devices > Windows*) of het toestel op **Compliant** staat en of de gebruiker als *Primary user* is gekoppeld. Op de client verifieer je de Entra ID-koppeling en MDM-inschrijving met onderstaand commando.

```cmd safe
dsregcmd /status | findstr /i "AzureAdJoined TenantName MDMUrl"
```

---
id: win-dep-intune-remoting-help-quick-assist
title: Hulp op afstand: Quick Assist versus Intune Remote Help
category: windows
subcategory: Apparaatbeheer en Intune
description: Vergelijk het ingebouwde Quick Assist met Microsoft Intune Remote Help voor veilige ondersteuning op afstand, inclusief UAC-ondersteuning en RBAC.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Microsoft Intune, Quick Assist, Remote Help]
tags: [quick-assist, intune-remote-help, hulp-op-afstand, uac, secure-desktop, rbac, servicedesk, endpoint-beheer]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-quick-assist-veilig-gebruiken, win-dep-autopilot-pre-provisioning-whiteglove, win-dep-windows-365-cloud-pc-clientbeheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een eindgebruiker belt met een storing op een thuiswerkplek, wil de servicedesk veilig kunnen meekijken en zonodig met beheerrechten ingrijpen. Windows biedt standaard **Quick Assist**, terwijl organisaties met Microsoft Intune kunnen kiezen voor **Intune Remote Help**. Hoewel beide tools er voor de gebruiker vergelijkbaar uitzien, is er een cruciaal verschil bij beheertaken: ondersteuning voor **User Account Control (UAC)**, rolgebaseerde toegang en centrale auditlogging.

## Belangrijkste onderdelen en parameters

Onderstaande vergelijking helpt bij het kiezen en inrichten van de juiste ondersteuningsoplossing voor beheerde Windows 10/11-werkplekken.

| Kenmerk | Quick Assist (standaard in Windows) | Microsoft Intune Remote Help |
| --- | --- | --- |
| Licentie | Gratis meegeleverd (Microsoft Store-app) | Betaalde Intune add-on (of onderdeel van Intune Suite) |
| Authenticatie | Persoonlijk of zakelijk Microsoft-account | Verplicht Entra ID-account binnen de eigen tenant |
| UAC-prompts op Secure Desktop | Niet zichtbaar (zwart scherm voor helper) | Volledig ondersteund (*Elevation* tijdens sessie) |
| Rolgebaseerde toegang (RBAC) | Geen onderscheid tussen meekijken en bedienen | Fijnmazige Intune-rollen (View only, Take full control, Elevation) |
| Compliance-waarschuwing | Niet aanwezig | Waarschuwt de helper als het doelapparaat *Non-compliant* is |
| Auditlogging & rapportage | Zeer beperkt | Centrale sessielogs in het Intune Admin Center |

## Stappenplan en commando's

Controleer op een beheerde Windows-client of Quick Assist en/of Intune Remote Help aanwezig zijn en welke versie is geïnstalleerd.

```powershell safe
# Controleren of Quick Assist (Store-app) geïnstalleerd is
Get-AppxPackage -AllUsers -Name "*QuickAssist*" |
    Select-Object Name, Version, PackageFullName

# Controleren of Intune Remote Help (Win32-app) geïnstalleerd is
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
                 "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*" -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "*Remote Help*" } |
    Select-Object DisplayName, DisplayVersion, Publisher
```

Test daarnaast vanaf de client of de benodigde HTTPS-endpoints (poort 443) bereikbaar zijn zonder dat een firewall of proxy het verkeer blokkeert.

```powershell safe
# Netwerkbereikbaarheid testen voor Quick Assist en Remote Help
Test-NetConnection -ComputerName "remoteassistance.support.services.microsoft.com" -Port 443 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded

Test-NetConnection -ComputerName "remotehelp.microsoft.com" -Port 443 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

## Voorbeeld

Op een werkplek die is overgestapt op Intune Remote Help toont de controle zowel de geïnstalleerde client als de geslaagde netwerkverbinding.

```text output
DisplayName    DisplayVersion Publisher
-----------    -------------- ---------
Remote Help    10.0.22621.2506 Microsoft Corporation

ComputerName             RemotePort TcpTestSucceeded
------------             ---------- ----------------
remotehelp.microsoft.com        443             True
```

## Veelvoorkomende fouten

- **Zwart scherm bij een UAC-prompt in Quick Assist**: dit is standaard Windows-beveiliging (*Secure Desktop*) om te voorkomen dat niet-geautoriseerde tools met beheerrechten kunnen klikken. Schakel `PromptOnSecureDesktop` niet zomaar uit om dit te omzeilen, want dat verlaagt de beveiliging van de hele werkplek; gebruik voor beheertaken liever Intune Remote Help.
- **Remote Help werkt niet ondanks geldige licentie**: controleer in het Intune Admin Center onder *Tenant administration > Remote Help* of de functie expliciet op **Enabled** staat en of de servicedeskmedewerker de juiste RBAC-rechten (*Take full control* / *Elevation*) heeft.
- **Verouderde Quick Assist-app geblokkeerd door beleid**: als de Microsoft Store is geblokkeerd zonder Intune-uitrol van de Store-app, blijft Quick Assist op een verouderde versie hangen en weigert een verbinding op te zetten.
- **SSL-inspectie op Remote Help-verkeer**: deep packet inspection op `*.remotehelp.microsoft.com` kan het opbouwen van de sessie verstoren. Neem de Microsoft-endpoints op in de SSL-bypasslijst van de proxy.

## Controle achteraf

Voer een proefsessie uit tussen een servicedeskaccount en een standaard eindgebruikersaccount zonder lokale administratorrechten. Start op de client een actie die verhoging vereist (zoals `cmd` als administrator) en bevestig dat de helper bij Intune Remote Help de UAC-prompt kan zien en invullen, en dat de sessie daarna terug te vinden is onder *Tenant administration > Remote Help > Monitor* in Intune.

---
id: win-dep-windows-365-cloud-pc-clientbeheer
title: Windows 365 Cloud PC: edities, Intune-koppeling en clientbeheer
category: windows
subcategory: Apparaatbeheer en Intune
description: Begrijp de verschillen tussen Windows 365 Business en Enterprise, hoe Cloud PC's via Intune worden beheerd en hoe eindgebruikers veilig verbinding maken.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows 365, Microsoft Intune, Entra ID]
tags: [windows-365, cloud-pc, intune, windows-app, entra-id, provisioning-policy, vdi, werkplekbeheer]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-dep-autopilot-pre-provisioning-whiteglove, win-dep-intune-remoting-help-quick-assist, windows-werkplek-migratie-usmt-profieloverdracht-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Windows 365** streamt een gebruiker een persoonlijke, persistente Windows 11-werkplek (**Cloud PC**) vanuit de Microsoft-cloud naar een laptop, tablet of browser. In tegenstelling tot gedeelde sessiehosts heeft iedere gebruiker een eigen vaste virtuele machine met voorspelbare maandkosten. Voor een werkplekbeheerder is het belangrijk om het verschil tussen de Business- en Enterprise-editie te kennen, omdat dit bepaalt hoe uitrol, netwerk en Intune-beheer worden ingericht.

## Belangrijkste onderdelen en parameters

Hoewel de eindgebruiker in beide edities een persoonlijke Windows 11-desktop krijgt, verschillen het beheermodel en de integratiemogelijkheden sterk.

| Kenmerk | Windows 365 Business | Windows 365 Enterprise |
| --- | --- | --- |
| Doelgroep en limiet | Kleinere organisaties (maximaal 300 gebruikers) | Middelgrote en grote organisaties (geen limiet) |
| Beheerportaal | Microsoft 365 Admin Center | Volledig geïntegreerd in **Microsoft Intune** |
| Licentievereisten | Alleen Windows 365 Business-licentie | Windows 365 Enterprise + Windows 11 + Intune + Entra ID P1 |
| Uitrol via Provisioning Policy | Eenvoudige standaardinstellingen | Volledige Provisioning Policies, Custom Images en Gallery Images |
| Netwerkopties | Alleen Microsoft Hosted Network | Microsoft Hosted Network of eigen Azure Network Connection (ANC) |
| Intune-beleid en apps | Optioneel handmatig koppelen | Automatische inschrijving en volledig gelijk aan fysieke Intune-clients |

## Stappenplan en commando's

Eindgebruikers maken verbinding met hun Cloud PC via de officiële **Windows App** (op Windows, macOS, iOS of iPadOS) of rechtstreeks in een moderne browser via `https://windows365.microsoft.com`. Op een fysieke Windows 11-client kun je de Windows App uitrollen via Intune of controleren of deze al aanwezig is.

```powershell safe
# Controleren of de officiële Windows App (voor Windows 365 / AVD) geïnstalleerd is
Get-AppxPackage -AllUsers -Name "MicrosoftCorporationII.Windows365" |
    Select-Object Name, Version
```

Wanneer je als beheerder bent aangemeld *binnen* een Windows 365 Cloud PC, controleer je op exact dezelfde manier als op een fysieke Intune-werkplek de Entra ID-koppeling, de hardwarespecificaties (vCPU/RAM) en het gebruikte RDP-transportprotocol.

```powershell safe
# Hardwarespecificaties (vCPU en RAM) en fabrikant van de Cloud PC controleren
Get-CimInstance -ClassName Win32_ComputerSystem |
    Select-Object Name, Manufacturer, Model, NumberOfLogicalProcessors,
                  @{Name="RAM_GB";Expression={[math]::Round($_.TotalPhysicalMemory / 1GB, 0)}}

# Controleren of de sessie via UDP (sneller) of alleen TCP loopt
Get-WinEvent -LogName "Microsoft-Windows-RemoteDesktopServices-RdpCoreTS/Operational" -MaxEvents 10 |
    Where-Object { $_.Id -in 131, 162, 227 } |
    Select-Object TimeCreated, Id, Message
```

Controleer daarnaast de Entra ID- en Intune-koppeling op de Cloud PC.

```cmd safe
dsregcmd /status | findstr /i "AzureAdJoined DomainJoined MDMUrl"
```

## Voorbeeld

Op een 4 vCPU / 16 GB Windows 365 Enterprise Cloud PC toont de inspectie de virtuele hardware en de directe Entra ID-koppeling.

```text output
Name          Manufacturer          Model           NumberOfLogicalProcessors RAM_GB
----          ------------          -----           ------------------------- ------
CPC-jbakk-8X2 Microsoft Corporation Virtual Machine                         4     16

AzureAdJoined : YES
DomainJoined  : NO
MDMUrl        : https://enrollment.manage.microsoft.com/enrollmentserver/discovery.svc
```

## Veelvoorkomende fouten

- **Windows 365 Business kiezen terwijl Intune-beheer vereist is**: bij Business ontbreken Provisioning Policies, Custom Images en automatische Azure Network Connections. Gebruik voor zakelijk beheerde omgevingen met Intune altijd Windows 365 Enterprise.
- **Trage of haperende weergave door geblokkeerde UDP-shortpath**: als de firewall op kantoor of thuis alleen TCP 443 toestaat en UDP-verkeer (RDP Shortpath) blokkeert, voelt audio, video of Teams-gebruik merkbaar trager aan. Controleer de netwerkvereisten voor RDP Shortpath.
- **Geen Cloud PC zichtbaar na licentietoewijzing**: naast het toewijzen van de Windows 365 Enterprise-licentie moet de gebruiker ook lid zijn van de Entra ID-groep waaraan een **Provisioning Policy** in Intune is gekoppeld. Zonder policy wordt er geen Cloud PC aangemaakt.
- **Verkeerde tijdzone of taal op de Cloud PC**: stel taal en regio direct in via de Provisioning Policy in Intune, zodat nieuwe Cloud PC's meteen met de juiste Nederlandse of Engelse instellingen worden opgeleverd.

## Controle achteraf

Controleer in het Microsoft Intune Admin Center onder *Devices > Windows 365 > All Cloud PCs* of de status van het toestel op **Provisioned** staat en of de meest recente **Restore point** succesvol is aangemaakt. Laat de gebruiker daarna inloggen via de Windows App en test of OneDrive, Teams-audio en bedrijfsapplicaties direct beschikbaar zijn.
