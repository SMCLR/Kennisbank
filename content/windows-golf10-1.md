---
id: win-wsl2-wslconfig-geheugen-cpu-limieten
title: WSL 2 geheugen-, CPU- en swaplimieten instellen met .wslconfig en autoMemoryReclaim
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Beperk het geheugen-, processor- en swapverbruik van de WSL 2-VM op Windows 10 en 11 met het bestand .wslconfig en schakel autoMemoryReclaim in.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WSL 2, PowerShell]
tags: [wsl2, wslconfig, geheugenlimiet, cpu-limiet, swap, automemoryreclaim, vmmem, prestaties, werkplekbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-wsl2-basis, win-wsl2-mirrored-networking-vpn-dns, win-wsl2-export-import-vhdx-verplaatsen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

WSL 2 draait in een lichtgewicht Hyper-V-VM met het proces `VmmemWSL` (of `Vmmem`). Standaard mag deze VM tot 50 procent van het totale fysieke RAM-geheugen en alle beschikbare logische CPU-kernen gebruiken. Bij zware Docker-builds, Node-compilaties of grote Git-operaties kan WSL 2 daardoor zoveel geheugen vasthouden dat Windows-applicaties traag worden. Met het globale configuratiebestand `%UserProfile%\.wslconfig` leg je harde grenzen op voor RAM, CPU-kernen en swapruimte, en laat je Linux ongebruikt cachegeheugen automatisch teruggeven aan Windows via `autoMemoryReclaim`.

## Belangrijkste onderdelen en parameters

Het bestand `.wslconfig` geldt globaal voor alle WSL 2-distributies van de huidige Windows-gebruiker en bestaat uit de secties `[wsl2]` en `[experimental]`.

| Parameter | Sectie | Functie | Aanbevolen praktijkwaarde |
| --- | --- | --- | --- |
| `memory` | `[wsl2]` | Maximale hoeveelheid RAM voor de WSL 2-VM | `6GB` of `8GB` op een 16 GB-laptop |
| `processors` | `[wsl2]` | Maximaal aantal logische CPU-kernen voor WSL 2 | `4` of helft van het aantal threads |
| `swap` | `[wsl2]` | Grootte van het swapbestand (`0` schakelt swap uit) | `2GB` of `4GB` |
| `swapFile` | `[wsl2]` | Aangepast Windows-pad voor het swap-VHDX-bestand | `D:\\WSL\\wsl-swap.vhdx` |
| `autoMemoryReclaim` | `[experimental]` | Geeft inactief Linux-geheugen terug aan Windows (`disabled`, `gradual`, `dropcache`) | `gradual` |
| `sparseVhd` | `[experimental]` | Laat nieuwe virtuele schijven automatisch krimpen bij vrije ruimte | `true` |

De waarde `gradual` bij `autoMemoryReclaim` geeft gecachet geheugen geleidelijk vrij na ongeveer vijf minuten inactiviteit, wat de beste balans biedt tussen prestaties en geheugenbesparing. Met `dropcache` wordt cache direct vrijgegeven, maar moeten bestanden vaker opnieuw van schijf worden gelezen.

## Stappenplan en commando's

Controleer eerst je huidige WSL-versie en het beschikbare fysieke geheugen op de werkplek, zodat je realistische limieten kiest.

```powershell safe
# Controleer WSL-versie en totaal fysiek geheugen in GB
wsl --version
[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
```

Maak daarna het bestand `.wslconfig` aan in je gebruikersprofiel (`%UserProfile%\.wslconfig`). Gebruik bij paden zoals `swapFile` dubbele backslashes (`\\`).

```powershell change
# Schrijf een schone .wslconfig naar het gebruikersprofiel
$wslConfig = @"
[wsl2]
memory=8GB
processors=4
swap=2GB
localhostForwarding=true

[experimental]
autoMemoryReclaim=gradual
sparseVhd=true
"@

Set-Content -Path "$env:USERPROFILE\.wslconfig" -Value $wslConfig -Encoding ASCII
```

Wijzigingen in `.wslconfig` worden pas actief nadat de volledige WSL 2-VM is afgesloten en opnieuw gestart. Sluit eerst openstaande Linux-processen en herstart WSL.

```powershell change
# Sluit alle draaiende WSL-distributies volledig af
wsl --shutdown
```

Start vervolgens je standaarddistributie opnieuw op en controleer vanuit Linux hoeveel geheugen, CPU-kernen en swapruimte daadwerkelijk zijn toegewezen.

```bash safe
# Controleer toegewezen RAM, swap en aantal CPU-kernen binnen WSL 2
free -h
nproc
```

## Voorbeeld

Na het instellen van `memory=8GB`, `processors=4` en `swap=2GB` en het uitvoeren van `wsl --shutdown` toont een Ubuntu-distributie onderstaande uitvoer.

```text output
               total        used        free      shared  buff/cache   available
Mem:           7.7Gi       412Mi       7.0Gi       2.0Mi       345Mi       7.1Gi
Swap:          2.0Gi          0B       2.0Gi

4
```

Het totaal beschikbare geheugen ligt net onder de 8 GiB door kernel-overhead en `nproc` bevestigt dat exact 4 logische kernen actief zijn.

## Veelvoorkomende fouten

- **Bestand opgeslagen als `.wslconfig.txt`**: Kladblok voegt soms ongemerkt `.txt` toe waardoor WSL het bestand negeert. Controleer de exacte bestandsnaam met `Get-ChildItem "$env:USERPROFILE\.wslconfig*"`.
- **Geen `wsl --shutdown` uitgevoerd**: het sluiten van alleen het Windows Terminal-venster stopt de WSL 2-VM niet direct. Zonder `wsl --shutdown` blijven de oude limieten actief.
- **UTF-8 met BOM gebruikt**: PowerShell 5.1 schrijft bij `-Encoding UTF8` een Byte Order Mark (BOM) weg, waardoor de eerste sectie `[wsl2]` niet wordt herkend. Gebruik daarom `-Encoding ASCII`.
- **Verouderde WSL-versie voor `autoMemoryReclaim`**: de optie `autoMemoryReclaim` vereist WSL 2.0.0 of hoger (via de Microsoft Store). Werk WSL bij met `wsl --update` als de instelling geen effect heeft.

## Controle achteraf

Verifieer op Windows dat het bestand zonder BOM en met de juiste bestandsnaam aanwezig is en bekijk het actuele geheugenverbruik van `VmmemWSL` in PowerShell.

```powershell safe
# Controleer bestandsinhoud en actueel geheugengebruik van VmmemWSL
Get-Content "$env:USERPROFILE\.wslconfig"
Get-Process -Name "Vmmem*" -ErrorAction SilentlyContinue |
    Select-Object Name, @{Name='WorkingSetMB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}}
```

---
id: win-wsl2-mirrored-networking-vpn-dns
title: WSL 2 networkingMode=mirrored en dnsTunneling configureren voor probleemloos VPN-gebruik
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Los netwerk- en DNS-problemen in WSL 2 achter zakelijke VPN-verbindingen op door networkingMode=mirrored, dnsTunneling en autoProxy in .wslconfig te activeren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WSL 2, Netwerk, VPN]
tags: [wsl2, mirrored-networking, dnstunneling, vpn, dns, firewall, autoproxy, netwerk, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-wsl2-basis, win-wsl2-wslconfig-geheugen-cpu-limieten, windows-hosts-bestand-aanpassen-testen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de standaard NAT-modus krijgt WSL 2 een eigen virtuele switch en IP-subnet. Zodra een Windows-werkplek verbinding maakt met een zakelijke VPN (zoals Cisco AnyConnect, GlobalProtect of FortiClient), vallen DNS-aanvragen of interne routes vanuit WSL 2 vaak weg. Met `networkingMode=mirrored` spiegelt Windows 11 de fysieke en VPN-netwerkinterfaces direct in WSL 2. Gecombineerd met `dnsTunneling=true` en `autoProxy=true` verlopen DNS-lookups en bedrijfsproxy's via de Windows-host, zodat `apt`, `git` en interne API's probleemloos blijven werken over VPN.

## Belangrijkste onderdelen en parameters

Mirrored networking vereist Windows 11 22H2 of hoger met WSL-versie 2.0.0 of nieuwer. Alle opties staan in de sectie `[wsl2]` van `%UserProfile%\.wslconfig`.

| Parameter | Waarde | Effect op WSL 2-netwerkverkeer |
| --- | --- | --- |
| `networkingMode` | `mirrored` | Spiegelt Windows-netwerkinterfaces in Linux in plaats van NAT |
| `dnsTunneling` | `true` | Stuurt DNS-aanvragen vanuit Linux via een virtualisatiekanaal naar de Windows DNS-client |
| `firewall` | `true` | Past Windows Defender Firewall-regels toe op inkomend en uitgaand WSL 2-verkeer |
| `autoProxy` | `true` | Neemt Windows HTTP/HTTPS-proxyinstellingen automatisch over in WSL 2 |
| `hostAddressLoopback` | `true` | Staat verbindingen toe tussen Linux en Windows via het LAN-IP-adres van de host (in `[experimental]`) |

Zonder `dnsTunneling=true` probeert WSL 2 zelf een `/etc/resolv.conf` te genereren, wat bij split-tunnel VPN's regelmatig leidt tot `Temporary failure in name resolution`.

## Stappenplan en commando's

Controleer eerst of Windows 11 en de geïnstalleerde WSL-versie mirrored networking ondersteunen.

```powershell safe
# Controleer Windows-build en WSL-versie
[System.Environment]::OSVersion.Version
wsl --version
```

Werk WSL zo nodig bij naar de nieuwste versie voordat je de configuratie aanpast.

```powershell change admin
# Werk WSL bij naar de nieuwste stabiele release
wsl --update
```

Voeg de netwerkinstellingen toe aan `%UserProfile%\.wslconfig`. Bewaar eventuele bestaande geheugen- en CPU-limieten in hetzelfde bestand.

```ini
[wsl2]
networkingMode=mirrored
dnsTunneling=true
firewall=true
autoProxy=true

[experimental]
hostAddressLoopback=true
```

Sluit WSL volledig af om de nieuwe netwerkarchitectuur te activeren en controleer of de Windows-firewall geen blokkade opwerpt voor lokale ontwikkelpoorten.

```powershell change
# Herstart de WSL 2-VM om mirrored networking te laden
wsl --shutdown
```

Test daarna vanuit WSL 2 zowel externe DNS-resolutie als een interne domeinnaam achter de VPN.

```bash safe
# Controleer interfaces, DNS-configuratie en naamresolutie in WSL 2
ip -brief addr
cat /etc/resolv.conf
getent hosts learn.microsoft.com
```

## Voorbeeld

Wanneer `networkingMode=mirrored` en `dnsTunneling=true` actief zijn, toont `ip -brief addr` in WSL 2 dezelfde IP-adressen als de Windows-host (inclusief de VPN-interface) en verwijst `/etc/resolv.conf` naar het loopback-tunneladres.

```text output
lo               UNKNOWN        127.0.0.1/8 ::1/128
eth0             UP             10.20.4.118/24 fe80::a1b2:c3ff:fe4d:5e6f/64
eth1             UP             172.16.88.42/32

# This file was automatically generated by WSL.
nameserver 10.255.255.254
search bedrijf.local

23.45.12.88     a-0009.a-msedge.net learn.microsoft.com
```

Het adres `10.255.255.254` is het interne eindpunt voor WSL DNS-tunneling; aanvragen worden rechtstreeks door de Windows-host en de actieve VPN-DNS afgehandeld.

## Veelvoorkomende fouten

- **Handmatige `/etc/resolv.conf` blokkeert DNS-tunneling**: als eerder `generateResolvConf = false` in `/etc/wsl.conf` is gezet als oude VPN-workaround, werkt `dnsTunneling=true` niet goed. Verwijder die oude workaround en laat WSL `/etc/resolv.conf` weer beheren.
- **Mirrored mode op Windows 10**: `networkingMode=mirrored` wordt alleen ondersteund op Windows 11 22H2 en nieuwer. Op Windows 10 valt WSL stilzwijgend terug op NAT.
- **Inkomend verkeer geblokkeerd door Windows Firewall**: met `firewall=true` gelden standaard blokkeerregels voor inkomend verkeer. Gebruik `New-NetFirewallRule` of `Set-NetFirewallHyperVVMSetting` als andere machines op het LAN een service in WSL moeten bereiken.
- **Conflicterende poorten met Windows-services**: omdat poorten in mirrored mode gedeeld worden, kan een Linux-service niet binden op bijvoorbeeld poort 80 of 5432 als Windows die poort al gebruikt.

## Controle achteraf

Verifieer vanuit PowerShell de Hyper-V firewallstatus voor WSL en bevestig dat een HTTP-verzoek vanuit WSL via de VPN slaagt.

```powershell safe
# Controleer de Hyper-V firewallstatus voor WSL en test verbinding vanuit WSL
Get-NetFirewallHyperVVMSetting -PolicyStore ActiveStore -Name '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -ErrorAction SilentlyContinue |
    Select-Object Name, DefaultInboundAction, DefaultOutboundAction
wsl -e curl -I --max-time 5 https://learn.microsoft.com
```

---
id: win-wsl2-export-import-vhdx-verplaatsen
title: WSL 2-distributies exporteren, naar een andere schijf verplaatsen en ext4.vhdx comprimeren
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Maak back-ups van WSL 2-distributies met wsl --export, verplaats de opslag naar een datapartitie met wsl --import en win schijfruimte terug door ext4.vhdx te comprimeren.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WSL 2, PowerShell, Opslag]
tags: [wsl2, export, import, vhdx, ext4, diskpart, optimize-vhd, schijfruimte, backup]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-wsl2-basis, win-wsl2-wslconfig-geheugen-cpu-limieten, win-dev-dev-drive-refs-prestaties]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard slaat Windows elke WSL 2-distributie op als een virtuele harde schijf (`ext4.vhdx`) diep in `%LocalAppData%\Packages` op de C-schijf. Deze virtuele schijf groeit automatisch mee wanneer je pakketten, Docker-images of bouwbestanden toevoegt, maar krimpt niet vanzelf wanneer je bestanden in Linux verwijdert. Door een distributie te exporteren en op een tweede schijf (zoals `D:\WSL\Ubuntu`) te importeren, ontlast je de systeemschijf en maak je direct een draagbare back-up. Daarnaast kun je een groot geworden `ext4.vhdx`-bestand achteraf comprimeren om tientallen gigabytes vrij te maken.

## Belangrijkste onderdelen en parameters

Voor het verplaatsen en onderhouden van WSL 2-opslag gebruik je de ingebouwde `wsl.exe`-beheercommando's en `diskpart` of `Optimize-VHD`.

| Commando / tool | Doel | Belangrijke aandachtspunten |
| --- | --- | --- |
| `wsl --export <Naam> <pad.tar>` | Exporteert de hele distributie naar een tar-archief | Gebruik `--vhd` om direct een VHDX-kopie te maken |
| `wsl --unregister <Naam>` | Verwijdert de registratie en de oude `ext4.vhdx` | Alleen uitvoeren nadat de export is geverifieerd |
| `wsl --import <Naam> <Doelmap> <pad.tar>` | Registreert de distributie op een nieuwe schijflocatie | Voeg `--version 2` toe om WSL 2 te garanderen |
| `Optimize-VHD -Mode Full` | Comprimeert lege blokken uit `ext4.vhdx` | Vereist de Hyper-V PowerShell-module (Pro/Enterprise) |
| `diskpart` (`compact vdisk`) | Comprimeert `ext4.vhdx` zonder Hyper-V-module | Werkt op alle Windows-edities, inclusief Home |

## Stappenplan en commando's

Bekijk eerst de exacte namen en status van je geïnstalleerde distributies en sluit WSL volledig af voordat je een export maakt.

```powershell change
# Lijst distributies op en stop de WSL 2-VM voor een consistente export
wsl --list --verbose
wsl --shutdown
```

Exporteer de distributie naar een tijdelijke back-upmap op de D-schijf, controleer of het archief niet leeg is, verwijder de oude registratie op de C-schijf en importeer de distributie op de nieuwe locatie.

```powershell change
# Maak doel- en back-upmappen aan
New-Item -ItemType Directory -Path "D:\WSL\Backups", "D:\WSL\Ubuntu-24.04" -Force | Out-Null

# Exporteer de bestaande distributie
wsl --export Ubuntu-24.04 "D:\WSL\Backups\ubuntu-24.04.tar"

# Controleer de grootte van de export voordat je de originele distributie verwijdert
Get-Item "D:\WSL\Backups\ubuntu-24.04.tar" | Select-Object Name, @{Name='SizeGB';Expression={[math]::Round($_.Length / 1GB, 2)}}

# Verwijder de oude locatie en importeer op de D-schijf
wsl --unregister Ubuntu-24.04
wsl --import Ubuntu-24.04 "D:\WSL\Ubuntu-24.04" "D:\WSL\Backups\ubuntu-24.04.tar" --version 2
wsl --set-default Ubuntu-24.04
```

Na een `wsl --import` start de distributie standaard als `root`. Stel je normale Linux-gebruiker opnieuw in via `/etc/wsl.conf` binnen de distributie.

```bash change
# Stel de standaardgebruiker opnieuw in binnen de geïmporteerde distributie
printf "[user]\ndefault=beheerder\n" | tee -a /etc/wsl.conf
```

Wil je een bestaande `ext4.vhdx` zonder export/import verkleinen, sluit WSL dan af met `wsl --shutdown` en gebruik `Optimize-VHD` (of `diskpart` als de Hyper-V-module niet is geïnstalleerd).

```powershell change admin
# Comprimeer ext4.vhdx met Optimize-VHD (Windows Pro/Enterprise met Hyper-V-tools)
wsl --shutdown
Optimize-VHD -Path "D:\WSL\Ubuntu-24.04\ext4.vhdx" -Mode Full
```

Als `Optimize-VHD` niet beschikbaar is, voer je dezelfde compressie uit via een `diskpart`-script vanuit een verhoogde PowerShell-sessie.

```powershell change admin
# Alternatief zonder Hyper-V-module: comprimeren via diskpart
$diskpartScript = @"
select vdisk file="D:\WSL\Ubuntu-24.04\ext4.vhdx"
attach vdisk readonly
compact vdisk
detach vdisk
"@
$diskpartScript | diskpart
```

## Voorbeeld

Onderstaande uitvoer toont het resultaat van `diskpart` tijdens het comprimeren van een virtuele schijf die door oude Docker-layers was gegroeid van 12 GB naar 46 GB.

```text output
DiskPart successfully selected the virtual disk file.
  100 percent completed
DiskPart successfully attached the virtual disk file.
  100 percent completed
DiskPart successfully compacted the virtual disk file.
DiskPart successfully detached the virtual disk file.
```

Na het comprimeren krimpt `ext4.vhdx` direct terug naar de daadwerkelijk gebruikte ruimte op de Windows-schijf.

## Veelvoorkomende fouten

- **`wsl --unregister` uitvoeren vóór controle van de export**: `unregister` wist de oorspronkelijke `ext4.vhdx` definitief zonder Prullenbak. Controleer altijd eerst of het `.tar`-bestand compleet aanwezig is.
- **Inloggen als `root` na `wsl --import`**: geïmporteerde distributies kennen de oorspronkelijke Store-launcher niet meer. Configureer `[user] default=<gebruikersnaam>` in `/etc/wsl.conf` en voer `wsl --shutdown` uit.
- **Bestand in gebruik bij comprimeren**: `Optimize-VHD` en `diskpart` mislukken met een vergrendelingsfout als `VmmemWSL` nog actief is. Voer altijd eerst `wsl --shutdown` uit.
- **Vergeten het tijdelijke `.tar`-bestand op te ruimen**: een exportbestand is vaak tientallen gigabytes groot. Verwijder of archiveer het `.tar`-bestand zodra de verplaatste distributie foutloos werkt.

## Controle achteraf

Controleer vanuit PowerShell het nieuwe `ext4.vhdx`-pad, de bestandsgrootte en of de distributie met de juiste gebruikersnaam opstart.

```powershell safe
# Controleer distributiestatus, bestandsgrootte en standaardgebruiker
wsl --list --verbose
Get-Item "D:\WSL\Ubuntu-24.04\ext4.vhdx" | Select-Object FullName, @{Name='SizeGB';Expression={[math]::Round($_.Length / 1GB, 2)}}
wsl -d Ubuntu-24.04 -e whoami
```

---
id: win-wsl2-systemd-services-inschakelen
title: systemd activeren in WSL 2 via /etc/wsl.conf en Linux-services draaien op Windows
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Schakel systemd in binnen een WSL 2-distributie met /etc/wsl.conf zodat systemctl, cron, Docker Engine en andere Linux-daemons normaal functioneren.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, WSL 2, Linux, systemd]
tags: [wsl2, systemd, wsl.conf, systemctl, services, daemons, linux, ubuntu, ontwikkelomgeving]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-wsl2-basis, win-wsl2-wslconfig-geheugen-cpu-limieten, win-wsl2-wslg-linux-gui-apps-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vroegere versies van WSL gebruikten een eigen minimalistisch `init`-proces als PID 1. Daardoor mislukten commando's zoals `systemctl status`, `systemctl enable` en installaties van pakketten die afhankelijk zijn van systemd-units (zoals native Docker Engine, Podman, PostgreSQL, Snap of Cron). Door `systemd=true` in `/etc/wsl.conf` in te schakelen, draait de distributie een volledige systemd-servicemanager binnen WSL 2 en kun je Linux-services op exact dezelfde manier beheren als op een fysieke Linux-server.

## Belangrijkste onderdelen en parameters

In tegenstelling tot `.wslconfig` (dat op Windows staat en voor alle distributies geldt) staat `/etc/wsl.conf` binnen de Linux-distributie zelf en geldt alleen voor die specifieke distributie.

| Sectie | Parameter | Waarde | Functie |
| --- | --- | --- | --- |
| `[boot]` | `systemd` | `true` | Start `systemd` als PID 1 bij het opstarten van de distributie |
| `[user]` | `default` | `<gebruikersnaam>` | Bepaalt met welke Linux-gebruiker de distributie opstart |
| `[automount]` | `enabled` | `true` | Koppelt Windows-schijven automatisch onder `/mnt/c`, `/mnt/d`, enz. |
| `[interop]` | `appendWindowsPath` | `true` | Voegt het Windows-`PATH` toe zodat je `.exe`-tools vanuit Linux kunt starten |
| `[network]` | `generateHosts` | `true` | Synchroniseert `/etc/hosts` met het Windows hosts-bestand |

Systemd-ondersteuning vereist WSL-versie `0.67.6` of hoger (bij voorkeur de actuele Microsoft Store-versie 2.x).

## Stappenplan en commando's

Controleer eerst op Windows of je WSL-versie actueel genoeg is voor systemd.

```powershell safe
# Controleer de geïnstalleerde WSL-versie
wsl --version
```

Open je Linux-distributie en schrijf de sectie `[boot]` met `systemd=true` naar `/etc/wsl.conf`. Controleer eerst of het bestand al bestaat zodat je bestaande instellingen niet overschrijft.

```bash safe
# Bekijk de huidige inhoud van /etc/wsl.conf (indien aanwezig)
cat /etc/wsl.conf 2>/dev/null || echo "Bestand bestaat nog niet"
```

Voeg de systemd-instelling toe met root-rechten.

```bash change
# Schakel systemd in via /etc/wsl.conf
sudo tee /etc/wsl.conf > /dev/null << 'EOF'
[boot]
systemd=true
EOF
```

Sluit de WSL-distributie volledig af vanuit PowerShell, omdat `/etc/wsl.conf` uitsluitend bij een koude start van de distributie wordt ingelezen.

```powershell change
# Herstart WSL volledig zodat systemd als PID 1 opstart
wsl --shutdown
```

Start de distributie opnieuw en test `systemctl` door bijvoorbeeld `cron` of `ssh` te controleren of in te schakelen.

```bash safe
# Controleer of systemd als PID 1 draait en bekijk actieve services
ps -p 1 -o comm=
systemctl list-units --type=service --state=running
```

## Voorbeeld

Na het activeren van `systemd=true` en het herstarten van WSL geeft de controle de volgende uitvoer in Ubuntu 24.04.

```text output
systemd

  UNIT                        LOAD   ACTIVE SUB     DESCRIPTION
  cron.service                loaded active running Regular background program processing daemon
  dbus.service                loaded active running D-Bus System Message Bus
  systemd-journald.service    loaded active running Journal Service
  systemd-logind.service      loaded active running User Login Management
  systemd-udevd.service       loaded active running Rule-based Manager for Device Events and Files
  wsl-pro.service             loaded active running Ubuntu Pro for WSL agent
```

De melding `System has not been booted with systemd as init system (PID 1)` verdwijnt en `journalctl` werkt nu ook volledig voor loganalyse.

## Veelvoorkomende fouten

- **Foutmelding `System has not been booted with systemd`**: treedt op wanneer `wsl --shutdown` is vergeten of wanneer je nog op de oude ingebouwde Windows-versie van WSL zit. Voer `wsl --update` en daarna `wsl --shutdown` uit.
- **Opstartvertraging door wachtende netwerk-units**: sommige distributies bevatten `systemd-networkd-wait-online.service`, wat het starten van de eerste shell enkele seconden vertraagt. Controleer trage units met `systemd-analyze blame`.
- **Verbroken Windows-interop (`.exe`-bestanden starten niet meer)**: oudere systemd-configuraties konden `binfmt_misc` overschrijven. Werk WSL bij naar 2.x zodat de ingebouwde `WSLInterop`-registratie behouden blijft.
- **Tikfout in `/etc/wsl.conf`**: een onjuiste sectienaam zoals `[Boot]` met hoofdletter of spaties rond verkeerde waarden zorgt ervoor dat WSL de optie negeert.

## Controle achteraf

Controleer de systeemstatus en opstarttijd van systemd binnen de distributie om te bevestigen dat er geen mislukte units zijn.

```bash safe
# Controleer de algehele systemd-status en eventuele mislukte services
systemctl is-system-running
systemctl --failed
```

---
id: win-wsl2-usbipd-usb-apparaten-koppelen
title: USB-apparaten doorgeven aan WSL 2 met usbipd-win
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Koppel fysieke USB-apparaten zoals seriële consolekabels, YubiKeys en microcontrollers vanuit Windows aan een WSL 2-distributie met usbipd-win.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WSL 2, USB, PowerShell]
tags: [wsl2, usbipd-win, usb, serieel, yubikey, microcontroller, busid, winget, apparaten]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-wsl2-basis, windows-winget-apps-veilig-beheren, win-wsl2-systemd-services-inschakelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

WSL 2 biedt standaard geen directe toegang tot fysieke USB-poorten op de Windows-host. Voor systeembeheerders en ontwikkelaars die vanuit Linux seriële consolekabels (FTDI/CP2102 voor switches en routers), FIDO2/PGP-YubiKeys of ESP32/Arduino-microcontrollers willen gebruiken, is `usbipd-win` de standaard Microsoft-ondersteunde oplossing. Deze service deelt geselecteerde USB-apparaten via het USB/IP-protocol met de WSL 2-kernel, zodat ze als echte apparaten onder `/dev/ttyUSB0` of `lsusb` verschijnen.

## Belangrijkste onderdelen en parameters

Het koppelen van een USB-apparaat bestaat altijd uit twee stappen: eerst eenmalig delen op Windows (`bind`, vereist administratorrechten) en daarna koppelen aan WSL (`attach`, kan als normale gebruiker).

| Commando | Rechten | Functie |
| --- | --- | --- |
| `usbipd list` | Gebruiker | Toont alle aangesloten USB-apparaten met hun `BUSID`, `VID:PID` en status |
| `usbipd bind --busid <ID>` | Administrator | Maakt het USB-apparaat deelbaar over USB/IP (blijft onthouden na herstart) |
| `usbipd attach --wsl --busid <ID>` | Gebruiker | Koppelt het gedeelde apparaat direct aan de actieve WSL 2-distributie |
| `usbipd attach --wsl --auto-attach --busid <ID>` | Gebruiker | Koppelt automatisch opnieuw zodra het apparaat los- en vastgekoppeld wordt |
| `usbipd detach --busid <ID>` | Gebruiker | Geeft het USB-apparaat direct weer terug aan Windows |
| `usbipd unbind --busid <ID>` | Administrator | Stopt het delen van het apparaat volledig |

Zolang een apparaat aan WSL is gekoppeld (`Attached`), is het tijdelijk niet beschikbaar voor Windows-applicaties.

## Stappenplan en commando's

Installeer `usbipd-win` op Windows via `winget` in een verhoogde PowerShell-sessie.

```powershell change admin
# Installeer usbipd-win via Windows Package Manager
winget install --exact --id dorssel.usbipd-win
```

Sluit een nieuw PowerShell-venster open (zodat `usbipd` in het `PATH` staat) en vraag de lijst met aangesloten USB-apparaten op.

```powershell safe
# Toon alle USB-apparaten en hun BUSID
usbipd list
```

Deel het gewenste apparaat eenmalig als administrator en koppel het vervolgens aan je draaiende WSL 2-distributie (vervang `2-3` door jouw gevonden `BUSID`).

```powershell change admin
# Deel het USB-apparaat (eenmalig per apparaat)
usbipd bind --busid 2-3
```

```powershell change
# Koppel het apparaat aan de standaard WSL 2-distributie
usbipd attach --wsl --busid 2-3
```

Controleer daarna binnen WSL 2 of het apparaat herkend wordt en geef je Linux-gebruiker zo nodig rechten op seriële poorten via de groep `dialout`.

```bash safe
# Controleer gekoppelde USB-apparaten en seriële poorten in Linux
lsusb
ls -l /dev/ttyUSB* /dev/ttyACM* 2>/dev/null
```

```bash change
# Voeg je gebruiker toe aan de dialout-groep voor seriële consolekabels
sudo usermod -aG dialout "$USER"
```

## Voorbeeld

Hieronder zie je de uitvoer van `usbipd list` op Windows nadat een FTDI seriële consolekabel op `BUSID 2-3` is gedeeld en gekoppeld aan WSL 2.

```text output
Connected:
BUSID  VID:PID    DEVICE                                                        STATE
1-4    046d:c52b  USB Input Device                                              Not shared
2-3    0403:6001  USB Serial Converter (COM4)                                   Attached
3-1    1050:0407  YubiKey OTP+FIDO+CCID                                         Shared
```

In WSL 2 toont `lsusb` vervolgens `Future Technology Devices International, Ltd FT232 Serial (UART) IC` en verschijnt `/dev/ttyUSB0`.

## Veelvoorkomende fouten

- **`usbipd: error: No WSL 2 distributions are running`**: er moet minimaal één WSL 2-terminal actief zijn voordat `attach --wsl` werkt. Open eerst een WSL-sessie.
- **`Permission denied` op `/dev/ttyUSB0`**: normale Linux-gebruikers hebben geen schrijfrechten op seriële poorten. Voeg jezelf toe aan `dialout` en start een nieuwe shell.
- **Apparaat niet zichtbaar na firmware-flash of reset**: microcontrollers verbreken tijdens het flashen kort de USB-verbinding. Gebruik `--auto-attach` zodat `usbipd` het apparaat automatisch opnieuw koppelt.
- **Ontbrekende kerneldriver voor speciale USB-hardware**: de standaard WSL 2-kernel bevat veelgebruikte drivers (zoals FTDI, CP210x, CDC-ACM en HID), maar specifieke drivers moeten soms met `modprobe` worden geladen of vereisen een bijgewerkte WSL-kernel via `wsl --update`.

## Controle achteraf

Verifieer dat de status in Windows op `Attached` staat en dat de Linux-kernel het apparaat zonder fouten heeft aangemeld, en koppel het apparaat na gebruik netjes los.

```powershell safe
# Controleer de actuele koppelstatus op Windows
usbipd list
```

```bash safe
# Bekijk de laatste kernelmeldingen voor het USB-apparaat in WSL 2
dmesg | grep -iE "usb|tty" | tail -n 10
```

---
id: win-wsl2-wslg-linux-gui-apps-windows
title: Grafische Linux-applicaties draaien naast Windows-vensters met WSLg
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Gebruik WSLg op Windows 11 om grafische Linux-applicaties met audio, klembord en GPU-versnelling naadloos naast Windows-vensters uit te voeren.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, WSL 2, WSLg, Linux]
tags: [wsl2, wslg, gui, wayland, x11, pulseaudio, linux-apps, startmenu, ontwikkelomgeving]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-wsl2-basis, win-wsl2-systemd-services-inschakelen, windows-terminal-profielen-tabbladen-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met WSLg (Windows Subsystem for Linux GUI) draai je grafische Linux-applicaties — zoals Wireshark, Virt-Manager, GParted, Nautilus, Visual Studio Code of eigen GUI-tools — rechtstreeks op je Windows-bureaublad zonder een aparte X11-server zoals VcXsrv te installeren. WSLg levert automatisch een geïntegreerde Wayland- en XWayland-compositor, PulseAudio-geluid, gedeeld klembord en GPU-acceleratie via Direct3D 12, en plaatst geïnstalleerde Linux-apps zelfs als snelkoppelingen in het Windows Startmenu.

## Belangrijkste onderdelen en parameters

WSLg draait als een verborgen systeemdistributie naast je eigen Linux-distributies en koppelt automatisch de benodigde omgevingsvariabelen.

| Onderdeel | Waarde / locatie | Functie |
| --- | --- | --- |
| `DISPLAY` | `:0` | X11-displayvariabele voor klassieke X11-applicaties |
| `WAYLAND_DISPLAY` | `wayland-0` | Wayland-socket voor moderne GTK/Qt-applicaties |
| `PULSE_SERVER` | `unix:/mnt/wslg/PulseServer` | Geluidsuitvoer en microfooningang via Windows |
| `/mnt/wslg` | Mountpoint in Linux | Bevat sockets voor X11, Wayland, PulseAudio en logbestanden |
| `guiApplications` | `true` (standaard) in `.wslconfig` | Schakelt WSLg globaal in of uit (`false` bespaart RAM op headless werkplekken) |

Wanneer je alleen CLI-tools gebruikt en geen grafische apps nodig hebt, kun je `guiApplications=false` opnemen onder `[wsl2]` in `%UserProfile%\.wslconfig`.

## Stappenplan en commando's

Controleer eerst op Windows of WSLg aanwezig en bijgewerkt is.

```powershell safe
# Controleer de geïnstalleerde WSL- en WSLg-versie
wsl --version
```

Werk WSL bij als er geen `WSLg version` wordt getoond of als je een verouderde build gebruikt.

```powershell change admin
# Werk WSL en WSLg bij naar de nieuwste versie
wsl --update
```

Controleer binnen je Linux-distributie of de grafische omgevingsvariabelen en `/mnt/wslg`-sockets beschikbaar zijn.

```bash safe
# Controleer grafische omgevingsvariabelen en WSLg-mountpoint
echo "DISPLAY=$DISPLAY"
echo "WAYLAND_DISPLAY=$WAYLAND_DISPLAY"
echo "PULSE_SERVER=$PULSE_SERVER"
ls -la /mnt/wslg
```

Installeer vervolgens een lichtgewicht grafische testapplicatie (zoals `x11-apps` of `gedit`) en start deze vanuit de WSL-terminal.

```bash change
# Installeer x11-apps en gedit om X11- en GTK-weergave te testen
sudo apt update
sudo apt install -y x11-apps gedit
```

```bash safe
# Start een grafische Linux-app op de achtergrond zodat je terminal bruikbaar blijft
gedit &
```

## Voorbeeld

Wanneer WSLg correct is geïnitialiseerd, toont de controle van `wsl --version` en de omgevingsvariabelen onderstaande waarden.

```text output
WSL version: 2.3.26.0
Kernel version: 5.15.167.4-1
WSLg version: 1.0.65
MSRDC version: 1.2.5620
Direct3D version: 1.611.1-81528511

DISPLAY=:0
WAYLAND_DISPLAY=wayland-0
PULSE_SERVER=unix:/mnt/wslg/PulseServer
```

Na het starten van `gedit &` opent een gewoon Windows-venster met een klein Linux-pinguïnpictogram op de taakbalk, inclusief ondersteuning voor kopiëren en plakken tussen Windows en Linux.

## Veelvoorkomende fouten

- **`DISPLAY` handmatig overschreven in `~/.bashrc`**: oude handleidingen voegden `export DISPLAY=$(cat /etc/resolv.conf ...):0` toe voor externe X-servers. Verwijder zulke regels uit `~/.bashrc`, omdat ze WSLg blokkeren.
- **Grafische apps starten niet met `cannot open display`**: controleer of `guiApplications=false` niet per ongeluk in `%UserProfile%\.wslconfig` staat en herstart WSL met `wsl --shutdown`.
- **Wazige of te kleine tekst op 4K/HiDPI-schermen**: oudere X11-apps schalen soms slecht. Gebruik bij GTK-apps zo nodig `GDK_SCALE=2` of controleer of de applicatie native Wayland ondersteunt.
- **Geen GPU-versnelling (trage weergave)**: installeer de nieuwste Windows-videokaartdriver (Intel, AMD of NVIDIA) met ondersteuning voor WSL-vGPU; Linux-drivers hoeven niet apart te worden geïnstalleerd.

## Controle achteraf

Controleer in de WSLg-logbestanden of de Wayland-compositor zonder fouten draait en bekijk of GPU-rendering actief is met `glxinfo` (uit het pakket `mesa-utils`).

```bash safe
# Bekijk recente meldingen van de WSLg-compositor
tail -n 20 /mnt/wslg/weston.log
```

---
id: win-dev-dev-drive-refs-prestaties
title: Windows 11 Dev Drive aanmaken voor snellere builds en Git-repositories
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Maak een Windows 11 Dev Drive op basis van ReFS met Microsoft Defender Performance Mode om bestandsintensieve builds, Git-acties en pakketbeheerders te versnellen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, ReFS, Defender, PowerShell]
tags: [dev-drive, refs, defender, performance-mode, fsutil, git, npm, nuget, prestaties]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-defender-mpcomputerstatus, windows-omgevingsvariabelen-path-beheren, win-wsl2-export-import-vhdx-verplaatsen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ontwikkelwerkzaamheden zoals `npm install`, `git status`, `dotnet build` of `cargo build` verwerken duizenden kleine bestanden per seconde. Op een standaard NTFS-schijf zorgt realtime antivirusscannen door Microsoft Defender voor merkbare I/O-vertraging. Windows 11 (23H2 en nieuwer) biedt daarom **Dev Drive**: een speciaal opslagvolume op basis van het Resilient File System (ReFS) met ingebouwde Defender **Performance Mode** (asynchrone scans in plaats van synchroon blokkeren). Dit levert in de praktijk tot 25–30 procent snellere bouwtijden op zonder de antivirusbeveiliging uit te schakelen.

## Belangrijkste onderdelen en parameters

Een Dev Drive moet minimaal 50 GB groot zijn en kan worden aangemaakt als fysieke partitie of als dynamisch groeiend VHDX-bestand.

| Onderdeel | Functie / waarde | Opmerking |
| --- | --- | --- |
| Bestandssysteem `ReFS` | Ondersteunt copy-on-write (block cloning) en lage I/O-overhead | Verplicht voor een Dev Drive |
| Minimale grootte | `50 GB` | Aanbevolen is `100 GB` of meer voor grotere projecten |
| `Format-Volume -DevDrive` | Formatteert een bestaand volume als Dev Drive | Vereist verhoogde PowerShell op Windows 11 23H2+ |
| `fsutil devdrv query <Station>:` | Controleert of het volume een vertrouwde Dev Drive is | Toont ook welke minifilters zijn gekoppeld |
| `PerformanceModeStatus` | Defender-status in `Get-MpPreference` (`0` = ingeschakeld) | Alleen actief op vertrouwde Dev Drives |

Een Dev Drive is bedoeld voor broncode, projectmappen en pakketcaches (npm, NuGet, pip, Cargo), niet voor het installeren van reguliere Windows-programma's.

## Stappenplan en commando's

Je kunt een Dev Drive eenvoudig via **Instellingen > Systeem > Opslag > Geavanceerde opslaginstellingen > Schijven en volumes > Een Dev Drive maken** aanmaken, of volledig geautomatiseerd via PowerShell op een bestaande lege partitie (in dit voorbeeld schijfletter `E:`).

```powershell change admin
# Formatteer een bestaand leeg volume (minimaal 50 GB) als Dev Drive (ReFS)
Format-Volume -DriveLetter E -FileSystem ReFS -DevDrive -NewFileSystemLabel "DevDrive" -Confirm:$false
```

Controleer direct of Windows het volume als vertrouwde Dev Drive herkent en of Defender Performance Mode actief staat.

```powershell safe
# Controleer de Dev Drive-status en Defender Performance Mode
fsutil devdrv query E:
Get-MpPreference | Select-Object PerformanceModeStatus
```

Verplaats vervolgens veelgebruikte pakketcaches naar de Dev Drive door gebruikersomgevingsvariabelen in te stellen, zodat downloads en uitgepakte pakketten profiteren van ReFS en Performance Mode.

```powershell change
# Maak cachemappen aan op de Dev Drive
$mappen = @("E:\packages\npm", "E:\packages\nuget", "E:\packages\pip", "E:\repos")
foreach ($map in $mappen) {
    New-Item -ItemType Directory -Path $map -Force | Out-Null
}

# Stel gebruikersomgevingsvariabelen in voor pakketbeheerders
[Environment]::SetEnvironmentVariable("NPM_CONFIG_CACHE", "E:\packages\npm", "User")
[Environment]::SetEnvironmentVariable("NUGET_PACKAGES", "E:\packages\nuget", "User")
[Environment]::SetEnvironmentVariable("PIP_CACHE_DIR", "E:\packages\pip", "User")
```

## Voorbeeld

De uitvoer van `fsutil devdrv query E:` bevestigt dat het volume een vertrouwde Dev Drive is en dat alleen de toegestane prestatiefilters zijn gekoppeld.

```text output
This is a trusted developer volume.
Developer volumes are protected by antivirus filter.
Filters allowed on any developer volume:
    PrjFlt, MsSecFlt, WdFilter, bindFlt, wcifs, FileInfo

Filters currently attached to this developer volume:
    WdFilter, FileInfo
```

Een waarde `0` bij `PerformanceModeStatus` in `Get-MpPreference` bevestigt dat Microsoft Defender Performance Mode is ingeschakeld.

## Veelvoorkomende fouten

- **Volume kleiner dan 50 GB**: `Format-Volume -DevDrive` weigert volumes onder de 50 GB. Zorg dat de partitie of VHDX minimaal 50 GB capaciteit heeft.
- **Dev Drive niet vertrouwd na verplaatsen van VHDX**: als je een Dev Drive-VHDX kopieert naar een andere machine, markeert Windows deze als niet-vertrouwd en werkt Performance Mode niet. Herstel het vertrouwen met `fsutil devdrv trust /f E:`.
- **Verkeerde omgevingsvariabelen niet direct zichtbaar**: nieuwe gebruikersvariabelen worden pas actief in nieuw geopende terminals of IDE-vensters. Herstart Windows Terminal en VS Code na het instellen.
- **Defender Performance Mode uitgeschakeld door bedrijfsbeleid**: op Intune- of GPO-beheerde werkplekken kan Performance Mode geblokkeerd zijn. Controleer `PerformanceModeStatus` met `Get-MpPreference`.

## Controle achteraf

Controleer het bestandssysteem van de nieuwe schijf en bevestig in een nieuw PowerShell-venster dat de pakketcache-variabelen naar de Dev Drive wijzen.

```powershell safe
# Verifieer bestandssysteem, grootte en ingestelde cachevariabelen
Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystemLabel, FileSystem, @{Name='SizeGB';Expression={[math]::Round($_.Size / 1GB, 1)}}
Get-ChildItem Env:NPM_CONFIG_CACHE, Env:NUGET_PACKAGES, Env:PIP_CACHE_DIR -ErrorAction SilentlyContinue
```

---
id: win-dev-openssh-client-ssh-agent-windows
title: Ingebouwde Windows OpenSSH-client en ssh-agent-service configureren met ED25519-sleutels
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Activeer de ingebouwde OpenSSH-client en ssh-agent-service op Windows 10 en 11, genereer een veilige ED25519-sleutel en koppel deze aan Git en SSH-profielen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, OpenSSH, PowerShell, Git]
tags: [openssh, ssh-agent, ed25519, ssh-keygen, ssh-config, git, authenticatie, beveiliging]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-optional-features-in-uitschakelen, windows-terminal-profielen-tabbladen-beheer, windows-omgevingsvariabelen-path-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 10 en 11 bevatten standaard een native OpenSSH-client (`ssh.exe`, `scp.exe`, `sftp.exe`) en de Windows-service `ssh-agent`. Veel beheerders gebruiken nog losse tools zoals PuTTY of typen telkens opnieuw hun wachtwoordzin in. Door de ingebouwde `ssh-agent`-service automatisch te laten starten en een moderne ED25519-sleutel te registreren, bewaart Windows je privésleutel versleuteld in het gebruikersprofiel (via DPAPI) en kun je zonder herhaalde wachtwoordvragen verbinden met Linux-servers, switches en Git-repositories.

## Belangrijkste onderdelen en parameters

Het veilig inrichten van OpenSSH op een Windows-werkplek draait om de juiste serviceconfiguratie, sleutelgeneratie en een overzichtelijk `~/.ssh/config`-bestand.

| Onderdeel | Commando / pad | Functie |
| --- | --- | --- |
| `OpenSSH.Client` | Windows Optional Capability | Levert `ssh.exe`, `ssh-keygen.exe`, `ssh-add.exe` en `scp.exe` |
| `ssh-agent` | Windows-service (standaard `Disabled`) | Bewaart ontgrendelde SSH-sleutels veilig tussen sessies en herstarts door |
| `ssh-keygen -t ed25519` | Sleutelgenerator | Maakt een moderne, snelle en veilige ED25519-sleutelpaar aan |
| `ssh-add` | Sleutelbeheer | Voegt de privésleutel toe aan de actieve `ssh-agent` |
| `%UserProfile%\.ssh\config` | Clientconfiguratie | Definieert korte hostaliassen, gebruikersnamen en sleutelpaden |

Gebruik altijd een sterke wachtwoordzin (passphrase) op je privésleutel; dankzij `ssh-agent` hoef je die maar één keer in te voeren bij het toevoegen met `ssh-add`.

## Stappenplan en commando's

Controleer eerst of de OpenSSH-client is geïnstalleerd en schakel de `ssh-agent`-service in via een verhoogde PowerShell-sessie.

```powershell change admin
# Controleer of OpenSSH.Client aanwezig is en installeer indien nodig
$cap = Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH.Client*'
if ($cap.State -ne 'Installed') {
    Add-WindowsCapability -Online -Name $cap.Name
}

# Zet ssh-agent op automatisch starten en start de service
Set-Service -Name ssh-agent -StartupType Automatic
Start-Service -Name ssh-agent
```

Genereer daarna als normale gebruiker een ED25519-sleutelpaar en laad de privésleutel in `ssh-agent`.

```powershell change
# Genereer een ED25519-sleutelpaar in %UserProfile%\.ssh
ssh-keygen -t ed25519 -C "beheerder@bedrijf.nl" -f "$env:USERPROFILE\.ssh\id_ed25519"

# Voeg de privésleutel toe aan de Windows ssh-agent
ssh-add "$env:USERPROFILE\.ssh\id_ed25519"
```

Maak een overzichtelijk `~/.ssh/config`-bestand aan zodat je met korte namen zoals `ssh web01` kunt verbinden.

```powershell change
# Schrijf een voorbeeldconfiguratie voor SSH-hosts
$sshConfig = @"
Host web01
    HostName 10.20.10.15
    User beheerder
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
"@
Set-Content -Path "$env:USERPROFILE\.ssh\config" -Value $sshConfig -Encoding ASCII
```

Laat Git for Windows ook gebruikmaken van de ingebouwde Windows OpenSSH-client in plaats van de eigen meegeleverde Git-SSH, zodat Git direct profiteert van de Windows `ssh-agent`.

```powershell change
# Koppel Git for Windows aan de ingebouwde Windows OpenSSH-client
git config --global core.sshCommand "C:/Windows/System32/OpenSSH/ssh.exe"
```

## Voorbeeld

Na het toevoegen van de sleutel bevestigen `Get-Service ssh-agent` en `ssh-add -l` dat de agent actief is en de ED25519-sleutel geladen heeft.

```text output
Status   Name               DisplayName
------   ----               -----------
Running  ssh-agent          OpenSSH Authentication Agent

256 SHA256:4kP9xR2vLmN8qT1wZ7bC3dF5gH6jK0mP9rS2tU4vW8x beheerder@bedrijf.nl (ED25519)
```

De publieke sleutel uit `%UserProfile%\.ssh\id_ed25519.pub` kun je nu toevoegen aan `~/.ssh/authorized_keys` op je Linux-servers of in GitHub/GitLab/Azure DevOps.

## Veelvoorkomende fouten

- **`unable to start ssh-agent service, error :1058`**: de service staat standaard op `Disabled`. Stel het opstarttype eerst in op `Automatic` in een verhoogde PowerShell-sessie.
- **Git vraagt toch om een wachtwoordzin**: Git for Windows gebruikt standaard zijn eigen `ssh.exe` uit `C:\Program Files\Git\usr\bin`, die niet met de Windows `ssh-agent`-service praat. Stel `core.sshCommand` in op `C:/Windows/System32/OpenSSH/ssh.exe`.
- **`UNPROTECTED PRIVATE KEY FILE` (te ruime NTFS-rechten)**: als een privésleutel gekopieerd is van een andere map, kunnen andere gebruikers leesrechten hebben. Herstel de rechten met `icacls "$env:USERPROFILE\.ssh\id_ed25519" /inheritance:r /grant:r "$($env:USERNAME):(R)"`.
- **Verkeerde `ssh.exe` in `PATH`**: controleer met `where.exe ssh` of `C:\Windows\System32\OpenSSH\ssh.exe` bovenaan staat.

## Controle achteraf

Verifieer de servicestatus, de geladen sleutels en de geconfigureerde Git SSH-client.

```powershell safe
# Controleer ssh-agent, geladen sleutels en Git-koppeling
Get-Service -Name ssh-agent | Select-Object Status, StartType, Name
ssh-add -l
git config --global --get core.sshCommand
```

---
id: win-dev-powertoys-beheerders-tools
title: Microsoft PowerToys voor IT-beheerders configureren en gebruiken
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Installeer Microsoft PowerToys via winget en zet FancyZones, Hosts File Editor, PowerToys Run en Environment Variables effectief in voor dagelijks werkplekbeheer.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerToys, winget, PowerShell]
tags: [powertoys, fancyzones, hosts-file-editor, powertoys-run, environment-variables, winget, productiviteit, beheertools]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-winget-apps-veilig-beheren, windows-hosts-bestand-aanpassen-testen, windows-omgevingsvariabelen-path-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft PowerToys is een officiële, open-source gereedschapskist van Microsoft voor Windows 10 en 11 die dagelijkse beheer- en ontwikkeltaken sterk versnelt. In plaats van handmatig vensters te schalen, met Kladblok als administrator het `hosts`-bestand te bewerken of door diepe Systeemeigenschappen-vensters te klikken voor omgevingsvariabelen, biedt PowerToys betrouwbare, direct toegankelijke modules. Voor IT-beheerders zijn vooral **FancyZones**, **Hosts File Editor**, **PowerToys Run** en **Environment Variables** van grote praktische waarde.

## Belangrijkste onderdelen en parameters

Onderstaande tabel geeft een overzicht van de vier belangrijkste PowerToys-modules voor systeembeheerders en hun standaard sneltoetsen.

| Module | Standaard sneltoets | Praktische toepassing voor IT-beheer |
| --- | --- | --- |
| **FancyZones** | `Win + Shift + ~` | Vensterindelingen voor brede of dubbele schermen (bijv. terminal, browser, logviewer en RDP naast elkaar) |
| **Hosts File Editor** | Via PowerToys-menu of PowerToys Run | Veilig bekijken, filteren, tijdelijk in-/uitschakelen en testen van regels in `C:\Windows\System32\drivers\etc\hosts` |
| **PowerToys Run** | `Alt + Spatie` | Snelle launcher voor apps, Windows-services, registerpaden (`:`), rekensommen en systeembestanden |
| **Environment Variables** | Via PowerToys-menu | Overzichtelijke editor voor gebruikers- en systeemvariabelen met ondersteuning voor schakelbare profielen |

Voor het wijzigen van het `hosts`-bestand en systeemvariabelen heeft PowerToys administratorrechten nodig. Je kunt in PowerToys onder **Algemeen** de optie **Altijd als administrator uitvoeren** inschakelen of de losse tool verhoogd starten.

## Stappenplan en commando's

Installeer Microsoft PowerToys op een beheerde werkplek eenvoudig via `winget`.

```powershell change
# Installeer Microsoft PowerToys via winget
winget install --exact --id Microsoft.PowerToys --accept-package-agreements --accept-source-agreements
```

Controleer na installatie of de configuratiemap bestaat. PowerToys slaat alle module-instellingen (inclusief FancyZones-layouts) op als JSON-bestanden onder `%LocalAppData%\Microsoft\PowerToys`, wat handig is voor back-ups of uitrol naar een nieuwe laptop.

```powershell safe
# Bekijk de geïnstalleerde PowerToys-versie en instellingenmap
winget list --exact --id Microsoft.PowerToys
Get-ChildItem "$env:LOCALAPPDATA\Microsoft\PowerToys" -Directory | Select-Object Name
```

Maak een snelle back-up van je PowerToys-configuratie voordat je een werkplek opnieuw inricht of instellingen deelt met collega's.

```powershell change
# Maak een ZIP-back-up van de PowerToys-instellingen
$backupPad = "$env:USERPROFILE\Documents\PowerToys-Backup-$(Get-Date -Format 'yyyyMMdd').zip"
Compress-Archive -Path "$env:LOCALAPPDATA\Microsoft\PowerToys\*" -DestinationPath $backupPad -Force
```

In bedrijfsomgevingen kun je PowerToys-modules centraal beheren (bijvoorbeeld bepaalde modules uitschakelen) via de meegeleverde Group Policy ADMX-sjablonen of Microsoft Intune.

## Voorbeeld

Na installatie via `winget` en het aanmaken van de configuratieback-up toont PowerShell de beschikbare instellingenmappen van de modules.

```text output
Name                 Id                  Version Source
-------------------------------------------------------
PowerToys (Preview)  Microsoft.PowerToys 0.87.1  winget

Name
----
Awake
EnvironmentVariables
FancyZones
Hosts
PowerToys Run
```

Met `Alt + Spatie` open je vervolgens PowerToys Run en typ je bijvoorbeeld `>services.msc` of `hosts` om direct naar de Hosts File Editor te springen.

## Veelvoorkomende fouten

- **Hosts File Editor kan wijzigingen niet opslaan**: zonder verhoogde rechten opent de editor in alleen-lezen modus. Start de Hosts File Editor als administrator of schakel in PowerToys **Altijd als administrator uitvoeren** in.
- **Sneltoetsconflict met `Alt + Spatie`**: sommige IDE's of Windows-systeemmenu's gebruiken `Alt + Spatie`. Wijzig de activeringssneltoets van PowerToys Run in de instellingen zo nodig naar `Ctrl + Spatie` of `Win + Spatie`.
- **Onnodig hoog geheugengebruik door alle actieve modules**: PowerToys schakelt standaard vrijwel alle modules in. Schakel modules die je niet gebruikt (zoals Mouse Utilities of Image Resizer) uit via het dashboard.
- **Conflicterende profielen in Environment Variables**: een actief profiel in de Environment Variables-module overschrijft tijdelijk bestaande gebruikersvariabelen. Controleer welk profiel op `Aan` staat als een `PATH`-verwijzing zich onverwacht gedraagt.

## Controle achteraf

Controleer of het PowerToys-proces actief draait en of je back-upbestand succesvol is aangemaakt.

```powershell safe
# Controleer of PowerToys draait en verifieer het back-uparchief
Get-Process -Name "PowerToys*" -ErrorAction SilentlyContinue | Select-Object Name, Id
Get-Item "$env:USERPROFILE\Documents\PowerToys-Backup-*.zip" | Select-Object Name, Length, LastWriteTime
```

---
id: win-dev-sudo-for-windows-11-configureren
title: Sudo for Windows 11 inschakelen en configureren
category: windows
subcategory: WSL 2 en Ontwikkeling
description: Activeer Sudo for Windows 11 en kies de juiste uitvoeringsmodus (inline, nieuw venster of invoer uitgeschakeld) om verhoogde commando's veilig vanuit een normale terminal te draaien.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, CLI, Beveiliging]
tags: [sudo, windows-11, uac, elevatie, inline, forcenewwindow, disableinput, terminal, beveiliging]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-terminal-profielen-tabbladen-beheer, win-dev-openssh-client-ssh-agent-windows, win-dev-dev-drive-refs-prestaties]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows moest je voorheen een volledig nieuw PowerShell- of Opdrachtprompt-venster als administrator openen om één verhoogd commando uit te voeren, zoals `netstat -ab` of het herstarten van een Windows-service. Vanaf Windows 11 versie 24H2 (build 26100 en hoger) bevat Windows een ingebouwde `sudo`-opdracht (`C:\Windows\System32\sudo.exe`). Hiermee verhoog je een enkel commando rechtstreeks vanuit een ongeprivilegieerde terminal, met een duidelijke UAC-melding en drie instelbare beveiligingsmodi.

## Belangrijkste onderdelen en parameters

Sudo for Windows kent drie uitvoeringsmodi met een duidelijke afweging tussen gebruiksgemak en beveiliging tegen invoerinjectie vanuit niet-verhoogde processen.

| Modus (`sudo config --enable`) | Nederlands in Instellingen | Gedrag en beveiligingsniveau |
| --- | --- | --- |
| `forceNewWindow` | In een nieuw venster | Opent het verhoogde commando in een apart venster. Hoogste beveiliging (standaardkeuze). |
| `disableInput` | Met invoer uitgeschakeld | Toont uitvoer in het huidige venster, maar blokkeert toetsenbordinvoer naar het verhoogde proces. |
| `normal` | Inline | Draait volledig in het huidige terminalvenster inclusief invoer, vergelijkbaar met Linux `sudo`. |
| `disable` | Uitgeschakeld | Schakelt `sudo.exe` volledig uit. |

Naast de configuratiemodus ondersteunt `sudo` handige vlaggen zoals `-E` (`--preserve-env`) om omgevingsvariabelen mee te nemen en `-D <pad>` (`--chdir`) om de werkmap op te geven.

## Stappenplan en commando's

Controleer eerst of je op Windows 11 24H2 of nieuwer zit en of `sudo.exe` aanwezig is.

```powershell safe
# Controleer Windows-build en aanwezigheid van sudo.exe
[System.Environment]::OSVersion.Version
Get-Command sudo -ErrorAction SilentlyContinue | Select-Object Name, Source
```

Schakel Sudo in via **Instellingen > Systeem > Voor ontwikkelaars > Sudo inschakelen**, of rechtstreeks vanuit een verhoogde PowerShell-sessie met `sudo config`.

```powershell change admin
# Schakel Sudo in met de inline-modus (of gebruik forceNewWindow / disableInput)
sudo config --enable normal
```

Controleer daarna de actieve configuratie vanuit een gewone (niet-verhoogde) Windows Terminal-sessie en voer een verhoogd commando uit.

```powershell safe
# Bekijk de huidige Sudo-configuratie
sudo config
```

```powershell change
# Voorbeelden van verhoogde commando's vanuit een normale terminal
sudo netstat -ab
sudo powershell -Command "Restart-Service -Name Spooler"
```

Je kunt per opdracht ook een striktere modus afdwingen dan de globale instelling, bijvoorbeeld `--new-window` wanneer je een interactieve tool tijdelijk apart wilt openen.

```powershell change
# Forceer een nieuw venster voor één specifiek commando
sudo --new-window notepad C:\Windows\System32\drivers\etc\hosts
```

## Voorbeeld

Wanneer `sudo` is ingeschakeld in de inline-modus (`normal`), toont `sudo config` en een snelle test met `whoami /groups` onderstaande uitvoer (na goedkeuring van de UAC-prompt).

```text output
Sudo is enabled in normal mode (inline).

Mandatory Label\High Mandatory Level  Label  S-1-16-12288
```

Het label `High Mandatory Level` bevestigt dat het aangeroepen proces met volledige administratorrechten draait, terwijl je hoofdterminal veilig op standaard gebruikersniveau blijft.

## Veelvoorkomende fouten

- **`sudo` werkt niet op PowerShell-cmdlets direct**: `sudo.exe` start losse uitvoerbare bestanden (`.exe`), geen ingebouwde PowerShell-cmdlets zoals `Get-Disk` of `Restart-Service`. Roep PowerShell-cmdlets aan via `sudo powershell -Command "..."` of `sudo pwsh -Command "..."`.
- **Foutmelding `Sudo is disabled on this machine`**: Sudo staat standaard uit op Windows 11. Activeer het eerst als administrator met `sudo config --enable normal` (of via Instellingen).
- **Verwarring met Linux `sudo` rondom caching van rechten**: Sudo for Windows vraagt bij elke aanroep om een UAC-bevestiging en onthoudt geen tijdelijke elevatie zoals `sudo` op Linux dat doet.
- **Geblokkeerd door bedrijfsbeleid**: beheerders kunnen Sudo via Group Policy of Intune beperken tot `forceNewWindow` of volledig uitschakelen (`EnableSudo`). In dat geval weigert `sudo config --enable normal` de wijziging.

## Controle achteraf

Verifieer de ingestelde modus en controleer dat het verhoogde commando daadwerkelijk onder `High Mandatory Level` wordt uitgevoerd.

```powershell safe
# Controleer de geconfigureerde Sudo-modus en test elevatie
sudo config
sudo cmd /c "whoami /groups | findstr /I High"
```
