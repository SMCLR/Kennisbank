---
id: windows-netsh-winsock-ip-stack-resetten
title: Netsh Winsock-catalogus en TCP/IP-stack resetten
category: windows
subcategory: Netwerkbeheer
description: Herstel hardnekkige Windows-netwerkstoringen door de Winsock-catalogus en TCP/IP-stack met netsh terug te zetten naar standaardwaarden.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2019/2022/2025
difficulty: beginner
tech: [Windows, Netsh, TCP/IP, Winsock]
tags: [netsh, winsock, reset, tcp-ip, netwerkstack, int-ip, netwerkstoring, internet-werkt-niet, lsp, windows-client, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1]
related: [ipconfig-ip-configuratie, windows-netsh-advfirewall-basiscommando-client, cmd-basiscommandos-naslag, wsrv-troubleshoot-sfc-dism-component-store]
status: official
errorcodes: []
source: Microsoft Learn Netsh Command Syntax | https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-contexts | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `netsh winsock reset` en `netsh int ip reset` wanneer een Windows-client of -server wel een fysieke netwerkverbinding heeft, maar geen bruikbare TCP/IP-communicatie opbouwt. Dit lost storingen op die ontstaan door corrupte Layered Service Providers (LSP's), defecte VPN-clients, vastgelopen proxy-instellingen of beschadigde TCP/IP-registersleutels.

## Overzicht van resetcommando's

| Commando | Wat wordt gereset | Invloed op IP-instellingen | Herstart nodig |
| --- | --- | --- | --- |
| `netsh winsock reset` | Winsock-catalogus en LSP-koppelingen in het register | Statisch IP blijft behouden | Ja |
| `netsh int ip reset` | TCP/IPv4-stack (`SYSTEM\CurrentControlSet\Services\Tcpip`) | Zet adapter terug op DHCP | Ja |
| `netsh int ipv6 reset` | TCP/IPv6-stack en IPv6-interfaces | Zet IPv6 terug op standaard | Ja |
| `netsh branchcache reset` | BranchCache-service en lokale cache | Geen invloed op IP-adres | Nee |

> [!VERIFIEER] Op servers met een statisch IP-adres verwijdert `netsh int ip reset` de handmatig ingestelde IPv4-configuratie en DNS-servers. Noteer vooraf altijd het IP-adres, subnetmasker, standaardgateway en DNS-adres via `ipconfig /all`.

## Stappenplan voor volledige netwerkreset

Open Opdrachtprompt (`cmd.exe`) of Windows Terminal **als administrator** en voer de onderstaande commando's achtereenvolgens uit:

```cmd safe
ipconfig /all > C:\Temp\netwerk-backup.txt
netsh winsock show catalog > C:\Temp\winsock-vooraf.txt
```

Voer daarna de eigenlijke reset uit. Sla het logbestand op zodat je eventuele toegangsproblemen op registersleutels kunt teruglezen:

```cmd change admin
netsh winsock reset
netsh int ip reset C:\Temp\tcpip-resetlog.txt
netsh int ipv6 reset
```

Ververs na de reset optioneel de DNS- en ARP-cache en herstart direct het systeem om de nieuwe netwerkstack te laden:

```cmd change admin
ipconfig /flushdns
arp -d *
shutdown /r /t 0
```

## Voorbeeld

Op werkstation `WS-01.contoso.local` (`10.20.10.5`) werkt ping op IP-adres nog wel, maar browsers en PowerShell melden socketfouten na het verwijderen van een oude VPN-client. De beheerder voert een Winsock- en TCP/IP-reset uit:

```text output
C:\Windows\System32> netsh winsock reset

Sucessfully reset the Winsock Catalog.
You must restart the computer in order to complete the reset.

C:\Windows\System32> netsh int ip reset C:\Temp\tcpip-resetlog.txt
Resetting Global, OK!
Resetting Interface, OK!
Resetting Unicast Address, OK!
Resetting Route, OK!
Restart the computer to complete this action.
```

Na het herstarten krijgt `WS-01` direct een geldige lease van de DHCP-server en bouwen alle applicaties weer zonder fouten verbinding op.

## Veelvoorkomende fouten

- **Uitvoeren zonder administratorrechten**: Zonder verhoogde rechten meldt `netsh` direct `The requested operation requires elevation`. Start de shell expliciet als administrator.
- **Vergeten te herstarten**: De Winsock-catalogus en TCP/IP-registersleutels worden pas actief na een volledige reboot. Testen vòòr herstart geeft misleidende resultaten.
- **Statisch IP-adres verliezen op een remote server**: Voer `netsh int ip reset` nooit blind uit over RDP op een server met statisch IP zonder out-of-band toegang (zoals iLO, iDRAC of hypervisorconsole).
- **Resetting failed, Access is denied**: Eén regel met `Access is denied` bij een specifieke registersleutel tijdens `netsh int ip reset` komt vaker voor en is meestal onschuldig zolang de overige onderdelen `OK!` tonen.

## Controle achteraf

Controleer na de herstart of de adapter een geldig IP-adres, gateway en DNS-resolutie heeft en of de connectiviteit hersteld is:

```powershell safe
ipconfig /all
Test-NetConnection -ComputerName dc-01.contoso.local -Port 53
Test-NetConnection -ComputerName 10.20.10.1
```

---
id: windows-netsh-advfirewall-basiscommando-client
title: Windows Defender Firewall beheren met netsh advfirewall
category: windows
subcategory: Beveiliging
description: Bekijk firewallprofielen, maak inkomende of uitgaande regels aan en importeer of exporteer Windows Defender Firewall-beleid met netsh advfirewall.
kind: command
platform: Windows 10/11, Windows Server 2019/2022/2025
difficulty: gemiddeld
tech: [Windows, Netsh, Windows Defender Firewall, Netwerkbeveiliging]
tags: [netsh, advfirewall, firewall, poort-openen, firewall-regels, domeinprofiel, openbaar-profiel, priveprofiel, inbound, outbound, windows-firewall]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-netsh-winsock-ip-stack-resetten, ipconfig-ip-configuratie, gpupdate-gpresult, cmd-basiscommandos-naslag]
status: official
errorcodes: []
source: Microsoft Learn Netsh AdvFirewall | https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/netsh-advfirewall-firewall-control-firewalls-behavior | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `netsh advfirewall` wanneer je snel vanaf Opdrachtprompt (`cmd.exe`) of via een batchscript de status van Windows Defender Firewall wilt controleren, firewallregels wilt toevoegen of een back-up van de firewallconfiguratie wilt maken. Hoewel Microsoft voor nieuwe scripts PowerShell (`NetSecurity`-module) aanbeveelt, kom je `netsh advfirewall` nog veel tegen in oudere beheerscripts en op minimale installaties.

## Belangrijkste subcommando's

| Actie | Commando | Omschrijving |
| --- | --- | --- |
| Status profielen bekijken | `netsh advfirewall show allprofiles` | Toont status van Domain, Private en Public |
| Regel toevoegen | `netsh advfirewall firewall add rule ...` | Maakt een nieuwe inbound of outbound regel |
| Regels opvragen | `netsh advfirewall firewall show rule name=...` | Toont eigenschappen van één of alle regels |
| Regel verwijderen | `netsh advfirewall firewall delete rule name=...` | Verwijdert alle regels met de opgegeven naam |
| Configuratie exporteren | `netsh advfirewall export <pad>` | Maakt binaire `.wfw`-back-up van het beleid |
| Standaard herstellen | `netsh advfirewall reset` | Zet alle profielen en regels terug naar standaard |

> [!VERIFIEER] Microsoft adviseert in nieuwere Windows-versies de PowerShell-cmdlets `Get-NetFirewallRule` en `New-NetFirewallRule`. Wanneer firewallbeleid via Active Directory Group Policy (GPO) wordt afgedwongen, worden lokale `netsh`-wijzigingen mogelijk genegeerd of overschreven.

## Praktische commando's

Controleer eerst de actieve profielen en sla vooraf een back-up op voordat je wijzigingen aanbrengt:

```cmd safe
netsh advfirewall show allprofiles state
netsh advfirewall firewall show rule name="Beheer-HTTPS-In"
```

Maak een back-up, open TCP-poort 8443 voor een interne beheertool vanuit het beheersubnet en schakel logging in voor geblokkeerde pakketten:

```cmd change admin
netsh advfirewall export C:\Temp\firewall-backup.wfw
netsh advfirewall firewall add rule name="Beheer-HTTPS-In" dir=in action=allow protocol=TCP localport=8443 remoteip=10.20.10.0/24 profile=domain,private enable=yes
netsh advfirewall set domainprofile logging droppedconnections enable
```

Verwijder de tijdelijke regel zodra de beheeractie of test is afgerond:

```cmd change admin
netsh advfirewall firewall delete rule name="Beheer-HTTPS-In"
```

## Voorbeeld

Op client `WS-01.contoso.local` (`10.20.10.5`) controleert de beheerder of alle profielen actief zijn en voegt een inkomende regel toe voor een lokaal testportaal op TCP-poort 8443:

```text output
C:\Windows\System32> netsh advfirewall show allprofiles state

Domain Profile Settings:
----------------------------------------------------------------------
State                                 ON

Private Profile Settings:
----------------------------------------------------------------------
State                                 ON

Public Profile Settings:
----------------------------------------------------------------------
State                                 ON
Ok.

C:\Windows\System32> netsh advfirewall firewall add rule name="Beheer-HTTPS-In" dir=in action=allow protocol=TCP localport=8443 remoteip=10.20.10.0/24 profile=domain,private
Ok.
```

## Veelvoorkomende fouten

- **Regel toevoegen op het verkeerde profiel**: Een werkstation kan onbedoeld op het profiel `Public` staan als het netwerk niet als domeinnetwerk is herkend. Controleer altijd het actieve profiel met `Get-NetConnectionProfile`.
- **Firewall volledig uitschakelen voor troubleshooting**: Gebruik liever gerichte testregels of tijdelijke logging (`droppedconnections enable`) dan `set allprofiles state off`, zodat het systeem niet onbeschermd op het netwerk staat.
- **Dubbele regels met dezelfde naam**: `netsh advfirewall firewall add rule` overschrijft geen bestaande regel, maar maakt een tweede regel met dezelfde naam aan. Verwijder eerst de oude regel of werk deze bij met `set rule`.
- **Geen rekening houden met GPO-overschrijving**: In een Active Directory-domein kan een GPO lokale regels blokkeren (`ApplyLocalFirewallRules = No`). Controleer dit via `gpresult /r`.

## Controle achteraf

Verifieer of de nieuwe regel exact is aangemaakt, actief is en op het juiste profiel geldt:

```cmd safe
netsh advfirewall firewall show rule name="Beheer-HTTPS-In" verbose
```

Test daarna vanaf een andere host (`SRV-01`, `10.20.10.10`) of de poort bereikbaar is:

```powershell safe
Test-NetConnection -ComputerName 10.20.10.5 -Port 8443
```

---
id: windows-wmic-vervanging-get-ciminstance-client
title: WMIC vervangen door Get-CimInstance in PowerShell
category: windows
subcategory: Systeembeheer
description: Zet verouderde WMIC-commando's om naar moderne PowerShell Get-CimInstance-opdrachten voor betrouwbare hardware- en systeeminventarisatie.
kind: reference
platform: Windows 10/11, Windows Server 2019/2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, CIM, WMI, WMIC]
tags: [wmic, deprecated, get-ciminstance, cim, wmi, powershell, systeeminformatie, hardware-uitlezen, win32-operatingsystem, win32-computersystem, migratie]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [services-processen-beheren, event-viewer-get-winevent-wevtutil, cmd-basiscommandos-naslag, windows-fsutil-schijfinfo-bestandsgrootte-testbestand]
status: official
errorcodes: []
source: Microsoft Learn Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`wmic.exe` (Windows Management Instrumentation Command-line) is door Microsoft uitgefaseerd en op nieuwere Windows 11-installaties standaard niet meer aanwezig. Gebruik in plaats daarvan `Get-CimInstance` in PowerShell om hardwaregegevens, serienummers, besturingssysteemversies, schijven en services lokaal of op afstand op te vragen.

## Vertaaltabel van WMIC naar Get-CimInstance

| Oud WMIC-commando | Moderne PowerShell-vervanging | Wat wordt opgevraagd |
| --- | --- | --- |
| `wmic bios get serialnumber` | `Get-CimInstance Win32_BIOS \| Select-Object SerialNumber` | Serienummer uit BIOS/UEFI |
| `wmic computersystem get model,manufacturer` | `Get-CimInstance Win32_ComputerSystem \| Select-Object Manufacturer,Model` | Fabrikant en modelnaam |
| `wmic os get caption,version,lastbootuptime` | `Get-CimInstance Win32_OperatingSystem \| Select-Object Caption,Version,LastBootUpTime` | OS-versie en laatste herstarttijd |
| `wmic logicaldisk get name,freespace,size` | `Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3"` | Lokale schijven en vrije ruimte |
| `wmic qfe list brief` | `Get-CimInstance Win32_QuickFixEngineering` | Geïnstalleerde Windows-updates |
| `wmic process get name,processid` | `Get-CimInstance Win32_Process \| Select-Object Name,ProcessId` | Actieve processen met PID |

> [!VERIFIEER] In Windows 11 24H2 en nieuwer is `wmic.exe` een optionele functie (Feature on Demand) die standaard uitgeschakeld of verwijderd is. Gebruik voor nieuwe beheerscripts en inventarisaties altijd `Get-CimInstance` in plaats van `wmic` of het oudere `Get-WmiObject`.

## Praktische PowerShell-voorbeelden

Vraag in één keer een compact hardware- en systeemoverzicht op van een werkstation:

```powershell safe
Get-CimInstance -ClassName Win32_BIOS | Select-Object Manufacturer, SMBIOSBIOSVersion, SerialNumber
Get-CimInstance -ClassName Win32_OperatingSystem | Select-Object CSName, Caption, OSArchitecture, LastBootUpTime
```

Filter direct aan de bron met `-Filter` (sneller dan achteraf filteren met `Where-Object`) om lokale schijven in GB weer te geven:

```powershell safe
Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" |
    Select-Object DeviceID,
        @{Name='GrootteGB';Expression={[math]::Round($_.Size/1GB, 2)}},
        @{Name='VrijGB';Expression={[math]::Round($_.FreeSpace/1GB, 2)}}
```

Vraag dezelfde gegevens op van een externe server via WinRM (WS-Man):

```powershell safe
Get-CimInstance -ComputerName SRV-01.contoso.local -ClassName Win32_ComputerSystem |
    Select-Object Name, Domain, Manufacturer, Model, @{Name='RAM_GB';Expression={[math]::Round($_.TotalPhysicalMemory/1GB, 1)}}
```

## Voorbeeld

Een beheerder inventariseert werkstation `WS-01.contoso.local` (`10.20.10.5`) zonder dat `wmic` nog op de machine aanwezig is:

```text output
PS C:\> Get-CimInstance -ClassName Win32_BIOS | Select-Object Manufacturer, SerialNumber

Manufacturer SerialNumber
------------ ------------
Dell Inc.    CN09X421

PS C:\> Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" |
>> Select-Object DeviceID, @{Name='GrootteGB';Expression={[math]::Round($_.Size/1GB, 2)}}, @{Name='VrijGB';Expression={[math]::Round($_.FreeSpace/1GB, 2)}}

DeviceID GrootteGB VrijGB
-------- --------- ------
C:          237,86  84,12
D:          500,00 312,45
```

## Veelvoorkomende fouten

- **`Get-WmiObject` blijven gebruiken in PowerShell 7**: `Get-WmiObject` werkt alleen in Windows PowerShell 5.1 en gebruikt het oudere DCOM-protocol. `Get-CimInstance` werkt in zowel PowerShell 5.1 als 7+ en gebruikt standaard WinRM.
- **Verkeerde syntaxis in `-Filter`**: De parameter `-Filter` gebruikt WQL-operatoren (`=`, `LIKE`, `AND`), niet PowerShell-operatoren (`-eq`, `-like`). Schrijf dus `-Filter "DriveType=3"` en niet `-Filter "DriveType -eq 3"`.
- **Remote query faalt door uitgeschakelde WinRM**: Voor `-ComputerName` moet WinRM op de doelmachine draaien (TCP 5985/5986) en toegestaan zijn in de firewall.
- **`Win32_Product` gebruiken voor software-inventarisatie**: Het bevragen van `Win32_Product` triggert een MSI-consistentiecontrole op alle pakketten en kan herinstallaties of vertraging veroorzaken. Gebruik daarvoor het register (`Uninstall`-sleutels) of `winget list`.

## Controle achteraf

Controleer welke eigenschappen een CIM-klasse exact ondersteunt voordat je een rapportagescript bouwt:

```powershell safe
Get-CimClass -ClassName Win32_OperatingSystem | Select-Object -ExpandProperty CimClassProperties | Select-Object Name
```

---
id: windows-fsutil-schijfinfo-bestandsgrootte-testbestand
title: Schijfinfo opvragen en testbestanden maken met fsutil
category: windows
subcategory: Opslagbeheer
description: Controleer NTFS-volumegegevens, schijfruimte, dirty-bit en TRIM-status en genereer direct grote testbestanden met fsutil.
kind: command
platform: Windows 10/11, Windows Server 2019/2022/2025
difficulty: gemiddeld
tech: [Windows, NTFS, fsutil, Opslag]
tags: [fsutil, ntfs, schijfruimte, testbestand, createnew, volumeinfo, dirty-bit, trim, opslagbeheer, storage, diskfree]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-diskpart-schijfbeheer, ntfs-rechten-icacls, windows-cipher-vrije-schijfruimte-overschrijven-efs, wsrv-troubleshoot-sfc-dism-component-store]
status: official
errorcodes: []
source: Microsoft Learn fsutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/fsutil | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `fsutil.exe` voer je directe bestandssysteemcontroles en opslagtests uit op NTFS- en ReFS-volumes. Beheerders gebruiken `fsutil` vooral om clustergrootte (bytes per cluster) te controleren, de dirty-bit van een volume uit te lezen, TRIM-ondersteuning voor SSD's te verifiëren en razendsnel een leeg testbestand van een exacte grootte aan te maken voor netwerk- of schijfdoorvoertests.

## Overzicht van veelgebruikte fsutil-subcommando's

| Subcommando | Voorbeeld | Toepassing |
| --- | --- | --- |
| `fsutil volume diskfree` | `fsutil volume diskfree C:` | Toont totale en vrije ruimte in bytes |
| `fsutil fsinfo ntfsinfo` | `fsutil fsinfo ntfsinfo C:` | Toont NTFS-versie, sectorgrootte en bytes per cluster |
| `fsutil dirty query` | `fsutil dirty query C:` | Controleert of Windows `chkdsk` plant bij volgende start |
| `fsutil behavior query` | `fsutil behavior query DisableDeleteNotify` | Controleert of SSD TRIM actief is (`0` = actief) |
| `fsutil file createnew` | `fsutil file createnew C:\Temp\test.bin 104857600` | Maakt direct een bestand van exact 100 MiB aan |

> [!VERIFIEER] Voor de meeste `fsutil`-commando's (zoals `ntfsinfo`, `dirty` en `behavior`) zijn administratorrechten vereist. Bij `DisableDeleteNotify` betekent waarde `0` dat TRIM is ingeschakeld en waarde `1` dat TRIM is uitgeschakeld.

## Praktische commando's

Vraag volume- en NTFS-eigenschappen op en controleer of het volume foutloos gemarkeerd is:

```cmd safe admin
fsutil volume diskfree C:
fsutil fsinfo ntfsinfo C:
fsutil dirty query C:
fsutil behavior query DisableDeleteNotify
```

Maak een testbestand van exact 100 MiB (`104857600` bytes) of 1 GiB (`1073741824` bytes) aan voor bijvoorbeeld een SMB-kopieertest naar een bestandsserver:

```cmd change admin
mkdir C:\Temp
fsutil file createnew C:\Temp\test-100mb.bin 104857600
```

Ruim het testbestand na afloop direct weer op zodat de schijf niet onnodig volloopt:

```cmd change admin
del C:\Temp\test-100mb.bin
```

## Voorbeeld

Op bestandsserver `SRV-01.contoso.local` (`10.20.10.10`) controleert de beheerder of volume `D:` gezond is en maakt een testbestand van 100 MiB aan om de kopieersnelheid via het netwerk te meten:

```text output
C:\Windows\System32> fsutil dirty query D:
Volume - D: is NOT Dirty

C:\Windows\System32> fsutil behavior query DisableDeleteNotify
NTFS DisableDeleteNotify = 0  (Disabled)
ReFS DisableDeleteNotify = 0  (Disabled)

C:\Windows\System32> fsutil file createnew D:\Temp\test-100mb.bin 104857600
File D:\Temp\test-100mb.bin is created
```

Let op de misleidende tekst `(Disabled)` achter `DisableDeleteNotify = 0`: het *uitschakelen* van DeleteNotify staat uit, dus TRIM is juist **ingeschakeld**.

## Veelvoorkomende fouten

- **Grootte opgeven in MB in plaats van bytes**: `fsutil file createnew` verwacht altijd het aantal **bytes**. Vul je `100` in, dan krijg je een bestand van 100 bytes in plaats van 100 MB.
- **Compressie- of deduplicatie-effect bij snelheidstests**: Een bestand gemaakt met `createnew` bestaat volledig uit nullen (`0x00`). Netwerkapparatuur, VPN's of opslag met compressie halen daardoor onrealistisch hoge snelheden; gebruik voor realistische compressietests willekeurige data.
- **Dirty-bit handmatig zetten zonder reden**: Met `fsutil dirty set C:` forceer je een offline `chkdsk` bij de volgende herstart. Gebruik dit alleen doelbewust tijdens een onderhoudsvenster.
- **Bestand aanmaken terwijl het al bestaat**: `fsutil file createnew` overschrijft geen bestaand bestand en geeft `Error: The file exists`.

## Controle achteraf

Controleer de exacte grootte van het aangemaakte testbestand en verifieer na het verwijderen of de schijfruimte weer is vrijgegeven:

```powershell safe
Get-Item C:\Temp\test-100mb.bin | Select-Object Name, Length
fsutil volume diskfree C:
```

---
id: windows-cipher-vrije-schijfruimte-overschrijven-efs
title: Vrije schijfruimte overschrijven en EFS beheren met cipher
category: windows
subcategory: Beveiliging
description: Overschrijf verwijderde bestandsresten op vrije NTFS-ruimte en beheer Encrypting File System (EFS) mappen en certificaten met cipher.exe.
kind: procedure
platform: Windows 10/11 Pro/Enterprise, Windows Server 2019/2022/2025
difficulty: gemiddeld
tech: [Windows, NTFS, EFS, cipher, Gegevensbeveiliging]
tags: [cipher, efs, encryptie, encrypting-file-system, vrije-ruimte-wissen, wipe, gegevensbescherming, ntfs-versleuteling, certificaat-backup, schijf-opschonen]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-bitlocker-schijfversleuteling, ntfs-rechten-icacls, windows-fsutil-schijfinfo-bestandsgrootte-testbestand, windows-diskpart-schijfbeheer]
status: official
errorcodes: []
source: Microsoft Learn cipher | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/cipher | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je gevoelige bestanden op een NTFS-volume verwijdert, wist Windows alleen de verwijzing in de bestandstabel; de onderliggende datablokken blijven op de schijf staan totdat ze worden overschreven. Met `cipher /w` overschrijf je veilig de vrije schijfruimte zonder bestaande bestanden aan te raken. Daarnaast gebruik je `cipher` om bestanden en mappen op NTFS te versleutelen met Encrypting File System (EFS) en om de EFS-herstelsleutel veilig te stellen.

## Belangrijkste opties van cipher

| Optie | Voorbeeld | Werking |
| --- | --- | --- |
| Geen argument | `cipher C:\Data\*` | Toont encryptiestatus (`E` = versleuteld, `U` = onversleuteld) |
| `/w:<map>` | `cipher /w:D:\Temp` | Overschrijft alle vrije ruimte op volume `D:` in 3 fasen (`0x00`, `0xFF`, random) |
| `/e` | `cipher /e /s:D:\Vertrouwelijk` | Versleutelt map en submappen met EFS voor de huidige gebruiker |
| `/d` | `cipher /d /s:D:\Vertrouwelijk` | Ontsleutelt EFS-versleutelde map en bestanden |
| `/x` | `cipher /x C:\Backup\efs-cert` | Exporteert het EFS-certificaat en de privésleutel naar een `.pfx`-bestand |

> [!VERIFIEER] EFS-versleuteling (`/e`) is niet beschikbaar op Windows Home-edities (wel op Pro, Enterprise en Windows Server). Op moderne SSD's biedt `cipher /w` door wear-leveling geen volledige garantie op blokniveau; gebruik voor volledige schijfbescherming en veilige heruitgifte altijd BitLocker of een fabrikantspecifieke Secure Erase.

## Stappenplan: vrije ruimte overschrijven en EFS gebruiken

Controleer eerst welke bestanden al versleuteld zijn en hoeveel vrije ruimte op het doelvolume staat:

```cmd safe
cipher D:\Vertrouwelijk
fsutil volume diskfree D:
```

Sluit openstaande applicaties die op het volume schrijven en start het overschrijven van de vrije ruimte op volume `D:` (bestaande bestanden blijven intact):

```cmd change admin
cipher /w:D:\
```

Wil je een specifieke projectmap met EFS versleutelen, maak dan direct na het versleutelen een veilige back-up van het EFS-certificaat op een externe opslaglocatie:

```cmd change
cipher /e /s:D:\Vertrouwelijk
cipher /x C:\Temp\efs-backup-ws01
```

## Voorbeeld

Een medewerker heeft tijdelijk personeelsgegevens op schijf `D:` van werkstation `WS-01.contoso.local` verwerkt en daarna uit de Prullenbak verwijderd. De beheerder overschrijft alle vrije ruimte op `D:` met `cipher /w`:

```text output
C:\Windows\System32> cipher /w:D:\
To remove as much data as possible, please close all other applications while
running CIPHER /W.
Writing 0x00
................................................................
Writing 0xFF
................................................................
Writing Random Numbers
................................................................
```

De drie puntrijen geven aan dat `cipher` de vrije schijfruimte achtereenvolgens met nullen, enen en willekeurige bytes heeft gevuld en de tijdelijke werkmap (`EFSTMPWP`) daarna automatisch heeft verwijderd.

## Veelvoorkomende fouten

- **EFS gebruiken zonder certificaatback-up**: Als het gebruikersprofiel beschadigd raakt of het wachtwoord in Active Directory zonder Data Recovery Agent (DRA) wordt gereset, zijn EFS-bestanden permanent onleesbaar zonder `.pfx`-back-up.
- **`cipher /w` afbreken en tijdelijke map laten staan**: Tijdens het uitvoeren maakt Windows een verborgen map `EFSTMPWP` aan die de vrije ruimte vult. Breek je het proces abrupt af, controleer dan of die map handmatig verwijderd moet worden om schijfruimte terug te krijgen.
- **Verkeerde verwachting bij SSD's en snapshots**: Door SSD wear-leveling en Volume Shadow Copies (VSS) kunnen oude kopieën buiten het bereik van `cipher /w` blijven. Verwijder eerst overbodige schaduwkopieën en vertrouw voor gevoelige werkstations primair op BitLocker.
- **Alleen een mapnaam opgeven en denken dat alleen die map wordt gewist**: `cipher /w:D:\Temp` gebruikt het pad alleen om het volume te bepalen en overschrijft de vrije ruimte van de gehele partitie `D:`.

## Controle achteraf

Controleer na het versleutelen de EFS-status per map en verifieer na `cipher /w` dat de tijdelijke map is opgeruimd en de vrije ruimte weer normaal is:

```cmd safe
cipher D:\Vertrouwelijk\*
dir /a D:\EFSTMPWP
fsutil volume diskfree D:
```
