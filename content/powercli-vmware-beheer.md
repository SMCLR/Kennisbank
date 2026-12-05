---
id: powercli-snapshots-beheer
title: VM-snapshots beheren met New-Snapshot, Get-Snapshot en Remove-Snapshot
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Snapshots van VM's maken, opsommen, terugzetten en verwijderen met PowerCLI, inclusief de risico's van lange snapshotketens.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; ESXi 7.0/8.0
version: PowerCLI 13.x tegen vCenter 7.0/8.0; niet live gecontroleerd tegen Broadcom-documentatie
difficulty: gemiddeld
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, snapshot, new-snapshot, get-snapshot, remove-snapshot, set-vm, revert, terugzetten, vmware, esxi, vcenter, quiesce, momentopname]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-connect-viserver-sessies, powercli-inventaris-cmdlets, powercli-massale-acties-whatif-confirm, esxi-snapshots-cli-vim-cmd]
rights: Rechten voor snapshots (maken, terugzetten, verwijderen) op de VM in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een snapshot legt de toestand van een VM vast, zodat je na een wijziging (patch, update) kunt terugkeren. Met PowerCLI doe je dit scriptbaar en voor meerdere VM's tegelijk.

## Wanneer gebruik je dit?

- Vlak voor een patch of configuratiewijziging op een VM.
- Je wilt weten welke snapshots er bestaan en hoe groot ze zijn.
- Je ruimt een snapshot op nadat een wijziging geslaagd is.

## Commando's

Bekijken (alleen lezen):

```powershell safe
Get-Snapshot -VM (Get-VM -Name "app01")
Get-VM | Get-Snapshot | Select-Object VM, Name, Created, SizeGB
```

Snapshot maken en terugzetten (wijzigt iets):

```powershell change
New-Snapshot -VM (Get-VM -Name "app01") -Name "voor-patch-2026-12" -Description "Voor maandelijkse patch, CHG-1042" -Memory:$false -Quiesce:$true
$snap = Get-Snapshot -VM (Get-VM -Name "app01") -Name "voor-patch-2026-12"
Set-VM -VM (Get-VM -Name "app01") -Snapshot $snap -Confirm:$true
```

Snapshot verwijderen (daarna kun je niet meer terug naar dat punt):

```powershell danger
Get-Snapshot -VM (Get-VM -Name "app01") -Name "voor-patch-2026-12" | Remove-Snapshot -Confirm:$true
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Name`, `-Description` | Naam en omschrijving; zet een wijzigingsnummer in de omschrijving |
| `-Memory` | Geheugentoestand meenemen; `$false` is sneller en kleiner |
| `-Quiesce` | Gastbestandssysteem laten bevriezen; vereist werkende VMware Tools |
| `Set-VM -Snapshot` | Zet de VM terug naar de opgegeven snapshot |
| `Remove-Snapshot -RemoveChildren` | Verwijdert ook onderliggende snapshots |

## Voorbeeld

Snapshot voor een patch op `app01` en daarna controleren.

```powershell change
New-Snapshot -VM (Get-VM -Name "app01") -Name "voor-patch-2026-12" -Description "CHG-1042" -Quiesce:$true
Get-Snapshot -VM (Get-VM -Name "app01") | Select-Object Name, Created, SizeGB
```

## Verwachte uitvoer

Voorbeeld (waarden verschillen):

```text output
Name                 Created               SizeGB
----                 -------               ------
voor-patch-2026-12   1-12-2026 09:14:02    0,02
```

## Veelvoorkomende fouten

- Quiesce mislukt: VMware Tools draait niet of de gast ondersteunt het niet; maak de snapshot zonder `-Quiesce` of herstel Tools.
- Verwijderen duurt lang: een grote delta-schijf moet worden teruggeschreven. Plan buiten piekuren.
- Geen rechten: controleer de rol van het account op de VM.

## Controle achteraf

Voer `Get-Snapshot` opnieuw uit. Na verwijderen moet de snapshot weg zijn; controleer in vCenter dat er geen taak met fout staat.

## Waarschuwingen

> [!WAARSCHUWING] Een snapshot is geen back-up. Lange snapshotketens kosten prestaties en datastore-ruimte. Verwijder snapshots zodra de wijziging gecontroleerd is.

> [!GEVAAR] Terugzetten met `Set-VM -Snapshot` gooit alle wijzigingen na de snapshot weg. Controleer eerst naam en datum van de snapshot.

---
id: powercli-snapshots-ouder-dan-rapport
title: Snapshots ouder dan X dagen rapporteren met PowerCLI
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Een rapport van alle VM-snapshots ouder dan een drempel in dagen, met grootte, zodat je vergeten snapshots opspoort zonder iets te verwijderen.
kind: script
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, PowerShell]
tags: [powercli, snapshot, rapport, ouder dan, oude snapshots, csv, vmware, opschonen, get-snapshot]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-snapshots-beheer, powercli-rapport-vm-inventaris-csv, vmware-snapshot-beleid]
rights: Alleen-lezen rechten in vCenter volstaan
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Vergeten snapshots groeien en vertragen VM's. Dit script rapporteert ze alleen; het verwijdert niets.

## Wanneer gebruik je dit?

- Wekelijks als onderdeel van de health-check.
- Voor je een datastore-ruimtetekort onderzoekt.

## Commando's

```powershell safe
$dagen = 7
$grens = (Get-Date).AddDays(-$dagen)
Get-VM | Get-Snapshot |
  Where-Object { $_.Created -lt $grens } |
  Select-Object VM, Name, Created, SizeGB, Description |
  Sort-Object Created |
  Export-Csv -Path "C:\Rapporten\snapshots-oud.csv" -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `$dagen` | Drempel in dagen; kies conform het snapshotbeleid |
| `Created` | Aanmaakmoment van de snapshot |
| `SizeGB` | Grootte van de snapshot in GB |
| `Export-Csv -NoTypeInformation` | Schrijft CSV zonder typeregel |

## Voorbeeld

Drempel 7 dagen, map `C:\Rapporten` bestaat al. Na afloop bekijk je de eerste regels.

```powershell safe
Import-Csv "C:\Rapporten\snapshots-oud.csv" | Select-Object -First 5
```

## Verwachte uitvoer

```text output
VM     Name                Created              SizeGB
--     ----                -------              ------
app01  voor-patch-2026-11  20-11-2026 08:00:11  4,3
```

## Veelvoorkomende fouten

- Leeg bestand: er zijn geen oude snapshots, of je bent niet verbonden (`Connect-VIServer`).
- Pad bestaat niet: maak de map eerst aan.
- Datumnotatie in de CSV hangt af van de regio-instelling van de beheerder.

## Controle achteraf

Open de CSV, controleer het aantal regels en vergelijk een snapshot met vCenter.

## Waarschuwingen

> [!LET OP] Verwijder snapshots niet automatisch op basis van dit rapport. Een snapshot kan bewust bewaard zijn; neem eerst contact op met de VM-eigenaar.

---
id: powercli-new-harddisk-toevoegen
title: Een virtuele schijf toevoegen met New-HardDisk
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Een extra virtuele schijf aan een VM toevoegen of vergroten met New-HardDisk en Set-HardDisk, met aandachtspunten voor het gastbesturingssysteem.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; ESXi 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, new-harddisk, set-harddisk, get-harddisk, schijf, vmdk, thin, thick, uitbreiden, vmware, datastore]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-inventaris-cmdlets, powercli-vm-cpu-ram-wijzigen, vsphere-vmfs-capaciteit-thin-provisioning]
rights: Rechten om virtuele schijven toe te voegen en datastore-ruimte te gebruiken
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Extra opslag aan een VM geven zonder de vSphere Client te openen. Het gastbesturingssysteem moet de nieuwe ruimte daarna zelf in gebruik nemen.

## Wanneer gebruik je dit?

- Een applicatie heeft een aparte data-schijf nodig.
- Een bestaande schijf is vol en moet groter.

## Commando's

Bekijken:

```powershell safe
Get-VM -Name "app01" | Get-HardDisk | Select-Object Name, CapacityGB, StorageFormat, Filename
Get-Datastore | Select-Object Name, FreeSpaceGB
```

Toevoegen of vergroten:

```powershell change
New-HardDisk -VM (Get-VM -Name "app01") -CapacityGB 50 -StorageFormat Thin -Datastore (Get-Datastore -Name "DS-PROD-01")
Get-HardDisk -VM (Get-VM -Name "app01") -Name "Hard disk 2" | Set-HardDisk -CapacityGB 80 -Confirm:$true
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-CapacityGB` | Grootte in GB |
| `-StorageFormat` | `Thin`, `Thick` of `EagerZeroedThick` |
| `-Datastore` | Datastore voor de nieuwe schijf |
| `Set-HardDisk -CapacityGB` | Nieuwe, grotere grootte; verkleinen wordt niet ondersteund |

## Voorbeeld

Een 50 GB thin-schijf op `DS-PROD-01` voor `app01`, gevolgd door controle met `Get-HardDisk`.

## Verwachte uitvoer

```text output
Name        CapacityGB  StorageFormat
----        ----------  -------------
Hard disk 2 50          Thin
```

## Veelvoorkomende fouten

- Onvoldoende ruimte op de datastore: controleer `FreeSpaceGB` en thin-overcommit.
- Vergroten met een snapshot aanwezig: dit kan geweigerd worden; verwijder eerst de snapshot indien toegestaan.
- Schijf zichtbaar in vCenter maar niet in de gast: partitie en bestandssysteem in de gast moeten nog worden aangemaakt of vergroot.

## Controle achteraf

Controleer met `Get-HardDisk` en in het gastbesturingssysteem (Schijfbeheer of `lsblk`).

## Waarschuwingen

> [!LET OP] Een vergrote schijf kun je niet verkleinen. Controleer de gewenste grootte voor je `Set-HardDisk` uitvoert en maak zo nodig eerst een back-up.

---
id: powercli-move-vm-vmotion
title: Een VM verplaatsen met Move-VM (vMotion en Storage vMotion)
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: VM's live naar een andere host of datastore migreren met Move-VM en de voorwaarden controleren voordat je start.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; ESXi 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, move-vm, vmotion, storage vmotion, migratie, host, datastore, vmware, esxi, cluster]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-vmotion-netwerk-diagnose, vsphere-evc-cpu-compatibiliteit, powercli-host-onderhoudsmodus]
rights: Rechten voor migratie van VM's in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

`Move-VM` verplaatst een VM naar een andere host (vMotion) of datastore (Storage vMotion), terwijl de VM kan blijven draaien.

## Wanneer gebruik je dit?

- Een host moet in onderhoud.
- Een datastore raakt vol en VM's moeten naar een andere.
- Je wilt belasting verdelen.

## Commando's

Voorwaarden controleren:

```powershell safe
Get-VM -Name "app01" | Select-Object Name, PowerState, VMHost
Get-VMHost | Select-Object Name, ConnectionState, PowerState
Get-Datastore | Select-Object Name, FreeSpaceGB
```

Verplaatsen:

```powershell change
Move-VM -VM (Get-VM -Name "app01") -Destination (Get-VMHost -Name "esx02.lab.local")
Move-VM -VM (Get-VM -Name "app01") -Datastore (Get-Datastore -Name "DS-PROD-02")
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-VM` | VM(s) die verplaatst worden |
| `-Destination` | Doelhost, cluster of map |
| `-Datastore` | Doeldatastore (Storage vMotion) |
| `-RunAsync` | Geeft direct een taak terug zonder te wachten |

## Voorbeeld

`app01` van `esx01.lab.local` naar `esx02.lab.local`. Controleer daarna de host.

## Verwachte uitvoer

```text output
Name   PowerState  VMHost
----   ----------  ------
app01  PoweredOn   esx02.lab.local
```

## Veelvoorkomende fouten

- CPU-incompatibiliteit tussen hosts: zie het EVC-artikel.
- vMotion-netwerk ontbreekt of is niet bereikbaar: zie het vMotion-netwerkartikel.
- VM heeft een gekoppelde ISO of lokaal apparaat op een niet-gedeelde plek: koppel dit los.
- Doeldatastore heeft te weinig ruimte.

## Controle achteraf

Controleer `VMHost` of de datastore van de VM, en of de applicatie in de gast bereikbaar is.

## Waarschuwingen

> [!LET OP] Verplaats nooit veel VM's tegelijk via een lus zonder `-WhatIf` en zonder te letten op netwerk- en storagebelasting. Beperk het aantal gelijktijdige migraties.

---
id: powercli-host-onderhoudsmodus
title: ESXi-host in onderhoudsmodus zetten met Set-VMHost
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Een host met PowerCLI in en uit maintenance mode zetten, met controle op draaiende VM's, DRS en HA.
kind: procedure
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; ESXi 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, set-vmhost, maintenance mode, onderhoudsmodus, evacuate, drs, ha, esxi, patchen, vmware]
wp: [B1-K1-W3, B1-K2-W2]
related: [esxi-host-onderhoudsprocedure-checklist, powercli-move-vm-vmotion, vsphere-ha-admission-control-capaciteit]
rights: Rechten om hosts in onderhoud te zetten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een host veilig leegmaken voor onderhoud: VM's gaan naar andere hosts en de host accepteert geen nieuwe VM's meer.

## Wanneer gebruik je dit?

- Patchen, firmware-update of hardwarevervanging.
- Voor een herstart van de host.

## Commando's

Controle vooraf:

```powershell safe
Get-VMHost -Name "esx01.lab.local" | Select-Object Name, ConnectionState, Version
Get-VMHost -Name "esx01.lab.local" | Get-VM | Select-Object Name, PowerState
Get-Cluster | Select-Object Name, DrsEnabled, DrsAutomationLevel, HAEnabled
```

In en uit onderhoudsmodus:

```powershell change
Set-VMHost -VMHost (Get-VMHost -Name "esx01.lab.local") -State Maintenance -Evacuate
Set-VMHost -VMHost (Get-VMHost -Name "esx01.lab.local") -State Connected
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-State Maintenance` | Zet de host in onderhoudsmodus |
| `-State Connected` | Haalt de host uit onderhoudsmodus |
| `-Evacuate` | Verplaatst draaiende VM's automatisch; werkt in een DRS-cluster met volledig geautomatiseerd niveau |

## Voorbeeld

`esx01.lab.local` in een cluster met DRS en voldoende vrije capaciteit op `esx02` en `esx03`.

## Verwachte uitvoer

```text output
Name              ConnectionState
----              ---------------
esx01.lab.local   Maintenance
```

## Veelvoorkomende fouten

- Taak blijft hangen: een VM kan niet gemigreerd worden (lokale ISO, CPU-mismatch, te weinig capaciteit).
- Zonder DRS verplaats je VM's eerst zelf met `Move-VM`.
- HA admission control blokkeert: te weinig reservecapaciteit in het cluster.

## Controle achteraf

Controleer `ConnectionState` en dat er geen VM's meer op de host draaien. Na onderhoud: weer `Connected` en eventueel VM's terug laten verdelen.

## Waarschuwingen

> [!WAARSCHUWING] Zet nooit twee hosts tegelijk in onderhoud zonder te controleren of het cluster de belasting en HA-reserve aankan.

---
id: powercli-get-stat-prestaties
title: Prestatiegegevens opvragen met Get-Stat
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: CPU-, geheugen- en schijfstatistieken van VM's en hosts ophalen met Get-Stat en daaruit een eenvoudig rapport maken.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, get-stat, prestaties, performance, cpu, geheugen, metrics, vmware, statistieken, rapport]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-performance-troubleshooting-esxtop, powercli-inventaris-cmdlets, vsphere-capaciteitsrapportage]
rights: Alleen-lezen rechten; beschikbaarheid van historie hangt af van de statistiekniveaus in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

`Get-Stat` haalt prestatiemetingen op uit vCenter. Je gebruikt het voor trendanalyse en voor rapportages over CPU- en geheugengebruik.

## Wanneer gebruik je dit?

- Een gebruiker meldt een trage VM en je wilt de afgelopen uren bekijken.
- Je maakt een capaciteitsrapport over een periode.

## Commando's

```powershell safe
Get-Stat -Entity (Get-VM -Name "app01") -Stat "cpu.usage.average" -Start (Get-Date).AddHours(-24) -IntervalMins 5
Get-Stat -Entity (Get-VM -Name "app01") -Stat "mem.usage.average" -Realtime -MaxSamples 15
Get-StatType -Entity (Get-VM -Name "app01") | Select-Object -First 20
```

Gemiddelde berekenen:

```powershell safe
Get-Stat -Entity (Get-VM -Name "app01") -Stat "cpu.usage.average" -Start (Get-Date).AddDays(-7) |
  Measure-Object -Property Value -Average -Maximum
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Entity` | VM, host of cluster |
| `-Stat` | Metriek, bijvoorbeeld `cpu.usage.average` of `mem.usage.average` |
| `-Start`, `-Finish` | Periode |
| `-IntervalMins` | Gewenst interval; moet passen bij de opgeslagen intervallen |
| `-Realtime` | Realtime-gegevens (kort venster) |
| `-MaxSamples` | Maximaal aantal metingen |

## Voorbeeld

CPU-gebruik van `app01` over 7 dagen: gemiddelde en piek.

## Verwachte uitvoer

```text output
Count    : 2016
Average  : 18,4
Maximum  : 92,1
Property : Value
```

## Veelvoorkomende fouten

- Geen gegevens: de VM stond uit, de periode valt buiten de bewaartermijn of het statistiekniveau bevat de metriek niet.
- Metriek bestaat niet: controleer de naam met `Get-StatType`.
- Zeer lange periodes met kleine intervallen geven grote, trage query's.

## Controle achteraf

Vergelijk een uitschieter met de grafiek in de vSphere Client voor dezelfde periode.

## Waarschuwingen

> [!INFO] Welke metrieken en hoe lang historie beschikbaar is, hangt van de vCenter-instellingen af. Controleer dit in jouw omgeving.

> [!VERIFIEER] Beschikbare metriekennamen en intervallen per versie niet live gecontroleerd; bevestig met `Get-StatType`.

---
id: powercli-rapport-datastore-gebruik
title: Datastore-gebruik rapporteren met Get-Datastore
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Een rapport van capaciteit, vrije ruimte en percentage gebruikt per datastore, gesorteerd op de volste, met export naar CSV.
kind: script
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, PowerShell]
tags: [powercli, datastore, get-datastore, capaciteit, vrije ruimte, rapport, csv, vmfs, nfs, vmware]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-inventaris-cmdlets, vsphere-vmfs-capaciteit-thin-provisioning, vsphere-capaciteitsrapportage]
rights: Alleen-lezen rechten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Snel zien welke datastores bijna vol zijn, zodat je op tijd opschoont of uitbreidt.

## Wanneer gebruik je dit?

- Dagelijkse of wekelijkse health-check.
- Voor je VM's uitrolt of verplaatst.

## Commando's

```powershell safe
Get-Datastore |
  Select-Object Name, Type, CapacityGB, FreeSpaceGB,
    @{N="GebruiktPct"; E={ [math]::Round((($_.CapacityGB - $_.FreeSpaceGB) / $_.CapacityGB) * 100, 1) }} |
  Sort-Object GebruiktPct -Descending |
  Format-Table -AutoSize
```

Export:

```powershell safe
Get-Datastore | Select-Object Name, CapacityGB, FreeSpaceGB |
  Export-Csv -Path "C:\Rapporten\datastores.csv" -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `CapacityGB` | Totale capaciteit |
| `FreeSpaceGB` | Vrije ruimte |
| `@{N=...;E=...}` | Berekende eigenschap voor het percentage gebruikt |

## Voorbeeld

Twee datastores; de volste staat bovenaan.

## Verwachte uitvoer

```text output
Name        Type  CapacityGB FreeSpaceGB GebruiktPct
----        ----  ---------- ----------- -----------
DS-PROD-01  VMFS  2047,8     212,4       89,6
DS-PROD-02  VMFS  2047,8     1103,2      46,1
```

## Veelvoorkomende fouten

- Deling door nul: een datastore met capaciteit 0 (bijvoorbeeld niet bereikbaar); filter die eruit.
- Thin provisioning: vrije ruimte zegt niets over de geprovisioneerde ruimte; zie het VMFS-artikel.

## Controle achteraf

Vergelijk een datastore met de weergave in vCenter.

## Waarschuwingen

> [!LET OP] Houd vrije ruimte aan voor snapshots en swap-bestanden. Stel een drempel vast (bijvoorbeeld 20 procent vrij) in je beleid.

---
id: powercli-invoke-vmscript
title: Invoke-VMScript: een script in een gast-VM uitvoeren
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Met Invoke-VMScript via VMware Tools een commando in een gastbesturingssysteem uitvoeren, met voorwaarden, rechten en risico's.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; VMware Tools in de gast
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, VMware Tools]
tags: [powercli, invoke-vmscript, gast, guest, vmware tools, script, powershell, bash, vmware, automatisering]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-credentials-veilig, powercli-rapport-vmware-tools-status, powercli-troubleshooting-diagnosepad]
rights: Rechten voor gastbewerkingen in vCenter en een gastaccount met uitvoerrechten
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een commando in de gast uitvoeren zonder RDP of SSH, via VMware Tools. Handig bij VM's zonder netwerkverbinding.

## Wanneer gebruik je dit?

- Een gast is niet bereikbaar over het netwerk, maar Tools draait wel.
- Je moet een kleine controle in meerdere gasten doen.

## Commando's

Voorwaarde controleren:

```powershell safe
Get-VM -Name "app01" | Select-Object Name, PowerState, @{N="Tools"; E={ $_.ExtensionData.Guest.ToolsRunningStatus }}
```

Script uitvoeren:

```powershell change
$cred = Get-Credential
Invoke-VMScript -VM (Get-VM -Name "app01") -ScriptText "hostname; Get-Date" -ScriptType PowerShell -GuestCredential $cred
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-ScriptText` | De tekst van het script of commando |
| `-ScriptType` | `PowerShell`, `Bat` of `Bash` |
| `-GuestCredential` | Account binnen het gastbesturingssysteem |
| `-VM` | Doel-VM |

## Voorbeeld

`hostname` en datum opvragen in een Windows-gast. Het resultaat bevat `ScriptOutput` en `ExitCode`.

## Verwachte uitvoer

```text output
ScriptOutput                       ExitCode
------------                       --------
APP01...                           0
```

## Veelvoorkomende fouten

- Tools draaien niet of zijn verouderd: de aanroep mislukt.
- Verkeerde gastcredentials: controleer het account in de gast, niet in vCenter.
- Netwerkverbinding vanaf de PowerCLI-machine naar de ESXi-host van de VM wordt geblokkeerd, bijvoorbeeld door een firewall.

## Controle achteraf

Controleer `ExitCode` en de uitvoer. Controleer in de gast dat een wijzigend commando echt is toegepast.

## Waarschuwingen

> [!WAARSCHUWING] Zet gastwachtwoorden nooit in het script. Gebruik een veilige methode (zie het credentials-artikel). Een commando in de gast heeft de rechten van het gastaccount.

> [!VERIFIEER] Exacte netwerkvereisten en gedrag per PowerCLI- en vSphere-versie niet live gecontroleerd.

---
id: powercli-get-view-concept
title: Get-View en ExtensionData: het vSphere API-object achter een cmdlet
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Uitleg van Get-View en de eigenschap ExtensionData voor eigenschappen die gewone cmdlets niet tonen, en waarom Get-View sneller kan zijn bij grote omgevingen.
kind: concept
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, vSphere API]
tags: [powercli, get-view, extensiondata, vsphere api, view, snelheid, property, vmware, prestaties]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-inventaris-cmdlets, powercli-rapport-vmware-tools-status, powercli-get-esxcli-v2]
rights: Alleen-lezen rechten
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

PowerCLI-cmdlets geven vereenvoudigde objecten. Daaronder zit het vSphere API-object. Via `ExtensionData` of `Get-View` bereik je eigenschappen die niet als eigen kolom zijn uitgebracht.

## Wanneer gebruik je dit?

- Een eigenschap ontbreekt in de uitvoer van `Get-VM`.
- Je werkt met honderden VM's en wilt alleen enkele eigenschappen ophalen.

## Commando's

```powershell safe
$vm = Get-VM -Name "app01"
$vm.ExtensionData.Guest.ToolsVersionStatus
$vm.ExtensionData.Config.Hardware.NumCPU
Get-View -ViewType VirtualMachine -Property Name, Runtime.PowerState |
  Select-Object Name, @{N="Power"; E={ $_.Runtime.PowerState }}
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ExtensionData` | Onderliggend API-object van een cmdlet-resultaat |
| `Get-View -ViewType` | Haalt API-objecten van een type op |
| `-Property` | Beperkt de opgehaalde eigenschappen, wat sneller is |

## Voorbeeld

Alle VM's met alleen naam en power state ophalen zonder volledige objecten te laden.

## Verwachte uitvoer

```text output
Name    Power
----    -----
app01   poweredOn
db01    poweredOff
```

## Veelvoorkomende fouten

- Een eigenschapspad klopt niet: bekijk het object met `$vm.ExtensionData | Get-Member`.
- Een ExtensionData-object is een momentopname; ververs met `$vm.ExtensionData.UpdateViewData()` indien nodig.

## Controle achteraf

Vergelijk de waarde met de vSphere Client voor dezelfde VM.

## Waarschuwingen

> [!LET OP] Via API-objecten kun je ook wijzigen, maar dat omzeilt de gebruiksvriendelijke cmdlets. Gebruik Get-View in beheerscripts bij voorkeur alleen om te lezen.

---
id: powercli-get-esxcli-v2
title: Get-EsxCli -V2: esxcli-opdrachten via PowerCLI uitvoeren
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Met Get-EsxCli -V2 de esxcli-namespaces van een ESXi-host vanuit PowerCLI aanroepen, zonder SSH in te schakelen, met leesvoorbeelden.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0; ESXi 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, ESXi]
tags: [powercli, get-esxcli, esxcli, v2, esxi, host, invoke, namespace, vmware, geen ssh]
wp: [B1-K1-W3, B1-K2-W2]
related: [esxi-cli-esxcli-vim-cmd, esxi-ssh-shell-inschakelen-risicos, powercli-get-view-concept]
rights: Rechten op de host; voor wijzigingen administratorrechten
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Dezelfde esxcli-functies gebruiken als op de host, maar vanuit PowerCLI en via vCenter, zodat SSH op de host uit kan blijven.

## Wanneer gebruik je dit?

- Je wilt NIC's, versie of netwerkinstellingen van meerdere hosts uitlezen.
- Je wilt SSH niet inschakelen.

## Commando's

Alleen lezen:

```powershell safe
$esxcli = Get-EsxCli -VMHost (Get-VMHost -Name "esx01.lab.local") -V2
$esxcli.system.version.get.Invoke()
$esxcli.network.nic.list.Invoke()
$esxcli.system.hostname.get.Invoke()
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-V2` | Nieuwe interface met named parameters; elke opdracht eindigt op `.Invoke()` |
| Namespace-pad | Spiegelt de esxcli-opdracht, bijvoorbeeld `system.version.get` |

## Voorbeeld

Versie en fysieke NIC's van `esx01.lab.local` ophalen.

## Verwachte uitvoer

```text output
Product : VMware ESXi
Version : 8.0.2
```

## Veelvoorkomende fouten

- Opdracht niet gevonden: de namespace bestaat niet op die versie; controleer met `$esxcli | Get-Member`.
- Argumenten: bij V2 maak je een set argumenten met `.CreateArgs()` voor opdrachten met parameters.
- Wijzigende opdrachten kun je hier ook uitvoeren; wees voorzichtig.

## Controle achteraf

Vergelijk met de uitvoer van dezelfde esxcli-opdracht in een SSH-sessie of DCUI.

## Waarschuwingen

> [!WAARSCHUWING] Opdrachten met `set`, `remove` of `add` wijzigen de host. Test ze eerst op een labhost.

> [!VERIFIEER] Beschikbare namespaces verschillen per ESXi-versie; niet live gecontroleerd.

---
id: powercli-error-handling-scripts
title: Foutafhandeling in PowerCLI-scripts: try/catch, ErrorAction en logging
category: automatisering
subcategory: VMware PowerCLI en beheer
description: PowerCLI-scripts robuust maken met try/catch, -ErrorAction Stop, de eindstatus van taken en een eenvoudig logbestand.
kind: concept
platform: VMware PowerCLI 13.x; PowerShell 5.1 of 7
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, PowerShell]
tags: [powercli, foutafhandeling, error handling, try catch, erroraction, logging, script, robuust, vmware, transcript]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-script-sjabloon, powercli-massale-acties-whatif-confirm, powercli-troubleshooting-diagnosepad]
rights: Geen extra rechten; schrijfrechten op de logmap
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een script dat stil doorgaat na een fout kan schade aanrichten. Met `-ErrorAction Stop` en `try/catch` stopt of herstelt een script gecontroleerd.

## Wanneer gebruik je dit?

- Elk script dat wijzigt of geautomatiseerd draait.
- Als je een mislukte VM-actie wilt loggen en door wilt gaan met de volgende.

## Commando's

```powershell change
$log = "C:\Rapporten\script.log"
foreach ($naam in "app01","app02") {
  try {
    $vm = Get-VM -Name $naam -ErrorAction Stop
    Stop-VMGuest -VM $vm -Confirm:$false -ErrorAction Stop
    Add-Content -Path $log -Value "$(Get-Date -Format s) OK $naam"
  }
  catch {
    Add-Content -Path $log -Value "$(Get-Date -Format s) FOUT $naam : $($_.Exception.Message)"
  }
}
```

Transcript van de sessie:

```powershell safe
Start-Transcript -Path "C:\Rapporten\transcript.txt" -Append
Stop-Transcript
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-ErrorAction Stop` | Maakt van een fout een terminerende fout, zodat `catch` werkt |
| `$_.Exception.Message` | Foutmelding in het catch-blok |
| `Start-Transcript` | Legt de sessie vast in een tekstbestand |

## Voorbeeld

Twee VM's afsluiten; als `app02` niet bestaat, staat de fout in het log en gaat het script door.

## Verwachte uitvoer

```text output
2026-12-01T09:00:03 OK app01
2026-12-01T09:00:04 FOUT app02 : (foutmelding van PowerCLI)
```

## Veelvoorkomende fouten

- `catch` wordt niet bereikt: `-ErrorAction Stop` ontbreekt.
- Het script gaat door na een verbindingsfout: controleer eerst of `Connect-VIServer` slaagde.
- Wachtwoorden in logbestanden: log nooit credentials.

## Controle achteraf

Lees het logbestand na en controleer in vCenter of de acties echt zijn uitgevoerd.

## Waarschuwingen

> [!LET OP] Test een wijzigend script eerst met `-WhatIf` waar dat ondersteund wordt en op een testomgeving.

---
id: powercli-script-sjabloon
title: Sjabloon voor een PowerCLI-script (doel, rechten, parameters, risico's)
category: automatisering
subcategory: VMware PowerCLI en beheer
description: Een herbruikbaar scriptsjabloon met kopblok, parameters, verbinding, foutafhandeling en opruimen, volgens de vorm van deze kennisbank.
kind: template
platform: VMware PowerCLI 13.x; PowerShell 5.1 of 7
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, PowerShell]
tags: [powercli, sjabloon, template, script, parameters, kopblok, vmware, standaard, documentatie, ps1]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-error-handling-scripts, powercli-credentials-veilig, powercli-connect-viserver-sessies]
rights: Afhankelijk van wat het script doet; benoem dit in het kopblok
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Elk script krijgt dezelfde opbouw, zodat een collega snel ziet wat het doet, wat het nodig heeft en wat het kan beschadigen.

## Wanneer gebruik je dit?

- Je schrijft een nieuw beheerscript voor vCenter.
- Je wilt bestaande scripts uniformeren.

## Commando's

Sjabloon (dit voorbeeld leest alleen; vul wijzigende stappen zelf in):

```powershell safe
<#
.SYNOPSIS
  Doel: een zin die zegt wat het script doet.
.DESCRIPTION
  Rechten: welke vCenter-rol nodig is.
  Risico's: wat kan er misgaan; wijzigt het script iets?
.PARAMETER Server
  vCenter- of ESXi-naam.
.NOTES
  Auteur, datum, versie, wijzigingsnummer.
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [Parameter(Mandatory)] [string] $Server,
  [string] $Uitvoer = "C:\Rapporten\uitvoer.csv"
)
$ErrorActionPreference = "Stop"
try {
  Connect-VIServer -Server $Server | Out-Null
  Get-VM | Select-Object Name, PowerState | Export-Csv $Uitvoer -NoTypeInformation -Encoding UTF8
}
catch { Write-Error $_.Exception.Message }
finally { Disconnect-VIServer -Server * -Confirm:$false -ErrorAction SilentlyContinue }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `SupportsShouldProcess` | Maakt `-WhatIf` en `-Confirm` mogelijk in eigen functies |
| `Mandatory` | Verplichte parameter |
| `finally` | Wordt altijd uitgevoerd; sluit de sessie |

## Voorbeeld

Het script uitvoeren met `.\rapport-vm.ps1 -Server vcenter01.lab.local`.

## Verwachte uitvoer

```text output
(geen uitvoer; het bestand C:\Rapporten\uitvoer.csv is gemaakt)
```

## Veelvoorkomende fouten

- Een wijzigend commando in het script wordt niet door `-WhatIf` afgedekt: gebruik `ShouldProcess` of wrap de actie.
- Hardcoded wachtwoorden: gebruik een veilige methode.

## Controle achteraf

Controleer het uitvoerbestand en dat de sessie is verbroken.

## Waarschuwingen

> [!LET OP] Vul het kopblok altijd volledig in, vooral Rechten en Risico's. Een script zonder die gegevens hoort niet in productie.

---
id: powercli-geplande-rapportage-task-scheduler
title: Een PowerCLI-rapport plannen met Windows Task Scheduler
category: automatisering
subcategory: VMware PowerCLI en beheer
description: Een PowerCLI-rapportscript dagelijks laten draaien met Register-ScheduledTask, met aandachtspunten voor het serviceaccount en credentials.
kind: procedure
platform: Windows Server of Windows 10/11; VMware PowerCLI 13.x
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, Windows, Task Scheduler]
tags: [powercli, task scheduler, taakplanner, register-scheduledtask, rapport, plannen, dagelijks, serviceaccount, vmware, automatisering]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-credentials-veilig, powercli-script-sjabloon, powercli-rapport-vm-inventaris-csv]
rights: Beheerdersrechten op de beheerhost; een serviceaccount met leesrechten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een rapport (bijvoorbeeld snapshots ouder dan 7 dagen) elke ochtend automatisch laten maken zonder dat iemand een script start.

## Wanneer gebruik je dit?

- Vaste dagelijkse of wekelijkse controle.
- Je wilt de uitvoer als CSV naar een gedeelde map schrijven.

## Commando's

Controleren (alleen lezen):

```powershell safe
Get-ScheduledTask -TaskName "PowerCLI-Rapport" -ErrorAction SilentlyContinue
```

Taak registreren (wijzigt de beheerhost):

```powershell change admin
$actie = New-ScheduledTaskAction -Execute "powershell.exe" -Argument '-NoProfile -ExecutionPolicy RemoteSigned -File "C:\Scripts\rapport-snapshots.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At 06:30
Register-ScheduledTask -TaskName "PowerCLI-Rapport" -Action $actie -Trigger $trigger -Description "Dagelijks snapshotrapport"
```

Taak verwijderen:

```powershell danger admin
Unregister-ScheduledTask -TaskName "PowerCLI-Rapport" -Confirm:$true
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `New-ScheduledTaskAction` | Wat er wordt gestart |
| `New-ScheduledTaskTrigger -Daily -At` | Tijdstip van uitvoering |
| `-User` / `-RunLevel` | Account en verhoging van de taak (optioneel bij `Register-ScheduledTask`) |

## Voorbeeld

Elke dag om 06:30 het script `C:\Scripts\rapport-snapshots.ps1` draaien. Voer de taak eenmaal handmatig uit met `Start-ScheduledTask` en controleer het resultaat.

## Verwachte uitvoer

```text output
TaskPath  TaskName          State
--------  --------          -----
\         PowerCLI-Rapport  Ready
```

## Veelvoorkomende fouten

- De taak draait maar maakt geen verbinding: het account heeft de opgeslagen credentials niet (bij `Export-Clixml` zijn die gebonden aan gebruiker en machine).
- Het script werkt handmatig maar niet via de taak: de taak draait onder een ander account of zonder netwerktoegang.
- `ExecutionPolicy` blokkeert het script.

## Controle achteraf

Bekijk in Task Scheduler de laatste uitvoertijd en het resultaat, en controleer het uitvoerbestand.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik een eigen serviceaccount met alleen-lezen rechten in vCenter, en sla geen wachtwoord in het script of de taakomschrijving op.


---
id: powercli-tags-toewijzen
title: vSphere-tags aanmaken en toewijzen met PowerCLI
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Tagcategorieen en tags aanmaken en aan VM's koppelen met New-TagCategory, New-Tag en New-TagAssignment, zodat je VM's kunt groeperen en filteren.
kind: command
platform: VMware PowerCLI 13.x; vCenter Server 7.0/8.0
version: PowerCLI 13.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, vSphere]
tags: [powercli, tag, tagging, new-tag, new-tagcategory, new-tagassignment, get-tagassignment, vm, eigenaar, omgeving, vmware]
wp: [B1-K1-W3, B1-K2-W2]
related: [vmware-naamgeving-tagging-beleid, powercli-inventaris-cmdlets, powercli-rapport-vm-inventaris-csv]
rights: Rechten om tags aan te maken en toe te wijzen in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Tags geven VM's extra eigenschappen zoals omgeving, eigenaar of back-upklasse. Het beleid staat in het artikel over naamgeving en tagging; dit artikel toont de uitvoering met PowerCLI.

## Wanneer gebruik je dit?

- Je wilt VM's per omgeving of eigenaar filteren.
- Je wilt een bestaande inventaris achteraf taggen.

## Commando's

Bekijken:

```powershell safe
Get-TagCategory | Select-Object Name, Cardinality
Get-Tag | Select-Object Name, Category
Get-VM -Name "app01" | Get-TagAssignment
```

Aanmaken en toewijzen:

```powershell change
New-TagCategory -Name "Omgeving" -Cardinality Single -EntityType VirtualMachine
New-Tag -Name "Productie" -Category "Omgeving"
New-TagAssignment -Tag (Get-Tag -Name "Productie" -Category "Omgeving") -Entity (Get-VM -Name "app01")
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Cardinality` | `Single`: een tag per object uit deze categorie; `Multiple`: meerdere |
| `-EntityType` | Objecttypen waarop de categorie van toepassing is |
| `New-TagAssignment -Entity` | Het object dat de tag krijgt |

## Voorbeeld

Categorie `Omgeving` met tag `Productie` aan `app01` hangen.

## Verwachte uitvoer

```text output
Tag                       Entity
---                       ------
Omgeving/Productie        app01
```

## Veelvoorkomende fouten

- Een tag bestaat al: controleer eerst met `Get-Tag`.
- Cardinality `Single`: een tweede tag uit dezelfde categorie op hetzelfde object wordt geweigerd.
- Tags werken alleen met vCenter, niet met een losse ESXi-host.

## Controle achteraf

Controleer met `Get-TagAssignment` of in de vSphere Client op de VM.

## Waarschuwingen

> [!TIP] Leg categorienamen vast in het beleid voordat je gaat taggen. Achteraf hernoemen over honderden VM's kost veel tijd.

---
id: vmware-vmrun-scripting-workstation
title: vmrun in een PowerShell-script voor VMware Workstation-labs
category: virtualisatie
subcategory: VMware Workstation
description: Een lab van meerdere Workstation-VM's starten, stoppen en snapshotten met een PowerShell-script rond vmrun, met controle op de uitkomst.
kind: script
platform: VMware Workstation Pro 17.x op Windows 10/11
version: Workstation Pro 17.x; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware Workstation, vmrun, PowerShell]
tags: [vmrun, powershell, script, workstation, lab, snapshot, start, stop, vmx, automatisering, vmware, nogui]
wp: [B1-K1-W3, B1-K2-W2]
related: [vmware-vmrun-commando, vm-snapshot-keten-herstel-consolidatie, vmware-workstation-vm-bestanden-uitleg]
rights: Gebruikersrechten die de VM-bestanden mogen lezen en schrijven
status: practice
errorcodes: []
source: Broadcom TechDocs, VMware Workstation Pro (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een lab van meerdere VM's in een keer in een bekende toestand brengen. De basis van `vmrun` staat in het artikel over het vmrun-commando; hier gaat het om herhaalbare scripts met meerdere VM's.

## Wanneer gebruik je dit?

- Je start elke lesdag hetzelfde lab met drie VM's.
- Je maakt voor een oefening een snapshot van alle VM's.

## Commando's

Lezen:

```powershell safe
$vmrun = "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe"
& $vmrun -T ws list
& $vmrun -T ws listSnapshots "D:\VMs\dc01\dc01.vmx"
```

Starten, snapshot maken, zacht stoppen:

```powershell change
$vmrun = "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe"
$lab = "D:\VMs\dc01\dc01.vmx", "D:\VMs\srv01\srv01.vmx", "D:\VMs\client01\client01.vmx"
foreach ($vmx in $lab) { & $vmrun -T ws start $vmx nogui }
foreach ($vmx in $lab) { & $vmrun -T ws snapshot $vmx "start-oefening-1" }
foreach ($vmx in $lab) { & $vmrun -T ws stop $vmx soft }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-T ws` | Producttype Workstation |
| `start <vmx> nogui` | Start de VM zonder venster |
| `stop <vmx> soft` | Vraagt de gast netjes af te sluiten (vereist Tools) |
| `snapshot <vmx> <naam>` | Maakt een snapshot |
| `$LASTEXITCODE` | Uitkomst van het laatste commando |

## Voorbeeld

Drie VM's starten en pas verder gaan als elk commando `$LASTEXITCODE` gelijk aan 0 geeft.

## Verwachte uitvoer

```text output
Total running VMs: 3
D:\VMs\dc01\dc01.vmx
D:\VMs\srv01\srv01.vmx
D:\VMs\client01\client01.vmx
```

## Veelvoorkomende fouten

- Pad met spaties: zet het pad tussen aanhalingstekens.
- De VM is al gestart of in gebruik (vergrendeld): controleer met `list`.
- `stop soft` werkt niet zonder VMware Tools; gebruik dan `hard` alleen als het kan.

## Controle achteraf

Gebruik `list` en `listSnapshots` om het resultaat te zien.

## Waarschuwingen

> [!LET OP] `stop ... hard` is als de stekker eruit trekken; gebruik het alleen in een lab of als zacht stoppen mislukt.

> [!VERIFIEER] Opties per vmrun-versie niet live gecontroleerd; controleer met `vmrun` zonder argumenten.

---
id: vmware-vm-inventaris-documentatie-sjabloon
title: Sjabloon voor VM-inventaris en documentatie
category: ontwerp
subcategory: VMware documentatie
description: Een invulbaar sjabloon om per VMware-VM de gegevens vast te leggen die een beheerder nodig heeft: eigenaar, resources, netwerk, back-up en afhankelijkheden.
kind: template
platform: VMware vSphere 7.0/8.0 en VMware Workstation Pro 17.x
version: Algemeen sjabloon; productversies invullen per omgeving
difficulty: beginner
tech: [VMware, documentatie]
tags: [sjabloon, template, vm-inventaris, documentatie, vmware, cmdb, eigenaar, back-up, netwerk, ontwerp, beheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-rapport-vm-inventaris-csv, vmware-naamgeving-tagging-beleid, vmware-vm-uitrol-checklist]
rights: Geen
status: general
errorcodes: []
source: Eigen beheerpraktijk (sjabloon) | https://techdocs.broadcom.com/ | general | 2026-12-01
---

## Doel

Elke VM heeft een vaste documentatiekaart. Bij een storing of overdracht weet iedereen wie eigenaar is en wat de VM nodig heeft.

## Wanneer gebruik je dit?

- Bij elke nieuwe VM (zie de uitrol-checklist).
- Bij een periodieke controle van de inventaris.

## Sjabloon

Kopieer en vul in.

```text
VM-naam:                 (volgens naamgevingsbeleid)
Omschrijving / functie:  
Eigenaar (persoon/team): 
Contactpersoon:          
Omgeving:                Productie / Test / Ontwikkeling
Platform / versie:       ESXi 8.0 / vCenter 8.0 of Workstation Pro 17.x
Host of cluster:         
Datastore(s):            
vCPU / RAM / schijven:   
Gastbesturingssysteem:   
VMware Tools:            geinstalleerd ja/nee, versie
IP-adres / VLAN / poortgroep: 
DNS-naam:                
Back-up:                 methode, frequentie, bewaartermijn, laatste restore-test
Snapshotbeleid:          toegestaan ja/nee, maximale leeftijd
Afhankelijkheden:        andere VM's, databases, diensten
Opstartvolgorde:         
Beheerder(s):            
Aanmaakdatum / wijzigingsnummer: 
Einddatum / decommissioning: 
Opmerkingen:             
```

## Voorbeeld

Vul `app01` in met eigenaar team Applicaties, omgeving Productie, 4 vCPU, 16 GB, VLAN 20, dagelijkse back-up met 14 dagen bewaartermijn.

## Veelvoorkomende fouten

- Geen eigenaar vastgelegd: niemand durft de VM later uit te zetten.
- Documentatie en werkelijkheid lopen uiteen: werk het sjabloon bij na elke wijziging.

## Controle achteraf

Vergelijk een steekproef van de kaarten met `Get-VM` of de vSphere Client.

## Waarschuwingen

> [!LET OP] Zet geen wachtwoorden in de inventaris. Verwijs naar een wachtwoordbeheerder.

---
id: esxi-host-onderhoudsprocedure-checklist
title: Onderhoudsprocedure ESXi-host (checklist)
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Stappenlijst voor onderhoud aan een ESXi-host: voorbereiding, onderhoudsmodus, uitvoeren, terugkeren en controle.
kind: procedure
platform: VMware ESXi 7.0/8.0 met vCenter Server 7.0/8.0
version: ESXi 7.0/8.0; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, ESXi, vCenter]
tags: [esxi, onderhoud, maintenance mode, checklist, host, patchen, firmware, vmware, procedure, change]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-host-onderhoudsmodus, vsphere-vlcm-host-update-remediatie, vsphere-ha-admission-control-capaciteit]
rights: Beheerrechten op host en cluster in vCenter
status: general
errorcodes: []
source: Broadcom TechDocs VMware vSphere (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een vaste volgorde voor hostonderhoud, zodat VM's beschikbaar blijven en niets vergeten wordt.

## Wanneer gebruik je dit?

- Patchen, firmware, BIOS, hardwarevervanging of herstart.

## Procedure

Voorbereiding:

1. Wijzigingsverzoek en tijdvenster vastgelegd.
2. Cluster gezond: geen actieve alarmen, HA en DRS aan.
3. Genoeg capaciteit op de overige hosts om de VM's op te vangen.
4. Recente back-ups van kritieke VM's gecontroleerd.
5. VM's met lokale koppelingen (ISO, passthrough) vastgesteld.

Uitvoering:

1. Host in onderhoudsmodus (zie PowerCLI-artikel) en wachten tot VM's verplaatst zijn.
2. Onderhoud uitvoeren (patch, firmware).
3. Host herstarten indien nodig en wachten tot hij weer verbonden is in vCenter.
4. Host uit onderhoudsmodus halen.

Afronding:

1. Controleer versie, verbindingsstatus, storage en netwerk.
2. Laat DRS VM's weer verdelen of verplaats ze handmatig.
3. Leg resultaat en afwijkingen vast.

## Controle achteraf

```powershell safe
Get-VMHost -Name "esx01.lab.local" | Select-Object Name, ConnectionState, Version, Build
Get-VMHost -Name "esx01.lab.local" | Get-VM | Select-Object Name, PowerState
```

## Veelvoorkomende fouten

- Twee hosts tegelijk in onderhoud en geen capaciteit meer.
- Host terug zonder dat storage of netwerk gecontroleerd is.

## Waarschuwingen

> [!WAARSCHUWING] Werk hosts een voor een bij en controleer na elke host het cluster voor je verdergaat.

---
id: vmware-snapshot-beleid
title: Snapshotbeleid voor VMware-omgevingen
category: virtualisatie
subcategory: VMware beleid
description: Een beleid voor wanneer snapshots mogen, hoe lang ze mogen bestaan, wie ze opruimt en hoe je dit bewaakt.
kind: concept
platform: VMware vSphere 7.0/8.0 en VMware Workstation Pro 17.x
version: Algemeen beleid; niet versiespecifiek
difficulty: gemiddeld
tech: [VMware, vSphere]
tags: [snapshot, beleid, policy, bewaartermijn, vmware, esxi, back-up, opschonen, governance]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-snapshots-beheer, powercli-snapshots-ouder-dan-rapport, esxi-snapshots-cli-vim-cmd]
rights: Geen
status: general
errorcodes: []
source: Eigen beheerpraktijk en vSphere-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Snapshots zijn handig als tijdelijk vangnet, maar geen back-up. Een beleid voorkomt dat ze maandenlang blijven staan.

## Wanneer gebruik je dit?

- Bij het opstellen van beheerafspraken.
- Als snapshots prestaties of ruimte bedreigen.

## Voorstel voor beleid

| Onderwerp | Voorbeeldregel (pas aan) |
|---|---|
| Doel | Alleen als terugvalpunt bij een wijziging |
| Maximale leeftijd | Bijvoorbeeld 3 dagen; uitzonderingen schriftelijk |
| Aantal per VM | Bijvoorbeeld maximaal 1 of 2 |
| Naamgeving | `voor-<wijziging>-<datum>`, omschrijving met wijzigingsnummer |
| Verantwoordelijke | De aanvrager van de wijziging |
| Controle | Wekelijks rapport van oude snapshots |
| Uitzonderingen | Databaseservers en grote VM's alleen na overleg |

## Voorbeeld

Een patchvenster op zaterdag: snapshot vrijdag, verwijdering uiterlijk maandag na akkoord van de eigenaar.

## Controle achteraf

Gebruik het rapport uit het artikel over snapshots ouder dan X dagen.

```powershell safe
Get-VM | Get-Snapshot | Where-Object { $_.Created -lt (Get-Date).AddDays(-3) } | Select-Object VM, Name, Created, SizeGB
```

## Veelvoorkomende fouten

- Snapshot als back-up gebruiken.
- Geen eigenaar bij de snapshot: niemand ruimt op.

## Waarschuwingen

> [!LET OP] Back-upsoftware maakt eigen tijdelijke snapshots; reken die niet als beleidsovertreding, maar controleer dat ze weer verdwijnen.

---
id: vmware-vm-decommissioning-procedure
title: Een VMware-VM buiten gebruik stellen (decommissioning)
category: virtualisatie
subcategory: VMware beleid
description: Procedure om een VM gecontroleerd uit te faseren: akkoord, back-up, uitschakelen, wachtperiode en pas daarna definitief verwijderen.
kind: procedure
platform: VMware vSphere 7.0/8.0 met PowerCLI 13.x
version: Algemeen; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, vSphere]
tags: [decommissioning, vm verwijderen, uitfaseren, remove-vm, deletepermanently, vmware, procedure, back-up, afsluiten]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-vm-power-beheer, vmware-vm-inventaris-documentatie-sjabloon, vmware-snapshot-beleid]
rights: Rechten om VM's uit te schakelen en te verwijderen
status: practice
errorcodes: []
source: Broadcom TechDocs en PowerCLI-documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een VM nooit direct verwijderen. Eerst controleren, dan uitzetten, dan een wachtperiode, dan pas definitief weg.

## Wanneer gebruik je dit?

- Een applicatie wordt uitgefaseerd of vervangen.
- Je ruimt vergeten VM's op.

## Procedure

1. Eigenaar bevestigt schriftelijk dat de VM weg mag.
2. Controleer afhankelijkheden, DNS, monitoring en back-ups.
3. Maak een laatste back-up of export.
4. Sluit de VM netjes af en laat hem uitgeschakeld staan gedurende de wachtperiode (bijvoorbeeld 30 dagen).
5. Haal de VM uit monitoring en back-upschema.
6. Verwijder na de wachtperiode de VM met schijven.
7. Werk de inventaris bij, geef IP-adres en licenties vrij.

## Commando's

Uitzetten en controleren:

```powershell change
Stop-VMGuest -VM (Get-VM -Name "oud01") -Confirm:$true
Get-VM -Name "oud01" | Select-Object Name, PowerState, VMHost
```

Definitief verwijderen (wist ook de bestanden op de datastore):

```powershell danger
Remove-VM -VM (Get-VM -Name "oud01") -DeletePermanently -Confirm:$true
```

## Verwachte uitvoer

```text output
Name   PowerState   VMHost
----   ----------   ------
oud01  PoweredOff   esx01.lab.local
```

## Veelvoorkomende fouten

- VM verwijderd terwijl een andere dienst er nog van afhing.
- `Remove-VM` zonder `-DeletePermanently` laat de bestanden op de datastore staan.

## Controle achteraf

Controleer dat de VM niet meer in vCenter staat en dat de map op de datastore is verdwenen.

## Waarschuwingen

> [!GEVAAR] `-DeletePermanently` is niet terug te draaien zonder back-up. Controleer naam en eigenaar nogmaals.

---
id: vsphere-capaciteitsrapportage
title: Capaciteitsrapportage voor vSphere
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Hoe je CPU-, geheugen- en opslagcapaciteit van een vSphere-cluster rapporteert en overcommit en groei beoordeelt.
kind: procedure
platform: VMware vSphere 7.0/8.0 met PowerCLI 13.x
version: Algemeen; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, PowerCLI, vSphere]
tags: [capaciteit, capaciteitsrapportage, vsphere, cluster, overcommit, groei, powercli, vmware, rapport, planning]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-get-stat-prestaties, powercli-rapport-datastore-gebruik, vm-overcommit-rekenvoorbeelden]
rights: Alleen-lezen rechten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs vSphere (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Op tijd zien wanneer een cluster te vol raakt, zodat uitbreiding een planning is en geen noodgreep.

## Wanneer gebruik je dit?

- Maandelijks of per kwartaal.
- Voor een grote uitrol of een aanbesteding.

## Commando's

```powershell safe
Get-VMHost | Select-Object Name, NumCpu, CpuUsageMhz, CpuTotalMhz, MemoryUsageGB, MemoryTotalGB
Get-VM | Measure-Object -Property NumCpu, MemoryGB -Sum
Get-Datastore | Select-Object Name, CapacityGB, FreeSpaceGB
```

## Rapportagestappen

1. Verzamel per host totale en gebruikte CPU en geheugen.
2. Tel de toegewezen vCPU's en RAM van alle VM's.
3. Bereken de overcommit-verhouding (vCPU's per fysieke core, toegewezen RAM ten opzichte van fysiek RAM).
4. Houd rekening met HA-reserve: de capaciteit van de grootste host moet beschikbaar blijven.
5. Voeg trends toe uit `Get-Stat` of een monitoringtool.
6. Rapporteer groei per maand en een verwachte volledigheidsdatum.

## Voorbeeld

Cluster met 3 hosts van 32 cores en 512 GB; 400 toegewezen vCPU's geeft ruwweg 4,2 vCPU's per core over 96 cores. Of dat acceptabel is, hangt af van de belasting.

## Verwachte uitvoer

```text output
Name             NumCpu CpuUsageMhz CpuTotalMhz MemoryUsageGB MemoryTotalGB
esx01.lab.local  32     18400       70400       311,2         511,9
```

## Veelvoorkomende fouten

- HA-reserve vergeten: het cluster lijkt ruim maar kan een hostuitval niet aan.
- Alleen momentopnamen gebruiken in plaats van trends.

## Controle achteraf

Vergelijk de uitkomst met de resourceweergave in de vSphere Client.

## Waarschuwingen

> [!INFO] Een vaste overcommit-norm bestaat niet; die hangt af van de workload. Leg je eigen norm vast in het beleid.

---
id: vsphere-healthcheck-dagelijks-wekelijks
title: Health-check vSphere: dagelijkse en wekelijkse controles
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Een vaste checklist voor dagelijkse en wekelijkse controles van een vSphere-omgeving, met PowerCLI-controles waar mogelijk.
kind: procedure
platform: VMware vSphere 7.0/8.0 met PowerCLI 13.x
version: Algemeen; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, PowerCLI, vSphere]
tags: [health-check, healthcheck, dagelijks, wekelijks, checklist, vsphere, vcenter, monitoring, powercli, vmware, controle]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-snapshots-ouder-dan-rapport, powercli-rapport-datastore-gebruik, powercli-rapport-vmware-tools-status]
rights: Alleen-lezen rechten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs vSphere (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Problemen vinden voor gebruikers ze merken.

## Wanneer gebruik je dit?

- Elke werkdag (kort) en elke week (uitgebreid).

## Dagelijks

1. Staan er actieve alarmen of nieuwe fouten in vCenter?
2. Zijn alle hosts verbonden en niet onverwacht in onderhoud?
3. Datastores onder de drempel voor vrije ruimte?
4. Is de laatste back-up geslaagd?
5. Draaien alle kritieke VM's?

```powershell safe
Get-VMHost | Select-Object Name, ConnectionState, PowerState
Get-Datastore | Where-Object { ($_.FreeSpaceGB / $_.CapacityGB) -lt 0.2 } | Select-Object Name, FreeSpaceGB, CapacityGB
Get-VM | Where-Object { $_.PowerState -ne "PoweredOn" } | Select-Object Name, PowerState
```

## Wekelijks

1. Snapshots ouder dan de drempel (zie het snapshot-rapport).
2. VMware Tools-status en verouderde Tools.
3. Capaciteit en trends (CPU, RAM, opslag).
4. Beschikbare patches en updates voor ESXi en vCenter.
5. Test van een back-up-restore (steekproef).
6. Certificaten en licenties die binnenkort verlopen.
7. Logs en syslog-doorvoer gecontroleerd.

```powershell safe
Get-VM | Get-Snapshot | Where-Object { $_.Created -lt (Get-Date).AddDays(-7) } | Select-Object VM, Name, Created, SizeGB
```

## Verwachte uitvoer

```text output
Name             ConnectionState PowerState
----             --------------- ----------
esx01.lab.local  Connected       PoweredOn
```

## Veelvoorkomende fouten

- Controle wordt overgeslagen bij drukte; plan het vast in.
- Meldingen worden genegeerd omdat er te veel ruis is: ruim alarmen op.

## Controle achteraf

Leg per controle datum, uitkomst en eventuele actie vast.

## Waarschuwingen

> [!TIP] Automatiseer de leescontroles met Task Scheduler (zie dat artikel), maar blijf de uitkomst zelf bekijken.

---
id: vcenter-alarmen-events-concept
title: vCenter-alarmen en events: concept en uitlezen met Get-VIEvent
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Uitleg van het verschil tussen events, taken en alarmen in vCenter en hoe je recente events met PowerCLI uitleest.
kind: concept
platform: VMware vCenter Server 7.0/8.0; VMware PowerCLI 13.x
version: vCenter 7.0/8.0; niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, vCenter, PowerCLI]
tags: [vcenter, alarm, alarmen, events, get-vievent, taken, tasks, monitoring, vmware, melding]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-healthcheck-dagelijks-wekelijks, esxi-logbestanden-log-bundle-syslog, vsphere-troubleshoot-host-disconnected]
rights: Alleen-lezen rechten in vCenter
status: practice
errorcodes: []
source: Broadcom TechDocs vSphere (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Weten waar vCenter meldingen vandaan haalt en hoe je ze opvraagt.

## Wanneer gebruik je dit?

- Je onderzoekt wie of wat een VM heeft herstart of verplaatst.
- Je wilt alarmen opschonen of een rapport van events maken.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Event | Een gebeurtenis in vCenter, bijvoorbeeld een VM die aan gaat of een inlogpoging |
| Taak (task) | Een bewerking met begin, einde en resultaat |
| Alarm | Een regel die bij een voorwaarde een melding of actie geeft |

## Commando's

```powershell safe
Get-VIEvent -MaxSamples 50 | Select-Object CreatedTime, UserName, FullFormattedMessage
Get-VIEvent -Entity (Get-VM -Name "app01") -Start (Get-Date).AddDays(-1) | Select-Object CreatedTime, FullFormattedMessage
```

## Voorbeeld

Zoek wat er de afgelopen dag met `app01` is gebeurd, bijvoorbeeld een herstart door HA of een gebruiker.

## Verwachte uitvoer

```text output
CreatedTime          FullFormattedMessage
-----------          --------------------
1-12-2026 07:55:10   (tekst van het event)
```

## Veelvoorkomende fouten

- Te veel events ophalen zonder grens: gebruik `-MaxSamples` of `-Start`.
- Alarmen niet afstemmen: te veel ruis en echte problemen worden gemist.

## Controle achteraf

Vergelijk de gevonden events met het tabblad Monitor in de vSphere Client.

## Waarschuwingen

> [!LET OP] Stel meldingsacties (e-mail, SNMP) bewust in en test ze. Een alarm zonder ontvanger helpt niemand.

---
id: vsphere-rechten-ontwerp-rollen
title: Rechtenontwerp in vSphere: rollen, permissies en groepen
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Hoe je in vCenter rollen en permissies ontwerpt met groepen, minimale rechten en uitleg van overerving, met PowerCLI-controle.
kind: concept
platform: VMware vCenter Server 7.0/8.0; VMware PowerCLI 13.x
version: vCenter 7.0/8.0; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, vCenter, PowerCLI]
tags: [vcenter, rechten, rollen, permissies, role, permission, get-vipermission, get-virole, minimale rechten, groepen, vmware, security]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-credentials-veilig, powercli-connect-viserver-sessies, vsphere-concepten-esxi-vcenter]
rights: Administratorrechten voor wijzigingen; leesrechten voor de controle
status: practice
errorcodes: []
source: Broadcom TechDocs vSphere (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Elke beheerder krijgt alleen de rechten die hij nodig heeft. In vCenter combineer je een principal (gebruiker of groep), een rol en een object in de inventaris.

## Wanneer gebruik je dit?

- Bij de inrichting van een nieuwe omgeving.
- Je wilt een serviceaccount voor een rapportagescript met alleen leesrechten.

## Ontwerpprincipes

- Wijs rechten toe aan groepen, niet aan personen.
- Gebruik zo mogelijk de standaardrollen; maak eigen rollen als kopie of nieuw, niet door standaardrollen te wijzigen.
- Wijs rechten toe op een zo laag mogelijk niveau in de inventaris.
- Houd rekening met overerving: een permissie op een map of cluster geldt voor onderliggende objecten, tenzij je dit uitzet.
- Geef scriptaccounts eigen rollen met minimale rechten.

## Commando's

Bekijken (alleen lezen):

```powershell safe
Get-VIRole | Select-Object Name, Description
Get-VIPermission | Select-Object Principal, Role, Entity, Propagate
```

Permissie toewijzen (wijzigt iets):

```powershell change
New-VIPermission -Entity (Get-Folder -Name "Productie" -Type VM) -Principal "LAB\VM-Operators" -Role "ReadOnly" -Propagate:$true
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Entity` | Object waarop de permissie geldt |
| `-Principal` | Gebruiker of groep |
| `-Role` | De rol |
| `-Propagate` | Overerven naar onderliggende objecten |

## Voorbeeld

Groep `LAB\VM-Operators` krijgt alleen-lezen op de map `Productie`.

## Verwachte uitvoer

```text output
Principal          Role      Entity      Propagate
---------          ----      ------      ---------
LAB\VM-Operators   ReadOnly  Productie   True
```

## Veelvoorkomende fouten

- Een gebruiker heeft te veel rechten door overerving of een tweede groepslidmaatschap.
- Het principal wordt niet gevonden: controleer de identiteitsbron (domein) in vCenter.

## Controle achteraf

Controleer met `Get-VIPermission` en test met een account dat de rol heeft.

## Waarschuwingen

> [!WAARSCHUWING] Geef beheerders geen Administrator-rol op rootniveau als dat niet nodig is. Beperk en controleer die toewijzingen periodiek.

---
id: vsan-concept-opslagbeleid
title: vSAN: concept, opslagbeleid en Failures to Tolerate
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Conceptuele uitleg van VMware vSAN, de opbouw met lokale schijven in hosts en hoe een opslagbeleid met Failures to Tolerate de beschikbaarheid bepaalt.
kind: concept
platform: VMware vSphere 7.0/8.0 met vSAN
version: vSAN 7.0/8.0; alleen uitleg, niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, vSAN, vSphere]
tags: [vsan, opslag, storage policy, failures to tolerate, ftt, hci, disk group, raid, vmware, hyperconverged, beleid]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, esxi-datastores-vmfs-nfs, vsphere-ha-admission-control-capaciteit]
rights: Geen; conceptartikel
status: general
errorcodes: []
source: Broadcom TechDocs vSAN (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Begrijpen wat vSAN is en hoe het beleid van invloed is op beschikbaarheid en benodigde ruimte. Dit is alleen uitleg; er staan geen configuratiecommando's in.

## Wanneer gebruik je dit?

- Je beoordeelt of een omgeving een gedeelde SAN of vSAN nodig heeft.
- Je moet een opslagbeleid voor VM's kiezen.

## Concept

- vSAN voegt lokale schijven van de ESXi-hosts in een cluster samen tot een gedeelde datastore.
- Beschikbaarheid komt van het bewaren van meerdere kopieen (of pariteitsgegevens) van VM-gegevens op verschillende hosts.
- Een opslagbeleid (storage policy) bepaalt per VM of schijf hoeveel fouten het systeem moet kunnen opvangen.
- Failures to Tolerate (FTT) is het aantal host- of schijfuitval dat de gegevens moeten overleven. Hoger FTT betekent meer hosts en meer gebruikte ruimte.
- Het minimale aantal hosts hangt af van het gekozen beleid; controleer dit in de officiele documentatie van jouw versie.

## Voorbeeld

Een VM met FTT=1 en mirroring bewaart twee kopieen op verschillende hosts. Een host mag uitvallen zonder gegevensverlies, maar de VM gebruikt ongeveer twee keer zoveel ruimte.

## Veelvoorkomende fouten

- Te weinig hosts voor het gekozen beleid: het beleid kan niet voldaan worden.
- Onderhoud aan een host zonder te letten op de gegevensbeschikbaarheid.
- Netwerk onderschat: vSAN is sterk afhankelijk van een betrouwbaar, snel netwerk tussen de hosts.

## Controle achteraf

Controleer in de vSphere Client of het beleid als voldaan (compliant) staat en of er resynchronisaties lopen.

## Waarschuwingen

> [!LET OP] Een beleid met meer tolerantie kost meer opslag. Reken de benodigde capaciteit door voor je een beleid kiest.

> [!VERIFIEER] Minimale hostaantallen, RAID-opties en functies verschillen per vSAN-versie; controleer in de officiele documentatie.

---
id: vmware-horizon-vdi-concept
title: VMware Horizon en VDI: kort concept
category: virtualisatie
subcategory: VMware productoverzicht
description: Korte uitleg van wat VDI is en welke rol VMware Horizon daarin speelt, met de belangrijkste onderdelen en aandachtspunten.
kind: concept
platform: VMware Horizon (versies per release)
version: Algemene uitleg; niet versiespecifiek en niet live gecontroleerd
difficulty: gemiddeld
tech: [VMware, Horizon, VDI]
tags: [horizon, vdi, virtual desktop, desktopvirtualisatie, connection server, pool, vmware, werkplek, remote desktop]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, vmware-productoverzicht-licenties-neutraal]
rights: Geen; conceptartikel
status: general
errorcodes: []
source: Broadcom TechDocs Horizon (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Begrijpen wat Virtual Desktop Infrastructure (VDI) is en waar Horizon past.

## Wanneer gebruik je dit?

- Je beoordeelt of centrale virtuele werkplekken een optie zijn.
- Je spreekt met een leverancier of collega over Horizon.

## Concept

- Bij VDI draaien werkplekken als VM's in het datacenter; gebruikers verbinden vanaf een clientapparaat.
- Horizon is het VMware-product voor het beheren en aanbieden van die virtuele desktops en applicaties.
- Een Horizon-omgeving heeft meestal een beheeronderdeel dat gebruikers koppelt aan desktops, een clientsoftware voor gebruikers en onderliggend vSphere voor de VM's.
- Desktops kunnen in pools worden aangeboden, bijvoorbeeld op basis van een goudstandaard-image.

## Voorbeeld

Een school biedt leerlingen elke dag een schone desktop vanaf een image; wijzigingen aan de desktop verdwijnen na afmelden.

## Veelvoorkomende fouten

- Netwerk en opslag onderschat: veel gelijktijdige opstartende desktops belasten opslag zwaar.
- Licenties en gebruikersaantallen niet goed doorgerekend.

## Controle achteraf

Controleer prestaties vanuit het perspectief van de gebruiker, niet alleen de serverkant.

## Waarschuwingen

> [!VERIFIEER] Productnamen, onderdelen en licentiemodellen veranderen; controleer de actuele situatie bij de leverancier.

---
id: vmware-nsx-concept
title: VMware NSX: kort concept van software-defined networking
category: virtualisatie
subcategory: VMware productoverzicht
description: Korte uitleg van NSX als softwarematig netwerk en beveiligingslaag bovenop vSphere, met de kernbegrippen en wanneer het relevant is.
kind: concept
platform: VMware NSX (versies per release)
version: Algemene uitleg; niet versiespecifiek en niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, NSX, SDN]
tags: [nsx, sdn, software-defined networking, micro-segmentatie, overlay, vmware, netwerk, firewall, virtueel netwerk]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-distributed-switch-host-migratie, vsphere-netwerk-vswitch-portgroup, vmware-productoverzicht-licenties-neutraal]
rights: Geen; conceptartikel
status: general
errorcodes: []
source: Broadcom TechDocs NSX (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Begrijpen wat NSX doet en waarin het verschilt van gewone vSwitches en VLAN's.

## Wanneer gebruik je dit?

- Je leest over micro-segmentatie of netwerkvirtualisatie.
- Je beoordeelt of een omgeving meer nodig heeft dan VLAN's en een Distributed Switch.

## Concept

- NSX maakt virtuele netwerken in software, los van de fysieke netwerkindeling.
- Verkeer tussen VM's kan worden gefilterd door een gedistribueerde firewall, ook als de VM's op hetzelfde VLAN of dezelfde host staan (micro-segmentatie).
- Logische switches en routers worden softwarematig aangemaakt en kunnen met overlay-netwerken over een bestaand fysiek netwerk lopen.
- Het vraagt extra beheer, licenties en netwerkkennis.

## Voorbeeld

Een webserver en databaseserver op dezelfde host mogen alleen via een poort met elkaar praten, afgedwongen door een gedistribueerde firewallregel in plaats van een fysieke firewall.

## Veelvoorkomende fouten

- NSX invoeren zonder goed ontwerp en beheerproces.
- Fysieke netwerkafhankelijkheden (MTU voor overlay) vergeten.

## Controle achteraf

Test regels met een bekend verkeerspad en leg regels vast in documentatie.

## Waarschuwingen

> [!VERIFIEER] Architectuur, componentnamen en licentiepakketten verschillen per versie; controleer de actuele documentatie.

---
id: vmware-productoverzicht-licenties-neutraal
title: VMware-productoverzicht en licenties: neutrale oriëntatie
category: virtualisatie
subcategory: VMware productoverzicht
description: Een neutraal overzicht van veelgebruikte VMware-producten in beheerwerk en een checklist om licenties en productversies te controleren.
kind: reference
platform: VMware Workstation, ESXi, vCenter, vSAN, NSX, Horizon
version: Overzicht; productnamen en licentiemodellen veranderen, niet live gecontroleerd
difficulty: beginner
tech: [VMware, vSphere, Workstation]
tags: [vmware, productoverzicht, licenties, workstation, esxi, vcenter, vsan, nsx, horizon, broadcom, oriëntatie]
wp: [B1-K1-W3, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, vmware-nsx-concept, vmware-horizon-vdi-concept]
rights: Geen
status: general
errorcodes: []
source: Broadcom, producten en documentatie (hoofdpagina, niet live gecontroleerd) | https://www.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Overzicht van termen die je tegenkomt, zonder voorkeur uit te spreken. Productportfolio, namen en licentievoorwaarden zijn veranderd en kunnen opnieuw veranderen.

## Wanneer gebruik je dit?

- Je moet uitleggen wat Workstation, ESXi en vCenter zijn.
- Je controleert licenties of ondersteuning in een omgeving.

## Overzicht

| Onderdeel | Korte omschrijving |
|---|---|
| Workstation | Desktopproduct om VM's lokaal op een pc te draaien (type 2) |
| ESXi | Hypervisor die direct op hardware draait (type 1) |
| vCenter Server | Centraal beheer van meerdere ESXi-hosts |
| vSAN | Gedeelde opslag op basis van lokale schijven in hosts |
| NSX | Software-defined networking en beveiliging |
| Horizon | Virtuele desktops en applicaties |
| PowerCLI | PowerShell-module voor beheer van vSphere |

## Checklist licenties en versies

1. Welke producten en versies draaien er (ESXi, vCenter, Workstation)?
2. Welke licentiesleutels of abonnementen zijn actief en tot wanneer?
3. Is de ondersteuning voor de versie nog actief?
4. Wie beheert het contract en de portal?
5. Zijn er afhankelijkheden van derden (back-up, monitoring) met versie-eisen?

```powershell safe
Get-VMHost | Select-Object Name, Version, Build
$global:DefaultVIServer | Select-Object Name, Version, Build
```

## Veelvoorkomende fouten

- Licentie verloopt ongemerkt.
- Aannames over de licentiemodellen zonder de actuele voorwaarden te lezen.

## Waarschuwingen

> [!VERIFIEER] Producten, namen en licentievoorwaarden zijn niet live gecontroleerd. Raadpleeg de actuele leveranciersdocumentatie.

---
id: vmware-migratie-naar-hyperv-proxmox-checklist
title: Migratie van VMware naar Hyper-V of Proxmox: checklist
category: virtualisatie
subcategory: VMware migratie
description: Een neutrale checklist om een migratie van VMware-VM's naar Hyper-V of Proxmox VE voor te bereiden, uit te voeren en te controleren.
kind: procedure
platform: VMware vSphere 7.0/8.0 naar Hyper-V (Windows Server) of Proxmox VE
version: Algemene checklist; tools en opties per doelplatform apart controleren; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, Hyper-V, Proxmox]
tags: [migratie, vmware, hyper-v, proxmox, v2v, checklist, vmdk, vhdx, conversie, cutover, overstap]
wp: [B1-K1-W3, B1-K2-W2]
related: [proxmox-ve-basis-qm-pct, hyperv-vm-aanmaken-powershell, vmware-vm-inventaris-documentatie-sjabloon]
rights: Beheerrechten op bron- en doelplatform
status: practice
errorcodes: []
source: Broadcom TechDocs en documentatie van het doelplatform (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Een gecontroleerde route om VM's van VMware naar een ander platform te verhuizen, zonder gegevensverlies en met een duidelijk terugvalpunt.

## Wanneer gebruik je dit?

- Een platformwissel om kosten, beleid of strategie.
- Een proefmigratie van enkele VM's.

## Procedure

Voorbereiding:

1. Maak een inventaris van alle VM's (zie het inventaris-sjabloon): resources, schijven, netwerk, afhankelijkheden.
2. Kies per VM een tool en methode; controleer in de documentatie van het doelplatform wat ondersteund wordt.
3. Controleer gastbesturingssysteem, stuurprogramma's en drivers (opslag, netwerk) voor het doelplatform.
4. Plan back-ups, terugvalopties en onderhoudsvensters.
5. Ontwerp netwerk, opslag en IP-adressen op het doel.

Uitvoering:

1. Migreer eerst een test-VM en een niet-kritieke VM.
2. Verwijder of vervang VMware Tools en installeer de integratiehulpmiddelen van het doelplatform.
3. Converteer of importeer de schijven met de gekozen tool.
4. Start op het doel, controleer netwerk, diensten en prestaties.
5. Cutover: schakel de bron uit, schakel de doel-VM in productie.

Afronding:

1. Houd de bron-VM uitgeschakeld gedurende een wachtperiode.
2. Pas back-up, monitoring en documentatie aan.
3. Verwijder de bron na akkoord.

## Voorbeeld

Een Linux-VM van 40 GB wordt eerst in een testomgeving gemigreerd; na 1 week geslaagde tests volgt de cutover buiten kantooruren.

## Veelvoorkomende fouten

- Drivers ontbreken in de gast, waardoor de VM niet opstart of geen netwerk heeft.
- MAC-adres, IP-adres of licenties (bijvoorbeeld op basis van hardware) veranderen.
- Geen terugvalplan.

## Controle achteraf

Controleer diensten, logs, back-up en prestaties; test een restore op het nieuwe platform.

## Waarschuwingen

> [!VERIFIEER] Tools, ondersteunde gastbesturingssystemen en conversiestappen per doelplatform en versie niet live gecontroleerd; gebruik de actuele documentatie van het doelplatform.

> [!LET OP] Verwijder de bronomgeving pas als de doel-VM aantoonbaar werkt en een back-up beschikbaar is.

---
id: vsphere-disaster-recovery-srm-backup-restore-test
title: Disaster recovery voor vSphere: SRM-concept en back-up-restore-test
category: virtualisatie
subcategory: ESXi en vSphere beheer
description: Uitleg van disaster recovery voor VMware-omgevingen, de rol van Site Recovery Manager en een vaste procedure om back-ups te testen met een restore.
kind: procedure
platform: VMware vSphere 7.0/8.0; Site Recovery Manager (concept)
version: Algemeen; niet live gecontroleerd
difficulty: gevorderd
tech: [VMware, vSphere, SRM]
tags: [disaster recovery, dr, srm, site recovery manager, back-up, restore, test, rto, rpo, vmware, herstel, continuiteit]
wp: [B1-K1-W3, B1-K2-W2]
related: [vcenter-filebackup-herstelprocedure, hyperv-replica-live-migration-cluster, vmware-vm-inventaris-documentatie-sjabloon]
rights: Beheerrechten op productie- en testomgeving
status: practice
errorcodes: []
source: Broadcom TechDocs vSphere en Site Recovery Manager (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026-12-01
---

## Doel

Weten hoe snel (RTO) en met hoeveel gegevensverlies (RPO) je na een ramp weer kunt werken, en dit aantonen met een test.

## Wanneer gebruik je dit?

- Bij het opstellen van een continuiteitsplan.
- Minimaal periodiek om een restore aantoonbaar te testen.

## Concept

- Replicatie of back-up naar een tweede locatie is de basis van herstel.
- Site Recovery Manager (SRM) is een VMware-product dat herstelplannen voor VM's tussen locaties automatiseert; het werkt samen met replicatie.
- Een herstelplan legt de volgorde van opstarten, netwerkaanpassingen en testmogelijkheden vast.
- Een back-up die nooit getest is, is geen herstel.

## Procedure back-up-restore-test

1. Kies een VM (wissel ieder keer van kritiek niveau).
2. Herstel naar een geïsoleerd netwerk of testomgeving, niet over de productie-VM heen.
3. Start de VM en controleer: opstarten, netwerk, applicatie, gegevens.
4. Meet de tijd van het herstel en vergelijk met de RTO.
5. Leg afwijkingen vast en pas back-up of herstelplan aan.
6. Verwijder de test-VM na afloop volgens de decommissioning-procedure.

## Commando's

Controleer vooraf welke VM's er zijn en hun eigenaar via tags of notities:

```powershell safe
Get-VM | Select-Object Name, PowerState, Notes
```

## Voorbeeld

`app01` wordt hersteld als `app01-test` op een geïsoleerde poortgroep; na 25 minuten werkt de applicatie, binnen de RTO van 1 uur.

## Veelvoorkomende fouten

- Herstel op productienetwerk met hetzelfde IP-adres: conflicten met de productie-VM.
- Back-up slaagt maar bevat geen applicatie-consistente gegevens.
- Afhankelijkheden (DNS, domeincontroller) niet meegenomen in het plan.

## Controle achteraf

Leg testdatum, resultaat, gemeten hersteltijd en verbeteracties vast.

## Waarschuwingen

> [!WAARSCHUWING] Herstel in een test nooit over een productie-VM heen en niet op het productienetwerk zonder isolatie.

> [!VERIFIEER] SRM-functies, vereisten en licenties verschillen per versie; niet live gecontroleerd.
