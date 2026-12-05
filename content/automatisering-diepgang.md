---
id: powercli-installeren-module
title: VMware PowerCLI installeren met Install-Module
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: PowerCLI installeren vanuit de PowerShell Gallery, de versie controleren en de module bijwerken of verwijderen.
kind: procedure
platform: Windows PowerShell 5.1 en PowerShell 7 met VMware PowerCLI 13.x
version: VMware PowerCLI 13.x; ondersteunde vSphere-versies per PowerCLI-release in de Broadcom-documentatie
difficulty: beginner
tech: [VMware, PowerCLI, PowerShell, vSphere]
tags: [powercli, vmware, install-module, powershell gallery, vmware.powercli, module, installeren, install, update-module, esxi, vcenter, nuget]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-certificaat-ceip-configuratie, powercli-connect-viserver-sessies, vsphere-concepten-esxi-vcenter]
rights: Geen admin nodig met -Scope CurrentUser; admin voor -Scope AllUsers
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

VMware PowerCLI is een verzameling PowerShell-modules om vCenter Server en ESXi-hosts te beheren. Dit artikel installeert de module `VMware.PowerCLI` vanuit de PowerShell Gallery.

## Wanneer gebruik je dit?

- Je wilt vSphere-taken automatiseren of rapporteren in plaats van klikken in de client.
- Je zet een beheerwerkstation of een server voor geplande scripts op.
- Je werkt de module bij of controleert welke versie je gebruikt.

> [!VERIFIEER] Welke PowerCLI-versie bij welke vCenter-/ESXi-versie ondersteund is, wisselt per release. Controleer de compatibiliteitsmatrix in de Broadcom-documentatie voordat je in productie werkt.

## Commando's

Controleren wat er al staat (alleen lezen):

```powershell safe
$PSVersionTable.PSVersion
Get-Module -ListAvailable -Name VMware.PowerCLI
Find-Module -Name VMware.PowerCLI
```

Installeren of bijwerken (wijzigt iets):

```powershell change
Install-Module -Name VMware.PowerCLI -Scope CurrentUser
Import-Module VMware.PowerCLI
Update-Module -Name VMware.PowerCLI
```

Voor alle gebruikers op de machine (admin):

```powershell change admin
Install-Module -Name VMware.PowerCLI -Scope AllUsers
```

Verwijderen (destructief voor de lokale installatie):

```powershell danger
Uninstall-Module -Name VMware.PowerCLI
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Scope CurrentUser` | Installeert in je eigen profiel, zonder administratorrechten |
| `-Scope AllUsers` | Installeert voor alle gebruikers; vereist verhoogde rechten |
| `-Force` | Onderdrukt bevestigingen, bijvoorbeeld voor de NuGet-provider |
| `-AllowClobber` | Staat toe dat commando's met dezelfde naam uit een andere module worden overschreven |
| `-RequiredVersion` | Installeert een exacte versie, handig voor reproduceerbare servers |

## Voorbeeld

Je installeert PowerCLI op een beheerwerkstation en controleert dat de module laadt.

```powershell change
Install-Module -Name VMware.PowerCLI -Scope CurrentUser
Import-Module VMware.PowerCLI
Get-Module VMware.PowerCLI | Select-Object Name, Version
```

## Verwachte uitvoer

Voorbeeld; versienummer verschilt per installatie.

```text output
Name            Version
----            -------
VMware.PowerCLI 13.3.0.24145081
```

## Veelvoorkomende fouten

- Er komt een vraag over de NuGet-provider of een niet-vertrouwde repository: bevestig bewust, of installeer de provider eerst met `Install-PackageProvider -Name NuGet`.
- Geen verbinding met de PowerShell Gallery: controleer proxy-instellingen en of TLS 1.2 is toegestaan op het werkstation.
- Oudere losse modules naast de nieuwe: verwijder oude `VMware.*`-modules als cmdlets dubbel of vreemd reageren.
- Offline server: download de module op een machine met internet met `Save-Module` en kopieer de map, volgens het wijzigingsproces van je organisatie.

## Controle achteraf

Controleer met `Get-Module -ListAvailable VMware.PowerCLI` de versie en met `Get-Command -Name Connect-VIServer` of de kern-cmdlets beschikbaar zijn.

## Waarschuwingen

> [!LET OP] Installeer modules alleen uit bronnen die je organisatie goedkeurt. Op servers met beperkte internettoegang loopt de installatie via een intern proces.

> [!TIP] Leg de geteste versie vast in je scriptdocumentatie. Een nieuwe PowerCLI-release kan gedrag of standaardinstellingen wijzigen.

---
id: powercli-certificaat-ceip-configuratie
title: PowerCLI configureren: certificaten en CEIP met Set-PowerCLIConfiguration
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Het certificaatgedrag van PowerCLI instellen met Set-PowerCLIConfiguration, de veiligheidsgevolgen van Ignore en het uitzetten van deelname aan CEIP.
kind: procedure
platform: VMware PowerCLI 13.x op Windows PowerShell 5.1 en PowerShell 7
version: VMware PowerCLI 13.x; vCenter 7.0/8.0 en ESXi 7.0/8.0
difficulty: gemiddeld
tech: [VMware, PowerCLI, PowerShell, TLS]
tags: [powercli, set-powercliconfiguration, invalidcertificateaction, ceip, certificaat, certificate, ssl, tls, ignore, prompt, fail, vcenter, esxi, vmca]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-installeren-module, powercli-connect-viserver-sessies, powercli-troubleshooting-diagnosepad]
rights: Geen admin nodig voor Scope User en Session; admin voor Scope AllUsers
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

Een nieuwe vCenter of ESXi gebruikt vaak een certificaat dat niet door je werkstation wordt vertrouwd. PowerCLI weigert of waarschuwt dan bij het verbinden. Met `Set-PowerCLIConfiguration` bepaal je wat PowerCLI in die situatie doet.

## Wanneer gebruik je dit?

- `Connect-VIServer` geeft een certificaatfout of waarschuwing.
- Je wilt in een labomgeving zonder gedoe verbinden.
- Je wilt de deelname aan het Customer Experience Improvement Program (CEIP) uitzetten.

## Commando's

Huidige instellingen bekijken (alleen lezen):

```powershell safe
Get-PowerCLIConfiguration
Get-PowerCLIConfiguration -Scope User
```

Instellen (wijzigt iets):

```powershell change
Set-PowerCLIConfiguration -InvalidCertificateAction Prompt -Scope User -Confirm:$false
Set-PowerCLIConfiguration -InvalidCertificateAction Fail -Scope User -Confirm:$false
Set-PowerCLIConfiguration -ParticipateInCEIP $false -Scope User -Confirm:$false
```

Alleen voor een lab of een wegwerpsessie:

```powershell change
Set-PowerCLIConfiguration -InvalidCertificateAction Ignore -Scope Session -Confirm:$false
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-InvalidCertificateAction` | Waarden onder andere `Ignore`, `Warn`, `Prompt` en `Fail` |
| `-Scope` | `Session` (alleen deze sessie), `User` of `AllUsers` |
| `-ParticipateInCEIP` | `$true` of `$false`; bepaalt deelname aan het verbeterprogramma |
| `-Confirm:$false` | Voorkomt de bevestigingsvraag, bruikbaar in scripts |

## Voorbeeld

In het lab verbind je met een host met een zelfgetekend certificaat. Je beperkt de uitzondering tot deze sessie.

```powershell change
Set-PowerCLIConfiguration -InvalidCertificateAction Ignore -Scope Session -Confirm:$false
Connect-VIServer -Server esxi01.lab.local -Credential (Get-Credential)
```

## Verwachte uitvoer

Voorbeeld; opmaak verschilt per versie.

```text output
Scope    ProxyPolicy   DefaultVIServerMode InvalidCertificateAction  ParticipateInCEIP
-----    -----------   ------------------- ------------------------  -----------------
Session                                    Ignore
User                                                                 False
```

## Veelvoorkomende fouten

- Je zet `Ignore` met `-Scope AllUsers` zonder admin: het commando faalt; gebruik `User` of `Session`.
- Instelling lijkt niet te werken: een instelling met een hogere prioriteit (bijvoorbeeld `Session`) wint van `User`. Controleer per scope met `Get-PowerCLIConfiguration`.
- Geplande taak gebruikt een ander account dan jij: de instelling in jouw gebruikersprofiel geldt daar niet.

## Controle achteraf

Voer `Get-PowerCLIConfiguration` uit en maak daarna een verbinding. Bij `Fail` hoort een niet-vertrouwd certificaat te mislukken; dat is dan het bedoelde gedrag.

## Waarschuwingen

> [!WAARSCHUWING] `Ignore` schakelt de controle op de identiteit van de server uit. Je credentials kunnen dan naar een tussenpartij gaan. Gebruik het niet in productie.

> [!TIP] De juiste oplossing is het CA-certificaat van vCenter (VMCA of je eigen CA) vertrouwd maken op het beheerwerkstation en daarna `Fail` of `Warn` gebruiken.

---
id: powercli-connect-viserver-sessies
title: Verbinden met vCenter of ESXi met Connect-VIServer
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Verbinden met vCenter Server of een losse ESXi-host, meerdere verbindingen beheren en netjes afsluiten met Disconnect-VIServer.
kind: command
platform: VMware PowerCLI 13.x; vCenter 7.0/8.0 en ESXi 7.0/8.0
version: VMware PowerCLI 13.x
difficulty: beginner
tech: [VMware, PowerCLI, vCenter, ESXi]
tags: [connect-viserver, disconnect-viserver, powercli, vcenter, esxi, verbinden, sessie, credential, defaultviserver, defaultviservers, multiple]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-certificaat-ceip-configuratie, powercli-credentials-veilig, powercli-inventaris-cmdlets]
rights: Een vSphere-account met minimaal leesrechten voor inventarisatie
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

`Connect-VIServer` opent een sessie met vCenter Server of een ESXi-host. Alle volgende PowerCLI-cmdlets werken op die verbinding.

## Wanneer gebruik je dit?

- Aan het begin van elk script of elke beheersessie.
- Wanneer je tegelijk met meerdere vCenters of hosts werkt.
- Wanneer je een sessie netjes wilt afsluiten na een script.

## Commando's

Verbinding en status bekijken (alleen lezen):

```powershell safe
$global:DefaultVIServers
$global:DefaultVIServer | Select-Object Name, Version, User
```

Verbinden en loskoppelen (wijzigt de sessie, niet de omgeving):

```powershell change
$cred = Get-Credential
Connect-VIServer -Server vcenter01.lab.local -Credential $cred
Connect-VIServer -Server esxi01.lab.local -Credential $cred
Disconnect-VIServer -Server vcenter01.lab.local -Confirm:$false
Disconnect-VIServer -Server * -Confirm:$false
```

Meerdere verbindingen tegelijk toestaan (wijzigt je configuratie):

```powershell change
Set-PowerCLIConfiguration -DefaultVIServerMode Multiple -Scope User -Confirm:$false
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Server` | FQDN of IP van vCenter of ESXi |
| `-Credential` | PSCredential-object, bij voorkeur uit `Get-Credential` of een kluis |
| `-Force` | Verbinden ondanks bepaalde waarschuwingen; gebruik bewust |
| `-Server` bij andere cmdlets | Stuurt een commando naar een specifieke verbinding bij meerdere sessies |

## Voorbeeld

Je verbindt met vCenter, vraagt de VM's van een cluster op en sluit af.

```powershell safe
Connect-VIServer -Server vcenter01.lab.local -Credential (Get-Credential)
Get-Cluster -Name Cluster-Prod | Get-VM | Select-Object Name, PowerState
Disconnect-VIServer -Server vcenter01.lab.local -Confirm:$false
```

## Verwachte uitvoer

Voorbeeld met verzonnen laboratoriumwaarden.

```text output
Name                 Port  User
----                 ----  ----
vcenter01.lab.local  443   LAB\svc-powercli
```

## Veelvoorkomende fouten

- Melding over een onjuiste gebruikersnaam of wachtwoord: controleer het account (formaat `gebruiker@domein` of `DOMEIN\gebruiker`) en of het account niet is vergrendeld.
- Certificaatfout of -waarschuwing: zie het artikel over `Set-PowerCLIConfiguration`.
- Time-out: controleer DNS, firewall (TCP 443) en of vCenter bereikbaar is.
- Cmdlets draaien op de verkeerde server omdat je twee sessies hebt: geef `-Server` mee.

## Controle achteraf

Controleer met `$global:DefaultVIServers` of de verbinding aanwezig is. Na `Disconnect-VIServer` moet die lijst leeg zijn.

## Waarschuwingen

> [!WAARSCHUWING] Zet geen wachtwoord in het script of in `-Password`. Gebruik `Get-Credential` of een geheimenkluis; zie het artikel over credentials.

> [!TIP] Koppel altijd los aan het einde van een script, ook bij fouten (`finally`-blok).

---
id: powercli-inventaris-cmdlets
title: Inventaris opvragen met Get-VMHost, Get-VM, Get-Datastore, Get-Cluster en Get-VirtualPortGroup
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: De basiscmdlets om hosts, VM's, datastores, clusters en port groups op te vragen, filteren en combineren in de pipeline.
kind: command
platform: VMware PowerCLI 13.x; vCenter 7.0/8.0
version: VMware PowerCLI 13.x
difficulty: beginner
tech: [VMware, PowerCLI, PowerShell]
tags: [get-vmhost, get-vm, get-datastore, get-cluster, get-virtualportgroup, get-virtualswitch, get-datacenter, inventaris, powercli, pipeline, select-object, where-object]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-connect-viserver-sessies, powercli-rapport-vm-inventaris-csv, vsphere-netwerk-vswitch-portgroup]
rights: Leesrechten in vCenter
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

Met een handvol `Get-`-cmdlets zie je wat er in je vSphere-omgeving draait. Deze cmdlets lezen alleen en zijn de bouwstenen voor rapporten en gerichte acties.

## Wanneer gebruik je dit?

- Je wilt snel weten welke hosts, VM's of datastores er zijn.
- Je zoekt VM's met een bepaalde eigenschap (uit, veel RAM, op een bepaalde host).
- Je bereidt een actie voor en wilt eerst de doelobjecten controleren.

## Commando's

```powershell safe
Get-Datacenter
Get-Cluster
Get-VMHost | Select-Object Name, ConnectionState, PowerState, NumCpu, MemoryTotalGB, Version
Get-VM | Select-Object Name, PowerState, NumCpu, MemoryGB, VMHost
Get-VM -Name "app-*" | Sort-Object Name
Get-VM | Where-Object { $_.PowerState -eq 'PoweredOff' }
Get-Datastore | Select-Object Name, Type, CapacityGB, FreeSpaceGB
Get-VirtualSwitch -VMHost esxi01.lab.local
Get-VirtualPortGroup -VMHost esxi01.lab.local | Select-Object Name, VLanId, VirtualSwitchName
Get-Cluster -Name Cluster-Prod | Get-VMHost
Get-VMHost -Name esxi01.lab.local | Get-VM
```

## Parameters

| Cmdlet / parameter | Betekenis |
|---|---|
| `Get-VM -Name` | Filter op naam; jokertekens (`*`) zijn toegestaan |
| `Get-VM -Location` | Beperkt tot een cluster, host, map of resource pool |
| `Get-VMHost -Location` | Hosts binnen een cluster of datacenter |
| `Select-Object` | Kiest welke eigenschappen je ziet |
| `Where-Object` | Filtert op een voorwaarde |
| `Get-VirtualPortGroup -VMHost` | Port groups van een host (standaard vSwitch) |

## Voorbeeld

Alle uitgeschakelde VM's op een bepaald cluster, gesorteerd op naam.

```powershell safe
Get-Cluster -Name Cluster-Prod | Get-VM |
  Where-Object { $_.PowerState -eq 'PoweredOff' } |
  Sort-Object Name |
  Select-Object Name, NumCpu, MemoryGB, VMHost
```

## Verwachte uitvoer

Voorbeeld met laboratoriumwaarden.

```text output
Name        NumCpu MemoryGB VMHost
----        ------ -------- ------
app-test01       2        4 esxi02.lab.local
sql-oud01        4       16 esxi01.lab.local
```

## Veelvoorkomende fouten

- Een lege uitvoer terwijl je verwacht dat er iets is: je bent niet verbonden of de naam met jokerteken klopt niet. Controleer `$global:DefaultVIServers`.
- Filter te laat in de pipeline: `Get-VM | Where-Object ...` over duizenden VM's is traag; filter zo vroeg mogelijk met `-Name` of `-Location`.
- Property bestaat niet: eigenschappen verschillen per objecttype; kijk met `Get-VM | Get-Member`.

## Controle achteraf

Vergelijk het aantal met de vSphere Client: `(Get-VM).Count` hoort overeen te komen met het aantal VM's in de inventaris (templates niet meegerekend).

## Waarschuwingen

> [!TIP] Bewaar dit soort vragen als functies of snippets. Een vaste `Get-VM`-selectie als startpunt voor acties voorkomt dat je per ongeluk te veel VM's raakt.

---
id: powercli-vm-power-beheer
title: VM's starten en stoppen met Start-VM, Stop-VMGuest, Restart-VMGuest en Stop-VM
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Het verschil tussen een nette guest-shutdown en een harde power-off in PowerCLI, en hoe je VM's gecontroleerd start, herstart en stopt.
kind: command
platform: VMware PowerCLI 13.x; vCenter 7.0/8.0
version: VMware PowerCLI 13.x; Stop-VMGuest en Restart-VMGuest vereisen draaiende VMware Tools
difficulty: gemiddeld
tech: [VMware, PowerCLI, VMware Tools]
tags: [start-vm, stop-vm, stop-vmguest, restart-vmguest, suspend-vm, restart-vm, power, aan, uit, shutdown, poweroff, vmware tools, powercli]
wp: [B1-K1-W3, B1-K2-W2]
related: [powercli-inventaris-cmdlets, powercli-massale-acties-whatif-confirm, powercli-rapport-vmware-tools-status]
rights: Rechten voor VM-power-operaties in vCenter
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

PowerCLI kent twee manieren om een VM uit te zetten: via het besturingssysteem van de gast (netjes) en via de hypervisor (hard). Het verschil bepaalt of je data veilig blijft.

## Wanneer gebruik je dit?

- Onderhoudsvenster: meerdere VM's gecontroleerd afsluiten.
- Een VM herstarten na een wijziging.
- Een VM die niet meer reageert geforceerd uitzetten, als laatste redmiddel.

## Commando's

Status bekijken (alleen lezen):

```powershell safe
Get-VM -Name app-web01 | Select-Object Name, PowerState
Get-VMGuest -VM app-web01 | Select-Object VmName, State, OSFullName
```

Starten en nette acties (wijzigt iets):

```powershell change
Start-VM -VM app-web01
Restart-VMGuest -VM app-web01 -Confirm:$false
Stop-VMGuest -VM app-web01 -Confirm:$false
Suspend-VM -VM app-web01
```

Harde power-off (kan data kosten):

```powershell danger
Stop-VM -VM app-web01 -Confirm:$false
```

## Parameters

| Cmdlet | Betekenis |
|---|---|
| `Start-VM` | Zet een VM aan |
| `Stop-VMGuest` | Vraagt het gastbesturingssysteem af te sluiten; vereist VMware Tools |
| `Restart-VMGuest` | Vraagt de gast te herstarten; vereist VMware Tools |
| `Stop-VM` | Hypervisor-power-off, vergelijkbaar met de stekker eruit trekken |
| `-Confirm:$false` | Onderdrukt de bevestigingsvraag; gebruik pas na `-WhatIf` of controle |
| `-RunAsync` | Wacht niet op voltooiing van de taak |

## Voorbeeld

Je sluit een testserver netjes af, wacht tot hij uit staat en controleert de status.

```powershell change
$vm = Get-VM -Name app-test01
Stop-VMGuest -VM $vm -Confirm:$false
$limiet = (Get-Date).AddMinutes(5)
while ((Get-VM -Name $vm.Name).PowerState -ne 'PoweredOff' -and (Get-Date) -lt $limiet) { Start-Sleep -Seconds 5 }
Get-VM -Name $vm.Name | Select-Object Name, PowerState
```

## Verwachte uitvoer

```text output
Name        PowerState
----        ----------
app-test01  PoweredOff
```

## Veelvoorkomende fouten

- `Stop-VMGuest` doet niets of geeft een foutmelding: VMware Tools draaien niet. Controleer de Tools-status (zie rapportage-artikel) en gebruik anders het besturingssysteem zelf.
- Zonder time-out blijft een wachtlus eeuwig draaien als de gast het afsluiten weigert (bijvoorbeeld een hangende update). Het voorbeeld hierboven gebruikt daarom een limiet van 5 minuten.
- `Stop-VM` op een databaseserver: kans op herstel na crash bij de volgende start.

## Controle achteraf

Controleer `PowerState` met `Get-VM` en kijk in de console of het gastbesturingssysteem zonder herstelmelding is opgestart.

## Waarschuwingen

> [!GEVAAR] `Stop-VM` is een harde power-off. Gebruik dit nooit als standaard afsluitmethode voor servers met databases of bestandsschrijfacties.

> [!LET OP] Controleer wat je selecteert voordat je een power-actie uitvoert, zeker bij jokertekens in de naam.

---
id: powercli-vm-uitrollen-template
title: VM uitrollen vanuit een template met New-VM
category: virtualisatie
subcategory: VMware PowerCLI en beheer
description: Een nieuwe VM aanmaken vanuit een template met New-VM, inclusief keuze van host, datastore, netwerk en optionele OS-customization.
kind: procedure
platform: VMware PowerCLI 13.x; vCenter 7.0/8.0
version: VMware PowerCLI 13.x; New-VM met -Template vereist vCenter
difficulty: gevorderd
tech: [VMware, PowerCLI, vCenter, template]
tags: [new-vm, template, get-template, uitrollen, deploy, clone, oscustomizationspec, get-oscustomizationspec, portgroup, datastore, powercli, provisioning]
wp: [B1-K1-W3, B1-K2-W1, B1-K2-W2]
related: [vmware-vm-uitrol-checklist, powercli-vm-power-beheer, powercli-vm-cpu-ram-wijzigen, vmware-naamgeving-tagging-beleid]
rights: Rechten om een VM te maken in de doelmap, resource pool en datastore
status: unverified
errorcodes: []
source: Broadcom techdocs en PowerCLI-documentatie (hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | 2026
---

## Doel

Met `New-VM -Template` maak je reproduceerbaar nieuwe VM's op basis van een goedgekeurde template. Dat is sneller en consistenter dan handmatig installeren.

## Wanneer gebruik je dit?

- Je rolt een standaardserver (web, app, test) uit.
- Je wilt meerdere VM's met dezelfde instellingen aanmaken.
- Je wilt de uitrol vastleggen in een script voor herhaalbaarheid.

## Commando's

Voorbereiding (alleen lezen):

```powershell safe
Get-Template
Get-OSCustomizationSpec
Get-VMHost | Select-Object Name, ConnectionState
Get-Datastore | Select-Object Name, FreeSpaceGB
Get-VirtualPortGroup -Standard | Select-Object Name, VLanId
```

Uitrollen (wijzigt iets):

```powershell change
$template = Get-Template -Name "tpl-win2022-std"
$spec     = Get-OSCustomizationSpec -Name "spec-win2022-lab"
New-VM -Name "app-web02" -Template $template -VMHost (Get-VMHost -Name esxi01.lab.local) `
  -Datastore (Get-Datastore -Name "DS-Prod01") -OSCustomizationSpec $spec
Start-VM -VM "app-web02"
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Name` | Naam van de nieuwe VM in de inventaris (niet automatisch de hostnaam in het OS) |
| `-Template` | Template-object om van te klonen |
| `-VMHost` / `-ResourcePool` | Waar de VM komt te draaien |
| `-Datastore` | Opslaglocatie van de VM-bestanden |
| `-OSCustomizationSpec` | Specificatie voor hostnaam, netwerk en domein; de gast moet customization ondersteunen |
| `-Location` | Map in de VM-inventaris |
| `-DiskStorageFormat` | Bijvoorbeeld `Thin` of `Thick` voor de schijven |

## Voorbeeld

Je rolt `app-web02` uit en zet daarna de netwerkadapter op de juiste port group.

```powershell change
New-VM -Name "app-web02" -Template (Get-Template -Name "tpl-win2022-std") `
  -VMHost (Get-VMHost -Name esxi01.lab.local) -Datastore (Get-Datastore -Name "DS-Prod01")
Get-VM -Name "app-web02" | Get-NetworkAdapter |
  Set-NetworkAdapter -NetworkName "PG-Servers-VLAN20" -Confirm:$false
```

## Verwachte uitvoer

Voorbeeld.

```text output
Name        PowerState Num CPUs MemoryGB
----        ---------- -------- --------
app-web02   PoweredOff 2        4.000
```

## Veelvoorkomende fouten

- Template niet gevonden: `Get-Template` toont alleen wat je kunt zien; controleer naam en rechten.
- Te weinig vrije ruimte op de datastore: controleer `FreeSpaceGB` vooraf.
- Customization mislukt: Tools ontbreken of de specificatie past niet bij het gast-OS.
- Twee VM's met hetzelfde IP of dezelfde hostnaam: gebruik customization en een vaste naamgeving.

## Controle achteraf

Controleer in de VM-eigenschappen CPU, RAM, schijven en netwerkadapter. Start de VM en controleer in het gastbesturingssysteem hostnaam en IP.

## Waarschuwingen

> [!LET OP] Een gekloonde VM kan dezelfde SID, SSH-sleutels of machine-ID als de template hebben als je geen customization of sysprep gebruikt. Volg de afspraken van je OS-beheer.

> [!VERIFIEER] Controleer parameters met `Get-Help New-VM -Full` in jouw PowerCLI-versie voordat je het script in productie zet.
