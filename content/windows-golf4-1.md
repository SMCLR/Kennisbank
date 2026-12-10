---
id: windows-netwerk-arp-nbtstat-client-diagnose
title: ARP- en NetBIOS-diagnose op Windows-clients met arp en nbtstat
category: windows
subcategory: Netwerkdiagnose
description: Gebruik arp en nbtstat om MAC-adressen, lokale netwerktabellen en NetBIOS-naamomzetting op Windows-clients te controleren en op te schonen.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, ARP, NetBIOS, CMD, TCP/IP]
tags: [arp, nbtstat, mac-adres, netbios, netwerkdiagnose, arp-cache, ip-conflict, laag-2, naamomzetting, windows-client, cmd, troubleshooting]
wp: [B1-K2-W2, B1-K1-W2]
related: [ipconfig-ip-configuratie, windows-netsh-trace-netwerkpakketten-opnemen, windows-powershell-get-smbconnection-share-diagnose, cmd-basiscommandos-naslag]
status: general
errorcodes: []
source: Microsoft Learn Windows Commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `arp` en `nbtstat` wanneer een Windows-client een server, printer of ander werkstation in hetzelfde subnet niet goed bereikt, terwijl de IP-configuratie op het eerste gezicht klopt. Met `arp` controleer je de koppeling tussen IPv4-adressen en MAC-adressen op laag 2. Met `nbtstat` onderzoek je oudere NetBIOS-over-TCP/IP-naamomzetting, bijvoorbeeld wanneer een werkstation op korte hostnaam een verkeerd of verouderd adres blijft gebruiken.

## Overzicht veelgebruikte parameters

| Commando | Parameter | Werking |
| :--- | :--- | :--- |
| `arp` | `-a` | Toont de volledige ARP-tabel per netwerkinterface |
| `arp` | `-a 10.20.10.5` | Filtert de ARP-cache op een specifiek IPv4-adres |
| `arp` | `-d *` | Wist alle dynamische ARP-items (administratorrechten vereist) |
| `nbtstat` | `-n` | Toont de lokaal geregistreerde NetBIOS-namen van de client |
| `nbtstat` | `-c` | Toont de lokale NetBIOS-naamcache met bijbehorende IP-adressen |
| `nbtstat` | `-A 10.20.10.5` | Vraagt de NetBIOS-naamtabel op bij een extern IP-adres |
| `nbtstat` | `-R` | Leegt de NetBIOS-cache en herlaadt eventuele `#PRE`-regels uit LMHOSTS |
| `nbtstat` | `-RR` | Geeft NetBIOS-namen vrij en registreert ze opnieuw bij WINS |

## Diagnose uitvoeren

Controleer eerst of de client het juiste MAC-adres kent voor de default gateway of een lokale server in hetzelfde subnet. Ping het doeladres eerst eenmaal zodat Windows een actueel ARP-verzoek verstuurt.

```cmd safe
ping -n 1 10.20.10.5
arp -a 10.20.10.5
```

Als een netwerkkaart is vervangen of er een IP-conflict was, wis je de lokale ARP-cache vanuit een verhoogde opdrachtprompt.

```cmd change admin
arp -d *
```

Controleer daarna de NetBIOS-cache en de lokale NetBIOS-namen wanneer korte namen zoals `SRV-01` niet oplossen of naar een oud IP verwijzen.

```cmd safe
nbtstat -c
nbtstat -A 10.20.10.5
```

Om verouderde NetBIOS-vermeldingen op te schonen en opnieuw te registreren voer je de onderstaande commando's als administrator uit.

```cmd change admin
nbtstat -R
nbtstat -RR
```

> [!VERIFIEER] In moderne Windows-omgevingen wordt NetBIOS over TCP/IP vaak uitgeschakeld ten gunste van DNS vanwege beveiligingsrisico's zoals NBT-NS-spoofing. Als NetBIOS is uitgeschakeld op de netwerkadapter, geeft `nbtstat` geen actieve sessies of tabelitems terug.

## Voorbeeld

Een medewerker op `WS-04` kan geen verbinding maken met bestandsserver `SRV-01` (`10.20.10.5`). Na een ping controleer je de ARP-tabel en de externe NetBIOS-naamtabel.

```text output
C:\>arp -a 10.20.10.5

Interface: 10.20.10.42 --- 0x6
  Internet Address      Physical Address      Type
  10.20.10.5            00-15-5d-14-08-19     dynamic

C:\>nbtstat -A 10.20.10.5

Ethernet0:
Node IpAddress: [10.20.10.42] Scope Id: []

           NetBIOS Remote Machine Name Table

       Name               Type         Status
    ---------------------------------------------
    SRV-01         <00>  UNIQUE      Registered
    CONTOSO        <00>  GROUP       Registered
    SRV-01         <20>  UNIQUE      Registered

    MAC Address = 00-15-5D-14-08-19
```

Het MAC-adres komt overeen in zowel ARP als NetBIOS en `<20>` geeft aan dat de File Server-service actief is. Een probleem zit dan niet op laag 2, maar eerder bij authenticatie, firewall of share-rechten.

## Veelvoorkomende fouten

- `arp -a` gebruiken voor een host in een ander subnet en verwachten diens eigen MAC-adres te zien: in de ARP-tabel staat dan alleen het MAC-adres van de default gateway.
- Parameters van `nbtstat` in verkeerde hoofd- of kleine letters typen: `-a` verwacht een hostnaam, terwijl `-A` een IP-adres verwacht; `-r` toont statistieken en `-R` leegt de cache.
- `arp -d *` of `nbtstat -R` uitvoeren zonder administratorrechten, waardoor Windows een toegangsfout geeft.
- Vergeten om eerst met `ping` of `Test-NetConnection` verkeer op te wekken, waardoor de ARP-entry al verlopen is en ontbreekt in `arp -a`.

## Controle achteraf

Verifieer na het opschonen van de caches dat de client opnieuw het verwachte MAC-adres leert en dat naamomzetting klopt met zowel ARP als PowerShell.

```powershell safe
Get-NetNeighbor -IPAddress 10.20.10.5 | Select-Object IPAddress, LinkLayerAddress, State
Resolve-DnsName SRV-01.contoso.local
```
---
id: windows-netsh-trace-netwerkpakketten-opnemen
title: Netwerkpakketten opnemen op Windows zonder extra tools via netsh trace
category: windows
subcategory: Netwerkdiagnose
description: Neem netwerkverkeer en Windows-gebeurtenissen direct op met netsh trace wanneer Wireshark niet mag of kan worden geinstalleerd.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows, netsh, ETW, TCP/IP, Packet Capture]
tags: [netsh, netsh-trace, packet-capture, etl, netwerkverkeer, wireshark, etl2pcapng, troubleshooting, firewall, netwerkdiagnose, windows-server]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-netwerk-arp-nbtstat-client-diagnose, ipconfig-ip-configuratie, event-viewer-get-winevent-wevtutil, windows-powershell-get-smbconnection-share-diagnose]
status: general
errorcodes: []
source: Microsoft Learn netsh trace | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/jj129382(v=ws.11) | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `netsh trace` om netwerkpakketten direct met ingebouwde Windows-functionaliteit (ETW) vast te leggen. Dit is vooral waardevol op productieservers of beheerde werkstations waar je geen Wireshark of Npcap mag installeren, of wanneer je netwerkverkeer rond een herstart moet vangen.

## Belangrijkste parameters en scenario's

| Optie | Voorbeeld | Betekenis |
| :--- | :--- | :--- |
| `capture=yes` | `capture=yes` | Legt daadwerkelijke netwerkpakketten vast in plaats van alleen events |
| `tracefile=` | `tracefile=C:\Temp\net.etl` | Pad en bestandsnaam voor het opnamebestand |
| `maxSize=` | `maxSize=250` | Maximale grootte in MB met standaard circulaire buffer |
| `persistent=yes` | `persistent=yes` | Laat de opname doorlopen tijdens en na een herstart |
| `IPv4.Address=` | `IPv4.Address=10.20.10.5` | Filtert verkeer van en naar een specifiek IPv4-adres |
| `Ethernet.Type=` | `Ethernet.Type=IPv4` | Beperkt de opname tot een specifiek ethertype |
| `scenario=` | `scenario=NetConnection` | Voegt extra Windows-diagnoselogs toe voor een specifiek probleemgebied |

## Stappenplan opname starten en stoppen

Maak eerst een werkmap aan als deze nog niet bestaat en controleer of er voldoende schijfruimte beschikbaar is. Start de opname vanuit een verhoogde opdrachtprompt met een gericht filter op het doel-IP.

```cmd change admin
mkdir C:\Temp 2>nul
netsh trace start capture=yes IPv4.Address=10.20.10.5 tracefile=C:\Temp\srv01.etl maxSize=250
```

Reproduceer nu direct het probleem, bijvoorbeeld het openen van een share of het uitvoeren van een webverzoek. Stop de opname zodra de fout is opgetreden zodat het `.etl`-bestand compact blijft.

```cmd change admin
netsh trace stop
```

Windows voegt tijdens het stoppen de gebeurtenissen samen en schrijft naast het `.etl`-bestand ook een `.cab`-archief met systeem- en netwerkconfiguratie weg. Wil je het bestand op een beheerwerkstation analyseren in Wireshark, zet het dan om met Microsoft `etl2pcapng`.

```cmd safe
etl2pcapng.exe C:\Temp\srv01.etl C:\Temp\srv01.pcapng
```

> [!VERIFIEER] `etl2pcapng` wordt niet standaard met Windows meegeleverd, maar is een aparte open-source tool van Microsoft (GitHub). Oudere documentatie verwijst naar Microsoft Message Analyzer, maar dat programma is uitgefaseerd. Controleer op de doelmachines altijd welke analysetool is toegestaan binnen het beveiligingsbeleid.

## Voorbeeld

Op werkstation `WS-04` blijft een verbinding met `SRV-01` (`10.20.10.5`) hangen. Je start en stopt een gefilterde trace van maximaal 100 MB.

```text output
C:\>netsh trace start capture=yes IPv4.Address=10.20.10.5 tracefile=C:\Temp\srv01.etl maxSize=100

Trace configuration:
-------------------------------------------------------------------
Status:             Running
Trace File:         C:\Temp\srv01.etl
Append:             Off
Circular:           On
Max Size:           100 MB
Report:             Off

C:\>netsh trace stop
Correlating traces ... done
Generating data collection ... done
The trace file and additional troubleshooting information have been compiled as "C:\Temp\srv01.cab".
File location = C:\Temp\srv01.etl
Tracing session was successfully stopped.
```

## Veelvoorkomende fouten

- `capture=yes` vergeten bij `netsh trace start`, waardoor alleen ETW-gebeurtenissen worden vastgelegd en geen bruikbare netwerkpakketten in `etl2pcapng` verschijnen.
- Vergeten de trace te stoppen op een server met veel verkeer, wat onnodige CPU- en schijfbelasting veroorzaakt.
- Schrijven naar een map zonder schrijfrechten of op een bijna volle `C:`-schijf, waardoor de opname halverwege afbreekt.
- Het `.etl`-bestand direct in Wireshark proberen te openen zonder eerst te converteren naar `.pcapng`.

## Controle achteraf

Controleer na `netsh trace stop` dat er geen actieve trace-sessie meer draait en dat de uitvoerbestanden aanwezig en niet leeg zijn. Verwijder gevoelige capture-bestanden zodra de analyse is afgerond.

```cmd safe
netsh trace show status
dir C:\Temp\srv01.*
```
---
id: windows-powershell-get-winevent-filterhashtable-client
title: Snel Windows-logboeken filteren op clients met Get-WinEvent en FilterHashtable
category: windows
subcategory: Logging en Monitoring
description: Gebruik Get-WinEvent met -FilterHashtable in PowerShell om doelgericht en snel fouten uit Windows-clientlogboeken te filteren.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Log, Get-WinEvent]
tags: [get-winevent, filterhashtable, powershell, event-viewer, logboeken, event-id, troubleshooting, security-log, system-log, client-diagnose, monitoring]
wp: [B1-K2-W2, B1-K2-W1]
related: [event-viewer-get-winevent-wevtutil, services-processen-beheren, wsrv-troubleshoot-sfc-dism-component-store, windows-opstartproblemen-bcdedit-winre]
status: general
errorcodes: []
source: Microsoft Learn Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-WinEvent -FilterHashtable` wanneer je op een Windows-client of server snel specifieke foutmeldingen, herstarts of mislukte aanmeldingen wilt terugvinden. In tegenstelling tot `Where-Object` filtert `-FilterHashtable` al bij de Event Log-service zelf, waardoor opvragen vele malen sneller is en veel minder geheugen gebruikt.

## Sleutels voor FilterHashtable

| Sleutel | Voorbeeldwaarde | Betekenis |
| :--- | :--- | :--- |
| `LogName` | `'System'`, `'Application'`, `'Security'` | Naam van het Windows-logboek (of meerdere als lijst) |
| `Level` | `1, 2, 3` | Ernst: `1` Kritiek, `2` Fout, `3` Waarschuwing, `4` Informatie |
| `Id` | `4625`, `1001, 41` | Een of meer specifieke Event ID's |
| `ProviderName` | `'Microsoft-Windows-GroupPolicy'` | Specifieke bron of provider van de gebeurtenis |
| `StartTime` | `(Get-Date).AddHours(-24)` | Alleen gebeurtenissen vanaf dit tijdstip |
| `EndTime` | `Get-Date` | Alleen gebeurtenissen tot aan dit tijdstip |

## Praktische filtercommando's

Toon alle kritieke fouten en foutmeldingen uit de logboeken `System` en `Application` van de afgelopen 24 uur, beperkt tot de 25 nieuwste vermeldingen.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'System', 'Application'
    Level     = 1, 2
    StartTime = (Get-Date).AddHours(-24)
} -MaxEvents 25 | Select-Object TimeCreated, LogName, Id, ProviderName, Message
```

Zoek specifiek naar onverwachte herstarts (`41`, `6008`) of servicefouten (`7031`, `7034`) in het systeemlogboek van de afgelopen 7 dagen.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Id        = 41, 6008, 7031, 7034
    StartTime = (Get-Date).AddDays(-7)
} | Format-Table TimeCreated, Id, ProviderName -AutoSize
```

Controleer mislukte aanmeldpogingen (`4625`) in het Security-logboek. Hiervoor is een verhoogde PowerShell-sessie nodig.

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4625
    StartTime = (Get-Date).AddHours(-4)
} -MaxEvents 15 | Select-Object TimeCreated, Id, Message
```

> [!VERIFIEER] Voor het lezen van het `Security`-logboek zijn altijd lokale administratorrechten of lidmaatschap van de groep `Event Log Readers` vereist. In PowerShell 7 werkt `Get-WinEvent` op Windows hetzelfde als in Windows PowerShell 5.1, maar remote opvragen met `-ComputerName` vereist geopende RPC-poorten en de juiste rechten.

## Voorbeeld

Op client `WS-04` valt de netwerkverbinding of een Windows-service geregeld weg. Je vraagt fouten van de laatste 24 uur op uit `System`.

```text output
PS C:\> Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=(Get-Date).AddHours(-24)} -MaxEvents 5 | Format-Table TimeCreated, Id, ProviderName -AutoSize

TimeCreated          Id ProviderName
-----------          -- ------------
02-12-2026 10:14:22 7031 Service Control Manager
02-12-2026 09:48:05 1014 Microsoft-Windows-DNS-Client
02-12-2026 08:03:11 6008 EventLog
```

Met `Id = 7031` en `1014` zie je direct dat een service onverwacht is gestopt en dat DNS-naamomzetting een time-out gaf.

## Veelvoorkomende fouten

- `Get-WinEvent` combineren met `Where-Object` zonder `-FilterHashtable`, waardoor eerst tienduizenden gebeurtenissen worden opgehaald en het commando traag wordt.
- Een rode foutmelding krijgen (`No events were found that match the specified selection criteria`): dit betekent vaak niet dat de syntaxis fout is, maar simpelweg dat er nul overeenkomsten zijn; gebruik eventueel `-ErrorAction SilentlyContinue` in scripts.
- Verkeerde sleutelnamen in de hashtable gebruiken, zoals `EventId` in plaats van `Id` of `Source` in plaats van `ProviderName`.
- Het `Security`-logboek proberen te lezen zonder verhoogde PowerShell-sessie, wat direct een toegangsfout oplevert.

## Controle achteraf

Controleer bij twijfel over de exacte logboeknaam of provider eerst of het doel-logboek bestaat en actief events registreert.

```powershell safe
Get-WinEvent -ListLog 'System', 'Microsoft-Windows-GroupPolicy/Operational' | Select-Object LogName, IsEnabled, RecordCount
```
---
id: windows-powershell-get-smbconnection-share-diagnose
title: Actieve SMB-verbindingen en netwerkshares diagnosticeren met Get-SmbConnection
category: windows
subcategory: Bestandsbeheer en Shares
description: Controleer actieve SMB-sessies, protocolversies, versleuteling en gekoppelde netwerkshares op een Windows-client met PowerShell SMB-cmdlets.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, SMB, Netwerkshares]
tags: [get-smbconnection, get-smbmapping, smb, smb3, netwerkshare, bestandsserver, powershell, share-diagnose, toegangsfouten, dialect, netwerkdiagnose]
wp: [B1-K2-W2, B1-K1-W2]
related: [ntfs-rechten-icacls, windows-netwerk-arp-nbtstat-client-diagnose, windows-netsh-trace-netwerkpakketten-opnemen, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn SmbShare Module | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbconnection | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-SmbConnection` en verwante SMB-cmdlets om op een Windows-client te onderzoeken welke netwerkshares actief gekoppeld zijn, onder welk gebruikersaccount de sessie draait en welk SMB-dialect (zoals `3.1.1`) wordt gebruikt. Dit helpt direct bij traag bestandsverkeer, toegangsfouten of meldingen dat er al een verbinding bestaat met andere inloggegevens.

## Handige SMB-clientcmdlets

| Cmdlet | Functie |
| :--- | :--- |
| `Get-SmbConnection` | Toont actieve SMB-verbindingen van deze client naar bestandsservers |
| `Get-SmbMapping` | Toont gekoppelde netwerkschijven (stationsletters en UNC-paden) |
| `Get-SmbOpenFile` | Toont geopende bestanden (op een bestandsserver, niet op de client) |
| `Get-SmbClientConfiguration` | Toont lokale SMB-clientinstellingen zoals signing, encryption en guest fallback |
| `Remove-SmbMapping` | Verbreekt een gekoppelde netwerkschijf netjes vanuit PowerShell |

## Verbindingen en instellingen controleren

Vraag eerst alle actieve SMB-verbindingen en gekoppelde stationsletters op. Voer dit bij voorkeur uit in de gebruikerssessie waar het probleem optreedt, omdat mappings en sessies per aanmeldsessie verschillen.

```powershell safe
Get-SmbConnection | Select-Object ServerName, ShareName, UserName, Dialect, Encrypted, NumOpens
Get-SmbMapping | Format-Table LocalPath, RemotePath, Status -AutoSize
```

Controleer bij toegangs- of beveiligingsfouten of SMB signing, versleuteling of onveilige gasttoegang een blokkade veroorzaken.

```powershell safe
Get-SmbClientConfiguration | Select-Object EnableInsecureGuestLogons, RequireSecuritySignature, EnableSecuritySignature
```

Wanneer Windows meldt dat meervoudige verbindingen naar dezelfde server met verschillende gebruikersnamen niet zijn toegestaan, verbreek je eerst de bestaande koppeling.

```powershell change
Remove-SmbMapping -RemotePath '\\SRV-01\Afdeling' -Force
```

> [!VERIFIEER] In Windows 11 24H2 en Windows Server 2025 zijn standaard strengere SMB-beveiligingsinstellingen actief, zoals standaard vereiste SMB-signing en geblokkeerde onveilige gasttoegang. Bij oudere NAS-apparaten kan dat verbindingsfouten geven; controleer altijd of het doelapparaat SMBv3 met signing ondersteunt.

## Voorbeeld

Een gebruiker op `WS-04` kan een map op `SRV-01` niet openen en vermoedt een rechtenprobleem. Je controleert de actieve SMB-sessies en mappings.

```text output
PS C:\> Get-SmbConnection | Format-Table ServerName, ShareName, UserName, Dialect, Encrypted, NumOpens -AutoSize

ServerName           ShareName UserName       Dialect Encrypted NumOpens
----------           --------- --------       ------- --------- --------
SRV-01.contoso.local Afdeling  CONTOSO\jansen 3.1.1   True             4
SRV-01.contoso.local IPC$      CONTOSO\jansen 3.1.1   False            0

PS C:\> Get-SmbMapping

Status Local Path Remote Path
------ ---------- -----------
OK     G:         \\SRV-01.contoso.local\Afdeling
```

De sessie draait via SMB `3.1.1` met versleuteling en het verwachte domeinaccount `CONTOSO\jansen`. Daarmee sluit je een verkeerd account of protocolblokkade uit en kun je gericht naar NTFS- of share-rechten op `SRV-01` kijken.

## Veelvoorkomende fouten

- `Get-SmbConnection` uitvoeren in een verhoogde administrator-PowerShell met een ander admin-account: daardoor zie je de netwerkverbindingen van de aangemelde standaardgebruiker niet.
- Een bestaande verbinding op IP-adres (`\\10.20.10.5\Share`) en een tweede verbinding op hostnaam (`\\SRV-01\Share`) door elkaar gebruiken, wat authenticatieconflicten geeft.
- Vergeten dat `Get-SmbConnection` niets toont als er op dat moment geen open sessie is; een verbroken of verlopen sessie verschijnt pas weer na een nieuw toegangsverzoek.
- Onveilige SMBv1 of `EnableInsecureGuestLogons` zomaar inschakelen als snelle oplossing, terwijl het onderliggende probleem een verlopen wachtwoord of verkeerde machtiging is.

## Controle achteraf

Test na het herstellen of opnieuw koppelen of de SMB-poort `445` bereikbaar is en of de share direct met het juiste account wordt gekoppeld.

```powershell safe
Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445
Get-SmbConnection -ServerName 'SRV-01*' | Select-Object ServerName, ShareName, UserName, Dialect
```
---
id: windows-powershell-get-bitlockervolume-beheer
title: BitLocker-status, protectors en herstelsleutels beheren met Get-BitLockerVolume
category: windows
subcategory: Beveiliging en Versleuteling
description: Controleer versleutelingsstatus, key protectors en herstelsleutels op Windows-stations met de BitLocker PowerShell-module.
kind: command
platform: Windows 10/11 Pro of Enterprise en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, BitLocker, TPM]
tags: [get-bitlockervolume, bitlocker, schijfversleuteling, tpm, recovery-key, herstelsleutel, powershell, key-protector, suspend-bitlocker, beveiliging, clientbeheer]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-diskpart-schijfbeheer, windows-opstartproblemen-bcdedit-winre, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn BitLocker Module | https://learn.microsoft.com/en-us/powershell/module/bitlocker/get-bitlockervolume | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-BitLockerVolume` en bijbehorende BitLocker-cmdlets om op Windows-clients of servers snel te controleren of stations volledig versleuteld zijn, welke Key Protectors actief zijn (zoals TPM en RecoveryPassword) en of BitLocker tijdelijk gepauzeerd moet worden voor bijvoorbeeld een BIOS- of firmware-update.

## Overzicht veelgebruikte BitLocker-cmdlets

| Cmdlet | Werking |
| :--- | :--- |
| `Get-BitLockerVolume` | Toont versleutelingsstatus, percentage, beschermingsstatus en Key Protectors |
| `Suspend-BitLocker` | Pauzeert BitLocker-bescherming tijdelijk (standaard voor 1 herstart) |
| `Resume-BitLocker` | Hervat BitLocker-bescherming direct weer |
| `Add-BitLockerKeyProtector` | Voegt een nieuwe Key Protector toe, zoals `-RecoveryPasswordProtector` |
| `Backup-BitLockerKeyProtector` | Slaat de herstelsleutel op in Active Directory (AD DS) |
| `BackupToAAD-BitLockerKeyProtector` | Slaat de herstelsleutel op in Microsoft Entra ID |

## Status en protectors controleren

Start PowerShell altijd als administrator. Zonder verhoogde rechten weigert de BitLocker-module toegang tot de schijfgegevens.

```powershell safe admin
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionPercentage, EncryptionMethod
```

Toon voor de systeemschijf `C:` welke Key Protectors aanwezig zijn, inclusief de ID van het herstelwachtwoord. Laat de volledige herstelsleutel nooit onbeheerd op het scherm staan.

```powershell safe admin
(Get-BitLockerVolume -MountPoint 'C:').KeyProtector | Select-Object KeyProtectorId, KeyProtectorType
```

Pauzeer BitLocker voorafgaand aan een BIOS-, UEFI- of TPM-update, zodat de gebruiker na de herstart niet direct in het BitLocker-herstelscherm belandt.

```powershell change admin
Suspend-BitLocker -MountPoint 'C:' -RebootCount 1
```

Heb je een ontbrekende herstelsleutel toegevoegd of wil je een bestaande herstelsleutel naar Active Directory wegschrijven, gebruik dan het gevonden `KeyProtectorId`.

```powershell change admin
$kp = (Get-BitLockerVolume -MountPoint 'C:').KeyProtector | Where-Object KeyProtectorType -eq 'RecoveryPassword'
Backup-BitLockerKeyProtector -MountPoint 'C:' -KeyProtectorId $kp.KeyProtectorId
```

> [!VERIFIEER] Volledig BitLocker-beheer met de PowerShell-module vereist Windows 10/11 Pro, Enterprise of Education (niet Windows Home, dat alleen beperkte Device Encryption kent) of Windows Server met de functie `BitLocker`. Controleer ook of herstelsleutels volgens bedrijfsbeleid in Active Directory of Microsoft Entra ID moeten worden geback-upt.

## Voorbeeld

Voor een firmware-update op laptop `WS-04` controleer je eerst de huidige BitLocker-status en de gekoppelde Key Protectors.

```text output
PS C:\> Get-BitLockerVolume -MountPoint 'C:' | Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionPercentage, EncryptionMethod

MountPoint           : C:
VolumeStatus         : FullyEncrypted
ProtectionStatus     : On
EncryptionPercentage : 100
EncryptionMethod     : XtsAes256

PS C:\> (Get-BitLockerVolume -MountPoint 'C:').KeyProtector | Select-Object KeyProtectorId, KeyProtectorType

KeyProtectorId                         KeyProtectorType
--------------                         ----------------
{1A2B3C4D-5E6F-4789-ABCD-0123456789EF} Tpm
{9F8E7D6C-5B4A-4321-DCBA-9876543210FE} RecoveryPassword
```

De schijf is volledig versleuteld met `XtsAes256` en heeft zowel een TPM- als een RecoveryPassword-protector. Je kunt nu veilig `Suspend-BitLocker` uitvoeren voor de update.

## Veelvoorkomende fouten

- `Get-BitLockerVolume` draaien in een niet-verhoogde PowerShell-sessie, wat direct resulteert in een `Access denied`-fout.
- Een BIOS-update of wijziging in Secure Boot uitvoeren zonder `Suspend-BitLocker`, waardoor Windows bij het opstarten verplicht om de 48-cijferige herstelsleutel vraagt.
- `VolumeStatus: FullyEncrypted` verwarren met actieve bescherming terwijl `ProtectionStatus` nog op `Off` staat (bijvoorbeeld na pauzeren of bij ontbrekende protectors).
- Een schijf versleutelen zonder eerst te controleren of het herstelwachtwoord daadwerkelijk is geback-upt in AD DS of Microsoft Entra ID.

## Controle achteraf

Controleer na een update of herstart altijd of `ProtectionStatus` weer op `On` staat; zo niet, hervat de bescherming direct met `Resume-BitLocker`.

```powershell safe admin
Get-BitLockerVolume -MountPoint 'C:' | Select-Object MountPoint, VolumeStatus, ProtectionStatus, LockStatus
```
