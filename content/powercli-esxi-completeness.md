---
id: powercli-troubleshooting-diagnosepad
title: PowerCLI troubleshooting diagnosepad
category: automatisering
subcategory: VMware PowerCLI
description: Brengt PowerCLI-fouten terug tot module, verbinding, context, rechten of invoer.
kind: troubleshooting
platform: VMware PowerCLI
difficulty: gemiddeld
tech: [PowerShell, PowerCLI, vSphere]
tags: [powercli, troubleshooting, vcenter]
related: [powercli-credentials-veilig, powercli-rapport-vm-inventaris-csv]
status: official
errorcodes: []
source: "Broadcom PowerCLI Reference: Get-VM | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/get-vm | official | 2026-12-01"
---
## Diagnose in vaste volgorde

Werk van lokaal naar extern. Zo voorkom je dat je een netwerk- of rechtenfout probeert op te lossen met een modulewijziging.

1. **Module:** controleer welke PowerCLI-versie beschikbaar is en of de benodigde cmdlet bestaat.
2. **Verbinding:** controleer of de bedoelde vCenter-server bereikbaar is en of de sessie nog actief is.
3. **Context:** geef bij meerdere vCenters expliciet de juiste server door. Zonder Server-parameter kan een cmdlet op standaardverbindingen werken.
4. **Rechten en scope:** controleer of het account het object mag zien en of de query op de juiste datacenter-, cluster- of maplocatie zoekt.
5. **Invoer:** controleer namen, filters, objecttypen en lege resultaten voordat een wijzigende cmdlet wordt uitgevoerd.

```powershell safe
Get-Module VMware.PowerCLI -ListAvailable | Select-Object Name, Version, Path
Get-Command Connect-VIServer, Get-VM -ErrorAction SilentlyContinue
$Error[0] | Format-List * -Force
```

Lees de volledige fouttekst en noteer tijdstip, server, PowerCLI-versie en exacte query. Herhaal een fout niet blind met Force of door certificaatcontroles uit te schakelen. Bij een certificaatfout hoort eerst controle van naam, geldigheid en vertrouwensketen.

## Resultaat controleren

Begin met een kleine, alleen-lezen query op één bekende VM. Vergelijk het resultaat met de vSphere Client en breid daarna pas de scope uit. Een leeg resultaat kan ook door de gekozen map of rechten worden veroorzaakt; het bewijst niet dat de VM ontbreekt.

> [!TIP] Bewaar bij een incident de fouttekst en relevante versies, maar verwijder gebruikersnamen, tokens en interne adressen voordat je diagnostiek deelt.

---
id: powercli-credentials-veilig
title: vCenter-credentials veilig gebruiken met PowerCLI
category: automatisering
subcategory: VMware PowerCLI
description: Verbindt PowerCLI met een credential-object zonder wachtwoorden in scripts te zetten.
kind: procedure
platform: VMware PowerCLI
difficulty: beginner
tech: [PowerShell, PowerCLI, vCenter]
tags: [credentials, secrets, connect-viserver]
related: [powercli-troubleshooting-diagnosepad, powercli-massale-acties-whatif-confirm]
status: official
errorcodes: []
source: "Broadcom PowerCLI Reference: Connect-VIServer | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/connect-viserver | official | 2026-12-01"
---
## Interactieve verbinding

Gebruik Get-Credential om tijdens een beheersessie een credential-object op te vragen. Geef het object door aan Connect-VIServer; zet geen wachtwoord in de opdrachtregel, een scriptbestand, broncodebeheer of transcript.

```powershell change
$credential = Get-Credential
$server = Connect-VIServer -Server 'vcsa.example.org' -Credential $credential
```

Vervang de voorbeeldhost door de goedgekeurde FQDN van je vCenter. Controleer het certificaat en de identiteit van de server; gebruik geen permanente instelling die ongeldige certificaten negeert om een verbindingsfout te omzeilen. De verbinding geeft een sessieobject terug dat je later expliciet aan cmdlets kunt doorgeven met Server.

## Voor scripts zonder gebruiker

Gebruik voor geplande taken een goedgekeurde secret store of de credentialvoorziening van de automatiseringsomgeving. Beperk het account tot de benodigde rollen en vCenter-scope, geef geheimen niet mee als platte tekstargumenten en roteer ze volgens het organisatiebeleid. Een interactief credential-object is geen oplossing voor unattended uitvoering.

Connect-VIServer met SaveCredentials schrijft credentials naar de lokale credential store. Gebruik dit alleen als die opslag op de uitvoerhost expliciet is goedgekeurd en de platformbeperkingen zijn gecontroleerd. De PowerCLI-documentatie vermeldt dat deze parameter niet op PowerShell Core wordt ondersteund.

## Opruimen

Beëindig een tijdelijke sessie na de taak met Disconnect-VIServer voor de verbinding die je hebt geopend. Gebruik Force alleen wanneer je bewust alle actieve verbindingen naar die server wilt sluiten.

---
id: powercli-rapport-vm-inventaris-csv
title: VM-inventaris exporteren naar CSV met PowerCLI
category: automatisering
subcategory: VMware PowerCLI
description: Maakt een leesbare CSV-inventaris van VM-status, capaciteit en plaatsing.
kind: script
platform: VMware PowerCLI
difficulty: gemiddeld
tech: [PowerShell, PowerCLI, CSV]
tags: [inventaris, csv, virtual-machines]
related: [powercli-credentials-veilig, powercli-rapport-vmware-tools-status]
status: official
errorcodes: []
source: "Microsoft Learn: Export-Csv | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-csv?view=powershell-7.5 | official | 2026-12-01"
---
## Voorwaarden

Maak eerst verbinding met het juiste vCenter en controleer de scope. Een query zonder filter kan alle VM's op de actieve standaardverbindingen opleveren. Gebruik waar nodig Get-VM met Location of Server om de selectie te begrenzen.

```powershell change
$bestand = '.\vm-inventaris.csv'
$inventaris = Get-VM |
    Select-Object Name, PowerState, NumCpu, MemoryGB,
        @{Name='VMHost'; Expression={ $_.VMHost.Name }},
        @{Name='Datastores'; Expression={ ($_.Datastore | Select-Object -ExpandProperty Name) -join ';' }}
$inventaris | Export-Csv -LiteralPath $bestand -NoTypeInformation -Encoding utf8 -NoClobber
```

Dit schrijft een CSV-bestand in de huidige werkmap. NoClobber voorkomt dat een bestaand bestand stilzwijgend wordt overschreven; kies een nieuwe bestandsnaam of verplaats de oude export voordat je opnieuw uitvoert. LiteralPath zorgt dat tekens in een pad niet als wildcard worden behandeld.

## Controleren en delen

Open de CSV en controleer minstens de rijtelling, een paar VM-namen, de plaatsing en de PowerState. Een export met nul regels kan wijzen op een verkeerde verbinding of scope. De datastorekolom bevat namen die met puntkomma's zijn samengevoegd; kies een ander scheidingsteken als die namen zelf puntkomma's kunnen bevatten.

Behandel hostnamen, datastore-indeling en VM-namen als interne infrastructuurinformatie. Deel het bestand alleen via de goedgekeurde opslag en verwijder het wanneer de rapportage niet meer nodig is.

---
id: powercli-massale-acties-whatif-confirm
title: Veilige massale PowerCLI-acties met WhatIf en Confirm
category: automatisering
subcategory: VMware PowerCLI
description: Bouwt een controleerbare doelset op en laat wijzigingen eerst simuleren of bevestigen.
kind: procedure
platform: VMware PowerCLI
difficulty: gevorderd
tech: [PowerShell, PowerCLI, vSphere]
tags: [whatif, confirm, bulk]
related: [powercli-troubleshooting-diagnosepad, powercli-vm-cpu-ram-wijzigen]
status: official
errorcodes: []
source: "Broadcom PowerCLI Reference: Set-VM | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/set-vm | official | 2026-12-01"
---
## Eerst de doelset vastleggen

Gebruik een expliciete selectie en inspecteer die voordat je een actie start. Een brede wildcard kan meer systemen raken dan bedoeld.

```powershell safe
$doelen = Get-VM -Name 'app-test-*'
$doelen | Select-Object Name, PowerState, VMHost
```

Controleer het aantal resultaten, de exacte namen en de vCenter-verbinding. Stop als de lijst leeg is of onverwachte VM's bevat. Bewaar zo nodig de gecontroleerde selectie in een variabele; bouw niet tussen controle en wijziging stilzwijgend een andere filter op.

## Simuleren en uitvoeren

Cmdlets die ShouldProcess ondersteunen accepteren WhatIf om te tonen wat de cmdlet zou doen zonder de wijziging toe te passen. Bijvoorbeeld:

```powershell safe
$doelen | Set-VM -MemoryGB 8 -WhatIf
```

Lees de volledige preview. Als die klopt, voer de actie uit met een expliciete bevestiging waar de cmdlet dat ondersteunt:

```powershell change
$doelen | Set-VM -MemoryGB 8 -Confirm
```

Confirm vraagt bevestiging; het vervangt geen doelcontrole of change ticket. Niet iedere cmdlet ondersteunt dezelfde bevestigingsopties, dus controleer de cmdletreferentie of Get-Help vóór gebruik. Voer destructieve acties nooit uit met Confirm:$false alleen om een prompt te onderdrukken.

## Na afloop

Controleer taakresultaten en lees na met een alleen-lezen query. Noteer hoeveel objecten zijn aangepast en welke fouten of overgeslagen objecten er waren. Bij een gedeeltelijke fout bepaal je eerst de actuele status; herhaal niet automatisch de hele batch.

---
id: powercli-rapport-vmware-tools-status
title: VMware Tools-status van VM's rapporteren
category: automatisering
subcategory: VMware PowerCLI
description: Rapporteert bekende VMware Tools-statussen zodat ontbrekende of verouderde installaties gericht onderzocht worden.
kind: script
platform: VMware PowerCLI
difficulty: gemiddeld
tech: [PowerShell, PowerCLI, VMware Tools]
tags: [vmware-tools, status, rapportage]
related: [powercli-rapport-vm-inventaris-csv, vmware-vm-uitrol-checklist]
status: official
errorcodes: []
source: "Broadcom API Reference: VirtualMachineGuestSummary | https://developer.broadcom.com/xapis/virtual-infrastructure-json-api/latest/data-structures/VirtualMachineGuestSummary/ | official | 2026-12-01"
---
## Status uitlezen

De gastinformatie in vCenter bevat de bekende status van VMware Tools. Die informatie kan ontbreken wanneer een VM uitstaat, net opstart of de gastagent niet rapporteert.

```powershell safe
Get-VM |
    Select-Object Name, PowerState,
        @{Name='ToolsStatus'; Expression={ $_.ExtensionData.Guest.ToolsStatus }},
        @{Name='ToolsVersionStatus'; Expression={ $_.ExtensionData.Guest.ToolsVersionStatus }}
```

Gebruik filters op datacenter of cluster als je rapport maar een deel van de omgeving moet omvatten. De waarden zijn door vCenter gerapporteerde statusvelden; een onbekende of lege waarde is geen bewijs dat Tools gezond of afwezig is.

## Interpretatie en opvolging

- Een status die aangeeft dat Tools niet is geïnstalleerd vraagt om controle van het gastbesturingssysteem en de VM-configuratie.
- Een status die aangeeft dat Tools niet draait vraagt eerst controle van de VM-powerstate en de VMware Tools-service in de gast.
- Een status die meldt dat een update beschikbaar is, is aanleiding om compatibiliteit en changevenster te controleren; werk Tools niet blind in bulk bij.
- Een lege waarde vraagt om een nieuwe meting nadat de VM stabiel draait en vCenter de gastinformatie heeft bijgewerkt.

De exacte enumeraties en updatepaden kunnen per vSphere- en Tools-versie verschillen. Gebruik de productdocumentatie voor de doelversie voordat je een upgrade uitvoert.

---
id: vmware-vm-uitrol-checklist
title: Checklist voor het uitrollen van een VMware-VM
category: virtualisatie
subcategory: vSphere-beheer
description: Controleert aanvraag, capaciteit, netwerk, opslag, beveiliging en overdracht bij een nieuwe VM.
kind: procedure
platform: VMware vSphere
difficulty: gemiddeld
tech: [VMware, vSphere, virtual machines]
tags: [uitrol, checklist, vm]
related: [powercli-rapport-vmware-tools-status, powercli-vm-cpu-ram-wijzigen, vmware-naamgeving-tagging-beleid]
status: practice
errorcodes: []
source: "Broadcom PowerCLI Reference: New-VM | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/new-vm | official | 2026-12-01"
---
## Voor de uitrol

Leg aanvraag en eigenaar vast voordat je een template of configuratie kiest.

- Bevestig doel, omgeving, service-eigenaar, kostenplaats en gewenste opleverdatum.
- Kies een goedgekeurde template of content library-item met een bekende patchbasis.
- Controleer of cluster, resource pool, datastore en netwerkportgroup bij de workload passen.
- Bereken CPU, geheugen en schijfruimte op basis van de aanvraag en actuele cluster- en opslagcapaciteit.
- Bevestig gastbesturingssysteem, licentie, naam, DNS/IP-plan, back-up, monitoring en beveiligingsbaseline.
- Controleer afhankelijkheden zoals vTPM, encryptie, affinityregels, GPU of speciale netwerkvereisten.

## Tijdens en na de uitrol

Controleer vóór het starten de VM-naam, hardware, disks, netwerkverbindingen, map en plaatsing. Beperk beheerrechten en voorkom dat een VM op een productienetwerk start voordat adressering en toegangsregels zijn afgestemd.

Na de eerste start controleer je de console, netwerkbereikbaarheid, gastagent/VMware Tools-status, tijdsynchronisatie en de afgesproken monitoring- en back-upregistratie. Laat de service-eigenaar de applicatiecontrole uitvoeren en registreer opleverinformatie.

> [!VERIFIEER] Wizardvelden, hardwarekeuzes en ondersteunde gastversies verschillen per vSphere-release en workload. Controleer de compatibiliteitsgids, template-eigenaar en lokale standaarden voordat je de VM definitief uitrolt.

---
id: powercli-vm-cpu-ram-wijzigen
title: CPU en RAM van een VM wijzigen met PowerCLI
category: automatisering
subcategory: VMware PowerCLI
description: Controleert de huidige configuratie en simuleert een wijziging van virtuele CPU's en geheugen.
kind: procedure
platform: VMware PowerCLI
difficulty: gemiddeld
tech: [PowerShell, PowerCLI, vSphere]
tags: [cpu, geheugen, set-vm]
related: [powercli-massale-acties-whatif-confirm, vmware-vm-uitrol-checklist]
status: unverified
errorcodes: []
source: "Broadcom PowerCLI Reference: Set-VM | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/set-vm | official | 2026-12-01"
---
## Huidige configuratie controleren

Gebruik een exacte VM-naam en bevestig dat precies één VM wordt gevonden. Controleer powerstate, huidige waarden, clusterbeschikbaarheid en de wijzigingsaanvraag.

```powershell safe
$vm = Get-VM -Name 'APP-01'
$vm | Select-Object Name, PowerState, NumCpu, MemoryGB
$vm | Set-VM -NumCpu 4 -MemoryGB 8 -WhatIf
```

Als de preview en doel-VM kloppen, voer de wijziging uit:

```powershell change
$vm | Set-VM -NumCpu 4 -MemoryGB 8 -Confirm
```

Pas APP-01, 4 en 8 aan op de goedgekeurde aanvraag. Voer het commando niet uit wanneer $vm meerdere resultaten bevat of de preview andere objecten noemt.

## Beschikbaarheid en nacontrole

Of CPU en geheugen online kunnen worden uitgebreid, hangt onder meer af van gastbesturingssysteem, VM-instellingen, hardwareversie, host en vSphere-release. Plan een onderhoudsvenster en schakel de VM zo nodig volgens de applicatieprocedure uit. Houd ook rekening met NUMA-topologie, clusterreserveringen en capaciteit; meer vCPU's kunnen prestaties verslechteren als de workload ze niet benut.

Controleer na uitvoering de VM-configuratie in vCenter en de resourcebeschikbaarheid in de gast. Laat de service-eigenaar applicatiegedrag en monitoring valideren.

> [!VERIFIEER] Hot-add-ondersteuning, vereiste powerstate en toegestane configuratiewaarden zijn versie- en gastafhankelijk. Bevestig die voor jouw exacte combinatie voordat je de wijziging toepast.

---
id: vmware-naamgeving-tagging-beleid
title: Naamgeving en tagging-beleid voor VMware-objecten
category: virtualisatie
subcategory: vSphere-beheer
description: Houdt VM-namen en tags consistent zodat eigenaarschap, omgeving en beheerdoel herkenbaar blijven.
kind: reference
platform: VMware vSphere
difficulty: beginner
tech: [VMware, vSphere, tagging]
tags: [naamgeving, tags, governance]
related: [vmware-vm-uitrol-checklist, powercli-rapport-vm-inventaris-csv]
status: practice
errorcodes: []
source: "Broadcom PowerCLI Reference: New-TagCategory | https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/new-tagcategory | official | 2026-12-01"
---
## Naamgevingsregel

Gebruik één organisatiebreed patroon dat kort genoeg blijft voor operationele schermen en rapporten. Neem alleen stabiele kenmerken op, bijvoorbeeld applicatie of service, omgeving en een volgnummer. Leg toegestane afkortingen, hoofdlettergebruik, scheidingstekens, eigenaar en uitzonderingsproces vast.

Voorbeeldpatroon: SERVICE-OMGEVING-NNN. Dit is een voorbeeld, geen vaste VMware-eis. Synchroniseer VM-naam, gast-hostnaam, DNS en CMDB volgens het lokale proces; het wijzigen van de inventarisnaam verandert niet automatisch de naam in het gastbesturingssysteem.

## Tags als metadata

Gebruik tags voor eigenschappen die je wilt filteren of rapporteren zonder de VM-naam telkens te veranderen. Maak categorieën per onderwerp, zoals Environment, Owner, Service en BackupPolicy. Bepaal vooraf:

- welke objecttypen de categorie mag toepassen;
- of per object één waarde geldt of meerdere waarden mogelijk zijn;
- wie categorieën en tags mag maken of toewijzen;
- welke waarden verplicht zijn en wie ze periodiek controleert.

Gebruik vaste, beheerde waarden in plaats van vrije tekst. Houd veranderlijke operationele status niet in een handmatig bijgewerkte tag bij als een systeem die status al betrouwbaar rapporteert. Controleer na een wijziging of rapporten, automatisering en toegangsbeleid dezelfde waarden verwachten.

---
id: esxi-logbestanden-log-bundle-syslog
title: ESXi-logbestanden, supportbundel en syslog
category: virtualisatie
subcategory: ESXi-beheer
description: Verzamelt voldoende hostdiagnostiek voor analyse en voorkomt verlies van vluchtige logs.
kind: procedure
platform: VMware ESXi
difficulty: gemiddeld
tech: [VMware, ESXi, syslog]
tags: [logs, support-bundle, syslog]
related: [vsphere-troubleshoot-host-disconnected, esxi-ssh-shell-inschakelen-risicos]
status: unverified
errorcodes: []
source: "Broadcom KB 319493: Collecting diagnostic information for ESX/ESXi hosts and vCenter Server | https://knowledge.broadcom.com/external/article/319493/collecting-diagnostic-information-for-vm.html | official | 2026-12-01"
---
## Leg de storing vast

Noteer hostnaam, vCenter, tijdzone en tijdstip in UTC, betrokken VM's, foutmelding, recente wijzigingen en of beheer via vCenter, Host Client of DCUI nog werkt. Verzamel logs voordat je een host herstart of managementservices opnieuw start; zo voorkom je dat vluchtige aanwijzingen verdwijnen.

Gebruik waar mogelijk de vSphere Client-optie om een hostdiagnostiek- of supportbundel te maken en sla die op in de goedgekeurde supportlocatie. Verzamel bij een storing tussen host en vCenter zo nodig ook de bijbehorende vCenter-diagnostiek. Deel een bundel alleen met bevoegde supportmedewerkers: logs kunnen interne namen, adressen en configuratiegegevens bevatten.

## Syslog en blijvende opslag

Controleer of hostlogs op een blijvende locatie worden opgeslagen en of de configuratie overeenkomt met de lokale loggingstandaard. Een remote syslog-ontvanger moet bereikbaar zijn vanaf de beheerinfrastructuur en voldoende opslag, tijdsynchronisatie en retentie hebben. Test logging na een wijziging met een gecontroleerde gebeurtenis en controleer zowel ontvangst als retentie.

> [!VERIFIEER] De namen van Client-menu's, loglocaties, transportopties en beschikbare supportbundels verschillen per ESXi-versie en configuratie. Volg de procedure voor de exacte release; wijzig syslog-instellingen niet zonder beheerpad en terugvalplan.

---
id: vsphere-upgrade-volgorde-patchplanning
title: vSphere-upgradevolgorde en patchplanning
category: virtualisatie
subcategory: Lifecyclebeheer
description: Plant compatibiliteitscontroles, volgorde, pilot, onderhoud en terugval voor een vSphere-update.
kind: procedure
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware, vSphere, lifecycle]
tags: [upgrade, patching, vcenter, esxi]
related: [esxi-logbestanden-log-bundle-syslog, vsphere-troubleshoot-host-disconnected]
status: unverified
errorcodes: []
source: "Broadcom KB 339811: vSphere Update/Upgrade Process and Best Practices | https://knowledge.broadcom.com/external/article/339811 | official | 2026-12-01"
---
## Voorbereiden

Maak een inventaris van vCenter, ESXi-builds, clusters, firmware, drivers, vSAN, NSX, back-up, replicatie, plug-ins en integraties. Controleer de productinteroperabiliteit, hardwarecompatibiliteit, ondersteunde upgradepaden en release notes voor zowel de huidige als doelversie. Bevestig back-up en herstel van vCenter, clustergezondheid, capaciteit om hosts in onderhoudsmodus te plaatsen, benodigde images/baselines, licenties en een goedgekeurd onderhoudsvenster.

## Typische volgorde

De gebruikelijke lifecyclevolgorde is:

1. vCenter Server en bijbehorende lifecyclecomponenten;
2. ESXi-hosts volgens cluster- en opslagbeschikbaarheid;
3. VMware Tools in gastbesturingssystemen;
4. virtuele hardware pas na applicatie- en compatibiliteitscontrole;
5. eventuele switch- of datastore-upgrades wanneer die expliciet zijn gepland.

Patchplanning is niet alleen een versienummer kiezen. Groepeer hosts op afhankelijkheden en beschikbaarheid; bij een cluster met gedeelde opslag moet de volgorde passen bij quorum-, failover- en capaciteitseisen. Test eerst een representatieve pilotgroep en vergelijk gezondheid, alarms, netwerk, opslag en workloadprestaties voor en na.

> [!VERIFIEER] Dit is een algemene richtlijn. VCF, NSX, vSAN, OEM-images en bepaalde bron/doel-builds kunnen een afwijkende of aanvullende volgorde vereisen. Volg de actuele update-sequence, interoperabiliteitsmatrix en upgradehandleiding voor jouw volledige productstack.

---
id: vsphere-vlan-modi-vmkernel-adapters-diensten
title: VLAN-modi, VMkernel-adapters en netwerkdiensten in vSphere
category: virtualisatie
subcategory: vSphere-netwerken
description: Controleert hoe VLAN-instellingen, portgroups en VMkernel-diensten samen netwerkverkeer dragen.
kind: reference
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware, vSphere, VLAN, VMkernel]
tags: [vlan, vmkernel, vMotion, netwerk]
related: [vsphere-troubleshoot-host-disconnected, esxi-ssh-shell-inschakelen-risicos]
status: unverified
errorcodes: []
source: "Broadcom KB 375097: Troubleshooting VLAN connectivity issues | https://knowledge.broadcom.com/external/article/375097/troubleshooting-vlan-connectivity-issues.html | official | 2026-12-01"
---
## Onderdelen begrijpen

Een VM-portgroup koppelt VM-netwerkadapters aan een virtueel netwerk. Een VMkernel-adapter draagt hostverkeer, zoals beheer, vMotion of vSAN. Een VLAN-instelling op een portgroup classificeert verkeer logisch; de fysieke switchpoorten en upstream trunk moeten dat VLAN ook toelaten. Een correcte VLAN-ID in vSphere alleen bewijst dus niet dat er end-to-end-connectiviteit is.

Koppel VMkernel-diensten doelbewust aan de juiste adapter en TCP/IP-stack. Controleer per adapter adres, subnet, gateway/route, MTU, fysieke uplinks, failoverbeleid en toegewezen services. Vergelijk de configuratie tussen hosts die dezelfde rol hebben en valideer elk pad met de netwerkbeheerder.

## Wijzigingen veilig testen

Maak vóór een wijziging een configuratieoverzicht en regel een out-of-band beheerpad. Verander niet tegelijk VLAN, uplink en IP-plan. Test eerst één host of niet-productieportgroup, controleer beheer- en workloadverkeer en houd de terugvalconfiguratie klaar.

> [!VERIFIEER] VLAN-modi, schermnamen en serviceopties hangen af van standaard- of distributed switches en de vSphere-versie. Een foutieve wijziging aan het management-VLAN kan de host direct uit vCenter verwijderen; volg de versiegebonden netwerkhandleiding en changeprocedure.

---
id: vsphere-troubleshoot-host-disconnected
title: ESXi-host disconnected in vCenter diagnosticeren
category: virtualisatie
subcategory: Troubleshooting
description: Onderscheidt netwerk-, DNS-, certificaat- en management-agentproblemen bij een losgekoppelde host.
kind: troubleshooting
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware, ESXi, vCenter, DNS]
tags: [disconnected, hostd, vpxa, troubleshooting]
related: [esxi-logbestanden-log-bundle-syslog, vsphere-vlan-modi-vmkernel-adapters-diensten]
status: unverified
errorcodes: []
source: "Broadcom KB 425252: Troubleshooting ESXi Host in Disconnected State and Unable to Connect to vCenter | https://knowledge.broadcom.com/external/article/425252/troubleshooting-esxi-host-in-disconnecte.html | official | 2026-12-01"
---
## Diagnose zonder de host te verstoren

Controleer eerst of alleen vCenter de host niet ziet of dat de host zelf onbereikbaar is. Beoordeel powerstate, hardwarebeheer, managementgateway, andere hosts in hetzelfde netwerk en toegang via Host Client of DCUI. Noteer of VM's daadwerkelijk draaien; hun verbindingstatus in vCenter kan volgen uit de hoststatus.

Controleer daarna:

1. Of de beheer-FQDN van host en vCenter naar de bedoelde adressen resolveert; let op dubbele of verouderde DNS-records.
2. Of de beheer-VLAN, IP-configuratie, gateway, uplink en fysieke switchverbinding overeenkomen met het ontwerp.
3. Of netwerkpaden tussen host en vCenter open zijn volgens de poortvereisten van de gebruikte release.
4. Of certificaatvertrouwen, tijdsynchronisatie en hostnaam consistent zijn.
5. Of managementagents hostd en vpxa gezond zijn en wat de relevante logs rond het tijdstip tonen.

## Herstel gecontroleerd uitvoeren

Los eerst de vastgestelde oorzaak op. Als de managementconnectiviteit werkt maar de agentstatus fout is, volg de releasegebonden procedure voor managementagents en controleer daarna host- en VM-status opnieuw. Een host disconnect/reconnect of agentrestart kan beheer tijdelijk onderbreken; stem dit af met de workloadbeheerder.

> [!VERIFIEER] De benodigde poorten, agentprocedure en certificaatherstel verschillen per productversie en foutoorzaak. Verwijder de host niet uit de inventaris en reset certificaten of netwerkconfiguratie niet als eerste stap.

---
id: esxi-ssh-shell-inschakelen-risicos
title: ESXi Shell of SSH tijdelijk inschakelen en veilig gebruiken
category: virtualisatie
subcategory: ESXi-beveiliging
description: Beperkt tijdelijk shellgebruik tot een goedgekeurde diagnose of beheerhandeling.
kind: procedure
platform: VMware ESXi
difficulty: gevorderd
tech: [VMware, ESXi, SSH]
tags: [ssh, shell, security]
related: [esxi-logbestanden-log-bundle-syslog, vsphere-troubleshoot-host-disconnected]
status: unverified
errorcodes: []
source: "Broadcom KB 2004746: Using ESXi Shell in ESXi | https://knowledge.broadcom.com/external/article?legacyId=2004746 | official | 2026-12-01"
---
## Wanneer inschakelen

Gebruik ESXi Shell of SSH alleen voor een concrete, goedgekeurde beheerhandeling wanneer vSphere Client of een ondersteunde API niet volstaat. Shelltoegang geeft directe beheerrechten op de host. Laat de dienst niet permanent aanstaan als het lokale beleid alleen tijdelijk gebruik toestaat en stel de host niet rechtstreeks bloot aan een onbeheerd netwerk.

## Veilige werkwijze

1. Leg doel, host, uitvoerder, change/incident en terugval vast.
2. Gebruik de hostselectie in vSphere Client of de Direct Console User Interface (DCUI) om de lokale shell- of SSH-dienst te starten volgens de handleiding voor die ESXi-versie.
3. Beperk bronnetwerk en account volgens het beheerbeleid. Gebruik bij SSH host key-verificatie en een goedgekeurde beheermachine.
4. Voer alleen de noodzakelijke, vooraf beoordeelde opdrachten uit. Vermijd niet-ondersteunde wijzigingen in hostconfiguratiebestanden.
5. Controleer de uitkomst en relevante shell-/hostlogs.
6. Stop de dienst na gebruik, controleer dat de toestand terug is op de afgesproken waarde en registreer de handeling.

Houd rekening met time-outs en startup-policy: die bepalen of de dienst automatisch stopt of na een reboot wordt gestart. Verander die waarden niet om tijdelijk gemak om te zetten in permanente shelltoegang.

> [!VERIFIEER] Benamingen, menu's, time-outs en startup-policy kunnen per ESXi-versie verschillen. Volg de actuele beveiligingshandleiding en het lokale privileged-accessbeleid; houd rekening met eventuele lockdown- of compliance-instellingen.
