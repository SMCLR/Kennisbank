---
id: windows-bios-uefi-instellingen-openen-secureboot
title: BIOS en UEFI openen en Secure Boot controleren in Windows
category: windows
subcategory: Hardware en Firmware
description: Legt uit hoe je vanuit Windows de UEFI-firmware opent en de status van Secure Boot en TPM 2.0 controleert.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [UEFI, Secure Boot, TPM 2.0, PowerShell, Windows 11]
tags: [bios, uefi, secure-boot, firmware, tpm, opstartvolgorde, shutdown-fw, msinfo32, confirm-securebootuefi, bitlocker, werkplekbeheer, hardware]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [windows-bitlocker-schijfversleuteling, windows-opstartproblemen-bcdedit-winre, windows-diskpart-schijfbeheer, windows-wake-on-lan-netwerkadapter-instellen]
status: official
errorcodes: []
source: Microsoft Learn Windows Hardware Secure Boot | https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/oem-secure-boot | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een werkplek of laptop klaarmaakt voor Windows 11, virtualisatie (Intel VT-x/AMD-V) moet aanzetten, de opstartvolgorde wilt wijzigen of wilt controleren of UEFI en Secure Boot actief zijn. Moderne Windows-systemen starten zo snel op dat een functietoets bij het aanzetten vaak wordt gemist; herstarten naar UEFI vanuit Windows is dan betrouwbaarder.

## Kernbegrippen firmware en opstartbeveiliging

| Onderdeel | Functie | Vereiste voor Windows 11 |
| --- | --- | --- |
| UEFI | Moderne opvolger van Legacy BIOS met GPT-ondersteuning en muisbediening | Verplicht (geen Legacy/CSM) |
| Secure Boot | Controleert digitale handtekeningen van bootloader en firmware-drivers | Ondersteund en aanbevolen actief |
| TPM 2.0 | Hardwarebeveiligingschip voor BitLocker-sleutels en Windows Hello | Verplicht |
| CSM (Legacy) | Compatibiliteitsmodus voor oude MBR-opstartmedia | Uitschakelen bij moderne uitrol |

## Status controleren en direct naar UEFI herstarten

Controleer eerst in een verhoogde PowerShell-sessie of het systeem in UEFI-modus draait, of Secure Boot ingeschakeld is en of TPM 2.0 klaarstaat.

```powershell safe
Confirm-SecureBootUEFI
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated
Get-ComputerInfo | Select-Object BiosFirmwareType, BiosSMBIOSBIOSVersion
```

Wil je de pc direct opnieuw opstarten in het UEFI-instellingenmenu zonder tijdens het booten op een functietoets te drukken, gebruik dan onderstaand commando als administrator. Sla eerst openstaande documenten op.

```cmd change admin
shutdown /r /fw /t 0
```

Via de grafische interface kan dit ook onder **Instellingen > Systeem > Systeemherstel > Geavanceerde opstartopties > Nu opnieuw opstarten**, gevolgd door **Problemen oplossen > Geavanceerde opties > Instellingen voor UEFI-firmware > Opnieuw opstarten**.

> [!VERIFIEER] De exacte menunamen voor Secure Boot, TPM (zoals PTT bij Intel of fTPM bij AMD) en de opstartsneltoets verschillen per fabrikant (vaak F2 bij Dell, F10 bij HP en F1 bij Lenovo). Raadpleeg bij afwijkingen de handleiding van het moederbord of de OEM.

## Voorbeeld

Op werkstation `WS-FIN-04.contoso.local` controleert een beheerder voor een Windows 11-upgrade of UEFI, Secure Boot en TPM actief zijn.

```text output
PS C:\Windows\system32> Confirm-SecureBootUEFI
True

PS C:\Windows\system32> Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated

TpmPresent TpmReady TpmEnabled TpmActivated
---------- -------- ---------- ------------
      True     True       True         True

PS C:\Windows\system32> Get-ComputerInfo | Select-Object BiosFirmwareType, BiosSMBIOSBIOSVersion

BiosFirmwareType BiosSMBIOSBIOSVersion
---------------- ---------------------
            Uefi 1.18.0
```

## Veelvoorkomende fouten

- **BitLocker vraagt om de herstelsleutel**: het wijzigen van Secure Boot, TPM of de opstartvolgorde activeert BitLocker-beveiliging. Onderbreek BitLocker eerst tijdelijk voordat je firmware-instellingen aanpast.
- **`Confirm-SecureBootUEFI` geeft een foutmelding**: wanneer Windows in Legacy BIOS-modus is geinstalleerd, rapporteert het commando dat de cmdlet niet wordt ondersteund op dit platform.
- **Sneltoets bij opstarten reageert niet**: door Snel opstarten (Fast Startup) slaat Windows de volledige POST-fase gedeeltelijk over; gebruik `shutdown /r /fw /t 0` of herstart volledig.
- **USB-stick start niet op met Secure Boot actief**: oudere diagnose- of Linux-media zonder geldige UEFI-handtekening worden geblokkeerd door Secure Boot.

## Controle achteraf

Controleer na het aanpassen van de firmware-instellingen en het opnieuw opstarten via `msinfo32` of PowerShell of de gewenste status actief is.

```powershell safe
Confirm-SecureBootUEFI
msinfo32
```

Controleer in Systeeminformatie (`msinfo32`) dat **BIOS-modus** op `UEFI` staat en **Status van beveiligd opstarten** op `Ingeschakeld`.

---
id: windows-wake-on-lan-netwerkadapter-instellen
title: Wake-on-LAN op een Windows-netwerkadapter configureren
category: windows
subcategory: Netwerk en Hardware
description: Behandelt alle instellingen in UEFI, netwerkadapter en energiebeheer om een Windows-werkplek via Wake-on-LAN op afstand te starten.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Wake-on-LAN, Ethernet, PowerShell, NetAdapter, Energiebeheer]
tags: [wake-on-lan, wol, magic-packet, netwerkadapter, nic, energiebeheer, snel-opstarten, fast-startup, powercfg, netadapteradvancedproperty, werkplekbeheer, remote-beheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-bios-uefi-instellingen-openen-secureboot, windows-hibernation-sluimerstand-hiberfil-beheren, ipconfig-ip-configuratie, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn Wake on LAN behavior in Windows | https://learn.microsoft.com/en-us/troubleshoot/windows-client/deployment/wake-on-lan-feature | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Wake-on-LAN (WoL) wanneer je uitgeschakelde of slapende werkstations op afstand wilt inschakelen, bijvoorbeeld voor nachtelijk patchbeheer, remote support of het starten van een pc op kantoor. WoL werkt alleen betrouwbaar als zowel de firmware, de netwerkkaart, Windows-energiebeheer als het netwerk goed staan ingesteld.

## Overzicht van benodigde lagen voor Wake-on-LAN

| Laag | Vereiste instelling | Waarom nodig |
| --- | --- | --- |
| UEFI/BIOS | Wake on LAN inschakelen, Deep Sleep / ErP uitschakelen | Netwerkkaart moet stand-bystroom behouden wanneer pc uit staat |
| NIC-driver | `Wake on Magic Packet` en `Shutdown Wake-On-Lan` aanzetten | Laat de adapter luisteren naar een Magic Packet op laag 2 |
| Energiebeheer | Netwerkkaart mag computer uit slaapstand halen | Voorkomt dat Windows de adapter volledig uitschakelt |
| Snel opstarten | Snel opstarten (`HiberbootEnabled`) uitschakelen | Voorkomt S4-hybride afsluitstatus waarin veel NIC's niet ontwaken |
| Netwerk | Bekabeld Ethernet in hetzelfde subnet (of IP Directed Broadcast) | Magic Packets zijn standaard laag-2 broadcastframes (vaak UDP 7 of 9) |

## Netwerkadapter en energiebeheer instellen via PowerShell

Bekijk eerst de actieve bekabelde adapter en controleer welke WoL-eigenschappen de driver ondersteunt.

```powershell safe
Get-NetAdapter | Where-Object Status -eq "Up" | Format-Table Name, InterfaceDescription, MacAddress
Get-NetAdapterAdvancedProperty -Name "Ethernet" | Where-Object DisplayName -match "Wake|EEE|Energy"
Get-NetAdapterPowerManagement -Name "Ethernet"
```

Schakel vervolgens Wake on Magic Packet in, geef de adapter toestemming om het systeem te wekken en schakel Snel opstarten uit.

```powershell change admin
Set-NetAdapterAdvancedProperty -Name "Ethernet" -DisplayName "Wake on Magic Packet" -DisplayValue "Enabled"
Set-NetAdapterPowerManagement -Name "Ethernet" -WakeOnMagicPacket Enabled
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Power" -Name "HiberbootEnabled" -Value 0
```

> [!VERIFIEER] De precieze namen van geavanceerde adaptereigenschappen (zoals `Wake on Magic Packet`, `Shutdown Wake-On-Lan` of `Energy-Efficient Ethernet`) verschillen per fabrikant (Intel, Realtek, Broadcom) en per taal van het stuurprogramma.

## Voorbeeld

Een beheerder controleert op werkstation `WS-ADM-12` (`10.20.10.24`, subnet `10.20.10.0/24`) de adapternaam, het MAC-adres en welke apparaten de pc mogen wekken.

```text output
PS C:\Windows\system32> Get-NetAdapter -Name "Ethernet" | Format-Table Name, MacAddress, LinkSpeed

Name     MacAddress        LinkSpeed
----     ----------        ---------
Ethernet 00-1A-2B-3C-4D-5E 1 Gbps

PS C:\Windows\system32> powercfg /devicequery wake_armed
Intel(R) Ethernet Connection (17) I219-LM
HID Keyboard Device
```

Met het MAC-adres `00-1A-2B-3C-4D-5E` kan vanaf beheerserver `SRV-01` (`10.20.10.5`) een Magic Packet worden verstuurd binnen hetzelfde subnet.

## Veelvoorkomende fouten

- **Snel opstarten staat nog aan**: bij Windows 10 en 11 brengt een standaard afsluitactie de pc in S4-status, waardoor de netwerkkaart vaak niet meer op Magic Packets reageert.
- **ErP of Deep Sleep staat actief in UEFI**: energiebesparende firmware-opties snijden de voeding naar de Ethernet-poort volledig af zodra de pc is uitgeschakeld (de link-LED op de switch dooft dan).
- **Magic Packet bereikt een ander VLAN niet**: routers blokkeren broadcasts standaard tussen subnets; zonder relay of lokale WoL-agent in hetzelfde VLAN komt het pakket niet aan.
- **Gebruik via Wi-Fi of goedkope USB-hub**: standaard WoL vereist een bekabelde ingebouwde NIC of een zakelijk dockingstation met expliciete MAC-passthrough en WoL-ondersteuning.

## Controle achteraf

Verifieer dat de netwerkkaart in de lijst met toegestane wake-apparaten staat en test daarna een echte uitschakeling.

```powershell safe
powercfg /devicequery wake_armed
Get-NetAdapterPowerManagement -Name "Ethernet" | Select-Object Name, WakeOnMagicPacket, AllowComputerToTurnOffDevice
```

Schakel de werkplek volledig uit, controleer of de link-LED op de netwerkpoort blijft branden en verstuur een Magic Packet vanaf `SRV-01` om te bevestigen dat het systeem opstart.

---
id: windows-hibernation-sluimerstand-hiberfil-beheren
title: Sluimerstand en hiberfil.sys beheren met powercfg in Windows
category: windows
subcategory: Energiebeheer
description: Legt uit hoe je de sluimerstand en het bestand hiberfil.sys inschakelt, verkleint of verwijdert met powercfg.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [PowerCfg, Sluimerstand, Energiebeheer, NTFS, Windows 11]
tags: [hibernation, sluimerstand, hiberfil, hiberfil.sys, powercfg, fast-startup, snel-opstarten, schijfruimte, energiebeheer, slaapstand, modern-standby, cmd]
wp: [B1-K1-W2, B1-K2-W2, B1-K3-W1]
related: [windows-wake-on-lan-netwerkadapter-instellen, windows-diskpart-schijfbeheer, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil]
status: official
errorcodes: []
source: Microsoft Learn Powercfg command-line options | https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/powercfg-command-line-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `powercfg` om de sluimerstand (hibernation) in of uit te schakelen en de grootte van `C:\hiberfil.sys` te beheren. Dit is nuttig wanneer een SSD bijna vol is, wanneer je Snel opstarten wilt uitschakelen voor Wake-on-LAN of dual-boot, of wanneer laptops juist wel hun openstaande sessie veilig naar schijf moeten kunnen wegschrijven.

## Overzicht van energiestanden en hiberfil.sys

| Stand / modus | Werking | Gebruik van `hiberfil.sys` | Typisch gebruik |
| --- | --- | --- | --- |
| Slaapstand (S3 / S0ix) | Houdt RAM onder spanning voor direct hervatten | Niet vereist (wel voor hybride slaapstand) | Korte pauzes op desktop en laptop |
| Sluimerstand (S4) | Schrijft volledige RAM-inhoud naar schijf en schakelt stroom uit | Volledig (`full`, vaak ~40% van RAM) | Laptops bij lege accu of lange inactiviteit |
| Snel opstarten (Fast Startup) | Slaat alleen kernel- en driverstatus op bij afsluiten | Gereduceerd (`reduced`, vaak ~20% van RAM) | Snellere koude start zonder volle sluimerstand |
| Uitgeschakeld (`/h off`) | Verwijdert sluimerstand en Snel opstarten volledig | Bestand `C:\hiberfil.sys` wordt verwijderd | Virtuele machines, desktops met kleine SSD, WoL |

## Belangrijkste powercfg-commando's

Controleer eerst welke slaap- en sluimerstanden de hardware ondersteunt.

```cmd safe
powercfg /a
```

Voer onderstaande opdrachten uit in een opdrachtprompt of PowerShell-venster **als administrator** om sluimerstand te beheren.

```cmd change admin
powercfg /h off
powercfg /h on
powercfg /h /type reduced
powercfg /h /type full
powercfg /h /size 50
```

Met `powercfg /h /type reduced` blijft alleen Snel opstarten beschikbaar en wordt `hiberfil.sys` gehalveerd ten opzichte van `full`. Met `/size` geef je een percentage van het totale werkgeheugen op (alleen bij modus `full`).

> [!VERIFIEER] De minimale toegestane grootte bij `/size` hangt af van de Windows-versie en het aanwezige RAM (vaak minimaal 40 procent). Op moderne laptops met Modern Standby (S0 Low Power Idle) kunnen S3-opties ontbreken in `powercfg /a`.

## Voorbeeld

Op werkstation `WS-DEV-07` met 32 GB RAM controleert de beheerder eerst de beschikbare standen en verwijdert daarna `hiberfil.sys` om ruim 12 GB schijfruimte vrij te maken.

```text output
C:\Windows\System32> powercfg /a
The following sleep states are available on this system:
    Standby (S3)
    Hibernate
    Hybrid Sleep
    Fast Startup

C:\Windows\System32> powercfg /h off

C:\Windows\System32> powercfg /a
The following sleep states are available on this system:
    Standby (S3)

The following sleep states are not available on this system:
    Hibernate
        Hibernation has not been enabled.
    Fast Startup
        Hibernation has not been enabled.
```

## Veelvoorkomende fouten

- **Geen administratorrechten**: uitvoeren in een normale terminal geeft `Access Denied` of `You do not have permission to enable or disable the Hibernate feature`.
- **Verwachten dat Snel opstarten blijft werken na `powercfg /h off`**: Snel opstarten is technisch afhankelijk van `hiberfil.sys` en wordt automatisch uitgeschakeld.
- **Optie Sluimerstand verdwijnt na `/type reduced`**: in de gereduceerde modus werkt alleen Snel opstarten; handmatig in sluimerstand gaan is dan niet meer mogelijk.
- **Handmatig proberen `C:\hiberfil.sys` te verwijderen**: het bestand is een vergrendeld systeembestand en kan alleen veilig worden verwijderd via `powercfg /h off`.

## Controle achteraf

Controleer via PowerShell of `hiberfil.sys` aanwezig is en hoeveel schijfruimte het bestand inneemt, en verifieer de actieve energiestanden.

```powershell safe
powercfg /a
Get-Item -Path "C:\hiberfil.sys" -Force -ErrorAction SilentlyContinue | Select-Object Name, @{Name="SizeGB";Expression={[math]::Round($_.Length / 1GB, 2)}}
```

Na `powercfg /h off` levert `Get-Item` geen resultaat meer op en meldt `powercfg /a` dat Hibernate niet is ingeschakeld.

---
id: windows-kleurbeheer-hdr-verversingssnelheid
title: Kleurbeheer, ICC-profielen, HDR en verversingssnelheid instellen in Windows
category: windows
subcategory: Beeldscherm en Werkplek
description: Legt uit hoe je op een Windows-werkplek de verversingssnelheid, HDR-weergave en ICC-kleurprofielen correct instelt en controleert.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Kleurbeheer, ICC-profielen, HDR, DisplayPort, Windows 11]
tags: [kleurbeheer, color-management, icc-profiel, hdr, auto-hdr, verversingssnelheid, refresh-rate, hz, beeldscherm, monitor, displayport, hdmi]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [windows-toegankelijkheid-verteller-vergrootglas-werkplek, windows-bios-uefi-instellingen-openen-secureboot, services-processen-beheren, event-viewer-get-winevent-wevtutil]
status: general
errorcodes: []
source: Microsoft Support HDR settings in Windows | https://support.microsoft.com/en-us/windows/hdr-settings-in-windows-2d767185-38ec-7fdc-6f97-bbc6c5ef24e6 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij het inrichten of oplossen van beeldschermproblemen op grafische werkplekken, CAD-stations of moderne kantoorwerkplekken met hoge verversingssnelheid (120 Hz of hoger). Een verkeerde kabel, een ontbrekend ICC-profiel of foutief ingestelde HDR zorgt voor flikkerend beeld, fletse kleuren of onjuiste kleurweergave bij drukwerk en ontwerp.

## Overzicht van beeldscherm- en kleurinstellingen

| Instelling | Locatie in Windows | Effect op de werkplek |
| --- | --- | --- |
| Verversingssnelheid (Hz) | Instellingen > Systeem > Beeldscherm > Geavanceerde beeldscherminstellingen | Bepaalt hoe vaak per seconde het beeld ververst wordt (60/120/144 Hz) |
| HDR en SDR-helderheid | Instellingen > Systeem > Beeldscherm > HDR | Verhoogt dynamisch bereik en kleurdiepte (10-bit) op geschikte schermen |
| ICC-kleurprofiel | `colorcpl.exe` (Kleurbeheer) | Koppelt een gekalibreerd kleurprofiel (`.icc` of `.icm`) aan een specifiek scherm |
| Automatisch kleurbeheer (ACM) | Geavanceerde beeldscherminstellingen (Windows 11) | Laat Windows kleuren consistent beheren voor SDR-apps op wide-gamut schermen |

## Controleren en instellen via Windows en PowerShell

Controleer eerst met PowerShell welke grafische adapter, resolutie en verversingssnelheid actief zijn en welke gekoppelde monitoren Windows herkent.

```powershell safe
Get-CimInstance -ClassName Win32_VideoController | Select-Object Name, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate
Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID | ForEach-Object {
    [PSCustomObject]@{
        Fabrikant = ($_.ManufacturerName | Where-Object { $_ -ne 0 } | ForEach-Object { [char]$_ }) -join ""
        Model     = ($_.UserFriendlyName | Where-Object { $_ -ne 0 } | ForEach-Object { [char]$_ }) -join ""
    }
}
```

Open het venster voor Kleurbeheer of exporteer een volledig grafisch rapport (inclusief HDR- en driverstatus) met onderstaande commando's.

```cmd safe
colorcpl.exe
dxdiag /t C:\Temp\dxdiag-rapport.txt
```

Vink in `colorcpl.exe` op het tabblad **Apparaten** de optie **Mijn instellingen voor dit apparaat gebruiken** aan, voeg het `.icc`-profiel van de fabrikant of colorimeter toe en klik op **Als standaardprofiel instellen**.

> [!VERIFIEER] Opties zoals Automatisch kleurbeheer (ACM) en de Windows HDR-kalibratie-app vereisen Windows 11 (22H2 of nieuwer) en een ondersteunde WDDM-driver; op Windows 10 kunnen menu-items ontbreken of anders heten.

## Voorbeeld

Op ontwerpwerkplek `WS-DES-03` controleert een systeembeheerder na het aansluiten van een DisplayPort 1.4-kabel of de monitor daadwerkelijk op 144 Hz draait.

```text output
PS C:\Users\beheerder> Get-CimInstance -ClassName Win32_VideoController | Select-Object Name, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate

Name                        : NVIDIA RTX A2000 12GB
DriverVersion               : 32.0.15.6094
CurrentHorizontalResolution : 2560
CurrentVerticalResolution   : 1440
CurrentRefreshRate          : 144
```

## Veelvoorkomende fouten

- **Monitor blijft steken op 60 Hz**: een oudere HDMI-kabel, een USB-C-hub met beperkte bandbreedte of een daisy-chain-opstelling haalt vaak de benodigde bandbreedte voor 1440p/4K op 120 Hz of meer niet.
- **Flets of grauw bureaublad bij ingeschakelde HDR**: veel zakelijke kantoorbeeldschermen hebben een lage piekhelderheid (bijvoorbeeld DisplayHDR 400 zonder local dimming); schakel HDR uit of pas de schuifregelaar **Helderheid van SDR-inhoud** aan.
- **Kleurafwijking door dubbele profielen**: als zowel het monitor-OSD (bijvoorbeeld modus Levendig) als een strak ICC-profiel in Windows actief is, kloppen de kleuren niet. Zet de monitor eerst op de standaard- of sRGB-modus.
- **Geen verversingssnelheid instelbaar na herinstallatie**: de Microsoft Basic Display Adapter biedt geen hoge verversingssnelheden of HDR; installeer eerst de juiste GPU-driver van de leverancier.

## Controle achteraf

Controleer in **Instellingen > Systeem > Beeldscherm > Geavanceerde beeldscherminstellingen** of de actieve signaalresolutie, bitdiepte (8-bit of 10-bit) en verversingssnelheid overeenkomen met de specificaties van het scherm, en herhaal de PowerShell-query ter bevestiging.

```powershell safe
Get-CimInstance -ClassName Win32_VideoController | Format-List Name, CurrentRefreshRate, CurrentBitsPerPixel, VideoModeDescription
```

---
id: windows-toegankelijkheid-verteller-vergrootglas-werkplek
title: Toegankelijkheidsfuncties zoals Verteller en Vergrootglas inrichten op een werkplek
category: windows
subcategory: Werkplek en Toegankelijkheid
description: Beschrijft het inrichten, beheren en controleren van Windows-toegankelijkheidsfuncties zoals Verteller, Vergrootglas en contrastthema's op een werkplek.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Toegankelijkheid, Verteller, Vergrootglas, Windows 11, Group Policy]
tags: [toegankelijkheid, accessibility, verteller, narrator, vergrootglas, magnifier, contrastthema, hoog-contrast, tekstgrootte, spraakherkenning, werkplekbeheer, sneltoetsen]
wp: [B1-K1-W2, B1-K1-W3, B1-K2-W2]
related: [windows-kleurbeheer-hdr-verversingssnelheid, gpupdate-gpresult, cmd-basiscommandos-naslag, services-processen-beheren]
status: official
errorcodes: []
source: Microsoft Support Discover Windows accessibility features | https://support.microsoft.com/en-us/windows/discover-windows-accessibility-features-8b1068e6-d3b8-4ba8-b027-133dd8911df9 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een Windows-werkplek inricht voor een medewerker met een visuele, auditieve of motorische beperking, of wanneer je supportmeldingen oplost waarbij een toegankelijkheidsfunctie per ongeluk is geactiveerd. Door standaardfuncties van Windows goed in te richten voorkom je dure extra software en zorg je dat ook het aanmeldscherm bruikbaar blijft.

## Overzicht van veelgebruikte toegankelijkheidsfuncties

| Functie | Sneltoets | Doel op de werkplek |
| --- | --- | --- |
| Verteller (Narrator) | `Win + Ctrl + Enter` | Leest scherminhoud, knoppen en meldingen hardop voor |
| Vergrootglas (Magnifier) | `Win + +` (sluiten: `Win + Esc`) | Vergroot het volledige scherm, een lens of een vast paneel |
| Contrastthema's | `Links-Alt + Links-Shift + PrtScn` | Verhoogt leesbaarheid met aangepaste kleuren en randen |
| Kleurfilters | `Win + Ctrl + C` | Ondersteunt bij kleurenblindheid (bijv. rood-groen) of grijstinten |
| Live ondertiteling | `Win + Ctrl + L` | Zet gesproken audio uit vergaderingen direct om in tekst |
| Plaktoetsen (Sticky Keys) | 5x kort op `Shift` | Maakt toetscombinaties mogelijk door toetsen na elkaar in te drukken |

## Snel openen en instellingen controleren op een werkplek

Open direct de toegankelijkheidsinstellingen of start een hulpmiddel voor een test vanuit Uitvoeren of een terminal.

```cmd safe
start ms-settings:easeofaccess
narrator.exe
magnify.exe
```

Met PowerShell kun je in het gebruikersprofiel controleren wat de huidige zoomfactor van het Vergrootglas is en of de opstartsneltoets van Verteller actief staat.

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\ScreenMagnifier" -ErrorAction SilentlyContinue | Select-Object Magnification, MagnificationMode, FollowFocus
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Narrator\NoRoam" -ErrorAction SilentlyContinue | Select-Object WinEnterLaunchEnabled, RunningState
```

Wil je voorkomen dat een gebruiker Verteller per ongeluk start met `Win + Ctrl + Enter`, zet dan `WinEnterLaunchEnabled` op `0` in het gebruikersprofiel.

```powershell change
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Narrator\NoRoam" -Name "WinEnterLaunchEnabled" -Value 0
```

> [!VERIFIEER] Functies zoals Live ondertiteling en Spraaktoegang (Voice Access) en de exacte indeling van `Instellingen > Toegankelijkheid` verschillen tussen Windows 10, Windows 11 en per geinstalleerd taalpakket.

## Voorbeeld

Op baliewerkplek `WS-BAL-02` controleert een servicedeskmedewerker de Vergrootglas-instellingen voor gebruiker `contoso.local\j.devries` na een melding dat de tekst niet ver genoeg inzoomt.

```text output
PS C:\Users\j.devries> Get-ItemProperty -Path "HKCU:\Software\Microsoft\ScreenMagnifier" | Select-Object Magnification, MagnificationMode, FollowFocus

Magnification MagnificationMode FollowFocus
------------- ----------------- -----------
          200                 2           1

PS C:\Users\j.devries> Get-ItemProperty -Path "HKCU:\Software\Microsoft\Narrator\NoRoam" | Select-Object WinEnterLaunchEnabled, RunningState

WinEnterLaunchEnabled RunningState
--------------------- ------------
                    0            0
```

In deze uitvoer staat het Vergrootglas op 200 procent (`Magnification : 200`) in volledig scherm (`MagnificationMode : 2`) met focusvolgen ingeschakeld (`FollowFocus : 1`).

## Veelvoorkomende fouten

- **Per ongeluk activeren via sneltoetsen**: gebruikers schakelen ongewild Verteller, Contrastthema's of Plaktoetsen in; leer hen de uitschakelsneltoets of zet de sneltoets-trigger uit in Instellingen.
- **Instellingen-app geblokkeerd door Group Policy**: strikte werkplek-GPO's verbergen soms pagina's in Instellingen, waardoor een medewerker tekstgrootte of kleurfilters niet zelf kan aanpassen.
- **Oudere applicaties worden onscherp bij hoge schaling**: wanneer Windows-schaling op 150 of 200 procent staat, kunnen verouderde Win32-programma's knoppen afsnijden; stel per applicatie de hoge-DPI-instelling bij via Eigenschappen > Compatibiliteit.
- **Hulpmiddel werkt niet op het aanmeldscherm**: gebruikersinstellingen laden pas na het inloggen; schakel voor blinde of slechtziende gebruikers expliciet **Verteller starten voor aanmelding** in of test de knop Toegankelijkheid op het vergrendelscherm.

## Controle achteraf

Vergrendel de werkplek (`Win + L`) om te testen of het toegankelijkheidsmenu op het aanmeldscherm bereikbaar is, en bevestig in PowerShell of alle gebruikersvoorkeuren bewaard blijven na opnieuw aanmelden.

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\ScreenMagnifier" -ErrorAction SilentlyContinue | Select-Object Magnification, FollowFocus
Get-ItemProperty -Path "HKCU:\Control Panel\Accessibility\HighContrast" -ErrorAction SilentlyContinue | Select-Object Flags
```
