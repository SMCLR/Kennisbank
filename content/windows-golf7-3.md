---
id: windows-defender-firewall-logging-pfirewall-log-lezen
title: Windows Defender Firewall-logging inschakelen en pfirewall.log lezen
category: windows
subcategory: Beveiliging
description: Schakel pakketlogging in voor Windows Defender Firewall en analyseer geblokkeerde of toegestane verbindingen in pfirewall.log.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Firewall]
tags: [windows firewall, defender firewall, pfirewall.log, firewall logging, dropped packets, Get-NetFirewallProfile, Set-NetFirewallProfile, netwerkstoring, poorten, beveiliging, loganalyse]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-firewall-regels, remote-desktop-inschakelen-gebruiken, windows-rdp-verbinding-opslaan-rdp-bestand-instellingen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie of beheerverbinding op een Windows-werkplek onverwacht wordt geblokkeerd, geeft de firewall standaard geen melding op het scherm. Door pakketlogging in te schakelen en `pfirewall.log` gericht uit te lezen, stel je objectief vast of Windows Defender Firewall het verkeer tegenhoudt en op welke poort of richting dat gebeurt.

## Werking en velden van pfirewall.log

Windows Defender Firewall bewaart instellingen per netwerkprofiel (`Domain`, `Private` en `Public`). Logging staat standaard uit. Zodra je `LogBlocked` inschakelt, schrijft Windows regels weg naar `%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log` in een spatiegescheiden formaat.

| Veld | Betekenis | Waar let je op bij analyse |
| --- | --- | --- |
| `date` en `time` | Datum en tijdstip van het pakket | Vergelijk met het exacte moment van de foutmelding |
| `action` | `DROP` (geblokkeerd) of `ALLOW` (toegestaan) | Filter bij storingen eerst op `DROP` |
| `protocol` | `TCP`, `UDP` of `ICMP` | Controleer of een firewallregel het juiste protocol gebruikt |
| `src-ip` en `dst-ip` | Bron- en doel-IP-adres | Bepaal welk apparaat de verbinding initieerde |
| `src-port` en `dst-port` | Bron- en doelpoort | Identificeer de dienst, zoals `3389` (RDP) of `445` (SMB) |
| `path` | `RECEIVE` (inkomend) of `SEND` (uitgaand) | Bepaal of een inkomende of uitgaande regel ontbreekt |

## Logging inschakelen per firewallprofiel

Controleer eerst welk profiel actief is en hoe logging nu staat ingesteld.

```powershell safe
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory
Get-NetFirewallProfile | Select-Object Name, Enabled, LogFileName, LogMaxSizeKilobytes, LogBlocked, LogAllowed
```

Schakel daarna logging van geblokkeerde pakketten in voor het actieve profiel (of alle profielen) en vergroot de maximale bestandsgrootte zodat recente regels niet te snel worden overschreven. Laat `LogAllowed` tijdens reguliere foutopsporing op `False` staan om ruis te beperken.

```powershell change admin
Set-NetFirewallProfile -Profile Domain,Private,Public `
    -LogBlocked True `
    -LogAllowed False `
    -LogMaxSizeKilobytes 16384 `
    -LogFileName "%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log"
```

## Logbestand gericht uitlezen en filteren

Reproduceer eerst de netwerkstoring zodat er verse regels in het logbestand komen. Filter vervolgens met PowerShell op `DROP` en optioneel op een specifieke poort of IP-adres.

```powershell safe admin
$logPad = "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log"
Get-Content -Path $logPad -Tail 100 | Select-String -Pattern "DROP"
Get-Content -Path $logPad -Tail 200 | Select-String -Pattern "DROP.* 3389 "
```

## Voorbeeld

```text output
#Version: 1.5
#Software: Microsoft Windows Firewall
#Time Format: Local
#Fields: date time action protocol src-ip dst-ip src-port dst-port size tcpflags tcpsyn tcpack tcpwin icmptype icmpcode info path

2026-12-06 14:18:04 DROP TCP 10.20.4.15 10.20.4.42 54122 3389 52 S 281944201 0 64240 - - - RECEIVE
2026-12-06 14:18:07 DROP TCP 10.20.4.15 10.20.4.42 54122 3389 52 S 281944201 0 64240 - - - RECEIVE
2026-12-06 14:19:11 DROP UDP 10.20.4.42 10.20.4.255 137 137 78 - - - - - - - SEND
```

In deze uitvoer zie je dat inkomend TCP-verkeer vanaf `10.20.4.15` naar poort `3389` op `10.20.4.42` wordt geblokkeerd (`DROP` met `RECEIVE`). Het probleem zit dus in een ontbrekende of uitgeschakelde inkomende RDP-regel voor het actieve firewallprofiel.

## Veelvoorkomende fouten

- **Geen logbestand aanwezig in de map**: Het bestand `pfirewall.log` wordt pas aangemaakt zodra er daadwerkelijk een pakket wordt gelogd nadat `LogBlocked` of `LogAllowed` op `True` staat.
- **Toegang geweigerd bij openen**: De map `System32\LogFiles\Firewall` vereist verhoogde rechten; start PowerShell of Kladblok als administrator.
- **Verkeerde profiel aangepast**: Een werkplek met een onbekend netwerk staat vaak op `Public`, terwijl de beheerder alleen logging op `Domain` heeft aangezet.
- **Overvolle log door toegestane pakketten**: Wanneer `LogAllowed` onnodig op `True` blijft staan, draait het logbestand razendsnel rond en verdwijnen relevante `DROP`-regels.

## Controle achteraf

Controleer na het oplossen van de storing of het blokkeren is verdwenen en zet tijdelijke logging voor toegestane verbindingen weer uit.

```powershell safe
Get-NetFirewallProfile | Select-Object Name, Enabled, LogBlocked, LogAllowed, LogMaxSizeKilobytes
```

- Bevestig dat de testverbinding slaagt zonder nieuwe `DROP`-regels voor de betreffende poort.
- Controleer via een nieuwe poging dat alleen het noodzakelijke verkeer wordt toegelaten.
- Documenteer welke firewallregel of netwerkprofielwijziging de storing heeft verholpen.

---
id: windows-bitlocker-auto-unlock-externe-schijf-instellen
title: BitLocker Auto-Unlock voor een externe of tweede schijf instellen
category: windows
subcategory: Beveiliging
description: Stel BitLocker Auto-Unlock in zodat een versleutelde gegevensschijf of externe USB-schijf automatisch ontgrendelt na het opstarten van Windows.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, BitLocker]
tags: [bitlocker, auto-unlock, externe schijf, usb-schijf, schijfversleuteling, Enable-BitLockerAutoUnlock, manage-bde, gegevensschijf, tpm, beveiliging]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-bitlocker-schijfversleuteling, windows-werkplek-schoon-opleveren-autopilot-reset-client, intune-apparaatbeheer-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met BitLocker Auto-Unlock ontgrendelt Windows een versleutelde tweede interne schijf of externe USB-schijf automatisch zodra de gebruiker zich aanmeldt. Zo blijft data op de schijf beschermd bij diefstal of verlies, zonder dat de gebruiker bij elke herstart handmatig een wachtwoord hoeft in te voeren.

## Voorwaarden en werking

Auto-Unlock werkt door een extra externe sleutelbeschermer (`ExternalKey`) aan de gegevensschijf toe te voegen en die sleutel versleuteld op het besturingssysteemvolume (`C:`) op te slaan. Daarom moet de systeemschijf zelf ook met BitLocker beveiligd zijn. Op een andere computer blijft de externe schijf vergrendeld en vraagt Windows om het ingestelde wachtwoord of de 48-cijferige herstelsleutel.

| Onderdeel | Eisen voor Auto-Unlock | Opmerking voor beheer |
| --- | --- | --- |
| Besturingssysteemvolume (`C:`) | BitLocker volledig ingeschakeld | Zonder versleutelde `C:`-schijf weigert Windows Auto-Unlock |
| Gegevens- of USB-schijf (`D:`, `E:`) | Versleuteld en momenteel ontgrendeld | Ontgrendel de schijf eerst met wachtwoord of herstelsleutel |
| Herstelsleutel | Veilig opgeslagen in Entra ID, AD of kluis | Blijft noodzakelijk bij hardwarestoring of overzetten naar andere pc |
| Scope | Geldt per Windows-installatie | Na een schone herinstallatie van Windows stel je Auto-Unlock opnieuw in |

## Huidige BitLocker-status controleren

Controleer eerst met verhoogde rechten of `C:` en de doelstationsletter versleuteld en ontgrendeld zijn.

```powershell safe admin
Get-BitLockerVolume | Select-Object MountPoint, VolumeType, ProtectionStatus, LockStatus, AutoUnlockEnabled
```

Je kunt dezelfde controle ook klassiek uitvoeren met `manage-bde`.

```cmd safe admin
manage-bde -status
```

## Auto-Unlock inschakelen en weer uitschakelen

Schakel Auto-Unlock in voor het gewenste station (in dit voorbeeld `E:`). Zorg dat `E:` op dat moment ontgrendeld is.

```powershell change admin
Enable-BitLockerAutoUnlock -MountPoint "E:"
```

Wil je Auto-Unlock op deze werkplek weer intrekken voor dit ene station, of alle opgeslagen Auto-Unlock-sleutels op de pc verwijderen voor heruitgifte van een laptop, gebruik dan onderstaande opdrachten.

```powershell change admin
Disable-BitLockerAutoUnlock -MountPoint "E:"
```

```powershell change admin
Clear-BitLockerAutoUnlock
```

## Voorbeeld

```text output
MountPoint        : E:
VolumeType        : Data
ProtectionStatus  : On
LockStatus        : Unlocked
AutoUnlockEnabled : True
KeyProtector      : {Password, RecoveryPassword, ExternalKey}
```

De aanwezigheid van `AutoUnlockEnabled : True` en `ExternalKey` in `KeyProtector` bevestigt dat de schijf voortaan automatisch ontgrendelt op deze specifieke Windows-client.

## Veelvoorkomende fouten

- **Foutmelding dat de OS-schijf niet versleuteld is**: Windows staat geen Auto-Unlock toe zolang `C:` geen actieve BitLocker-beveiliging heeft, omdat de opgeslagen ontgrendelsleutel dan onbeschermd zou zijn.
- **Doelschijf is nog vergrendeld**: `Enable-BitLockerAutoUnlock` mislukt op een vergrendeld volume. Gebruik eerst `Unlock-BitLocker -MountPoint "E:" -Password`.
- **Verwachten dat de schijf overal automatisch opent**: Auto-Unlock is gebonden aan het bronapparaat. Op een andere werkplek is nog steeds het wachtwoord of de herstelsleutel nodig.
- **Geen back-up van de herstelsleutel**: Als de laptop defect raakt of opnieuw wordt geinstalleerd, vervalt de opgeslagen `ExternalKey`. Zonder bewaarde herstelsleutel is de data op de schijf niet meer toegankelijk.

## Controle achteraf

Verifieer de instelling in PowerShell en test het gedrag in de praktijk.

```powershell safe admin
Get-BitLockerVolume -MountPoint "E:" | Format-List MountPoint, ProtectionStatus, AutoUnlockEnabled, AutoUnlockKeyStored, KeyProtector
```

- Koppel een externe USB-schijf veilig los en sluit deze opnieuw aan; het station moet zonder wachtwoordvraag toegankelijk worden.
- Herstart bij een tweede interne schijf de werkplek en controleer in Verkenner of de schijf direct ontgrendeld is.
- Controleer dat de 48-cijferige herstelsleutel van zowel `C:` als de gegevensschijf gedocumenteerd of geback-upt is.

---
id: windows-rdp-verbinding-opslaan-rdp-bestand-instellingen
title: RDP-verbinding opslaan en .rdp-bestandsinstellingen beheren
category: windows
subcategory: Beheer op afstand
description: Sla een vooraf geconfigureerde Extern bureaublad-verbinding op als .rdp-bestand en pas parameters voor weergave, stuurprogrammaomleiding en beveiliging aan.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, RDP, PowerShell]
tags: [rdp, remote desktop, extern bureaublad, mstsc, rdp-bestand, instellingen, full address, multimon, redirectclipboard, beheer op afstand, verbinding]
wp: [B1-K1-W1, P2-K2-W1]
related: [remote-desktop-inschakelen-gebruiken, windows-firewall-regels, windows-defender-firewall-logging-pfirewall-log-lezen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor servers of beheerwerkplekken waarmee je regelmatig via Extern bureaublad (RDP) werkt, voorkomt een opgeslagen `.rdp`-bestand herhaaldelijk instellen van hostnamen, schermindeling en omleiding van randapparatuur. Met kennis van de tekstparameters in het `.rdp`-bestand kun je profielen gestandaardiseerd en veilig uitrollen.

## Veelgebruikte parameters in een .rdp-bestand

Een `.rdp`-bestand is een plat tekstbestand waarin elke regel de structuur `sleutel:type:waarde` volgt. Het type is meestal `s` (string) of `i` (integer).

| Parameter | Type | Voorbeeldwaarde | Functie |
| --- | --- | --- | --- |
| `full address` | `s` | `srv-app01.bedrijf.local:3389` | Doelhost en optioneel poortnummer |
| `username` | `s` | `BEHEER\j.devries` | Vooraf ingevulde gebruikersnaam |
| `use multimon` | `i` | `1` | Gebruik alle aangesloten beeldschermen (`0` = uit, `1` = aan) |
| `screen mode id` | `i` | `2` | `1` voor venstermodus, `2` voor volledig scherm |
| `desktopwidth` en `desktopheight` | `i` | `1920` en `1080` | Vensterresolutie wanneer `screen mode id` op `1` staat |
| `redirectclipboard` | `i` | `1` | Klembord delen tussen client en externe sessie |
| `drivestoredirect` | `s` | `` (leeg) of `C:` | Lokale schijven doorsturen; laat bij voorkeur leeg voor veiligheid |
| `authentication level` | `i` | `2` | `0` = altijd verbinden, `1` = blokkeren bij fout, `2` = waarschuwen bij certificaatfout |
| `prompt for credentials` | `i` | `1` | Vraag altijd expliciet om aanmeldgegevens bij verbinden |

## Voorbeeld van een .rdp-configuratiebestand

Maak een bestand zoals `C:\Beheer\srv-app01.rdp` aan of sla het op via `mstsc.exe` (tabblad **Algemeen** en daarna **Opslaan als**). Onderstaande configuratie opent een beheersessie in venstermodus met klembordomleiding, zonder lokale schijven door te sturen.

```ini safe
full address:s:srv-app01.bedrijf.local
username:s:BEHEER\beheerder
screen mode id:i:1
desktopwidth:i:1600
desktopheight:i:900
use multimon:i:0
redirectclipboard:i:1
redirectprinters:i:0
drivestoredirect:s:
authentication level:i:2
prompt for credentials:i:1
```

## RDP-bestand starten, bewerken en bereikbaarheid testen

Je kunt een opgeslagen `.rdp`-bestand direct openen of de grafische eigenschappen openen via de opdrachtprompt.

```cmd safe
mstsc.exe "C:\Beheer\srv-app01.rdp"
mstsc.exe /edit "C:\Beheer\srv-app01.rdp"
```

Test bij verbindingsproblemen vooraf met PowerShell of de RDP-poort op de doelhost bereikbaar is en controleer welke sleutels in het bestand staan.

```powershell safe
Test-NetConnection -ComputerName "srv-app01.bedrijf.local" -Port 3389
Select-String -Path "C:\Beheer\srv-app01.rdp" -Pattern "full address|authentication level|drivestoredirect"
```

## Voorbeeld

```text output
ComputerName     : srv-app01.bedrijf.local
RemoteAddress    : 10.20.10.14
RemotePort       : 3389
InterfaceAlias   : Ethernet
SourceAddress    : 10.20.4.15
TcpTestSucceeded : True
```

Als `TcpTestSucceeded` op `True` staat, is netwerk- en firewalltoegang naar TCP-poort `3389` in orde en ligt een eventuele fout in aanmelding, NLA of het `.rdp`-bestand zelf.

## Veelvoorkomende fouten

- **Ontbrekende type-aanduiding `:s:` of `:i:`**: Een regel zoals `use multimon:1` wordt door `mstsc.exe` genegeerd. Gebruik altijd de volledige notatie `use multimon:i:1`.
- **Onveilige schijfomleiding standaard aan**: Met `drivestoredirect:s:*` geef je een externe server toegang tot alle lokale schijven. Beperk dit tot noodzakelijke beheertaken of laat de waarde leeg.
- **Verbinding geweigerd bij zelfondertekend certificaat**: Met `authentication level:i:1` breekt Windows de sessie af als het servercertificaat niet wordt vertrouwd. Gebruik een vertrouwd intern CA-certificaat of tijdelijk niveau `2` in een testomgeving.
- **Bestandsopmaak beschadigd door verkeerde editor**: Zorg dat het bestand als platte tekst wordt opgeslagen zonder verborgen opmaak of dubbele regels voor dezelfde parameter.

## Controle achteraf

- Open het bestand met `mstsc.exe /edit` en controleer op de tabbladen **Weergave** en **Lokale bronnen** of alle handmatige parameters correct zijn ingelezen.
- Start de verbinding en controleer of het inlogvenster de juiste hostnaam en gebruikersnaam toont.
- Controleer binnen de externe sessie in Verkenner of lokale schijven inderdaad afwezig zijn wanneer `drivestoredirect:s:` leeg is gelaten.

---
id: windows-opstartmenu-boot-volgorde-uefi-herstart
title: Opstartmenu, boot-volgorde en directe UEFI-herstart beheren
category: windows
subcategory: Uitrol en herstel
description: Start een Windows-werkplek direct opnieuw op in UEFI-firmware of WinRE en controleer of wijzig de eenmalige opstartvolgorde vanuit Windows.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, UEFI, BCDedit]
tags: [uefi, bios, boot-volgorde, opstartmenu, shutdown fw, bcdedit, winre, herstart, firmware, usb-boot, uitrol, herstel]
wp: [B1-K1-W1, P2-K2-W1]
related: [windows-opstartproblemen-bcdedit-winre, windows-werkplek-schoon-opleveren-autopilot-reset-client, windows-bitlocker-auto-unlock-externe-schijf-instellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows-clients met SSD en snel opstarten schieten vaak te snel langs het logo om op tijd een functietoets voor BIOS/UEFI in te drukken. Vanuit Windows kun je betrouwbaar direct doorstarten naar de UEFI-instellingen, het Windows-herstelmenu (WinRE) of een eenmalige andere opstartoptie zoals USB of PXE instellen.

## Methoden om UEFI of het opstartmenu te bereiken

Afhankelijk van of Windows nog opstart en wat je wilt aanpassen, kies je de passende route.

| Methode | Toepassing | Vereist adminrechten | Opmerking |
| --- | --- | --- | --- |
| `shutdown /r /fw /t 0` | Direct herstarten naar UEFI-firmware | Ja | Werkt alleen op UEFI-systemen, niet op Legacy BIOS |
| `shutdown /r /o /t 0` | Direct herstarten naar WinRE-opstartopties | Ja | Vanuit WinRE kies je ook voor USB-apparaat of UEFI |
| `Shift` + **Opnieuw opstarten** | Handmatig naar WinRE vanuit startmenu of inlogscherm | Nee | Handig zonder beheerdersshell op een werkplek |
| `bcdedit /enum firmware` | Huidige UEFI-opstartvolgorde bekijken | Ja | Toont de exacte GUID van Windows, USB en PXE |
| Hardwaretoets (`F12`, `F9`, `Esc`) | Eenmalig bootmenu van fabrikant | Nee | Gebruik bij een systeem dat Windows niet meer laadt |

## Direct herstarten naar UEFI-firmware of WinRE

Controleer eerst met PowerShell of het systeem in UEFI-modus draait en of BitLocker actief is. Als je in UEFI beveiligingsopties zoals Secure Boot of TPM wilt aanpassen, pauzeer BitLocker dan eerst voor een herstart om een herstelsleutelvraag te voorkomen.

```powershell safe admin
$env:firmware_type
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, ProtectionStatus
```

Gebruik daarna een van de onderstaande opdrachten in een verhoogde opdrachtprompt. Sla openstaande bestanden vooraf op, omdat `/t 0` de computer direct herstart.

```cmd change admin
shutdown /r /fw /t 0
```

Wil je eerst het blauwe menu **Geavanceerde opstartopties** (WinRE) openen om bijvoorbeeld vanaf een herstel-USB te starten, gebruik dan `/o`.

```cmd change admin
shutdown /r /o /t 0
```

## UEFI-opstartvolgorde bekijken en eenmalig wijzigen

Met `bcdedit` bekijk je de geregistreerde firmware-ingangen zonder eerst te herstarten.

```cmd safe admin
bcdedit /enum firmware
```

Om bij de volgende herstart eenmalig vanaf een andere vermelding (bijvoorbeeld een USB-stick of netwerkboot) op te starten zonder de blijvende volgorde te veranderen, stel je `bootsequence` in met de bijbehorende identifier uit de uitvoer.

```cmd change admin
bcdedit /set {fwbootmgr} bootsequence {a1b2c3d4-1234-5678-9abc-def012345678}
```

## Voorbeeld

```text output
Firmware Boot Manager
---------------------
identifier              {fwbootmgr}
displayorder            {bootmgr}
                        {a1b2c3d4-1234-5678-9abc-def012345678}
                        {f0e1d2c3-4567-89ab-cdef-1234567890ab}
timeout                 0

Windows Boot Manager
--------------------
identifier              {bootmgr}
device                  partition=\Device\HarddiskVolume1
path                    \EFI\Microsoft\Boot\bootmgfw.efi
description             Windows Boot Manager

Firmware Application (101fffff)
-------------------------------
identifier              {a1b2c3d4-1234-5678-9abc-def012345678}
description             UEFI: SanDisk USB Flash Drive
```

In dit voorbeeld staat `{bootmgr}` bovenaan in `displayorder`. Door `bootsequence` op de GUID van de USB-stick te zetten, start de pc precies eenmaal vanaf USB en valt daarna weer terug op Windows.

## Veelvoorkomende fouten

- **`shutdown /r /fw` geeft een foutmelding op oudere hardware**: Dit commando werkt uitsluitend wanneer Windows in UEFI-modus is geinstalleerd. Bij Legacy BIOS moet je de functietoets tijdens POST gebruiken.
- **BitLocker vraagt om een herstelsleutel**: Het wijzigen van Secure Boot, boot-volgorde of firmware-instellingen triggert BitLocker-bescherming als je BitLocker niet vooraf met `Suspend-BitLocker -MountPoint "C:" -RebootCount 1` hebt gepauzeerd.
- **Blijvende volgorde gewijzigd met `displayorder`**: Gebruik voor een eenmalige installatie of herstelactie altijd `bootsequence` in plaats van `displayorder`, zodat de werkplek daarna normaal in Windows start.
- **Verkeerde GUID of rechten**: Voer `bcdedit` altijd uit als administrator en kopieer de volledige identifier inclusief accolades.

## Controle achteraf

Controleer na het onderhoud of Windows weer normaal als eerste opstartoptie staat en of UEFI-beveiliging actief is.

```powershell safe admin
Confirm-SecureBootUEFI
bcdedit /enum {fwbootmgr}
```

- Bevestig dat `Windows Boot Manager` (`{bootmgr}`) weer bovenaan staat in `displayorder`.
- Controleer dat Secure Boot op `True` staat en BitLocker (indien gepauzeerd) weer op `ProtectionStatus : On` staat.

---
id: windows-werkplek-schoon-opleveren-autopilot-reset-client
title: Windows-werkplek schoon opleveren en Autopilot Reset uitvoeren
category: windows
subcategory: Uitrol en herstel
description: Lever een gebruikte Windows-client veilig en schoon op voor een nieuwe medewerker via lokale Autopilot Reset of Windows-herstel zonder de beheerinschrijving te verliezen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Autopilot, Intune]
tags: [autopilot reset, werkplek opleveren, schoon opleveren, intune, reset, herstel, winre, dsregcmd, hergebruik, uitrol, offboarding]
wp: [B1-K1-W1, B1-K1-W3]
related: [intune-apparaatbeheer-concept, windows-opstartmenu-boot-volgorde-uefi-herstart, windows-bitlocker-schijfversleuteling]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een medewerker uit dienst gaat of een laptop wisselt van gebruiker, moet de werkplek vrij zijn van persoonlijke bestanden, apps en aanmeldgegevens van de vorige gebruiker. Met Windows Autopilot Reset breng je een beheerde Windows-client snel terug naar een schone, bedrijfsklare staat terwijl de Microsoft Entra ID-koppeling, Intune-inschrijving en wifi-instellingen behouden blijven.

## Verschil tussen Autopilot Reset en andere herstelopties

Kies altijd de herstelmethode die past bij de volgende bestemming van het apparaat.

| Methode | Gebruikersdata en eigen apps | Entra ID en Intune-koppeling | Wifi en taalinstellingen | Geschikt voor |
| --- | --- | --- | --- | --- |
| Lokale Autopilot Reset | Verwijderd | Behouden | Behouden | Snelle heruitgifte aan nieuwe medewerker op locatie |
| Intune Autopilot Reset (op afstand) | Verwijderd | Behouden | Behouden | Heruitgifte centraal gestart door beheerder |
| Intune Wipe (fabrieksreset) | Verwijderd | Verwijderd (herinschrijving bij OOBE) | Verwijderd | Volledige heruitrol of afvoer naar externe partij |
| Deze pc opnieuw instellen (lokaal) | Verwijderd | Verwijderd | Verwijderd | Stand-alone werkplek zonder Intune-beheer |

## Voorwaarden controleren voordat je reset

Lokale Autopilot Reset vereist een actieve Windows Recovery Environment (WinRE), netstroom op laptops en een beheerdersaccount. Controleer eerst de status van WinRE, de Entra ID-koppeling en eventuele lokale gebruikersprofielen.

```cmd safe admin
reagentc /info
dsregcmd /status
```

Controleer met PowerShell ook of de schijf voldoende vrije ruimte heeft en welke gebruikersmappen straks worden opgeschoond, nadat je hebt gecontroleerd dat werkbestanden naar OneDrive of een netwerkmap zijn gesynchroniseerd.

```powershell safe admin
Get-PSDrive -Name C | Select-Object Name, @{Name="FreeGB";Expression={[math]::Round($_.Free/1GB,2)}}
Get-ChildItem -Path "C:\Users" -Directory | Select-Object Name, LastWriteTime
```

## Werkwijze voor lokale Autopilot Reset

1. Bevestig met de uitdiensttredende medewerker of leidinggevende dat benodigde bestanden zijn gesynchroniseerd en ontkoppel externe USB-schijven.
2. Sluit de laptop aan op de voedingsadapter en zorg voor een stabiele netwerkverbinding.
3. Meld de huidige gebruiker af zodat het Windows-vergrendelscherm zichtbaar is.
4. Druk op het vergrendelscherm op `Ctrl + Windows + R` om lokale Autopilot Reset te openen (dit werkt alleen als het beleid voor lokale Autopilot Reset niet is uitgeschakeld).
5. Meld je aan met een bevoegd beheerdersaccount en bevestig de reset. Het apparaat herstart via WinRE, wist gebruikersprofielen en niet-standaard apps en past daarna opnieuw het Intune-beleid toe.
6. Wordt de reset centraal gestart, gebruik dan in het Microsoft Intune-beheercentrum op het apparaat de actie **Autopilot Reset** en laat het apparaat aan netstroom en netwerk staan tot het inlogscherm verschijnt.

## Voorbeeld

```text output
Windows Recovery Environment (Windows RE) and system reset configuration
Information:

    Windows RE status:         Enabled
    Windows RE location:       \\?\GLOBALROOT\device\harddisk0\partition4\Recovery\WindowsRE
    Boot Configuration Data (BCD) identifier: 9c4f21a0-8b11-11ef-a214-806e6f6e6963

+----------------------------------------------------------------------+
| Device State                                                         |
+----------------------------------------------------------------------+
             AzureAdJoined : YES
          EnterpriseJoined : NO
              DomainJoined : NO
```

Zowel `Windows RE status: Enabled` als `AzureAdJoined : YES` is in orde. Daarmee voldoet deze werkplek aan de technische basisvoorwaarden voor een Autopilot Reset.

## Veelvoorkomende fouten

- **WinRE staat uitgeschakeld**: Als `reagentc /info` de status `Disabled` toont, mislukt Autopilot Reset direct. Schakel WinRE eerst in met `reagentc /enable` en controleer de herstelpartitie.
- **`Ctrl + Windows + R` reageert niet**: Lokale Autopilot Reset moet via Intune-beleid zijn toegestaan (beleidsinstelling `DisableAutomaticResetOnFirstSignIn` of lokale reset-beperking mag het niet blokkeren). Start de Autopilot Reset anders vanuit Intune.
- **Accu zonder lader aangesloten**: Windows blokkeert of onderbreekt de reset bij een lage acculading. Sluit altijd de voedingsadapter aan.
- **Autopilot Reset gebruiken bij verkoop of afvoer**: Omdat de Entra ID- en Intune-koppeling behouden blijven, is Autopilot Reset ongeschikt voor afvoer. Gebruik daarvoor een volledige Wipe en verwijder het apparaat uit Autopilot en Intune.
- **Oude primaire gebruiker blijft gekoppeld in Intune**: Controleer na de reset of de nieuwe medewerker in Intune als primaire gebruiker is toegewezen, zodat Bedrijfsportaal (Company Portal) zonder meldingen werkt.

## Controle achteraf

- Controleer dat de werkplek op het zakelijke aanmeldscherm uitkomt zonder het oude gebruikersaccount in het keuzemenu.
- Verifieer na aanmelding van de nieuwe gebruiker (of een testaanmelding) dat `C:\Users` geen map van de vorige medewerker meer bevat.
- Controleer met `dsregcmd /status` en `Get-BitLockerVolume` dat de Entra ID-koppeling en schijfversleuteling actief zijn en dat standaard bedrijfstoepassingen weer aanwezig zijn.
