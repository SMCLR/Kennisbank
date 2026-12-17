---
id: virt-hyperv-vm-network-adapter-acls-guard
title: Hyper-V Extended Port ACL's, DHCP Guard en Router Guard afdwingen
category: virtualisatie
subcategory: Hyper-V
description: Configureren van Extended Port ACL's, DHCP Guard, Router Guard en MAC-spoofingbescherming per VM-netwerkadapter in Hyper-V via PowerShell.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, acl, extended-acl, dhcp-guard, router-guard, mac-spoofing, vm-netwerk, netwerkbeveiliging, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-virtual-switches, hyperv-vm-aanmaken-powershell, virt-hyperv-dynamic-mac-pool-conflicten]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/hyper-v/add-vmnetworkadapterextendedacl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat gecompromitteerde of verkeerd geconfigureerde VM's het netwerk verstoren of ongeoorloofd verkeer initiëren. Door Extended Port ACL's, DHCP Guard en Router Guard rechtstreeks op de virtuele switchpoort van de Hyper-V-host af te dwingen, blijft de netwerkbeveiliging actief zelfs als een beheerder binnen het gastbesturingssysteem de lokale firewall uitschakelt.

## Architectuur en kernbegrippen

De Hyper-V Virtual Switch inspecteert netwerkverkeer op de virtuele poort van elke gekoppelde VM-adapter nog voordat pakketten het fysieke netwerk of andere VM's op dezelfde host bereiken. Naast laag-2-beschermingen (DHCP Guard, Router Guard, MAC-spoofing) ondersteunt Hyper-V vanaf Windows Server 2012 R2 **Extended Port ACL's**. Deze werken stateful en evalueren regels op basis van gewicht (`Weight`): een hoger getal (1 tot 65500) heeft voorrang op een lager getal.

| Beveiligingsfunctie | Laag / Werking | Beschermt tegen | Standaardwaarde |
| --- | --- | --- | --- |
| `DhcpGuard` | Blokkeert uitgaande DHCP-serverpakketten (UDP 67) | Rogue DHCP-servers op VM's | `Off` |
| `RouterGuard` | Blokkeert IPv6 Router Advertisement-pakketten | Rogue IPv6-routers en MITM-aanvallen | `Off` |
| `MacAddressSpoofing` | Staat alleen het toegewezen MAC-adres toe | MAC-spoofing en ARP-vergiftiging | `Off` |
| `Extended Port ACL` | Stateful pakketfilter op IP, poort en protocol | Laterale beweging en ongewenste poorten | Geen regels |

## Configuratie en commando's

Controleer eerst de huidige beveiligingsinstellingen en bestaande Extended ACL's van een VM-netwerkadapter:

```powershell safe
Get-VMNetworkAdapter -VMName "WebApp01" |
    Select-Object VMName, Name, SwitchName, DhcpGuard, RouterGuard, MacAddressSpoofing

Get-VMNetworkAdapterExtendedAcl -VMName "WebApp01" |
    Sort-Object Weight -Descending |
    Format-Table Direction, Action, Protocol, LocalPort, RemoteIPAddress, Weight, Stateful -AutoSize
```

Schakel DHCP Guard en Router Guard in op de netwerkadapter van een reguliere workload-VM (niet op een legitieme DHCP-server of router-VM) en zorg dat MAC-spoofing uit staat:

```powershell change admin
Set-VMNetworkAdapter -VMName "WebApp01" `
    -DhcpGuard On `
    -RouterGuard On `
    -MacAddressSpoofing Off
```

Voeg stateful Extended Port ACL's toe zodat `WebApp01` alleen HTTPS (TCP 443) vanaf alle bronnen en RDP (TCP 3389) uitsluitend vanaf het beheersubnet `10.10.99.0/24` toestaat, terwijl al het overige inkomende verkeer wordt geblokkeerd:

```powershell change admin
Add-VMNetworkAdapterExtendedAcl -VMName "WebApp01" -Action Allow -Direction Inbound `
    -Protocol TCP -LocalPort 443 -RemoteIPAddress ANY -Weight 200 -Stateful $true

Add-VMNetworkAdapterExtendedAcl -VMName "WebApp01" -Action Allow -Direction Inbound `
    -Protocol TCP -LocalPort 3389 -RemoteIPAddress 10.10.99.0/24 -Weight 150 -Stateful $true

Add-VMNetworkAdapterExtendedAcl -VMName "WebApp01" -Action Deny -Direction Inbound `
    -RemoteIPAddress ANY -Weight 10
```

## Voorbeeld

Uitvoer van het controleren van de toegepaste Extended Port ACL's op `WebApp01`:

```text output
Direction Action Protocol LocalPort RemoteIPAddress Weight Stateful
--------- ------ -------- --------- --------------- ------ --------
  Inbound  Allow      TCP       443 ANY                200     True
  Inbound  Allow      TCP      3389 10.10.99.0/24      150     True
  Inbound   Deny      ANY       ANY ANY                 10    False
```

## Veelvoorkomende fouten

- **Verkeerde Weight-volgorde gebruiken**: Bij Hyper-V Extended ACL's wordt het hoogste `Weight`-getal als eerste geëvalueerd. Als de algemene `Deny`-regel een hoger gewicht krijgt dan de `Allow`-regels, raakt de VM volledig onbereikbaar.
- **DHCP Guard aanzetten op een DHCP-server of NLB-cluster**: Een legitieme DHCP-server kan geen IP-adressen meer uitdelen zodra `DhcpGuard` op `On` staat. Voor Microsoft NLB of nested virtualization moet bovendien `MacAddressSpoofing` bewust op `On` blijven.
- **Stateless `Allow`-regels zonder retourpad**: Zonder `-Stateful $true` blokkeert een strikte uitgaande `Deny`-regel de antwoordpakketten van inkomende sessies.
- **Alleen op één adapter configureren bij multi-homed VM's**: Als een VM meerdere netwerkadapters heeft, pas je de cmdlets expliciet toe met `-Name "<AdapterNaam>"` of op alle adapters tegelijk.

## Controle achteraf

- Controleer met `Get-VMNetworkAdapter -VMName "WebApp01"` dat `DhcpGuard` en `RouterGuard` op `On` staan en `MacAddressSpoofing` op `Off`.
- Verifieer met `Get-VMNetworkAdapterExtendedAcl -VMName "WebApp01"` dat de `Weight`-waarden oplopen van algemene `Deny` (laag) naar specifieke `Allow` (hoog).
- Test vanaf een client buiten `10.10.99.0/24` dat TCP 443 bereikbaar is en TCP 3389 wordt geweigerd.

---
id: virt-hyperv-checkpoint-production-vs-standard-ps
title: Production Checkpoints testen en uitschakelen voor specifieke workloads
category: virtualisatie
subcategory: Hyper-V
description: Het verschil tussen Production en Standard Checkpoints in Hyper-V begrijpen, testen met PowerShell en veilig configureren voor kritieke workloads zoals domeincontrollers.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, checkpoints, production-checkpoint, standard-checkpoint, vss, domeincontroller, usn-rollback, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [hyperv-checkpoints, hyperv-backup-herstel-windows-server-backup, virt-hyperv-troubleshooting-vm-saved-critical]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/user-guide/checkpoints | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen van databasecorruptie en Active Directory USN-rollbacks bij het maken van snapshots in Hyper-V. Je leert hoe je het verschil tussen **Production Checkpoints** en **Standard Checkpoints** controleert, test of VSS-integratie in de gast-VM gezond is, en per workload het juiste checkpointbeleid afdwingt via PowerShell.

## Architectuur en kernbegrippen

Een **Standard Checkpoint** legt de volledige geheugenstatus, CPU-registers en schijftoestand vast. Bij herstel start de VM direct op het exacte tijdstip van de snapshot, maar applicaties met transacties of replicatie (zoals Active Directory, SQL Server of Exchange) zien tijd en transactienummers plotseling terugspringen.

Een **Production Checkpoint** gebruikt binnen Windows-gasten de *Volume Shadow Copy Service* (VSS) en binnen Linux-gasten `fsfreeze` om een applicatie-consistente back-upstatus op schijf vast te leggen zonder de RAM-status op te slaan. Bij herstel start de VM schoon op vanaf dat herstelpunt, vergelijkbaar met een reguliere back-uprestore.

| Instelling (`CheckpointType`) | Werking bij maken | Fallback bij VSS-fout | Geschikt voor |
| --- | --- | --- | --- |
| `Production` | Gebruikt VSS / `fsfreeze` | Valt stil terug op `Standard` | Algemene app- en fileservers |
| `ProductionOnly` | Gebruikt VSS / `fsfreeze` | Mislukt met foutmelding (geen fallback) | Domeincontrollers, SQL Server |
| `Standard` | Slaat RAM + schijfstatus op | Niet van toepassing | Test- en ontwikkel-VM's |
| `Disabled` | Staat geen checkpoints toe | Niet van toepassing | Strikt geback-upte productie-VM's |

## Configuratie en commando's

Controleer de huidige checkpoint-instelling en de status van de Integration Services (met name *VSS* / *Backup (volume shadow copy)*) op de Hyper-V-host:

```powershell safe
Get-VM -Name "DC01", "SQL01" | Select-Object Name, State, CheckpointType
Get-VMIntegrationService -VMName "DC01" -Name "VSS" | Select-Object VMName, Name, Enabled, PrimaryStatusDescription
```

Configureer een domeincontroller op `ProductionOnly` (zodat er nooit ongemerkt een Standard Checkpoint wordt gemaakt bij een VSS-storing) of schakel checkpoints volledig uit voor een database-VM waarvoor een externe back-upoplossing draait:

```powershell change admin
Set-VM -Name "DC01" -CheckpointType ProductionOnly
Set-VM -Name "SQL01" -CheckpointType Disabled
```

Test een Production Checkpoint op `DC01`, controleer het type van het gemaakte checkpoint en ruim het test-checkpoint daarna direct weer op:

```powershell change admin
Checkpoint-VM -Name "DC01" -SnapshotName "Test-Production-VSS"
Get-VMSnapshot -VMName "DC01" | Select-Object Name, SnapshotType, CreationTime
Remove-VMSnapshot -VMName "DC01" -Name "Test-Production-VSS"
```

## Voorbeeld

Uitvoer van `Get-VMSnapshot` na een geslaagde Production Checkpoint-test:

```text output
Name                SnapshotType CreationTime
----                ------------ ------------
Test-Production-VSS Production   10-12-2026 21:14:08
```

Als `CheckpointType` op `Production` had gestaan en de VSS-writer in de gast had gefaald, zou `SnapshotType` stilzwijgend `Standard` tonen. Met `ProductionOnly` breekt Hyper-V de actie direct af met een duidelijke foutmelding.

## Veelvoorkomende fouten

- **Vertrouwen op de standaardwaarde `Production` bij domeincontrollers**: Bij een tijdelijke VSS-fout valt `Production` automatisch terug op `Standard`. Kies voor domeincontrollers altijd `ProductionOnly` of `Disabled`.
- **Checkpoints gebruiken als permanente back-up**: Achterblijvende `.avhdx`-differencing disks blijven groeien, verslechteren schrijfprestaties en kunnen uiteindelijk het hostvolume vullen.
- **VSS-integratieservice uitgeschakeld op de VM**: Als de Integration Service `VSS` uit staat of de `vmicvss`-service binnen de gast-VM is gestopt, mislukt elk Production Checkpoint.
- **Handmatig verwijderen van `.avhdx`-bestanden in Windows Verkenner**: Verwijder checkpoints uitsluitend via `Remove-VMSnapshot` of Hyper-V Manager zodat Hyper-V de wijzigingen correct terug kan samenvoegen.

## Controle achteraf

- Controleer met `Get-VM | Select-Object Name, CheckpointType` dat alle kritieke VM's het juiste beleid hebben.
- Voer binnen de Windows-gast `vssadmin list writers` uit en bevestig dat alle writers op `State: [1] Stable` en `Last error: No error` staan.
- Controleer met `Get-VMSnapshot -VMName *` dat er geen vergeten test-checkpoints zijn achtergebleven.

---
id: virt-hyperv-vhd-naar-vhdx-converteren
title: Verouderde VHD-schijven veilig converteren naar VHDX met Convert-VHD
category: virtualisatie
subcategory: Hyper-V
description: Bestaande .vhd-schijven omzetten naar het modernere .vhdx-formaat met Convert-VHD zonder dataverlies, inclusief koppelen aan de VM en integriteitscontrole.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: beginner
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, vhd, vhdx, convert-vhd, schijfbeheer, storage, migratie, powershell]
wp: [B1-K2-W1, P2-K1-W2]
related: [hyperv-vhdx-beheer-powershell, virt-hyperv-vm-generation-1-naar-2-migratie, virt-hyperv-troubleshooting-vm-saved-critical]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/hyper-v/convert-vhd | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verouderde virtuele schijven in het `.vhd`-formaat (maximaal 2040 GB, gevoelig voor stroomuitval) veilig omzetten naar `.vhdx` zonder gegevensverlies. Met `.vhdx` ondersteun je schijven tot 64 TB, betere 4K-sectoruitlijning en ingebouwde metadata-logging tegen corruptie bij stroomstoringen.

## Architectuur en kernbegrippen

De cmdlet `Convert-VHD` overschrijft het bronbestand niet, maar leest de bron-`.vhd` blok voor blok en schrijft een volledig nieuw `.vhdx`-bestand. De oorspronkelijke `.vhd` blijft dus als directe terugvaloptie behouden zolang je deze niet handmatig verwijdert. De VM moet uitgeschakeld zijn tijdens de conversie zodat er geen actieve schrijfacties plaatsvinden en het bestandssysteem schoon is.

| Eigenschap | VHD (Legacy) | VHDX (Modern) |
| --- | --- | --- |
| Maximale schijfgrootte | 2040 GB (2 TB) | 64 TB |
| Bescherming tegen stroomuitval | Geen metadata-log | Ingebouwde metadata-logging |
| Ondersteuning 4K-sectoren | Beperkt (prestatieverlies) | Volledig geoptimaliseerd |
| Online vergroten / verkleinen | Niet ondersteund | Ondersteund op SCSI-controller |
| Vereist voor Generation 2 VM | Niet ondersteund | Verplicht |

## Stappenplan

Controleer eerst of de VM uit staat, geen actieve checkpoints heeft en welke schijven eraan gekoppeld zijn:

```powershell safe
Get-VM -Name "LegacyApp01" | Select-Object Name, State
Get-VMSnapshot -VMName "LegacyApp01"
Get-VMHardDiskDrive -VMName "LegacyApp01" | Select-Object ControllerType, ControllerNumber, ControllerLocation, Path
Get-VHD -Path "D:\VMs\LegacyApp01\LegacyApp01.vhd" | Select-Object Path, VhdFormat, VhdType, Size, FileSize
```

Schakel de VM gecontroleerd uit en converteer de `.vhd` naar een dynamisch groeiende (of vaste, met `-VHDType Fixed`) `.vhdx`:

```powershell change admin
Stop-VM -Name "LegacyApp01"

Convert-VHD -Path "D:\VMs\LegacyApp01\LegacyApp01.vhd" `
    -DestinationPath "D:\VMs\LegacyApp01\LegacyApp01.vhdx" `
    -VHDType Dynamic
```

Controleer de integriteit van de nieuwe `.vhdx`, koppel deze op dezelfde controllerlocatie aan de VM en start de VM weer op:

```powershell change admin
Test-VHD -Path "D:\VMs\LegacyApp01\LegacyApp01.vhdx"

Set-VMHardDiskDrive -VMName "LegacyApp01" `
    -ControllerType IDE -ControllerNumber 0 -ControllerLocation 0 `
    -Path "D:\VMs\LegacyApp01\LegacyApp01.vhdx"

Start-VM -Name "LegacyApp01"
```

## Voorbeeld

Uitvoer van `Get-VHD` op de nieuw aangemaakte `.vhdx`-schijf na de conversie:

```text output
ComputerName            : HV01
Path                    : D:\VMs\LegacyApp01\LegacyApp01.vhdx
VhdFormat               : VHDX
VhdType                 : Dynamic
FileSize                : 18452938752
Size                    : 136365211648
MinimumSize             : 18448744448
LogicalSectorSize       : 512
PhysicalSectorSize      : 4096
BlockSize               : 33554432
```

## Veelvoorkomende fouten

- **Converteren terwijl er nog checkpoints actief zijn**: Als een VM op een `.avhdx`- of `.avhd`-bestand draait en je alleen de basis-`.vhd` converteert, mis je alle recente wijzigingen. Verwijder en merge eerst alle checkpoints via `Remove-VMSnapshot`.
- **Onvoldoende vrije schijfruimte op het doelvolume**: Omdat `Convert-VHD` een kopie maakt, heb je minimaal evenveel vrije ruimte nodig als de werkelijke datagrootte (bij `Dynamic`) of de volledige geprovisioneerde grootte (bij `Fixed`).
- **Verkeerde controllerlocatie opgeven bij `Set-VMHardDiskDrive`**: Controleer altijd vooraf `ControllerType`, `ControllerNumber` en `ControllerLocation` zodat je niet per ongeluk een dataschijf overschrijft.
- **Bron-`.vhd` te vroeg verwijderen**: Bewaar de originele `.vhd` totdat de VM schoon is opgestart en alle applicaties gecontroleerd zijn.

## Controle achteraf

- Controleer met `Test-VHD -Path "D:\VMs\LegacyApp01\LegacyApp01.vhdx"` dat de uitvoer `True` is.
- Bevestig met `Get-VMHardDiskDrive -VMName "LegacyApp01"` dat de VM nu naar het `.vhdx`-pad verwijst.
- Controleer na succesvolle opstart en applicatietest de Windows Event Viewer in de gast-VM op schijffouten en verwijder daarna pas de oude `.vhd` om schijfruimte terug te winnen.

---
id: virt-hyperv-host-resource-protection
title: Hyper-V Host Resource Protection en VM CPU-limieten configureren
category: virtualisatie
subcategory: Hyper-V
description: Voorkomen dat één overbelaste VM de Hyper-V-host of andere VM's verstikt met Host Resource Protection, CPU-reserveringen, limieten en relatief gewicht.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, host-resource-protection, cpu-limiet, cpu-reserve, qos, performance, throttling, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-resource-metering, hyperv-vm-aanmaken-powershell, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmprocessor | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beschermen van een Hyper-V-host en naastgelegen productie-VM's tegen zogenaamde *noisy neighbors*. Met **Host Resource Protection** en CPU-QoS-instellingen voorkom je dat een VM met een vastgelopen proces, een netwerkstorm of een overmatige aantal virtuele interrupts de host onbereikbaar maakt of andere VM's vertraagt.

## Architectuur en kernbegrippen

Hyper-V gebruikt een hypervisor-scheduler om fysieke CPU-tijd te verdelen over virtuele processors (vCPU's). Zonder begrenzing kan een enkele VM met veel vCPU's of overmatige hypercalls (zoals extreme disk- of netwerk-I/O-activiteit) de gedeelde host-resources uitputten.

**Host Resource Protection** bewaakt per VM of deze buitensporig veel host-resources verbruikt en verlaagt automatisch tijdelijk de CPU-toewijzing van die VM wanneer een drempelwaarde wordt overschreden. Dit werkt aanvullend op de klassieke CPU-parameters `Reserve`, `Maximum` en `RelativeWeight`.

| Parameter (`Set-VMProcessor`) | Bereik | Werking | Praktische toepassing |
| --- | --- | --- | --- |
| `EnableHostResourceProtection` | `$true` / `$false` | Throttlet VM bij excessieve host-activiteit | Aanbevolen voor multi-tenant en test-VM's |
| `Reserve` | `0` – `100` (%) | Gegarandeerd percentage van de toegewezen vCPU's | Kritieke VM's (DC, SQL, ERP) |
| `Maximum` | `0` – `100` (%) | Harde bovengrens van de toegewezen vCPU's | Test-, batch- of rapportage-VM's |
| `RelativeWeight` | `1` – `10000` (std. `100`) | Prioriteit bij CPU-contentie op de host | `200` voor productie, `50` voor test |

## Configuratie en commando's

Bekijk eerst de huidige CPU-toewijzing en de status van Host Resource Protection voor alle VM's op de host:

```powershell safe
Get-VM | Get-VMProcessor |
    Select-Object VMName, Count, Reserve, Maximum, RelativeWeight, EnableHostResourceProtection |
    Format-Table -AutoSize
```

Schakel Host Resource Protection in voor een niet-kritieke of onbetrouwbare VM en begrens de maximale CPU-belasting op 60% met een lager relatief gewicht:

```powershell change admin
Set-VMProcessor -VMName "TestBatch01" `
    -EnableHostResourceProtection $true `
    -Maximum 60 `
    -RelativeWeight 50
```

Geef een bedrijfskritieke VM juist prioriteit en een minimale CPU-reservering van 25%:

```powershell change admin
Set-VMProcessor -VMName "ERP-Prod01" `
    -Reserve 25 `
    -Maximum 100 `
    -RelativeWeight 200
```

Controleer in het Hyper-V Worker-logboek of Host Resource Protection recent een VM heeft afgeknepen (Event ID `21502`):

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = "Microsoft-Windows-Hyper-V-Worker-Admin"
    Id      = 21502
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

## Voorbeeld

Uitvoer van `Get-VMProcessor` na het toepassen van het CPU-beleid op de host:

```text output
VMName      Count Reserve Maximum RelativeWeight EnableHostResourceProtection
------      ----- ------- ------- -------------- ----------------------------
ERP-Prod01      4      25     100            200                        False
TestBatch01     4       0      60             50                         True
WebApp01        2       0     100            100                         True
```

## Veelvoorkomende fouten

- **Te hoge `Reserve`-waarden optellen boven 100% van de fysieke host**: Als de som van gereserveerde CPU-capaciteit de beschikbare fysieke cores overschrijdt, kunnen nieuwe VM's niet meer starten.
- **Een lage `Maximum`-limiet instellen op een VM die pieken nodig heeft**: `Maximum` begrenst de VM altijd, zelfs wanneer de Hyper-V-host verder 90% idle is. Gebruik `RelativeWeight` als je alleen bij drukte wilt sturen.
- **Host Resource Protection inschakelen zonder monitoring**: Wanneer een productie-VM onverwacht wordt gethrottled (Event ID 21502), blijft de oorzaak (bijvoorbeeld een defecte driver of malware) onopgemerkt als je het Worker-logboek niet monitort.
- **vCPU's overprovisioneren (te veel vCPU's per VM)**: Een VM met 16 vCPU's op een 8-core host veroorzaakt scheduling-vertraging die je niet oplost met alleen `RelativeWeight`.

## Controle achteraf

- Controleer met `Get-VM | Get-VMProcessor` of alle VM's de gewenste waarden voor `Reserve`, `Maximum`, `RelativeWeight` en `EnableHostResourceProtection` hebben.
- Monitor het CPU-verbruik van de host en de VM's met `Enable-VMResourceMetering` en `Measure-VM` onder representatieve belasting.
- Controleer het logboek `Microsoft-Windows-Hyper-V-Worker-Admin` op Event ID `21502` om vast te stellen of throttling terecht of onterecht optreedt.

---
id: virt-hyperv-dynamic-mac-pool-conflicten
title: MAC-adresconflicten tussen Hyper-V hosts voorkomen met unieke MAC-pools
category: virtualisatie
subcategory: Hyper-V
description: Hoe Hyper-V dynamische MAC-adrespools genereert, waarom conflicten ontstaan tussen meerdere hosts en hoe je unieke MAC-reeksen instelt via PowerShell.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Netwerken]
tags: [hyper-v, mac-adres, mac-pool, netwerkconflict, switch, dhcp, virtual-switch, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-virtual-switches, virt-hyperv-vm-network-adapter-acls-guard, hyperv-replica-live-migration-cluster]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmhost | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen en oplossen van ongrijpbare netwerkstoringen (wegvallende RDP-sessies, flapperende switches en verkeerde ARP-vermeldingen) die ontstaan doordat twee verschillende Hyper-V-hosts exact hetzelfde dynamische MAC-adres uitdelen aan VM's in hetzelfde broadcastdomein of VLAN.

## Architectuur en kernbegrippen

Bij installatie van de Hyper-V-rol genereert Windows automatisch een dynamische MAC-adrespool van 256 adressen (`00` tot en met `FF` in het laatste octet). De eerste drie octetten vormen altijd de Microsoft Hyper-V OUI (`00-15-5D`). Het vierde en vijfde octet worden afgeleid van de **laatste twee octetten van het IPv4-adres** van de eerste netwerkadapter van de host op het moment van installatie.

Wanneer twee hosts zich tijdens installatie in verschillende beheersubnetten bevinden met identieke laatste twee octetten — bijvoorbeeld `10.10.20.11` en `10.20.20.11` — of wanneer hosts gekloond zijn zonder nieuwe MAC-pool, krijgen beide hosts exact dezelfde pool (`00-15-5D-14-0B-00` t/m `00-15-5D-14-0B-FF`). Zodra VM's van beide hosts in hetzelfde VLAN communiceren, treden er directe laag-2 MAC-conflicten op.

| Octet | Voorbeeldwaarde | Betekenis in Hyper-V MAC-pool |
| --- | --- | --- |
| Octet 1–3 | `00-15-5D` | Vaste Microsoft Hyper-V OUI |
| Octet 4 | `0A` (host-ID / locatie) | Handmatig gekozen unieke host- of clusteridentificatie |
| Octet 5 | `01` (hostnummer) | Uniek per fysieke Hyper-V-host |
| Octet 6 | `00` – `FF` | 256 dynamische adressen per host (uitbreidbaar naar groter bereik) |

## Configuratie en commando's

Controleer de huidige MAC-adrespool op elke Hyper-V-host en inventariseer alle momenteel toegewezen VM-MAC-adressen:

```powershell safe
Get-VMHost | Select-Object ComputerName, MacAddressMinimum, MacAddressMaximum

Get-VMNetworkAdapter -All |
    Select-Object VMName, Name, SwitchName, DynamicMacAddressEnabled, MacAddress |
    Sort-Object MacAddress |
    Format-Table -AutoSize
```

Stel per Hyper-V-host een strikt gescheiden, gedocumenteerde MAC-pool in (bijvoorbeeld `00155D0A0100`–`00155D0A01FF` voor `HV01` en `00155D0A0200`–`00155D0A02FF` voor `HV02`). Let op: dit wijzigt alleen nieuw uit te delen adressen; bestaande VM's behouden hun huidige MAC totdat je deze vernieuwt:

```powershell change admin
Set-VMHost -MacAddressMinimum "00155D0A0100" -MacAddressMaximum "00155D0A01FF"
```

Om een conflicterend dynamisch MAC-adres van een bestaande VM te vernieuwen vanuit de nieuwe pool, schakel je de VM uit, stel je tijdelijk een nieuw adres in of laat je Hyper-V opnieuw toewijzen door de adapter op dynamisch te resetten:

```powershell change admin
Stop-VM -Name "App02"
Set-VMNetworkAdapter -VMName "App02" -StaticMacAddress "00155D0A0110"
Set-VMNetworkAdapter -VMName "App02" -DynamicMacAddress
Start-VM -Name "App02"
```

## Voorbeeld

Uitvoer van een vergelijking over twee hosts via PowerShell Remoting (`Invoke-Command`) om te bevestigen dat de pools niet overlappen:

```text output
ComputerName MacAddressMinimum MacAddressMaximum
------------ ----------------- -----------------
HV01         00155D0A0100      00155D0A01FF
HV02         00155D0A0200      00155D0A02FF
HV03         00155D0A0300      00155D0A03FF
```

## Veelvoorkomende fouten

- **Een ongeldig multicast-MAC-adres kiezen**: Het minst significante bit van het eerste octet moet `0` zijn (unicast). Gebruik daarom altijd de officiële Hyper-V OUI `00-15-5D` als eerste drie octetten.
- **Vergeten bestaande VM's te controleren na het aanpassen van `Set-VMHost`**: Het wijzigen van de host-pool past geen reeds toegewezen MAC-adressen van bestaande VM's aan. Controleer alle hosts op duplicaten.
- **Te kleine pool instellen op hosts met veel VM's of containers**: Een bereik van 256 adressen (`00`–`FF`) is voor de meeste hosts voldoende, maar bij dichte omgevingen kun je het vijfde octet laten oplopen (bijvoorbeeld `00155D0A0100` tot `00155D0A04FF` voor 1024 adressen).
- **Live Migration vergeten mee te rekenen**: Een VM behoudt bij Live Migration het MAC-adres van de host waar hij oorspronkelijk is aangemaakt. Unieke pools per host voorkomen dat de VM op een andere host botst met lokale VM's.

## Controle achteraf

- Draai op alle hosts `Get-VMNetworkAdapter -All | Group-Object MacAddress | Where-Object { $_.Count -gt 1 }` (gecombineerd via `Invoke-Command`) en bevestig dat er 0 dubbele MAC-adressen voorkomen.
- Controleer op de fysieke netwerkswitches dat er geen *MAC flapping*-meldingen meer in het syslog verschijnen.
- Documenteer het MAC-poolschema per host in het beheerhandboek of CMDB.

---
id: virt-hyperv-replica-certificaat-https-beveiliging
title: Hyper-V Replica over HTTPS (poort 443) configureren met certificaten
category: virtualisatie
subcategory: Hyper-V
description: Versleutelde Hyper-V Replica-replicatie over HTTPS (TCP 443) opzetten met PKI-certificaten voor werkgroep-hosts of gescheiden domeinen.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, PKI]
tags: [hyper-v, hyper-v-replica, https, certificaten, pki, disaster-recovery, werkgroep, poort-443, powershell]
wp: [P2-K1-W2, P2-K2-W1]
related: [hyperv-replica-live-migration-cluster, virt-hyperv-core-beheer-rsat-winrm, hyperv-backup-herstel-windows-server-backup]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/set-up-hyper-v-replica | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Asynchrone VM-replicatie met **Hyper-V Replica** versleuteld over HTTPS (TCP-poort 443) inrichten tussen Hyper-V-hosts die zich buiten een Active Directory-domein (werkgroep) of in verschillende, niet-vertrouwde forests bevinden. Certificaat-authenticatie biedt zowel wederzijdse authenticatie als TLS-versleuteling van alle gerepliceerde VM-data.

## Architectuur en kernbegrippen

Standaard gebruikt Hyper-V Replica Kerberos over HTTP (TCP-poort 80), waarbij replicatieverkeer onversleuteld is en beide hosts lid moeten zijn van hetzelfde domein (of een vertrouwd domein). Bij **Certificate-based authentication (HTTPS, poort 443)** presenteren zowel de primaire server als de replica-server een X.509-certificaat uit het lokale computerarchief (`Cert:\LocalMachine\My`).

| Certificaatvereiste | Verplichte waarde | Toelichting |
| --- | --- | --- |
| Subject (CN) / SAN | FQDN van de Hyper-V-host | Moet exact overeenkomen met de DNS- of hosts-naam |
| Enhanced Key Usage (EKU) | Client Authentication (`1.3.6.1.5.5.7.3.2`) én Server Authentication (`1.3.6.1.5.5.7.3.1`) | Nodig voor wederzijdse TLS-authenticatie |
| Certificaatopslag | `Cert:\LocalMachine\My` | Root CA moet in `Cert:\LocalMachine\Root` staan op beide hosts |
| Firewallpoort | TCP 443 (inkomend op Replica-server) | Regel `VIRPTR-In-TCP` (Hyper-V Replica HTTPS Listener) |

## Configuratie en commando's

Controleer eerst op beide hosts of het juiste certificaat aanwezig is en noteer de `Thumbprint`:

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Select-Object Subject, Thumbprint, NotAfter, HasPrivateKey |
    Format-Table -AutoSize
```

Configureer de **Replica-server** (`hv02.lab.local`) om HTTPS-replicatie te accepteren, autoriseer de primaire server en open de firewallregel voor TCP 443:

```powershell change admin
Set-VMReplicationServer -ReplicationEnabled $true `
    -AllowedAuthenticationType Certificate `
    -CertificateThumbprint "A1B2C3D4E5F60718293A4B5C6D7E8F9012345678" `
    -ReplicationAllowedFromAnyServer $false

New-VMReplicationAuthorizationEntry `
    -AllowedPrimaryServer "hv01.lab.local" `
    -ReplicaStorageLocation "D:\HyperV-Replica" `
    -TrustGroup "OffsiteHosts"

Enable-NetFirewallRule -Name "VIRPTR-In-TCP"
```

Schakel daarna op de **primaire server** (`hv01.lab.local`) replicatie in voor een VM en start de initiële synchronisatie:

```powershell change admin
Enable-VMReplication -VMName "App01" `
    -ReplicaServerName "hv02.lab.local" `
    -ReplicaServerPort 443 `
    -AuthenticationType Certificate `
    -CertificateThumbprint "9876543210FEDCBA0987654321FEDCBA01234567" `
    -CompressionEnabled $true `
    -ReplicationFrequencySec 300

Start-VMInitialReplication -VMName "App01"
```

## Voorbeeld

Uitvoer van `Get-VMReplication` en `Measure-VMReplication` nadat de initiële HTTPS-replicatie is voltooid:

```text output
VMName State       Mode    FrequencySec PrimaryServer  ReplicaServer  ReplicaPort AuthType    Health
------ -----       ----    ------------ -------------  -------------  ----------- --------    ------
App01  Replicating Primary 300          hv01.lab.local hv02.lab.local 443         Certificate Normal
```

## Veelvoorkomende fouten

- **CRL-controle mislukt bij geïsoleerde CA of zelfondertekende certificaten**: Hyper-V controleert standaard de *Certificate Revocation List* (CRL). Zorg in productie dat het CRL-distributiepunt bereikbaar is via HTTP/LDAP. Alleen in een geïsoleerd testlab zonder CRL kun je `DisableCertRevocationCheck` (DWORD `1`) instellen onder `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Virtualization\Replication`.
- **Verkeerde EKU op het certificaat**: Een standaard Web Server-certificaat mist `Client Authentication`. Beide EKU's zijn verplicht voor Hyper-V Replica.
- **Naamresolutie ontbreekt in werkgroepomgeving**: Zonder DNS kunnen `hv01.lab.local` en `hv02.lab.local` elkaar niet oplossen; voeg in een werkgroep de FQDN's toe aan `C:\Windows\System32\drivers\etc\hosts`.
- **Certificaat verlopen zonder tijdige vernieuwing**: Zodra een certificaat verloopt stopt de replicatie. Stel bewaking in op de vervaldatum (`NotAfter`).

## Controle achteraf

- Controleer met `Get-VMReplication` dat `State` op `Replicating`, `AuthType` op `Certificate` en `Health` op `Normal` staat.
- Verifieer met `Test-NetConnection -ComputerName hv02.lab.local -Port 443` vanaf de primaire host dat poort 443 openstaat.
- Voer periodiek een **Test Failover** uit op de replica-server om te bewijzen dat de gerepliceerde VM daadwerkelijk opstart.

---
id: virt-hyperv-core-beheer-rsat-winrm
title: Hyper-V op Windows Server Core op afstand beheren via RSAT en WinRM
category: virtualisatie
subcategory: Hyper-V
description: Een headless Windows Server Core Hyper-V-host veilig op afstand beheren met PowerShell Remoting, WinRM en RSAT Hyper-V Manager.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, server-core, rsat, winrm, powershell-remoting, trustedhosts, beheer, firewall]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-manager-vs-powershell-cheatsheet, virt-hyperv-wac-hyperv-beheer-extensie, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/remotely-manage-hyper-v-hosts | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Hyper-V-host op **Windows Server Core** (zonder lokale grafische desktop) betrouwbaar en veilig op afstand beheren vanaf een Windows 10/11-beheerwerkstation of jumpbox. Je leert hoe je WinRM en de benodigde firewallregels op de Core-host activeert en hoe je zowel in een domein als in een werkgroep verbinding maakt met RSAT en PowerShell.

## Architectuur en kernbegrippen

Windows Server Core heeft een kleiner aanvalsoppervlak, minder patches en lager geheugengebruik dan Desktop Experience. Sinds Windows Server 2016 communiceert de Hyper-V Manager (onderdeel van RSAT) niet langer alleen via DCOM/WMI, maar primair via **WS-Management (WinRM)** over TCP-poort 5985 (HTTP met Kerberos/NTLM-encryptie) of TCP-poort 5986 (HTTPS).

| Beheercomponent | Locatie | Protocol / Poort | Doel |
| --- | --- | --- | --- |
| WinRM-service | Server Core host | TCP 5985 / 5986 | Afhandelen van PowerShell Remoting en Hyper-V Manager |
| `sconfig` | Server Core console | Lokaal | Initiële IP-, hostname-, domein- en updateconfiguratie |
| RSAT Hyper-V Tools | Beheerwerkstation | WS-Man / CIM | Grafische Hyper-V Manager en Hyper-V PowerShell-module |
| `TrustedHosts` | Beheerwerkstation | WinRM-client | Alleen nodig bij werkgroepbeheer zonder Kerberos/HTTPS |

## Configuratie en commando's

Activeer op de **Windows Server Core Hyper-V-host** PowerShell Remoting en de firewallregels voor extern Hyper-V- en WinRM-beheer:

```powershell change admin
Enable-PSRemoting -Force
Enable-NetFirewallRule -DisplayGroup "Windows Remote Management"
Enable-NetFirewallRule -DisplayGroup "Hyper-V Management Clients"
Enable-NetFirewallRule -DisplayGroup "Virtual Machine Monitoring"
```

Installeer op het **Windows 10/11-beheerwerkstation** de Hyper-V Management Tools (inclusief Hyper-V Manager en de PowerShell-cmdlets):

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-Management-Clients -All
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-Management-PowerShell -All
```

Werk je in een **werkgroep** (zonder Active Directory), voeg dan de Core-host op het beheerwerkstation toe aan `TrustedHosts` (zorg dat het netwerkprofiel op `Private` staat) en test de verbinding:

```powershell change admin
Set-NetConnectionProfile -InterfaceAlias "Ethernet" -NetworkCategory Private
Set-Item WSMan:\localhost\Client\TrustedHosts -Value "hv-core01" -Concatenate -Force
```

Test de WinRM-verbinding en vraag de VM's op de Core-host op via PowerShell:

```powershell safe
Test-WSMan -ComputerName "hv-core01"
$cred = Get-Credential
Invoke-Command -ComputerName "hv-core01" -Credential $cred -ScriptBlock {
    Get-VM | Select-Object Name, State, CPUUsage, MemoryAssigned
}
```

## Voorbeeld

Uitvoer van `Test-WSMan -ComputerName "hv-core01"` bij een correct bereikbare Server Core-host:

```text output
wsmid           : http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd
ProtocolVersion : http://schemas.dmtf.org/wbem/wsman/active/wsman/1.0
ProductVendor   : Microsoft Corporation
ProductVersion  : OS: 0.0.0 SP: 0.0 Stack: 3.0
```

## Veelvoorkomende fouten

- **Netwerkprofiel op het werkstation staat op `Public`**: `Enable-PSRemoting` en WinRM-clientauthenticatie weigeren verbindingen op publieke netwerken. Zet het profiel eerst op `Private` of `DomainAuthenticated`.
- **`TrustedHosts` instellen op `*` in productie**: Een wildcard staat NTLM-authenticatie toe naar elk willekeurig doel, wat risico geeft op credential relay. Vermeld altijd specifieke hostnamen of gebruik Kerberos/HTTPS.
- **Ontbrekende naamresolutie in een werkgroep**: Als `hv-core01` niet oplost via DNS, mislukt ook de Hyper-V Manager-verbinding. Voeg de hostnaam en het IP-adres toe aan het `hosts`-bestand of gebruik een interne DNS-server.
- **Geen lokale beheerrechten met gelijke gebruikersnaam/wachtwoord in werkgroep**: Voeg zonder domein expliciet inloggegevens toe via `cmdkey /add:hv-core01 /user:hv-core01\Administrator /pass:*` voordat je in Hyper-V Manager verbindt.

## Controle achteraf

- Controleer op de Core-host met `Get-Service WinRM` dat de service op `Running` staat.
- Open Hyper-V Manager op het werkstation, kies *Connect to Server* en bevestig dat de VM's en virtuele switches van `hv-core01` foutloos laden.
- Bevestig dat `Enter-PSSession -ComputerName "hv-core01"` een interactieve PowerShell-sessie opent.

---
id: virt-hyperv-wac-hyperv-beheer-extensie
title: Hyper-V VM's, switches en Storage Spaces Direct beheren via Windows Admin Center
category: virtualisatie
subcategory: Hyper-V
description: Windows Admin Center inrichten en gebruiken als webgebaseerde beheerportal voor Hyper-V-hosts, virtuele switches en Storage Spaces Direct-clusters.
kind: concept
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Admin Center, Windows Server]
tags: [hyper-v, windows-admin-center, wac, s2d, storage-spaces-direct, webbeheer, virtual-switches, failover-cluster]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-hyperv-core-beheer-rsat-winrm, hyperv-virtual-switches, hyperv-replica-live-migration-cluster]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows-server/manage/windows-admin-center/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Centraal en browsergebaseerd beheren van losse Hyper-V-hosts én hyperconverged **Storage Spaces Direct (S2D)**-clusters via **Windows Admin Center (WAC)**. WAC vervangt losse MMC-snap-ins zoals Server Manager, Hyper-V Manager en Failover Cluster Manager door één moderne webinterface zonder extra agents op de doelservers.

## Architectuur en kernbegrippen

Windows Admin Center draait als lichtgewicht gateway-service (`ServerManagementGateway`) op een beheerserver of Windows 10/11-werkstation. De browser verbindt via HTTPS met de WAC-gateway; de gateway vertaalt alle acties vervolgens naar **Remote PowerShell en WMI over WinRM** richting de beheerde Hyper-V-hosts. Op de Hyper-V-hosts zelf hoeft dus geen WAC-agent te worden geïnstalleerd.

| WAC-extensie / Onderdeel | Functionaliteit | Onderliggende technologie |
| --- | --- | --- |
| `Virtual Machines` | VM's aanmaken, starten, checkpoints, Live Migration, console | Hyper-V PowerShell-module over WinRM |
| `Virtual Switches` | Externe/interne switches en SET-teams configureren | `VMSwitch` en `NetLbfo` / SET |
| `Failover Cluster` | Nodes pauzeren, rollen verplaatsen, clusterstatus bewaken | `FailoverClusters`-module |
| `Storage Spaces Direct` | Volumes, opslagpools, schijven en deduplicatie beheren | `Storage`- en `S2D`-cmdlets |
| `PowerShell` & `Files` | Directe web-terminal en bestandsbeheer op Server Core | WinRM / SMB |

## Configuratie en commando's

Installeer Windows Admin Center stil (unattended) op een dedicated beheerserver met HTTPS op poort 443 (in productie koppel je een eigen PKI-certificaatthumbprint met `SSL_CERTIFICATE_OPTION=installed`):

```powershell change admin
msiexec /i "C:\Install\WindowsAdminCenter.msi" /qn /L*v "C:\Install\wac-install.log" `
    SME_PORT=443 SSL_CERTIFICATE_OPTION=generate
```

Controleer op de WAC-gateway of de service draait en of de Hyper-V-hosts bereikbaar zijn via WinRM (poort 5985):

```powershell safe
Get-Service -Name "ServerManagementGateway" | Select-Object Name, Status, StartType
Test-NetConnection -ComputerName "hv01.corp.local" -Port 5985 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

Controleer op een S2D-cluster (via WAC-terminal of directe PowerShell-sessie) de gezondheid van de opslagpool en virtuele schijven die WAC in het dashboard toont:

```powershell safe
Get-StoragePool -IsPrimordial $false | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size, AllocatedSize
Get-VirtualDisk | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, OperationalStatus
```

## Voorbeeld

Uitvoer van de S2D-gezondheidscontrole die overeenkomt met de *Volumes*- en *Drives*-weergave in Windows Admin Center:

```text output
FriendlyName          HealthStatus OperationalStatus          Size AllocatedSize
------------          ------------ -----------------          ---- -------------
S2D on HCI-Cluster01  Healthy      OK                21990232555520 8796093022208

FriendlyName      ResiliencySettingName HealthStatus OperationalStatus
------------      --------------------- ------------ -----------------
ClusterStorage-01 Mirror                Healthy      OK
ClusterStorage-02 Mirror                Healthy      OK
```

## Veelvoorkomende fouten

- **Kerberos Constrained Delegation niet geconfigureerd bij gateway-mode**: Wanneer WAC op een aparte gateway-server staat en je via SSO met een Hyper-V-cluster verbindt, is *Resource-Based Constrained Delegation (RBCD)* in Active Directory nodig om de *double-hop*-beperking te omzeilen.
- **WAC installeren op een domeincontroller**: Microsoft ondersteunt installatie van de WAC-gateway op een domeincontroller niet vanwege veiligheids- en poortconflicten. Gebruik een aparte member-server.
- **Zelfondertekend certificaat laten verlopen**: Het automatisch gegenereerde WAC-certificaat is slechts 60 dagen geldig. Vervang dit in productie direct door een intern PKI-certificaat.
- **Verouderde WAC-extensies**: Verouderde versies van de Hyper-V- of Cluster-extensie kunnen fouten geven op nieuwere Windows Server-builds; werk extensies regelmatig bij onder *Settings > Extensions*.

## Controle achteraf

- Open `https://<wac-server>` in een ondersteunde browser (Edge of Chrome) en voeg zowel een losse Hyper-V-host als een Hyper-V-cluster toe.
- Controleer of de tabbladen *Virtual Machines*, *Virtual Switches* en (bij een cluster) *Volumes* zonder authenticatiefouten laden.
- Verifieer dat de WAC-gateway-service op `Automatic` en `Running` staat.

---
id: virt-hyperv-vm-generation-1-naar-2-migratie
title: Generation 1 (BIOS) VM omzetten naar Generation 2 (UEFI) met mbr2gpt
category: virtualisatie
subcategory: Hyper-V
description: Stappenplan om een bestaande Windows Generation 1 VM met MBR-opstartschijf veilig te converteren naar GPT/UEFI en te migreren naar een Generation 2 VM.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, generation-2, uefi, gpt, mbr2gpt, secure-boot, migratie, scsi, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-gen2-secureboot-vtpm, virt-hyperv-vhd-naar-vhdx-converteren, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows/deployment/mbr-to-gpt | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestaande Windows-VM die ooit als **Generation 1** (legacy BIOS, MBR, IDE-controller) is aangemaakt, veilig overzetten naar **Generation 2** (UEFI, GPT, SCSI-opstartschijf). Hiermee maak je moderne beveiligingsfuncties mogelijk zoals Secure Boot, vTPM (vereist voor BitLocker en Windows 11/Server 2025-beveiligingsfuncties) en snellere opstarttijden.

## Architectuur en kernbegrippen

Hyper-V staat niet toe om de eigenschap `Generation` van een bestaande VM rechtstreeks te wijzigen. De migratie bestaat daarom uit twee hoofdfasen: eerst converteer je de besturingssysteemschijf binnen de gast-VM zonder dataverlies van MBR naar GPT met Microsofts ingebouwde tool **`mbr2gpt.exe`**, en daarna maak je een nieuwe Generation 2 VM aan waaraan je de geconverteerde `.vhdx`-schijf via een SCSI-controller koppelt.

| Aspect | Generation 1 VM | Generation 2 VM |
| --- | --- | --- |
| Firmware | Legacy PC-AT BIOS | UEFI 2.3.1+ |
| Partitietabel opstartschijf | MBR (max. 2 TB) | GPT (tot 64 TB op VHDX) |
| Opstartcontroller | IDE (Controller 0) | SCSI (geen IDE aanwezig) |
| Schijfformaat | `.vhd` of `.vhdx` | Alleen `.vhdx` |
| Secure Boot en vTPM | Niet ondersteund | Volledig ondersteund |

## Stappenplan

Maak eerst een volledige back-up of kopie van de `.vhdx`, verwijder eventuele checkpoints en controleer of het schijfformaat al `.vhdx` is (converteer `.vhd` eerst met `Convert-VHD`).

Valideer en converteer vervolgens **binnen de draaiende Windows-gast-VM** (in een verhoogde opdrachtprompt of PowerShell-sessie) de opstartschijf van MBR naar GPT:

```powershell change admin
mbr2gpt /validate /allowFullOS
mbr2gpt /convert /allowFullOS
```

Schakel de oude Generation 1 VM direct uit (start deze niet meer op als Gen 1, want BIOS kan niet van de nieuwe GPT/EFI-partitie booten). Maak op de **Hyper-V-host** de nieuwe Generation 2 VM aan en koppel de geconverteerde `.vhdx`:

```powershell change admin
Stop-VM -Name "App01-Gen1"

New-VM -Name "App01-Gen2" `
    -Generation 2 `
    -MemoryStartupBytes 4GB `
    -SwitchName "vSwitch-Prod" `
    -NoVHD

Set-VMProcessor -VMName "App01-Gen2" -Count 2

$osDisk = Add-VMHardDiskDrive -VMName "App01-Gen2" `
    -ControllerType SCSI `
    -Path "D:\VMs\App01\App01.vhdx" `
    -Passthru

Set-VMFirmware -VMName "App01-Gen2" -EnableSecureBoot On -FirstBootDevice $osDisk
Start-VM -Name "App01-Gen2"
```

## Voorbeeld

Uitvoer van `mbr2gpt /convert /allowFullOS` binnen de gast-VM bij een geslaagde conversie:

```text output
MBR2GPT will now attempt to convert the default book disk.
If conversion is successful the disk can only be booted in GPT mode.
These changes cannot be undone!

MBR2GPT: Attempting to convert disk 0
MBR2GPT: Retrieving layout of disk
MBR2GPT: Validating layout, disk sector size is: 512 bytes
MBR2GPT: Trying to shrink the OS partition
MBR2GPT: Creating the EFI system partition
MBR2GPT: Installing the new boot files
MBR2GPT: Performing the layout conversion
MBR2GPT: Migrating default boot entry
MBR2GPT: Adding recovery boot entry
MBR2GPT: Fixing drive letter mapping
MBR2GPT: Conversion completed successfully
```

## Veelvoorkomende fouten

- **Meer dan 3 primaire partities op de MBR-schijf**: `mbr2gpt /validate` weigert conversie als er al 4 primaire partities zijn (omdat er ruimte nodig is voor de nieuwe EFI-systeempartitie). Verwijder of verplaats eerst een overbodige herstelpartitie.
- **Vergeten statisch IP-adres opnieuw in te stellen**: De nieuwe Generation 2 VM krijgt een nieuwe virtuele netwerkadapter (en nieuw MAC-adres). Noteer de IP-configuratie vooraf en stel deze opnieuw in na de eerste start, of neem het oude MAC-adres over.
- **Geen `.vhdx`-formaat gebruikt**: Generation 2 VM's ondersteunen geen `.vhd`-bestanden. Zet `.vhd` altijd vooraf om met `Convert-VHD`.
- **Oude Gen 1 VM en nieuwe Gen 2 VM naar dezelfde `.vhdx` laten wijzen**: Verwijder de schijfkoppeling van de oude Gen 1 VM (of verwijder de oude VM-definitie na verificatie) zodat niemand per ongeluk de oude VM probeert te starten.

## Controle achteraf

- Controleer binnen de opgestarte `App01-Gen2` met `Get-Disk | Select-Object Number, PartitionStyle` dat schijf 0 op `GPT` staat.
- Verifieer met `Confirm-SecureBootUEFI` in de gast-VM dat het resultaat `True` is.
- Controleer op de Hyper-V-host met `Get-VM -Name "App01-Gen2" | Select-Object Name, Generation, State` dat de VM als Generation 2 draait en alle netwerk- en applicatiediensten bereikbaar zijn.

---
id: virt-hyperv-troubleshooting-vm-saved-critical
title: Hyper-V VM in status Saved-Critical of Paused-Critical herstellen
category: virtualisatie
subcategory: Hyper-V
description: Oorzaken analyseren en een Hyper-V VM in status Paused-Critical of Saved-Critical door schijfruimtegebrek veilig herstellen zonder dataverlies.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Opslag]
tags: [hyper-v, paused-critical, saved-critical, troubleshooting, schijfruimte, vhdx, avhdx, storage-migration, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [hyperv-vhdx-beheer-powershell, hyperv-checkpoints, virt-hyperv-checkpoint-production-vs-standard-ps]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/troubleshoot/windows-server/virtualization/hyper-v-virtual-machines-paused-critical-state | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel en veilig herstellen van Hyper-V-VM's die automatisch in de status **`Paused-Critical`** of **`Saved-Critical`** zijn geplaatst doordat het onderliggende opslagvolume vol is gelopen. Je voorkomt hiermee bestandssysteemcorruptie en onherstelbaar dataverlies door paniekacties op schijfbestanden.

## Architectuur en kernbegrippen

Wanneer een Hyper-V-volume waar dynamisch groeiende `.vhdx`-schijven, `.avhdx`-checkpoints of geheugenbestanden (`.bin`/`.vsv`) staan onder een kritieke drempelwaarde zakt (doorgaans rond 200 MB vrije ruimte), pauzeert de Hyper-V Virtual Machine Management Service (VMMS) de betrokken VM's direct. De VM blijft bevroren in geheugen (`Paused-Critical`) of opgeslagen (`Saved-Critical`) zodat de gast geen mislukte schrijfacties krijgt die de virtuele schijf zouden beschadigen.

| Status | Betekenis | Primaire herstelactie (na vrijmaken ruimte) |
| --- | --- | --- |
| `Paused-Critical` | VM is bevroren in RAM door vol opslagvolume | Ruimte vrijmaken en `Resume-VM` uitvoeren |
| `Saved-Critical` | VM-status is opgeslagen of hervatting mislukte | Ruimte vrijmaken en `Start-VM` uitvoeren |
| `Off-Critical` | VM-configuratie of schijfpad onbereikbaar | Opslagkoppeling/CSV herstellen en `Start-VM` |

## Stappenplan

Inventariseer eerst welke VM's in een kritieke status staan, welk volume vol zit en welke foutmeldingen Hyper-V heeft gelogd (let op Event ID `16010`, `16020` en `16060`):

```powershell safe
Get-VM | Where-Object { $_.State -match "Critical" } |
    Select-Object Name, State, Status, Path

Get-Volume | Where-Object { $_.DriveLetter } |
    Select-Object DriveLetter, FileSystemLabel,
        @{N="FreeGB";E={[math]::Round($_.SizeRemaining/1GB,2)}},
        @{N="SizeGB";E={[math]::Round($_.Size/1GB,2)}}

Get-WinEvent -LogName "Microsoft-Windows-Hyper-V-VMMS-Admin" -MaxEvents 15 |
    Where-Object { $_.LevelDisplayName -in @("Error", "Warning") } |
    Select-Object TimeCreated, Id, Message
```

Maak direct veilige ruimte vrij op het volle volume (bijvoorbeeld door oude ISO-bestanden, logbestanden of tijdelijke kopieën te verwijderen — verwijder **nooit** handmatig `.avhdx`-bestanden). Als er grote, onnodige checkpoints aanwezig zijn en er genoeg werkruimte is, of als er een ander volume met ruimte beschikbaar is, verplaats dan eerst een andere VM of merge checkpoints gecontroleerd:

```powershell change admin
# Optie A: Storage van een niet-gepauzeerde VM verplaatsen naar een ruimer volume (E:\)
Move-VMStorage -VMName "FileSrv02" -DestinationStoragePath "E:\VMs\FileSrv02"

# Optie B: Oude checkpoints veilig samenvoegen (nadat er voldoende vrije ruimte is)
Remove-VMSnapshot -VMName "App01" -Name "Pre-Update-Old"
```

Hervat of start de getroffen VM zodra het volume weer ruimschoots vrije ruimte heeft (minimaal 10–20% of meerdere gigabytes vrij):

```powershell change admin
# Voor een VM in Paused-Critical:
Resume-VM -Name "App01"

# Voor een VM in Saved-Critical:
Start-VM -Name "App01"
```

## Voorbeeld

Uitvoer van de diagnosecommando's op een host waarvan schijf `D:` volledig is volgelopen door groeiende checkpoints:

```text output
Name  State          Status                                         Path
----  -----          ------                                         ----
App01 PausedCritical Operating normally (storage critically low)    D:\VMs\App01

DriveLetter FileSystemLabel FreeGB SizeGB
----------- --------------- ------ ------
C           OS               42.15 120.00
D           VMStorage         0.08 931.51
E           VMStorage2      480.40 931.51
```

## Veelvoorkomende fouten

- **Handmatig `.avhdx`-bestanden verwijderen in Verkenner om ruimte te maken**: Hiermee verbreek je de checkpoint-keten direct en raak je recente VM-data kwijt. Gebruik altijd `Remove-VMSnapshot` zodat Hyper-V wijzigingen netjes terugschrijft.
- **Slechts enkele megabytes vrijmaken en direct `Resume-VM` uitvoeren**: De VM schrijft direct weer weg en schiet binnen seconden opnieuw in `Paused-Critical`. Zorg voor structurele vrije ruimte of breid het volume eerst uit.
- **Saved State zomaar verwijderen zonder noodzaak**: Gebruik `Remove-VMSavedState -VMName "App01"` uitsluitend als laatste redmiddel wanneer het opgeslagen geheugenbestand aantoonbaar corrupt is, want dit komt overeen met het plotseling uittrekken van de stekker.
- **Geen monitoring op vrije ruimte van VM-volumes en CSV's**: Stel altijd waarschuwingen in bij 80% en 90% volumebeleg en overweeg Fixed VHDX voor kritieke databases.

## Controle achteraf

- Bevestig met `Get-VM -Name "App01" | Select-Object Name, State, Status` dat de VM weer op `Running` staat.
- Controleer met `Get-Volume` dat het opslagvolume duurzaam voldoende vrije ruimte heeft en met `Get-VMSnapshot -VMName *` dat er geen ongewenste oude checkpoints meer openstaan.
- Controleer het Event Log binnen de gast-VM op eventuele bestandssysteemwaarschuwingen na het hervatten.
