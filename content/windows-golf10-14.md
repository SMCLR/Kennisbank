---
id: win-hw-modern-standby-s0-vs-s3-slaapstand
title: Modern Standby (S0 Low Power Idle) versus klassieke S3-slaapstand controleren met powercfg /a
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer of een Windows 11-laptop Modern Standby (S0) of klassieke S3-slaapstand gebruikt en spoor hoog accuverbuik tijdens slaapstand op met powercfg.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerCfg, ACPI, Energiebeheer]
tags: [modern-standby, s0-low-power-idle, s3-slaapstand, powercfg, sleepstudy, accuverbruik, slaapstand, laptop, energiebeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powercfg-batterij-slaapstand, windows-hibernation-sluimerstand-hiberfil-beheren, windows-laptop-batterij-kalibratie-slijtage-beoordelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows 11-laptops gebruiken vrijwel standaard Modern Standby (S0 Low Power Idle) in plaats van de klassieke S3-slaapstand. Waar S3 het systeem volledig pauzeert met alleen voeding op het RAM-geheugen, blijft een Modern Standby-systeem op laag vermogen actief om netwerkverbindingen, updates of pushmeldingen te verwerken. Wanneer een laptop warm wordt in een tas of 's nachts veel acculading verliest, moet je eerst vaststellen welke slaapstand de firmware ondersteunt en welke component het systeem wakker houdt.

## Belangrijkste onderdelen en parameters

Het verschil tussen S0 Low Power Idle en S3 wordt bepaald door de UEFI-firmware en de ACPI-tabellen van de fabrikant. Met `powercfg` controleer je direct welke energiestatussen beschikbaar zijn en waarom andere standen zijn uitgeschakeld.

| Status of opdracht | Betekenis | Kenmerk in de praktijk |
| --- | --- | --- |
| `Standby (S0 Low Power Idle) Network Connected` | Modern Standby met actieve netwerkverbinding | Direct ontwaken, maar hoger risico op accuverbruik door achtergrondtaken |
| `Standby (S0 Low Power Idle) Network Disconnected` | Modern Standby zonder netwerkactiviteit | Lagere accubelasting, aanbevolen op zakelijke laptops op accu |
| `Standby (S3)` | Klassieke Suspend-to-RAM | Zeer laag verbruik, maar tragere hervatting en vaak niet meer aanwezig in UEFI |
| `Hibernate` | Sluimerstand (S4) naar `hiberfil.sys` | Geen accuverbruik, geschikt voor langdurig transport in een laptoptas |
| `powercfg /a` | Toont beschikbare en geblokkeerde slaapstanden | Eerste diagnostische stap bij slaapstandproblemen |
| `powercfg /sleepstudy` | Genereert een HTML-rapport van S0-sessies | Toont per sessie welke driver of app DRIPS (diepe slaap) blokkeerde |

## Stappenplan en commando's

Controleer eerst welke slaapstanden door de hardware en Windows worden ondersteund.

```cmd safe
powercfg /a
```

Genereer daarna een Sleep Study-rapport om over de afgelopen dagen te zien hoeveel procent van de slaaptijd het systeem daadwerkelijk in de diepste energiebesparingsstand (DRIPS) bleef.

```powershell change admin
# Sleep Study-rapport genereren en openen
$rapport = "C:\Temp\sleepstudy-report.html"
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
powercfg /sleepstudy /output $rapport
Start-Process $rapport
```

Wil je netwerkactiviteit tijdens Modern Standby op accu uitschakelen zodat achtergrondtaken de laptop niet onnodig wakker maken, pas dan de instelling voor het actieve energieschema aan.

```powershell change admin
# Netwerkverbinding in Modern Standby uitschakelen op accu (DC)
# Subgroep: SUB_NONE, Instelling: F15576E8-98B7-4186-B944-EAFA664402D9 (0 = Uitgeschakeld, 1 = Ingeschakeld)
powercfg /setdcvalueindex SCHEME_CURRENT SUB_NONE F15576E8-98B7-4186-B944-EAFA664402D9 0
powercfg /setactive SCHEME_CURRENT
```

## Voorbeeld

Onderstaande uitvoer van `powercfg /a` op een zakelijke Windows 11-laptop laat zien dat Modern Standby actief is en dat S3 door de firmware niet wordt ondersteund.

```text output
The following sleep states are available on this system:
    Standby (S0 Low Power Idle) Network Connected
    Hibernate
    Fast Startup

The following sleep states are not available on this system:
    Standby (S1)
        The system firmware does not support this standby state.
    Standby (S2)
        The system firmware does not support this standby state.
    Standby (S3)
        The system firmware does not support this standby state.
        This standby state is disabled when S0 low power idle is supported.
    Hybrid Sleep
        Standby (S3) is not available.
```

## Veelvoorkomende fouten

- **S3 forceren via `PlatformAoAcOverride` in het register**: op recente laptops ontbreekt S3-ondersteuning in de UEFI-firmware volledig; forceren leidt tot crashes, zwarte schermen bij hervatten of een systeem dat helemaal niet meer slaapt.
- **Netstroom afkoppelen terwijl de laptop al in slaapstand staat**: sommige systemen schakelen dan pas laat over van AC- naar DC-beleid, waardoor achtergrondtaken doorlopen in een afgesloten tas. Koppel eerst de oplader los en sluit daarna pas het deksel, of stel na 30 minuten slaapstand automatisch sluimerstand (`Hibernate`) in.
- **Verouderde Wi-Fi-, audio- of SSD-drivers**: één driver die geen D3-energiestatus ondersteunt voorkomt dat de CPU in DRIPS komt. In het Sleep Study-rapport staat zo'n component rood gemarkeerd als `Top Offender`.

## Controle achteraf

Controleer na het aanpassen van de netwerkinstelling voor Modern Standby of de status in `powercfg /a` is gewijzigd en verifieer de ingestelde DC-waarde.

```powershell safe
powercfg /a
powercfg /qh SCHEME_CURRENT SUB_NONE F15576E8-98B7-4186-B944-EAFA664402D9
```
---
id: win-hw-gpu-hybrid-optimus-voorkeur-app
title: Specifieke applicaties toewijzen aan de geïntegreerde of dedicated GPU in Windows 11
category: windows
subcategory: Windows 11 Beheer
description: Configureer in Windows 11 per applicatie of deze de geïntegreerde GPU (iGPU) of de dedicated GPU (dGPU) gebruikt via Instellingen en PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, DirectX, GPU, PowerShell]
tags: [gpu, optimus, hybrid-graphics, igpu, dgpu, grafische-instellingen, directx, laptop, prestaties, energiebesparing]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-dxdiag-grafische-audio-diagnose-client, win-hw-dockingstation-displaylink-vs-dp-alt, win-hw-modern-standby-s0-vs-s3-slaapstand]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zakelijke laptops met hybride grafische architectuur (zoals NVIDIA Optimus of AMD Switchable Graphics) beschikken over twee grafische processors: een energiezuinige geïntegreerde GPU (iGPU) voor dagelijks kantoorwerk en een krachtige dedicated GPU (dGPU) voor CAD, videobewerking of 3D-visualisatie. Soms kiest Windows automatisch de verkeerde GPU, waardoor een zware applicatie traag reageert of een eenvoudige browser juist de accu snel leegtrekt. Door per applicatie de GPU-voorkeur vast te leggen houd je grip op zowel prestaties als accuduur.

## Belangrijkste onderdelen en parameters

Sinds Windows 10 versie 2004 en in Windows 11 beheert het besturingssysteem zelf de GPU-toewijzing centraal, boven de oude leverancierspanelen (zoals het NVIDIA Configuratiescherm). Deze voorkeuren worden per gebruiker opgeslagen in `HKCU:\Software\Microsoft\DirectX\UserGpuPreferences`.

| Instelling in Windows 11 | Registerwaarde (`GpuPreference`) | Gedrag |
| --- | --- | --- |
| Laat Windows beslissen | `0` (of geen vermelding) | Windows kiest automatisch op basis van energiestatus en applicatietype |
| Energiebesparing | `1` | Forceert de energiezuinige geïntegreerde GPU (iGPU) |
| Hoge prestaties | `2` | Forceert de krachtige dedicated GPU (dGPU) |
| Specifieke GPU kiezen (Windows 11) | `GpuPreference=2;...` | Koppelt de applicatie aan een expliciet geselecteerde adapter |

## Stappenplan en commando's

Inventariseer eerst welke grafische adapters in het systeem aanwezig zijn en controleer of beide actief zijn zonder stuurprogramma-fouten.

```powershell safe
Get-CimInstance -ClassName Win32_VideoController |
    Select-Object Name, Status, DriverVersion, AdapterCompatibility
```

Open het grafische voorkeurenscherm in Windows 11 rechtstreeks om handmatig een bureaublad-app (`.exe`) of Microsoft Store-app toe te voegen.

```cmd safe
start ms-settings:display-advancedgraphics
```

Voor herhaalbare uitrol of snelle configuratie per gebruiker kun je de GPU-voorkeur voor een specifiek uitvoerbaar bestand rechtstreeks via PowerShell in het gebruikersregister vastleggen.

```powershell change
# Wijs een applicatie expliciet toe aan de dedicated GPU (Hoge prestaties = 2)
$regPad = "HKCU:\Software\Microsoft\DirectX\UserGpuPreferences"
$appPad = "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"

if (-not (Test-Path $regPad)) {
    New-Item -Path $regPad -Force | Out-Null
}

Set-ItemProperty -Path $regPad -Name $appPad -Value "GpuPreference=2;" -Type String
```

## Voorbeeld

Hieronder zie je de uitvoer van de grafische adapters op een mobiel werkstation met zowel Intel Iris Xe Graphics als een NVIDIA RTX-adapter, gevolgd door de opgeslagen voorkeuren.

```text output
Name                                Status DriverVersion   AdapterCompatibility
----                                ------ -------------   --------------------
Intel(R) Iris(R) Xe Graphics        OK     31.0.101.5333   Intel Corporation
NVIDIA RTX A1000 6GB Laptop GPU     OK     32.0.15.6094    NVIDIA
```

## Veelvoorkomende fouten

- **De verkeerde `.exe` selecteren bij launchers**: bij software die via een launcher start (zoals CAD-suites of browsers) moet je het daadwerkelijke hoofdproces toevoegen, niet de launcher-snelkoppeling. Controleer het exacte pad via Taakbeheer > Details > Bestandslocatie openen.
- **Alleen het NVIDIA Configuratiescherm aanpassen**: Windows 11 overschrijft de programmavoorkeuren van het NVIDIA Configuratiescherm. Stel de voorkeur daarom altijd in via Windows Instellingen of `UserGpuPreferences`.
- **De applicatie niet herstarten**: een reeds geopende applicatie wisselt niet live van GPU; sluit het proces volledig af en start het opnieuw.
- **Extern scherm aangesloten op een directe dGPU-uitgang**: op sommige laptops is de HDMI- of USB-C-poort fysiek verbonden met de dGPU, waardoor de dGPU altijd actief blijft zolang die monitor is aangesloten.

## Controle achteraf

Controleer of de voorkeur correct in het register staat en verifieer in Taakbeheer (tabblad `Details`, kolom `GPU-engine`) tijdens het uitvoeren van de app of deze op `GPU 0` (meestal iGPU) of `GPU 1` (meestal dGPU) draait.

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\DirectX\UserGpuPreferences"
```
---
id: win-hw-usb4-thunderbolt-beheer-snelheid
title: USB4 en Thunderbolt 3/4 hubs, bandbreedte en apparaatgoedkeuring in Windows 11 controleren
category: windows
subcategory: Apparaatbeheer en Intune
description: Inspecteer USB4- en Thunderbolt 3/4-verbindingen, tunnels en beveiligingsinstellingen in Windows 11 om problemen met docks, externe schijven en schermen op te lossen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, USB4, Thunderbolt, PnP]
tags: [usb4, thunderbolt, usb-c, bandbreedte, dma-beveiliging, connection-manager, dockingstation, pnpdevice, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-hw-dockingstation-displaylink-vs-dp-alt, windows-externe-monitor-dock-diagnose, windows-device-manager-hardware-id-onderzoek]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

USB4 en Thunderbolt 3/4 gebruiken dezelfde USB-C-connector, maar bieden veel hogere bandbreedte (tot 40 Gbps) en ondersteunen PCIe-, DisplayPort- en USB-tunneling over één kabel. Wanneer een extern dockingstation, 4K-monitor of NVMe-behuizing niet de verwachte snelheid haalt of niet wordt herkend, ligt de oorzaak vaak bij de kabel, de USB4 Connection Manager, DMA-beveiliging (Kernel DMA Protection) of een ontbrekende goedkeuring in de firmware.

## Belangrijkste onderdelen en parameters

Windows 11 beheert moderne USB4- en Thunderbolt 4-controllers via de ingebouwde USB4 Connection Manager (`USB4HostRouter` en `USB4DeviceRouter`), zonder dat de oude Thunderbolt Control Center-app nodig is.

| Onderdeel | Functie | Aandachtspunt bij diagnose |
| --- | --- | --- |
| USB4 Host Router | Beheert de USB4/Thunderbolt-controller op het moederbord | Moet status `OK` hebben in Apparaatbeheer onder `Universal Serial Bus controllers` |
| USB4 Root Device Router | Vertegenwoordigt de aangesloten USB4-hub of dock | Ontbreekt als het dock terugvalt op gewone USB 3.x (bijvoorbeeld door een verkeerde kabel) |
| PCIe-tunneling | Zorgt voor directe PCIe-toegang (eGPU, snelle NVMe, 10GbE) | Kan geblokkeerd worden door Kernel DMA Protection bij vergrendeld scherm |
| Kernel DMA Protection | Beveiligt geheugen tegen ongeautoriseerde DMA-toegang via Thunderbolt | Vervangt op moderne systemen de handmatige Thunderbolt-apparaatgoedkeuring |
| Instellingen > USB4-hubs | Toont topologie, poorten en ondersteunde tunneling | Alleen zichtbaar op systemen met een Windows USB4 Connection Manager |

## Stappenplan en commando's

Open eerst het speciale USB4-overzicht in Windows 11 om de aangesloten hubs, routers en eventuele verbindingswaarschuwingen te bekijken.

```cmd safe
start ms-settings:usb
```

Inventariseer via PowerShell alle USB4- en Thunderbolt-apparaten en controleer of er stuurprogramma- of configuratiefouten aanwezig zijn.

```powershell safe
Get-PnpDevice | Where-Object {
    $_.FriendlyName -match "USB4|Thunderbolt" -or $_.Class -eq "USB4"
} | Select-Object Status, Class, FriendlyName, InstanceId | Format-Table -AutoSize
```

Controleer daarnaast of Kernel DMA Protection actief is op het werkstation, omdat dit bepaalt hoe Windows met vergrendelde PCIe-apparaten omgaat.

```powershell safe
# Controleer DMA-beveiligingsstatus via msinfo32-eigenschappen of Device Guard
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object SecurityServicesRunning, AvailableSecurityProperties
```

Als een aangesloten dock of externe SSD blijft hangen in een foutstatus, kun je aangesloten USB-apparaten en hun probleemcodes via `pnputil` controleren.

```cmd safe
pnputil /enum-devices /connected /problem
```

## Voorbeeld

Onderstaande PowerShell-uitvoer toont een gezonde USB4-hostcontroller met een aangesloten USB4-dockingstation op Windows 11.

```text output
Status Class FriendlyName                       InstanceId
------ ----- ------------                       ----------
OK     USB   USB4(TM) Host Router (Microsoft)   PCI\VEN_8086&DEV_9A1B&SUBSYS_...
OK     USB   USB4(TM) Root Device Router        USB4\ROOT_DEVICE_ROUTER\4&1A2B3C4D&0
OK     USB   USB4(TM) Device Router (Dock)      USB4\DEVICE_ROUTER\5&2B3C4D5E&0
```

## Veelvoorkomende fouten

- **Oplaadkabel in plaats van gecertificeerde USB4/Thunderbolt-kabel**: een standaard USB-C-oplaadkabel ondersteunt vaak alleen USB 2.0 (480 Mbps) en geen DisplayPort- of PCIe-tunneling. Gebruik altijd een kabel met het 40 Gbps- of Thunderbolt-logo.
- **Verkeerde USB-C-poort op de laptop**: niet elke USB-C-poort op een laptop is een USB4/Thunderbolt-poort; soms ondersteunt alleen de poort met het bliksemsymbool volledige tunneling.
- **Apparaat pas bruikbaar na inloggen**: door Kernel DMA Protection worden PCIe-apparaten op een Thunderbolt-dock op het vergrendelscherm bewust pas vrijgegeven nadat de gebruiker zich aanmeldt.
- **Oude Intel Thunderbolt Control Center installeren op een USB4-systeem**: op Windows 11-laptops met Microsoft USB4 Connection Manager hoort de oude Thunderbolt-beheertool niet meer gebruikt te worden; deze toont dan vaak een lege lijst.

## Controle achteraf

Verifieer na het wisselen van kabel of poort of het apparaat als `USB4 Device Router` met status `OK` verschijnt en of `pnputil /enum-devices /connected /problem` geen fouten meer meldt.

```powershell safe
Get-PnpDevice | Where-Object { $_.FriendlyName -match "USB4|Thunderbolt" -and $_.Status -ne "OK" }
```
---
id: win-hw-bluetooth-le-audio-codecs-windows11
title: Bluetooth-profielen (A2DP vs HFP) en Bluetooth LE Audio op Windows 11 beheren
category: windows
subcategory: Windows 11 Beheer
description: Los slechte geluidskwaliteit bij Bluetooth-headsets in vergaderingen op door het verschil tussen A2DP, HFP en Bluetooth LE Audio op Windows 11 te begrijpen en beheren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Bluetooth, Audio]
tags: [bluetooth, a2dp, hfp, le-audio, headset, geluidskwaliteit, teams, microfoon, codecs, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-bluetooth-koppeling-diagnose, windows-audio-uitvoer-invoer-diagnose, win-hw-audio-exclusieve-modus-spatial-sound]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelgehoorde klacht op Windows-werkplekken is dat een Bluetooth-headset uitstekend klinkt tijdens het luisteren naar muziek, maar plotseling dof en blikkerig klinkt zodra Microsoft Teams, Zoom of een ander belprogramma opent. Dit wordt veroorzaakt door de omschakeling tussen klassieke Bluetooth-profielen (A2DP en HFP). Met de komst van Bluetooth LE Audio in Windows 11 wordt deze beperking op compatibele hardware grotendeels opgelost.

## Belangrijkste onderdelen en parameters

Klassieke Bluetooth kan over één profiel geen hoogwaardige stereogeluid en microfoonspoor tegelijk verzenden. Windows schakelt daarom automatisch tussen profielen zodra een app de microfoon aanspreekt.

| Profiel / technologie | Richting en kwaliteit | Gebruikssituatie |
| --- | --- | --- |
| A2DP (Advanced Audio Distribution Profile) | Alleen uitvoer, stereo hoge kwaliteit (SBC, AAC) | Muziek, video's en eenrichtingsaudio zonder microfoon |
| HFP (Hands-Free Profile) | Tweerichtingsverkeer (uitvoer + microfoon), lage bandbreedte (mono) | Vergaderingen en bellen via klassieke Bluetooth-headsets |
| Bluetooth LE Audio (LC3-codec) | Tweerichtingsverkeer met hogere kwaliteit en lager stroomverbruik | Alleen op Windows 11 (22H2+) met LE Audio-compatibele Bluetooth-adapter, driver en headset |
| `bthserv` (Bluetooth Support Service) | Kernservice voor Bluetooth-koppeling en profielen | Moet draaien (`Running`) voor correcte profielonderhandeling |

## Stappenplan en commando's

Controleer eerst de status van de Bluetooth-service en inventariseer welke Bluetooth-apparaten en audio-eindpunten actief zijn.

```powershell safe
Get-Service -Name bthserv, BTAGService -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType

Get-PnpDevice -Class Bluetooth | Where-Object { $_.Status -eq "OK" } |
    Select-Object FriendlyName, InstanceId | Format-Table -AutoSize
```

Controleer vervolgens welke audio-eindpunten door de Bluetooth-headset zijn aangemaakt. Je ziet bij klassieke headsets vaak zowel een stereo-weergave als een Hands-Free-eindpunt.

```powershell safe
Get-PnpDevice -Class AudioEndpoint | Where-Object { $_.Status -eq "OK" } |
    Select-Object FriendlyName, InstanceId | Format-Table -AutoSize
```

Open het klassieke geluidsvenster of de Windows 11 Bluetooth-instellingen om te controleren of `LE Audio gebruiken wanneer beschikbaar` aanwezig is, of om de Hands-Free-microfoon uit te schakelen wanneer de gebruiker een aparte bureaumicrofoon of laptopmicrofoon gebruikt.

```cmd safe
start ms-settings:bluetooth
start mmsys.cpl
```

## Voorbeeld

Hieronder zie je een voorbeeld van de audio-eindpunten waarbij een Bluetooth-headset actief is en zowel een weergave- als opname-eindpunt registreert.

```text output
FriendlyName                                          InstanceId
------------                                          ----------
Hoofdtelefoon (WH-1000XM5)                            SWD\MMDEVAPI\{0.0.0.00000000}.{...}
Headset (WH-1000XM5)                                  SWD\MMDEVAPI\{0.0.1.00000000}.{...}
Luidsprekers (Realtek(R) Audio)                       SWD\MMDEVAPI\{0.0.0.00000000}.{...}
Microfoonmatrix (Intel Smart Sound Technology)        SWD\MMDEVAPI\{0.0.1.00000000}.{...}
```

## Veelvoorkomende fouten

- **Verwachten dat A2DP en de Bluetooth-microfoon tegelijk werken**: bij klassieke Bluetooth is dit technisch onmogelijk. Wil je stereogeluid behouden tijdens vergaderingen zonder LE Audio, kies dan in Teams de laptop- of USB-microfoon als invoerapparaat in plaats van de Bluetooth-microfoon.
- **LE Audio-schakelaar ontbreekt in Windows 11**: voor LE Audio zijn zowel een Bluetooth 5.2/5.3-radio met specifieke driverondersteuning (zoals recente Intel Wireless Bluetooth + Intel Smart Sound Technology-drivers) als een LE Audio-headset vereist.
- **Hands-Free Telephony-service per ongeluk volledig uitschakelen**: als je de Hands-Free-service in de apparaateigenschappen uitschakelt, werkt de microfoon van de headset helemaal niet meer. Gebruik dit alleen bewust wanneer de headset uitsluitend voor luisteren wordt ingezet.
- **Verouderde Bluetooth-driver van Windows Update**: installeer bij krakende audio of wegvallende profielen de nieuwste Bluetooth- en audiodriver van de laptopfabrikant.

## Controle achteraf

Test het geluid in een vergaderapp (bijvoorbeeld een testgesprek in Teams) en controleer via `mmsys.cpl` of het gewenste standaard communicatieapparaat en invoerapparaat actief blijven zonder terugval naar doffe mono-audio.

```powershell safe
Get-PnpDevice -Class Bluetooth | Where-Object { $_.Status -ne "OK" }
```
---
id: win-hw-audio-exclusieve-modus-spatial-sound
title: Geluidsproblemen door exclusieve modus, sample rate en audio-enhancements in Windows 11 oplossen
category: windows
subcategory: Diagnostiek en Herstel
description: Verhelp haperend, vervormd of volledig wegvallend geluid op Windows 11 door exclusieve modus, sample rate, ruimtelijk geluid en audioverbeteringen te diagnosticeren.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Audio, WASAPI]
tags: [audio, exclusieve-modus, sample-rate, audio-enhancements, spatial-sound, wasapi, audiosrv, geluid, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-audio-uitvoer-invoer-diagnose, windows-dxdiag-grafische-audio-diagnose-client, win-hw-bluetooth-le-audio-codecs-windows11]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer één applicatie (zoals een vergadertool, DAW of spraakherkenningsprogramma) het geluid van alle andere programma's blokkeert, of wanneer geluid kraakt, te snel afspeelt of wegvalt na een Windows-update, ligt de oorzaak vaak in de geavanceerde audio-instellingen van het eindpunt. Vooral de exclusieve modus (WASAPI Exclusive Mode), afwijkende sample rates en audio-enhancements (APO's van fabrikanten) veroorzaken in de praktijk conflicten.

## Belangrijkste onderdelen en parameters

Elke audio-uitgang en -ingang in Windows heeft eigen instellingen voor formaat, exclusieve toegang en nabewerking.

| Instelling | Locatie | Effect bij problemen |
| --- | --- | --- |
| Exclusieve modus (`Toepassingen toestaan exclusieve controle te nemen`) | `mmsys.cpl` > Eigenschappen > Geavanceerd | Eén app claimt de audio-engine volledig, waardoor andere apps geen geluid meer kunnen afspelen |
| Standaardindeling (Sample rate / bitdiepte) | Instellingen > Geluid > Apparaat > Indeling | Te hoge waarden (zoals 32-bit 192 kHz) veroorzaken gekraak of stilte in Teams en browsers; 16/24-bit 48000 Hz is de veilige standaard |
| Audioverbeteringen (`Audio Enhancements`) | Instellingen > Geluid > Apparaat > Audio verbeteren | Derdepartij-APO's (Dolby, Waves, Realtek) kunnen na updates vastlopen of vervorming veroorzaken |
| Ruimtelijk geluid (`Spatial Sound`) | Instellingen > Geluid > Apparaat > Ruimtelijk geluid | Virtuele surround (Windows Sonic / Dolby Atmos) kan spraak in vergaderingen hol of onverstaanbaar maken |

## Stappenplan en commando's

Controleer eerst of de Windows-audioservices actief zijn en herstart ze indien het audiosysteem volledig is vastgelopen.

```powershell change admin
# Status controleren en audioservices herstarten
Get-Service -Name Audiosrv, AudioEndpointBuilder | Select-Object Name, Status, StartType
Restart-Service -Name AudioEndpointBuilder -Force
Restart-Service -Name Audiosrv -Force
```

Open zowel de moderne geluidsinstellingen als het klassieke geluidsvenster om audioverbeteringen uit te schakelen, de sample rate op 48000 Hz te zetten en de exclusieve modus uit te vinken.

```cmd safe
start ms-settings:sound
start mmsys.cpl
```

Inspecteer via PowerShell alle actieve audio-eindpunten en geluidscontrollers om te zien of een stuurprogramma een foutstatus meldt.

```powershell safe
Get-PnpDevice -Class MEDIA, AudioEndpoint |
    Where-Object { $_.Present -eq $true } |
    Select-Object Status, Class, FriendlyName | Format-Table -AutoSize
```

## Voorbeeld

Hieronder zie je een overzicht van de belangrijkste audioservices en actieve geluidsapparaten op een goed functionerend Windows 11-systeem.

```text output
Name                 Status  StartType
----                 ------  ---------
AudioEndpointBuilder Running Automatic
Audiosrv             Running Automatic

Status Class         FriendlyName
------ -----         ------------
OK     MEDIA         Realtek(R) Audio
OK     MEDIA         Intel(R) Display Audio
OK     AudioEndpoint Luidsprekers (Realtek(R) Audio)
OK     AudioEndpoint Microfoonmatrix (Intel Smart Sound Technology)
```

## Veelvoorkomende fouten

- **Exclusieve modus ingeschakeld laten bij vergader- of belsoftware**: een softphone of opnameprogramma kan het apparaat vergrendelen zodat systeemgeluiden, browser-audio of een tweede app stil blijven. Schakel op tabblad `Geavanceerd` beide vinkjes bij exclusieve modus uit.
- **Sample rate verhogen naar 96 kHz of 192 kHz op zakelijke werkplekken**: communicatie-apps en USB-docks verwachten vrijwel altijd 48000 Hz (dvd-kwaliteit). Hogere standen bieden geen hoorbaar voordeel in spraak en geven vaker buffer-underruns.
- **Audioverbeteringen vergeten uit te schakelen op de microfoon**: niet alleen de luidspreker, maar ook de microfoon heeft een eigen schakelaar voor audioverbeteringen. Als gesprekspartners je robotachtig of wegvallend horen, zet dan ook de verbeteringen op het invoerapparaat uit.
- **Alleen `Audiosrv` herstarten zonder `AudioEndpointBuilder`**: bij een vastgelopen audio-eindpunt moet eerst `AudioEndpointBuilder` opnieuw worden opgestart zodat Windows alle eindpunten opnieuw opbouwt.

## Controle achteraf

Speel na het uitschakelen van exclusieve modus en audioverbeteringen tegelijkertijd audio af in twee verschillende applicaties (bijvoorbeeld een browser en het Windows-testgeluid in `mmsys.cpl`) en controleer of het geluid helder blijft zonder haperingen.

```powershell safe
Get-Service -Name Audiosrv, AudioEndpointBuilder | Select-Object Name, Status
```
---
id: win-hw-webcam-meerdere-apps-camera-studio
title: Windows Studio Effects, camera-privacyrechten en virtuele webcams beheren in Windows 11
category: windows
subcategory: Windows 11 Beheer
description: Beheer Windows Studio Effects, privacyrechten en het gelijktijdig gebruik van webcams met FrameServer en virtuele camera's in Windows 11.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Camera, FrameServer, Privacy]
tags: [webcam, camera, windows-studio-effects, frameserver, privacyrechten, virtuele-webcam, npu, teams, windows-11]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-camera-microfoon-toegang, win-hw-fingerprint-ir-camera-biometrie-wbf, windows-device-manager-hardware-id-onderzoek]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows 11-werkplekken gebruiken medewerkers hun webcam niet alleen voor één vergaderapp, maar soms ook in combinatie met Windows Studio Effects (achtergrondvervaging, oogcontact, automatische kadrering op een NPU) of virtuele webcams (zoals OBS Virtual Camera). Wanneer een camera zwart beeld geeft, bezet blijft door een andere applicatie of geblokkeerd wordt door privacybeleid, moet je gericht de privacyrechten, de Windows Camera Frame Server (`FrameServer`) en de camera-instellingen controleren.

## Belangrijkste onderdelen en parameters

Windows 11 verwerkt moderne webcamstreams via de Windows Camera Frame Server-service (`FrameServer`). Deze service maakt het mogelijk dat het systeem en bepaalde functies camerastreams delen en effecten op systeemniveau toepassen.

| Onderdeel | Functie | Belangrijk aandachtspunt |
| --- | --- | --- |
| `FrameServer` (Windows Camera Frame Server) | Beheert en deelt camerastreams tussen stuurprogramma en apps | Wanneer deze service vastloopt geeft elke app zwart beeld of foutcode `0xA00F4244` |
| Windows Studio Effects | Hardwareversnelde effecten (achtergrondonscherpte, oogcontact) | Vereist een geschikte NPU en compatibele cameradriver; instelbaar via Snelle instellingen of Instellingen > Camera's |
| Camera-privacyrechten (`ConsentStore\webcam`) | Bepaalt of systeem, Store-apps en bureaublad-apps toegang hebben | Kan centraal door Intune of Groepsbeleid zijn vergrendeld |
| Meerdere apps toestaan (`Camera-opties` in Windows 11 24H2+) | Laat meerdere apps tegelijk de fysieke camera gebruiken | In te schakelen onder Geavanceerde camera-opties van het specifieke apparaat |

## Stappenplan en commando's

Controleer eerst welke camera's (inclusief eventuele IR- en virtuele camera's) door Windows worden herkend en of de `FrameServer`-service actief is.

```powershell safe
Get-PnpDevice -Class Camera, Image | Where-Object { $_.Present -eq $true } |
    Select-Object Status, Class, FriendlyName | Format-Table -AutoSize

Get-Service -Name FrameServer, FrameServerMonitor -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Controleer daarna de cameratoegang in het register voor de huidige gebruiker, inclusief toegang voor klassieke bureaublad-apps (`NonPackaged`).

```powershell safe
$pad = "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\webcam"
Get-ItemProperty -Path $pad | Select-Object Value
Get-ItemProperty -Path "$pad\NonPackaged" -ErrorAction SilentlyContinue | Select-Object Value
```

Open de camera- en privacy-instellingen in Windows 11 om Windows Studio Effects of geavanceerde camera-opties te configureren, of herstart de `FrameServer`-service als de webcam bezet blijft.

```powershell change admin
# Camera Frame Server herstarten bij zwart beeld of vastgelopen stream
Restart-Service -Name FrameServer -Force
```

```cmd safe
start ms-settings:privacy-webcam
start ms-settings:camera
```

## Voorbeeld

Onderstaande uitvoer laat een laptop zien met een reguliere webcam, een Windows Hello IR-camera en een actieve `FrameServer`-service.

```text output
Status Class  FriendlyName
------ -----  ------------
OK     Camera Integrated Webcam
OK     Camera Integrated IR Camera

Name               Status  StartType
----               ------  ---------
FrameServer        Running Manual
FrameServerMonitor Running Manual
```

## Veelvoorkomende fouten

- **Fysieke privacy-shutter of functietoets vergeten**: op veel zakelijke laptops (Lenovo, HP, Dell) blokkeert een schuifje of een Fn-toets de camera op hardwareniveau, terwijl de camera in Apparaatbeheer wel gewoon `OK` meldt.
- **Dubbele achtergrondvervaging actief**: wanneer zowel Windows Studio Effects als de achtergrondvervaging in Microsoft Teams tegelijk aanstaan, daalt de beeldkwaliteit en stijgt het CPU-/GPU-verbruik onnodig. Kies één van beide.
- **Virtuele webcam geselecteerd als standaardcamera**: als OBS Virtual Camera of een andere virtuele bron is ingesteld als standaardapparaat maar het achterliggende programma niet draait, zien deelnemers alleen een logo of zwart scherm.
- **Cameratoegang voor bureaublad-apps uitgeschakeld**: de hoofdschakelaar voor cameratoegang kan aan staan terwijl `Bureaublad-apps toegang geven tot uw camera` uit staat, waardoor Teams of browsers toch geen beeld krijgen.

## Controle achteraf

Test de camera na de aanpassing in de Windows Camera-app (`microsoft.windows.camera:`) en controleer of het beeld direct verschijnt en of eventuele Studio Effects reageren.

```cmd safe
start microsoft.windows.camera:
```
---
id: win-hw-nvme-ssd-gezondheid-oververhitting
title: NVMe SSD-temperatuur, throttling en SMART-waarschuwingen controleren op Windows-laptops
category: windows
subcategory: Opslag en Bestanden
description: Lees NVMe SSD-temperatuur, slijtagepercentage en SMART-fouttellers direct uit via PowerShell om oververhitting, throttling en dreigende schijfuitval op tijd te signaleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NVMe, Storage, PowerShell]
tags: [nvme, ssd, smart, temperatuur, throttling, schijfgezondheid, wear-level, storagereliabilitycounter, opslag, laptop]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-device-manager-hardware-id-onderzoek, win-hw-modern-standby-s0-vs-s3-slaapstand]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In dunne Windows 11-laptops zitten NVMe-SSD's vaak dicht bij de processor of zonder dikke heatsink. Wanneer een NVMe-schijf te warm wordt (doorgaans boven de 70 °C), grijpt de SSD-controller in met thermal throttling: de lees- en schrijfsnelheid zakt sterk in om schade te voorkomen. Daarnaast kunnen toenemende lees- of schrijffouten en een hoog slijtagepercentage (wear) wijzen op een naderend defect. Met de ingebouwde Storage-module van PowerShell lees je deze waarden uit zonder extra software te installeren.

## Belangrijkste onderdelen en parameters

De cmdlets `Get-PhysicalDisk` en `Get-StorageReliabilityCounter` halen gezondheids- en telemetriegegevens op uit het NVMe-stuurprogramma en de SMART-logboeken van de schijf.

| Eigenschap | Cmdlet | Betekenis en richtwaarde |
| --- | --- | --- |
| `HealthStatus` | `Get-PhysicalDisk` | `Healthy`, `Warning` of `Unhealthy`; elke status anders dan `Healthy` vereist directe back-up |
| `Temperature` | `Get-StorageReliabilityCounter` | Actuele schijftemperatuur in graden Celsius; normaal 30-55 °C, vanaf ~70 °C risico op throttling |
| `TemperatureMax` | `Get-StorageReliabilityCounter` | Hoogst gemeten temperatuur of drempelwaarde volgens de controller |
| `Wear` | `Get-StorageReliabilityCounter` | Slijtagepercentage van het NAND-geheugen (0 = nieuw, 100 = nominale levensduur bereikt) |
| `ReadErrorsTotal` / `WriteErrorsTotal` | `Get-StorageReliabilityCounter` | Aantal opgetreden lees- en schrijffouten; moet idealiter `0` zijn |
| `PowerOnHours` | `Get-StorageReliabilityCounter` | Totaal aantal bedrijfsuren van de SSD |

## Stappenplan en commando's

Start PowerShell als administrator (noodzakelijk voor `Get-StorageReliabilityCounter`) en vraag direct de algemene status en de gedetailleerde SMART-tellers van alle NVMe-schijven op.

```powershell safe admin
# Overzicht van alle fysieke schijven en hun gezondheidsstatus
Get-PhysicalDisk | Select-Object DeviceId, FriendlyName, BusType, MediaType, HealthStatus, OperationalStatus |
    Format-Table -AutoSize
```

Lees daarna de temperatuur, slijtage en fouttellers per NVMe-schijf uit.

```powershell safe admin
# Temperatuur, wear en fouttellers uitlezen van alle NVMe-schijven
Get-PhysicalDisk | Where-Object { $_.BusType -eq "NVMe" } | ForEach-Object {
    $teller = $_ | Get-StorageReliabilityCounter
    [PSCustomObject]@{
        Schijf           = $_.FriendlyName
        Status           = $_.HealthStatus
        TemperatuurC     = $teller.Temperature
        MaxTemperatuurC  = $teller.TemperatureMax
        SlijtagePct      = $teller.Wear
        Leesfouten       = $teller.ReadErrorsTotal
        Schrijffouten    = $teller.WriteErrorsTotal
        Bedrijfsuren     = $teller.PowerOnHours
    }
} | Format-Table -AutoSize
```

Controleer ook het Windows Systeemlogboek op recente schijf- of NVMe-controllerwaarschuwingen (zoals event ID 129 voor time-outs of 51 voor paginafouten).

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'stornvme', 'disk'
    Level        = 2, 3
} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, ProviderName, Id, Message | Format-Table -Wrap
```

## Voorbeeld

Hieronder zie je een realistische uitvoer op een zakelijke laptop met een gezonde 512 GB NVMe-SSD.

```text output
Schijf                     Status  TemperatuurC MaxTemperatuurC SlijtagePct Leesfouten Schrijffouten Bedrijfsuren
------                     ------  ------------ --------------- ----------- ---------- ------------- ------------
Samsung MZVL2512HCJQ-00BL7 Healthy           44              68           6          0             0         3412
```

## Veelvoorkomende fouten

- **Uitvoeren zonder administratorrechten**: `Get-StorageReliabilityCounter` geeft zonder verhoogde rechten een foutmelding of lege waarden terug. Start PowerShell altijd als administrator.
- **Lege `Temperature`-waarde achter Intel VMD/RAID-controller**: wanneer de laptop in de UEFI op RAID/VMD-modus staat in plaats van AHCI/NVMe, geeft de RAID-driver niet altijd alle NVMe-SMART-tellers door aan Windows. Gebruik in dat geval de diagnose-tool van de laptopfabrikant of SSD-leverancier.
- **Stof in koelkanalen of loszittende thermal pad**: een SSD die in rust al boven de 60 °C uitkomt wijst vaak op slechte luchtstroom, een verstopte ventilator of een ontbrekende thermal pad na een upgrade.
- **`HealthStatus = Warning` negeren zolang Windows nog start**: een NVMe-SSD kan bij kritieke slijtage plotseling in alleen-lezen modus (read-only) schieten. Maak direct een back-up voordat je herstart.

## Controle achteraf

Voer bij vermoeden van throttling de temperatuurmeting nogmaals uit tijdens een zware kopieeractie of backup en vergelijk de uitkomst met de waarde in rust. Blijft de temperatuur stabiel onder 65 °C en zijn er geen nieuwe `stornvme`-fouten in het Systeemlogboek, dan functioneert de koeling naar behoren.

```powershell safe admin
Get-PhysicalDisk | Get-StorageReliabilityCounter | Select-Object DeviceId, Temperature, Wear, ReadErrorsTotal
```
---
id: win-hw-dockingstation-displaylink-vs-dp-alt
title: Verschil tussen USB-C DisplayPort Alt Mode, Thunderbolt en DisplayLink-dockingstations op Windows
category: windows
subcategory: Apparaatbeheer en Intune
description: Begrijp de technische verschillen tussen DisplayPort Alt Mode, Thunderbolt en DisplayLink-dockingstations en los veelvoorkomende monitor- en driverproblemen op Windows op.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, USB-C, Thunderbolt, DisplayLink]
tags: [dockingstation, displaylink, displayport-alt-mode, thunderbolt, usb-c, monitoren, drivers, bandbreedte, werkplek]
wp: [B1-K1-W3, B1-K2-W2]
related: [win-hw-usb4-thunderbolt-beheer-snelheid, windows-externe-monitor-dock-diagnose, win-hw-gpu-hybrid-optimus-voorkeur-app]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een moderne werkplek zien USB-C-dockingstations er aan de buitenkant bijna identiek uit, maar onder de motorkap werken ze op totaal verschillende manieren. Wanneer een gebruiker klaagt dat een tweede monitor zwart blijft, het beeld vertraagd reageert of een dock op de ene laptop wel werkt en op de andere niet, moet je weten of het dock gebruikmaakt van DisplayPort Alt Mode, Thunderbolt/USB4 of DisplayLink.

## Belangrijkste onderdelen en parameters

Elk dock-type heeft eigen eisen aan de laptoppoort, de GPU en de geïnstalleerde stuurprogramma's in Windows.

| Kenmerk | USB-C DisplayPort Alt Mode | Thunderbolt 3/4 / USB4 | DisplayLink (USB-graphics) |
| --- | --- | --- | --- |
| Videotransport | Direct hardwarematig DP-signaal vanuit GPU | Meerdere DP-tunnels + PCIe over 40 Gbps | Gecomprimeerde video over standaard USB-data |
| Extra driver vereist | Nee (native in Windows/GPU-driver) | Nee (USB4 Connection Manager in Windows 11) | Ja (DisplayLink Graphics Driver vereist) |
| CPU-belasting | Zeer laag | Zeer laag | Hoger bij video/beweging (compressie via CPU/GPU) |
| Aantal schermen | Beperkt door GPU-uitgangen en DP-bandbreedte (MST) | Vaak 2x 4K @ 60 Hz probleemloos | Kan extra schermen aansturen, ook via USB-A |
| Ondersteuning DRM / 3D | Volledig native | Volledig native | Soms beperkingen bij HDCP/DRM of 3D-apps |

## Stappenplan en commando's

Controleer eerst welke beeldschermadapters, monitoren en eventuele DisplayLink- of USB4-apparaten op de Windows-client aanwezig zijn.

```powershell safe
# Controleer actieve beeldschermadapters en aangesloten monitoren
Get-PnpDevice -Class Display, Monitor | Where-Object { $_.Present -eq $true } |
    Select-Object Status, Class, FriendlyName | Format-Table -AutoSize
```

Zoek specifiek naar geïnstalleerde DisplayLink-stuurprogramma's of USB4/Thunderbolt-routers om te bepalen welke technologie het aangesloten dock gebruikt.

```powershell safe
Get-PnpDevice | Where-Object {
    $_.FriendlyName -match "DisplayLink|USB4|Thunderbolt" -and $_.Present -eq $true
} | Select-Object Status, Class, FriendlyName | Format-Table -AutoSize
```

Controleer indien nodig welke DisplayLink-driverversie via de driverstore op het systeem staat.

```cmd safe
pnputil /enum-drivers | findstr /i "DisplayLink"
```

## Voorbeeld

Hieronder zie je de uitvoer op een laptop die is aangesloten op een DisplayLink-dockingstation met twee externe monitoren.

```text output
Status Class   FriendlyName
------ -----   ------------
OK     Display Intel(R) Iris(R) Xe Graphics
OK     Display ThinkPad Hybrid USB-C with USB-A Dock
OK     Monitor Generic PnP Monitor
OK     Monitor Generic PnP Monitor
OK     Monitor Integrated Monitor
```

Merk op dat het DisplayLink-dock zelf als extra `Display`-adapter in Apparaatbeheer verschijnt, terwijl een puur DP Alt Mode- of Thunderbolt-dock de monitoren rechtstreeks onder de interne Intel-, AMD- of NVIDIA-GPU hangt.

## Veelvoorkomende fouten

- **DP Alt Mode-dock aansluiten op een USB-C-poort zonder video-ondersteuning**: goedkopere laptops hebben soms USB-C-poorten die alleen data en stroom ondersteunen. Zonder DP Alt Mode blijven de schermen zwart, terwijl toetsenbord en netwerk via het dock wel werken.
- **DisplayLink-driver ontbreekt na herinstallatie**: na een schone Windows-installatie of Intune Autopilot-uitrol werken de monitoren op een DisplayLink-dock pas zodra de Synaptics DisplayLink-driver is geïnstalleerd.
- **Te hoge resolutie en verversingssnelheid op een DP Alt Mode-dock**: bij twee 4K-schermen raakt de bandbreedte op een USB-C DP 1.2/1.4-dock zonder DSC (Display Stream Compression) snel vol, waardoor het tweede scherm terugvalt naar 30 Hz of helemaal uitvalt.
- **Firmware van het dockingstation vergeten**: flikkerende schermen en wegvallende USB-poorten worden vaak opgelost door de dock-firmware van de fabrikant (Dell, HP, Lenovo) bij te werken.

## Controle achteraf

Verifieer na het installeren van de juiste driver of dock-firmware of alle aangesloten monitoren zichtbaar zijn met hun verwachte resolutie en verversingssnelheid.

```powershell safe
Get-CimInstance -ClassName Win32_VideoController |
    Select-Object Name, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate
```
---
id: win-hw-fingerprint-ir-camera-biometrie-wbf
title: Windows Biometric Framework (WbioSrvc) resetten bij haperende vingerafdrukscanner of IR-camera
category: windows
subcategory: Beveiliging en Endpoint
description: Herstel een niet-werkende vingerafdrukscanner of Windows Hello-gezichtsherkenning door de Windows Biometric Service en de lokale biometrische database veilig te resetten.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Hello, Biometrie, PowerShell]
tags: [windows-hello, biometrie, wbiosrvc, vingerafdrukscanner, ir-camera, winbiodatabase, inloggen, pin, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-hw-webcam-meerdere-apps-camera-studio, windows-device-manager-hardware-id-onderzoek, windows-camera-microfoon-toegang]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows Hello-gezichtsherkenning of een vingerafdrukscanner plotseling stopt met werken na een Windows-update, BIOS-update of driverwissel, verschijnen vaak meldingen zoals "We kunnen geen vingerafdrukscanner vinden die compatibel is met Windows Hello" of blijft de IR-camera eindeloos zoeken. De oorzaak zit regelmatig in een vastgelopen Windows Biometric Service (`WbioSrvc`) of een beschadigde lokale biometrische database (`WinBioDatabase`).

## Belangrijkste onderdelen en parameters

Het Windows Biometric Framework (WBF) vormt de laag tussen de biometrische sensor (vingerafdruk of IR-camera) en Windows Hello.

| Onderdeel | Locatie / naam | Functie |
| --- | --- | --- |
| `WbioSrvc` | Windows Biometric Service | Beheert communicatie met biometrische sensoren en valideert inloggegevens |
| `WinBioDatabase` | `C:\Windows\System32\WinBioDatabase\*.DAT` | Lokale opslag van versleutelde biometrische sjablonen |
| Biometrische apparaten | Apparaatbeheer > klasse `Biometric` | Vingerafdruksensoren (bijv. Synaptics, Goodix, ELAN) |
| IR-camera | Apparaatbeheer > klasse `Camera` | Infraroodsensor voor Windows Hello-gezichtsherkenning |
| Biometrics-logboek | `Microsoft-Windows-Biometrics/Operational` | Event Viewer-logboek met exacte sensor- en servicefouten |

## Stappenplan en commando's

Controleer eerst de status van `WbioSrvc`, de herkende biometrische apparaten en recente foutmeldingen in het Biometrics-logboek.

```powershell safe admin
Get-Service -Name WbioSrvc | Select-Object Name, Status, StartType

Get-PnpDevice -Class Biometric | Select-Object Status, FriendlyName, InstanceId |
    Format-Table -AutoSize

Get-WinEvent -LogName "Microsoft-Windows-Biometrics/Operational" -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, LevelDisplayName, Id, Message | Format-Table -Wrap
```

Als een herstart van `WbioSrvc` het probleem niet oplost, maak dan eerst een back-up van de lokale biometrische databasebestanden en leeg de map zodat Windows een schone database aanmaakt. Let op: gebruikers moeten daarna hun vingerafdruk of gezichtsherkenning opnieuw registreren via Windows Instellingen.

```powershell change admin
# 1. Stop de Windows Biometric Service
Stop-Service -Name WbioSrvc -Force

# 2. Maak een back-up van bestaande .DAT-bestanden in WinBioDatabase
$dbPad = "C:\Windows\System32\WinBioDatabase"
$backupPad = "C:\Temp\WinBioBackup"
New-Item -Path $backupPad -ItemType Directory -Force | Out-Null
Copy-Item -Path "$dbPad\*.DAT" -Destination $backupPad -Force -ErrorAction SilentlyContinue

# 3. Verwijder de beschadigde databasebestanden
Remove-Item -Path "$dbPad\*.DAT" -Force -ErrorAction SilentlyContinue

# 4. Start de service opnieuw zodat een schone database wordt opgebouwd
Start-Service -Name WbioSrvc
```

Open daarna de aanmeldopties zodat de gebruiker Windows Hello opnieuw kan instellen.

```cmd safe
start ms-settings:signinoptions
```

## Voorbeeld

Hieronder zie je een voorbeeld van een gezonde statuscontrole van `WbioSrvc` en een actieve vingerafdruksensor.

```text output
Name     Status  StartType
----     ------  ---------
WbioSrvc Running Manual

Status FriendlyName                       InstanceId
------ ------------                       ----------
OK     Synaptics WBDI - SGX               USB\VID_06CB&PID_00BD\...
```

## Veelvoorkomende fouten

- **Geen Windows Hello-pincode ingesteld**: vingerafdruk en gezichtsherkenning werken alleen als er eerst een geldige Windows Hello-pincode actief is. Herstel indien nodig eerst de pincode.
- **Biometrie geblokkeerd door beleid (Intune / GPO)**: wanneer de optie grijs is met de melding "Sommige instellingen worden beheerd door uw organisatie", staat biometrie of Windows Hello for Business uit via beleid en helpt een lokale reset niet.
- **Energiebeheer schakelt de USB-vingerafdruksensor uit**: als de scanner alleen hapert na slaapstand, schakel dan in Apparaatbeheer op het tabblad `Energiebeheer` van de sensor het vinkje `De computer mag dit apparaat uitschakelen om energie te besparen` uit.
- **Enhanced Sign-in Security (ESS) driverconflict**: op moderne Windows 11-laptops met ESS vereist de vingerafdruksensor of IR-camera een expliciet ESS-gecertificeerde driver; een oudere standaarddriver wordt geblokkeerd.

## Controle achteraf

Controleer na het herstarten van `WbioSrvc` en het opnieuw registreren van de vingerafdruk of gezichtsherkenning of er nieuwe `.DAT`-bestanden zijn aangemaakt en vergrendel het werkstation (`Win + L`) om het aanmelden te testen.

```powershell safe admin
Get-Service -Name WbioSrvc | Select-Object Name, Status
Get-ChildItem -Path "C:\Windows\System32\WinBioDatabase" -Filter "*.DAT" | Select-Object Name, LastWriteTime
```
---
id: win-hw-seriele-com-poorten-usb-adapter-beheer
title: USB-naar-serieel (FTDI/Prolific) COM-poorten vastzetten in Apparaatbeheer voor Cisco/console-beheer
category: windows
subcategory: Apparaatbeheer en Intune
description: Herken USB-naar-serieel adapters (FTDI, Prolific, Silicon Labs) in Windows 11 en zet een vast COM-poortnummer vast voor stabiel consolebeheer van switches en routers.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Serieel, COM-poort, PowerShell]
tags: [com-poort, usb-serieel, ftdi, prolific, cisco, consolekabel, apparaatbeheer, putty, seriele-poort, netwerkbeheer]
wp: [B1-K1-W1, P2-K2-W1]
related: [windows-device-manager-hardware-id-onderzoek, windows-usb-energiebeheer-selectieve-onderbreking]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkbeheerders gebruiken dagelijks USB-naar-serieel adapters (RS-232 of USB-C-consolekabels met een FTDI-, Prolific- of Silicon Labs-chipset) om via PuTTY of Tera Term in te loggen op Cisco-switches, firewalls en routers. Wanneer je een adapter op een andere USB-poort aansluit, wijst Windows vaak een nieuw COM-poortnummer toe (zoals `COM7` of `COM11`), waardoor opgeslagen sessieprofielen niet meer werken. Door COM-poorten snel te inventariseren en een vast poortnummer toe te wijzen voorkom je telkens opnieuw zoeken.

## Belangrijkste onderdelen en parameters

Elke USB-naar-serieel adapter verschijnt in Apparaatbeheer onder `Poorten (COM & LPT)` met een virtuele COM-poort (VCP).

| Chipset / instelling | Herkenbare Hardware-ID (VID) | Praktische eigenschap |
| --- | --- | --- |
| FTDI (FT232R / FT232H) | `VID_0403` | Zeer betrouwbaar op Windows 11, ondersteunt serienummer-koppeling en stabiele drivers |
| Silicon Labs (CP210x) | `VID_10C4` | Veel gebruikt in directe USB-C/mini-USB-consolepoorten van Cisco en Aruba |
| Prolific (PL2303) | `VID_067B` | Oudere PL2303HXA-chips worden niet meer ondersteund op Windows 11 (foutcode 10) |
| Standaard Cisco-consoleparameters | `9600, 8, N, 1` (geen flow control) | Baudrate 9600, 8 databits, geen pariteit, 1 stopbit |

## Stappenplan en commando's

Inventariseer eerst alle actieve COM-poorten inclusief fabrikant, beschrijving en status via PowerShell.

```powershell safe
# Alle actieve COM-poorten met volledige naam en status tonen
Get-CimInstance -ClassName Win32_PnPEntity |
    Where-Object { $_.Name -match '\(COM\d+\)' } |
    Select-Object Name, Manufacturer, Status, DeviceID | Format-Table -AutoSize
```

Je kunt ook snel de beschikbare poortnamen vanuit .NET opvragen of de huidige serieel-instellingen (zoals baudrate) van een specifieke poort bekijken.

```powershell safe
[System.IO.Ports.SerialPort]::GetPortNames()
```

```cmd safe
mode COM3
```

Open Apparaatbeheer om een vast COM-poortnummer toe te wijzen: vouw `Poorten (COM & LPT)` uit, open `Eigenschappen` van de USB-serieeladapter, ga naar `Poortinstellingen` > `Geavanceerd` en kies een vast nummer (bijvoorbeeld `COM3` of `COM4`).

```cmd safe
devmgmt.msc
```

Wil je de seriële parameters direct vanaf de opdrachtregel voorbereiden op een standaard Cisco-consoleverbinding, stel ze dan in met `mode`.

```cmd change
mode COM3: BAUD=9600 PARITY=n DATA=8 STOP=1
```

## Voorbeeld

Hieronder zie je de PowerShell-uitvoer op een beheerlaptop met een FTDI USB-consolekabel op `COM3` en een Silicon Labs-consolepoort op `COM4`.

```text output
Name                                     Manufacturer Status DeviceID
----                                     ------------ ------ --------
USB Serial Port (COM3)                   FTDI         OK     FTDIBUS\VID_0403+PID_6001+...
Silicon Labs CP210x USB to UART (COM4)   Silicon Labs OK     USB\VID_10C4&PID_EA60\...
```

## Veelvoorkomende fouten

- **Prolific PL2303 geeft foutcode 10 (`Dit apparaat kan niet worden gestart`)**: oudere of namaak PL2303HXA-adapters worden geblokkeerd door de huidige Windows 11-drivers. Vervang de kabel door een adapter met een originele FTDI- of Silicon Labs-chipset.
- **COM-poort staat gemarkeerd als `(in gebruik)` terwijl niets is aangesloten**: Windows reserveert oude COM-nummers voor eerder aangesloten apparaten. In Apparaatbeheer via `Beeld` > `Verborgen apparaten weergeven` kun je oude, niet-aangesloten spookpoorten verwijderen om lage COM-nummers vrij te maken.
- **Leeg terminalvenster of vreemde tekens in PuTTY**: meestal staat de baudrate verkeerd (sommige firewalls of Linux-appliances gebruiken `115200` in plaats van `9600`) of staat XON/XOFF-flowcontrol aan.
- **Poort al geopend door een ander programma**: slechts één terminalprogramma tegelijk kan een COM-poort openen. Sluit een eerder geopend PuTTY- of Tera Term-venster voordat je een nieuwe sessie start.

## Controle achteraf

Koppel de USB-adapter kort los, sluit hem opnieuw aan op dezelfde USB-poort en controleer via PowerShell of Windows het vastgezette COM-poortnummer behoudt met status `OK`.

```powershell safe
Get-PnpDevice -Class Ports | Where-Object { $_.Present -eq $true } |
    Select-Object Status, FriendlyName | Format-Table -AutoSize
```
